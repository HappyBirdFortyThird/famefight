/** Renderer-independent movement and glove-contact primitives. All distances are metres. */
export type Vec2 = Readonly<{ x: number; z: number }>;

/** Continuous collision test for a glove and target both moving during one simulation step.
 * Reduces two moving points to one relative segment and tests its closest point to origin.
 */
export function sweptCircleHit(
  glovePrevious: Vec2, gloveCurrent: Vec2,
  targetPrevious: Vec2, targetCurrent: Vec2,
  radius: number,
): boolean {
  const sx = glovePrevious.x - targetPrevious.x;
  const sz = glovePrevious.z - targetPrevious.z;
  const ex = gloveCurrent.x - targetCurrent.x;
  const ez = gloveCurrent.z - targetCurrent.z;
  const dx = ex - sx, dz = ez - sz;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq > 1e-10 ? Math.max(0, Math.min(1, -(sx * dx + sz * dz) / lengthSq)) : 0;
  const cx = sx + dx * t, cz = sz + dz * t;
  return cx * cx + cz * cz <= radius * radius;
}

export type FootworkState = { vx: number; vz: number };
export type FootworkInput = { x: number; z: number; acceleration: number; drag: number; maxSpeed: number };
/** Acceleration-based footwork with exponential drag; independent of render frame rate. */
export function stepFootwork(state: FootworkState, ix: number, iz: number, dt: number, input: FootworkInput): FootworkState {
  const length = Math.hypot(ix, iz);
  if (length > 1) { ix /= length; iz /= length; }
  let vx = state.vx + ix * input.acceleration * dt;
  let vz = state.vz + iz * input.acceleration * dt;
  const damping = Math.exp(-input.drag * dt);
  vx *= damping; vz *= damping;
  const speed = Math.hypot(vx, vz);
  if (speed > input.maxSpeed) { vx = vx / speed * input.maxSpeed; vz = vz / speed * input.maxSpeed; }
  return { vx, vz };
}

/** Guard coverage is directional and level-specific; a guard facing away is ineffective. */
export function guardCovers(guarding: boolean, guardZone: 'head'|'body', attackZone: 'head'|'body', facingDot: number, stamina: number): boolean {
  return guarding && guardZone === attackZone && facingDot > 0.25 && stamina > 1;
}

/** Recovery is deliberately slower while holding guard or during punch recovery. */
export function staminaRecoveryRate(blocking: boolean, punching: boolean, moving: boolean): number {
  if (blocking) return 1.5;
  if (punching) return 2.2;
  return moving ? 6.4 : 9.0;
}

/** Clean counters receive a restrained reward; the caller consumes the ready flag once. */
export function applyCounterBonus(baseDamage: number, isCounter: boolean): number {
  return baseDamage * (isCounter ? 1.2 : 1);
}


export type OpponentStyle = 'pressure' | 'counterpuncher' | 'outboxer';
export type OpponentPlan = Readonly<{ preferredDistance:number; advance:number; lateral:number; guardOnThreat:boolean; attackThreshold:number; punchBias:'jab'|'cross'|'hook'|'uppercut' }>;
/** Small, deterministic style policy. Randomness belongs in the caller, not the combat rules. */
export function opponentPlan(style:OpponentStyle, stamina:number, threat:boolean, playerBodyTarget:boolean, lateralSign:number):OpponentPlan {
  if(style==='pressure') return {preferredDistance:stamina<28?1.55:1.18,advance:1.0,lateral:.18*lateralSign,guardOnThreat:threat&&stamina>12,attackThreshold:2.05,punchBias:stamina<35?'jab':'hook'};
  if(style==='outboxer') return {preferredDistance:stamina<30?2.05:1.82,advance:.62,lateral:.42*lateralSign,guardOnThreat:threat,attackThreshold:1.78,punchBias:playerBodyTarget?'uppercut':'jab'};
  return {preferredDistance:stamina<30?1.85:1.48,advance:.78,lateral:.28*lateralSign,guardOnThreat:threat&&stamina>18,attackThreshold:1.92,punchBias:playerBodyTarget?'hook':'cross'};
}

/** Heavy clean shots damage balance more than quick range-finders. */
export function balanceDamageForPunch(kind:'jab'|'cross'|'hook'|'uppercut', clean:boolean):number {
  if(!clean) return 0;
  return kind==='jab'?7:kind==='cross'?15:kind==='hook'?17:19;
}

/** A lateral slip is distinct from moving directly forward or backward. */
export function isLateralSlip(active:boolean, dodgeX:number, dodgeZ:number):boolean {
  return active && Math.abs(dodgeZ) > Math.abs(dodgeX)*.55 && Math.abs(dodgeZ)>.25;
}

/** Stable ring bounds and velocity response shared by player and opponent. */
export function constrainToRing(x:number,z:number,vx:number,vz:number,edgeX=3.72,edgeZ=2.67) {
  if(x < -edgeX){x=-edgeX;vx=Math.max(0,vx)*.25;} else if(x>edgeX){x=edgeX;vx=Math.min(0,vx)*.25;}
  if(z < -edgeZ){z=-edgeZ;vz=Math.max(0,vz)*.25;} else if(z>edgeZ){z=edgeZ;vz=Math.min(0,vz)*.25;}
  return {x,z,vx,vz};
}


export type PunchKinematics = Readonly<{ extension:number; gloveReach:number; hookArc:number }>;
/** Single source of truth for the rendered glove pose and the swept collision path. */
export function punchKinematics(progress:number,startup:number,activeEnd:number,reach:number,leadOffset:number,isHook:boolean):PunchKinematics {
  const phase=Math.max(0,Math.min(1,(progress-startup)/(activeEnd-startup)));
  const extension=Math.sin(phase*Math.PI*.5);
  return {extension,gloveReach:leadOffset+(reach-leadOffset)*extension,hookArc:isHook?Math.sin(phase*Math.PI)*.38:0};
}


/** Render pose factor: extend through the active window, then retract smoothly to guard. */
export function punchPoseDrive(progress:number,startup:number,activeEnd:number):number {
  if(progress<=activeEnd) { const phase=Math.max(0,Math.min(1,(progress-startup)/(activeEnd-startup))); return Math.sin(phase*Math.PI*.5); }
  const t=Math.max(0,Math.min(1,(progress-activeEnd)/(1-activeEnd)));
  return 1-t*t*(3-2*t);
}


export type BalanceState = Readonly<{ health:number; balance:number; knockdownT:number; knockdowns:number }>;
/** Applies balance loss and enters a timed knockdown at zero; third knockdown is a TKO. */
export function applyBalanceDamage(state:BalanceState,amount:number):BalanceState {
  if(state.knockdownT>0||amount<=0) return state;
  const balance=Math.max(0,state.balance-amount);
  if(balance>0) return {...state,balance};
  const knockdowns=state.knockdowns+1;
  return {...state,balance:55,knockdownT:4.8,knockdowns,health:knockdowns>=3?0:state.health};
}

/** Advances a knockdown timer and restores a vulnerable, low-balance standing state. */
export function advanceKnockdown(state:BalanceState,dt:number):BalanceState {
  if(state.knockdownT<=0) return state;
  const knockdownT=Math.max(0,state.knockdownT-dt);
  return knockdownT===0?{...state,knockdownT:0,balance:48}:{...state,knockdownT};
}

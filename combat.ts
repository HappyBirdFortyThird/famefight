/** Deterministic boxing rules shared by player and AI. Rendering never decides a hit. */
export type PunchKind = 'jab' | 'cross' | 'hook' | 'uppercut';
export type TargetZone = 'head' | 'body';
export type PunchSpec = Readonly<{
  stamina: number; duration: number; startup: number; activeEnd: number;
  reach: number; lateralTolerance: number; damage: number; guardDamage: number;
  counterRisk: number; height: number;
}>;
export const PUNCHES: Record<PunchKind, PunchSpec> = {
  jab:      { stamina: 6,  duration: .40, startup: .20, activeEnd: .55, reach: 1.78, lateralTolerance: .72, damage: 5.4, guardDamage: 8,  counterRisk: .7, height: 1.67 },
  cross:    { stamina: 10, duration: .54, startup: .27, activeEnd: .61, reach: 1.94, lateralTolerance: .68, damage: 9.2, guardDamage: 12, counterRisk: 1.0, height: 1.64 },
  hook:     { stamina: 12, duration: .62, startup: .31, activeEnd: .66, reach: 1.56, lateralTolerance: .98, damage: 10.6, guardDamage: 15, counterRisk: .95, height: 1.58 },
  uppercut: { stamina: 14, duration: .67, startup: .34, activeEnd: .68, reach: 1.48, lateralTolerance: .66, damage: 11.4, guardDamage: 14, counterRisk: 1.15, height: 1.78 },
};

/** Distance from a target point to the finite horizontal segment traced by a punch. */
export function pointSegmentDistance2D(px:number,pz:number,ax:number,az:number,bx:number,bz:number):number {
  const dx=bx-ax,dz=bz-az;
  const lengthSq=dx*dx+dz*dz;
  const t=lengthSq>0?Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/lengthSq)):0;
  const cx=ax+t*dx,cz=az+t*dz;
  return Math.hypot(px-cx,pz-cz);
}

export type ContactInput = {
  kind: PunchKind; progress: number; distance: number; lateral: number;
  targetZone: TargetZone; targetHeight: number; strikeHeight?: number; targetDucked: boolean;
  guarded: boolean; guardZone: TargetZone; targetStamina: number;
  attackerStamina: number; counterWindow: boolean;
};
export type ContactResult = {
  connected: boolean; blocked: boolean; damage: number; staminaDamage: number;
  counterOpportunity: boolean; reason: 'startup'|'recovery'|'range'|'line'|'evaded'|'guard'|'clean';
};
export function evaluateContact(input: ContactInput): ContactResult {
  const spec = PUNCHES[input.kind];
  if (input.progress < spec.startup) return { connected:false, blocked:false, damage:0, staminaDamage:0, counterOpportunity:false, reason:'startup' };
  if (input.progress > spec.activeEnd) return { connected:false, blocked:false, damage:0, staminaDamage:0, counterOpportunity:false, reason:'recovery' };
  if (input.distance > spec.reach) return { connected:false, blocked:false, damage:0, staminaDamage:0, counterOpportunity:true, reason:'range' };
  if (Math.abs(input.targetHeight - (input.strikeHeight ?? spec.height)) > .34) return { connected:false, blocked:false, damage:0, staminaDamage:0, counterOpportunity:true, reason:'line' };
  if (Math.abs(input.lateral) > spec.lateralTolerance) return { connected:false, blocked:false, damage:0, staminaDamage:0, counterOpportunity:true, reason:'line' };
  if (input.targetDucked && input.targetZone === 'head') return { connected:false, blocked:false, damage:0, staminaDamage:0, counterOpportunity:true, reason:'evaded' };
  const fatigue = .72 + .28 * Math.max(0, Math.min(1, input.attackerStamina / 100));
  const clean = spec.damage * fatigue * (input.targetZone === 'body' ? .94 : 1);
  if (input.guarded && input.guardZone === input.targetZone && input.targetStamina > 1) {
    return { connected:true, blocked:true, damage:clean * .16, staminaDamage:spec.guardDamage, counterOpportunity:input.counterWindow, reason:'guard' };
  }
  return { connected:true, blocked:false, damage:clean, staminaDamage:0, counterOpportunity:false, reason:'clean' };
}
export function scoreRound(player: {health:number; stamina:number; cleanHits:number; blocked:number}, opponent: {health:number; stamina:number; cleanHits:number; blocked:number}) {
  const p = (100-opponent.health)*.55 + player.cleanHits*1.35 + player.blocked*.18 + player.stamina*.08;
  const o = (100-player.health)*.55 + opponent.cleanHits*1.35 + opponent.blocked*.18 + opponent.stamina*.08;
  return p > o + 1 ? 'player' : o > p + 1 ? 'opponent' : 'even';
}

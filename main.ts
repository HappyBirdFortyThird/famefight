import * as THREE from 'three';
import { PUNCHES, evaluateContact, scoreRound, type PunchKind, type TargetZone } from './combat';
import { advanceKnockdown, applyBalanceDamage, applyCounterBonus, balanceDamageForPunch, constrainToRing, guardCovers, isLateralSlip, opponentPlan, punchKinematics, punchPoseDrive, staminaRecoveryRate, stepFootwork, sweptCircleHit, type OpponentStyle } from './boxing';
import { playImpact, playPunch, setMuted, isMuted } from './audio';
import './style.css';

type Fighter = {
  root: THREE.Group; torso: THREE.Mesh; torsoMat: THREE.MeshStandardMaterial; head: THREE.Mesh; leftArm: THREE.Mesh; rightArm: THREE.Mesh;
  leftForearm: THREE.Mesh; rightForearm: THREE.Mesh; leftGlove: THREE.Mesh; rightGlove: THREE.Mesh;
  leftLeg: THREE.Mesh; rightLeg: THREE.Mesh; leftFoot: THREE.Mesh; rightFoot: THREE.Mesh;
  facing: number; health: number; stamina: number; punch: PunchKind|null; punchT: number; punchDuration: number;
  punchSpent: boolean; cooldown: number; block: boolean; dodgeT: number; hitFlash: number; stun: number;
  x: number; z: number; vx: number; vz: number; prevX: number; prevZ: number; prevPunchT: number; bob: number; name: string; color: number; isPlayer: boolean;
  dodgeX: number; dodgeZ: number; balance: number; knockdownT: number; knockdowns: number; counterT: number; counterReady: boolean; targetBody: boolean; guardBody: boolean; queuedPunch: PunchKind|null; queueT: number; combo: number; comboT: number; aiThink: number; cleanHits: number; blockedHits: number;
};
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x080d16); scene.fog = new THREE.Fog(0x080d16, 17, 38);
const camera = new THREE.PerspectiveCamera(39, window.innerWidth/window.innerHeight, .1, 100);
camera.position.set(0, 5.8, 11.8); camera.lookAt(0,1.3,0);
scene.add(new THREE.HemisphereLight(0xb9d5ff,0x25202a,2.0));
const keyLight = new THREE.DirectionalLight(0xffe0b4,3.2); keyLight.position.set(-4,9,5); keyLight.castShadow=true; keyLight.shadow.mapSize.set(2048,2048); scene.add(keyLight);
const rim = new THREE.DirectionalLight(0x6a9dff,2.1); rim.position.set(4,5,-6); scene.add(rim);
const fill = new THREE.PointLight(0xe6b65a,35,16); fill.position.set(0,4,2); scene.add(fill);
const mat = (color:number, roughness=.72, metalness=.02) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(50,50),mat(0x111b29,.95)); floor.rotation.x=-Math.PI/2; floor.position.y=-.04; floor.receiveShadow=true; scene.add(floor);
// Boxing ring: raised dark canvas, four ropes per side, padded posts.
const ring = new THREE.Group(); scene.add(ring);
const deck = new THREE.Mesh(new THREE.BoxGeometry(9.2,.32,7.2),mat(0x202b3a)); deck.position.y=.08; deck.receiveShadow=true; deck.castShadow=true; ring.add(deck);
const canvasMat=mat(0x25384a,.9); const canvasTop=new THREE.Mesh(new THREE.PlaneGeometry(8.9,6.9),canvasMat); canvasTop.rotation.x=-Math.PI/2; canvasTop.position.y=.25; canvasTop.receiveShadow=true; ring.add(canvasTop);
for(let i=0;i<4;i++){
  const y=.78+i*.43;
  for(const z of [-3.48,3.48]){const rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,9.05,10),mat(i===3?0xd1a34e:0xb8c5d4,.45));rope.rotation.z=Math.PI/2;rope.position.set(0,y,z);ring.add(rope);}
  for(const x of [-4.48,4.48]){const rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,6.95,10),mat(i===3?0xd1a34e:0xb8c5d4,.45));rope.rotation.x=Math.PI/2;rope.position.set(x,y,0);ring.add(rope);}
}
for(const x of [-4.5,4.5])for(const z of [-3.5,3.5]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,2.5,12),mat(0x172333));post.position.set(x,1.05,z);post.castShadow=true;ring.add(post);}
// Arena lights and audience silhouettes create depth without expensive crowd simulation.
for(let i=0;i<12;i++){const lamp=new THREE.SpotLight(0xffdca6,70,18,.55,.7,1);lamp.position.set(-7+i*1.27,8,-4.8);lamp.target.position.set(0,0,0);scene.add(lamp,lamp.target);}
for(let i=0;i<55;i++){const a=(i/55)*Math.PI*2;const r=8.4;const dot=new THREE.Mesh(new THREE.SphereGeometry(.075,6,5),mat(i%4===0?0xd7a75a:0x435267));dot.position.set(Math.cos(a)*r,.65+Math.sin(i*8)*.12,Math.sin(a)*r);scene.add(dot);}

function segment(color:number,radius:number){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.78,radius,1,10),mat(color));mesh.castShadow=true;return mesh;}
function placeSegment(mesh:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3){const d=new THREE.Vector3().subVectors(b,a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.set(1,d.length(),1);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());}
function makeFighter(name:string,color:number,skin:number,shorts:number,isPlayer:boolean):Fighter{
 const root=new THREE.Group();scene.add(root);
 const torsoMat=mat(color);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,5,10),torsoMat);torso.position.y=1.48;torso.castShadow=true;root.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,16,12),mat(skin));head.position.set(0,2.18,0);head.castShadow=true;root.add(head);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.18,10),mat(skin));neck.position.y=2.02;root.add(neck);
 const hips=new THREE.Mesh(new THREE.BoxGeometry(.56,.25,.34),mat(shorts));hips.position.y=1.04;root.add(hips);
 const leftArm=segment(skin,.115),rightArm=segment(skin,.115),leftForearm=segment(skin,.105),rightForearm=segment(skin,.105);root.add(leftArm,rightArm,leftForearm,rightForearm);
 const gloveMat=mat(isPlayer?0xd94f42:0x3e78ba,.42);const leftGlove=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),gloveMat),rightGlove=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),gloveMat);leftGlove.scale.set(1,1.05,1.15);rightGlove.scale.copy(leftGlove.scale);leftGlove.castShadow=rightGlove.castShadow=true;root.add(leftGlove,rightGlove);
 const leftLeg=segment(shorts,.14),rightLeg=segment(shorts,.14);root.add(leftLeg,rightLeg);
 const leftFoot=new THREE.Mesh(new THREE.BoxGeometry(.25,.12,.43),mat(0x171b22)),rightFoot=leftFoot.clone();root.add(leftFoot,rightFoot);
 const f:Fighter={root,torso,torsoMat,head,leftArm,rightArm,leftForearm,rightForearm,leftGlove,rightGlove,leftLeg,rightLeg,leftFoot,rightFoot,facing:isPlayer?-Math.PI/2:Math.PI/2,health:100,stamina:100,punch:null,punchT:0,punchDuration:0,punchSpent:false,cooldown:0,block:false,dodgeT:0,hitFlash:0,stun:0,x:isPlayer?-1.65:1.65,z:isPlayer?.28:-.28,vx:0,vz:0,prevX:isPlayer?-1.65:1.65,prevZ:isPlayer?.28:-.28,prevPunchT:0,bob:0,name,color,isPlayer,dodgeX:0,dodgeZ:0,balance:100,knockdownT:0,knockdowns:0,counterT:0,counterReady:false,targetBody:false,guardBody:false,queuedPunch:null,queueT:0,combo:0,comboT:0,aiThink:0,cleanHits:0,blockedHits:0};
 root.position.set(f.x,0,f.z);return f;
}
const player=makeFighter('THE CONTENDER',0xb36e4b,0x9a674e,0x283c55,true);
const enemy=makeFighter('THE CHAMPION',0x365d83,0x9a755c,0x4a2935,false);
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
function updateRig(f:Fighter){
 const t=f.bob;const p=f.punch?f.punchT/f.punchDuration:0;const lean=f.punch?Math.sin(Math.min(1,p)*Math.PI)*.13:0;const impact=f.hitFlash>0?Math.sin((1-f.hitFlash/.2)*Math.PI)*.12:0;
 const down=f.knockdownT>0?1:0;f.torso.position.set(0,1.48-down*.48+Math.sin(t)*.025,lean);f.torso.rotation.z=-lean*.5+impact*.55;const slipDip=f.dodgeT>0?Math.sin((1-f.dodgeT/.32)*Math.PI)*.105:0;f.head.position.set(impact*(f.isPlayer?-1:1),2.18-down*.72+Math.sin(t)*.025-slipDip,lean*1.4);f.torsoMat.emissive.setHex(f.hitFlash>0?0x4b1111:0x000000);f.torsoMat.emissiveIntensity=f.hitFlash>0?.7:0;
 const s=f.facing===0?1:-1;const guard=f.block?-.22:0;
 const shoulderL=V(-.27,1.78,0),shoulderR=V(.27,1.78,0);
 let elbowL=V(-.40,1.48,-.04),elbowR=V(.40,1.48,-.04),gloveL=V(-.34,1.67,-.30),gloveR=V(.34,1.67,-.38);
 // Lead-side jab/cross/hook/uppercut: clear anticipation, extension, and recovery phases.
 if(f.punch){
   const spec=PUNCHES[f.punch];
   const isLeft=f.punch==='jab'||f.punch==='hook';const side=isLeft?-1:1;const direction=f.isPlayer?1:-1;
   const leadOffset=isLeft?.30:.38;const motion=punchKinematics(p,spec.startup,spec.activeEnd,spec.reach,leadOffset,f.punch==='hook');const extension=motion.extension;
   const target=V(side*.25+direction*motion.hookArc,f.targetBody?1.18:(f.punch==='uppercut'?1.78:1.65),-motion.gloveReach);
   const drive=punchPoseDrive(p,spec.startup,spec.activeEnd);
   if(isLeft){elbowL.lerp(V(-.1,1.55,-.28),drive);gloveL.lerp(target,drive);}else{elbowR.lerp(V(.1,1.55,-.28),drive);gloveR.lerp(target,drive);}
   if(f.punch==='hook'){if(isLeft)elbowL.x-=.16*drive;else elbowR.x+=.16*drive;}
 }
 if(f.block){gloveL.set(-.22,1.72,-.2);gloveR.set(.22,1.72,-.2);elbowL.set(-.38,1.52,-.05);elbowR.set(.38,1.52,-.05);}
 if(f.dodgeT>0){gloveL.y-=.2;gloveR.y-=.2;}
 placeSegment(f.leftArm,shoulderL,elbowL);placeSegment(f.rightArm,shoulderR,elbowR);placeSegment(f.leftForearm,elbowL,gloveL);placeSegment(f.rightForearm,elbowR,gloveR);
 f.leftGlove.position.copy(gloveL);f.rightGlove.position.copy(gloveR);
 const stride=Math.min(1,Math.hypot(f.vx,f.vz)/2.1);const gait=t;const stepL=Math.sin(gait),stepR=Math.sin(gait+Math.PI);const liftL=Math.max(0,Math.cos(gait))*.11*stride,liftR=Math.max(0,Math.cos(gait+Math.PI))*.11*stride;
 const hipL=V(-.19,1.02,0),hipR=V(.19,1.02,0),kneeL=V(-.22,.58,stepL*.11*stride),kneeR=V(.22,.58,stepR*.11*stride);
 const footL=V(-.24,.16+liftL,.15+stepL*.22*stride),footR=V(.24,.16+liftR,-.15+stepR*.22*stride);
 placeSegment(f.leftLeg,hipL,kneeL);placeSegment(f.rightLeg,hipR,kneeR);f.leftFoot.position.copy(footL);f.rightFoot.position.copy(footR);
 f.root.rotation.set(0,f.facing,down?(f.isPlayer?-.62:.62):0);f.root.position.set(f.x,down?-.08:0,f.z);
}

const keys=new Set<string>();const touchMove=new Set<string>();const touchActions=new Set<string>();const gamepadButtons=new Set<number>();let paused=false,finished=false,roundTime=180,round=1,gameStarted=false;let messageTimer=0;let cameraShake=0;let lastStatus='READY · FIND YOUR RANGE';let bodyTarget=false;let playerCombo=0;let playerComboTimer=0;let hitStop=0;let opponentStyle:OpponentStyle='counterpuncher';let lastShakeX=0,lastShakeY=0;
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const center=$('center-message'),title=$('message-title'),subtitle=$('message-subtitle'),action=$('message-action');
function showMessage(t:string,s:string,button='CONTINUE'){title.textContent=t;subtitle.textContent=s;action.textContent=button;center.classList.remove('hidden');}
function hideMessage(){center.classList.add('hidden');}
function setStatus(s:string){lastStatus=s;$('status').textContent=s;}
function startFight(){paused=false;finished=false;gameStarted=true;roundTime=180;player.health=enemy.health=100;player.stamina=enemy.stamina=100;player.balance=enemy.balance=100;bodyTarget=false;cameraShake=0;lastShakeX=lastShakeY=0;keys.clear();touchMove.clear();touchActions.clear();gamepadButtons.clear();enemy.aiThink=0;player.knockdownT=enemy.knockdownT=0;player.knockdowns=enemy.knockdowns=0;playerCombo=0;playerComboTimer=0;player.queuedPunch=enemy.queuedPunch=null;player.cooldown=enemy.cooldown=0;player.aiThink=enemy.aiThink=0;player.punchSpent=enemy.punchSpent=false;player.counterT=enemy.counterT=0;player.counterReady=enemy.counterReady=false;player.targetBody=enemy.targetBody=false;player.guardBody=enemy.guardBody=false;player.block=enemy.block=false;player.cleanHits=enemy.cleanHits=player.blockedHits=enemy.blockedHits=0;player.x=-1.65;enemy.x=1.65;player.z=.28;enemy.z=-.28;player.prevX=player.x;enemy.prevX=enemy.x;player.prevZ=player.z;enemy.prevZ=enemy.z;player.prevPunchT=enemy.prevPunchT=0;player.vx=player.vz=enemy.vx=enemy.vz=0;player.punch=enemy.punch=null;player.counterT=enemy.counterT=0;player.counterReady=enemy.counterReady=false;player.stun=enemy.stun=0;player.hitFlash=enemy.hitFlash=0;player.bob=enemy.bob=0;player.dodgeT=enemy.dodgeT=0;player.dodgeX=player.dodgeZ=enemy.dodgeX=enemy.dodgeZ=0;hideMessage();$('style-button').textContent=`STYLE: ${opponentStyle.toUpperCase()}`;setStatus('FIGHT · CONTROL THE DISTANCE');}
function beginPunch(f:Fighter,kind:PunchKind){
 if(paused||finished)return;
 if(f.punch||f.cooldown>0){f.queuedPunch=kind;f.queueT=.48;return;}
 const spec=PUNCHES[kind];if(f.stamina<spec.stamina)return;
 f.punch=kind;f.punchT=0;f.prevPunchT=0;f.punchDuration=spec.duration;f.counterReady=f.counterT>0;f.counterT=0;f.punchSpent=false;f.stamina-=spec.stamina;
 f.cooldown=spec.duration*.72;f.block=false;playPunch(kind);setStatus(`${f.isPlayer?'YOU':'OPPONENT'} · ${kind.toUpperCase()}`);
}
function startDodge(f:Fighter,ix=0,iz=0){
 if(!gameStarted||paused||finished||f.stamina<10||f.dodgeT>0||f.punch||f.stun>0)return;
 f.stamina-=10;f.dodgeT=.32;let sx=ix,sz=iz;
 if(Math.hypot(sx,sz)<.1){sx=0;sz=f.isPlayer?-1:1;}
 const n=Math.hypot(sx,sz)||1;f.dodgeX=(sx/n)*2.65;f.dodgeZ=(sz/n)*2.65;
 f.vx+=f.dodgeX;f.vz+=f.dodgeZ;
}
function punchGlovePoint(f:Fighter, progress:number):{x:number;z:number}{
 const spec=PUNCHES[f.punch!];
 const direction=f.isPlayer?1:-1;
 const leadOffset=(f.punch==='jab'||f.punch==='hook') ? 0.30 : 0.38;
 const side=(f.punch==='jab'||f.punch==='hook')?-.25:.25;const motion=punchKinematics(progress,spec.startup,spec.activeEnd,spec.reach,leadOffset,f.punch==='hook');return {x:f.x+direction*motion.gloveReach,z:f.z+direction*side+motion.hookArc};
}
function resolvePunch(attacker:Fighter,target:Fighter){
 if(!attacker.punch||attacker.punchSpent||target.knockdownT>0)return;
 const spec=PUNCHES[attacker.punch],progress=attacker.punchT/attacker.punchDuration;
 const previousProgress=attacker.prevPunchT/attacker.punchDuration;
 if(progress<spec.startup)return;
 if(progress>spec.activeEnd){attacker.punchSpent=true;return;}
 const dx=target.x-attacker.x,dz=target.z-attacker.z;
 const distance=Math.hypot(dx,dz),forward=attacker.isPlayer?dx:-dx;
 const previousGlove=punchGlovePoint({...attacker,x:attacker.prevX,z:attacker.prevZ,punchT:attacker.prevPunchT} as Fighter,previousProgress);
 const currentGlove=punchGlovePoint(attacker,progress);
 const targetPrevious={x:target.prevX,z:target.prevZ},targetCurrent={x:target.x,z:target.z};
 const hitRadius=attacker.targetBody ? 0.43 : 0.31;const swept=sweptCircleHit(previousGlove,currentGlove,targetPrevious,targetCurrent,hitRadius);
 const targetZone:TargetZone=attacker.targetBody?'body':'head';
 const guardZone:TargetZone=target.guardBody?'body':'head';
 const slipped=isLateralSlip(target.dodgeT>0,target.dodgeX,target.dodgeZ);
 const targetHeight=targetZone==='head'?(slipped?1.28:1.72):spec.height;
 const result=evaluateContact({kind:attacker.punch,progress,distance,lateral:swept?0:spec.lateralTolerance+.02,targetZone,
   targetHeight,strikeHeight:targetZone==='body'?1.18:spec.height,targetDucked:slipped&&targetZone==='head',
   guarded:guardCovers(target.block,guardZone,targetZone,forward>0?1:-1,target.stamina),guardZone,targetStamina:target.stamina,
   attackerStamina:attacker.stamina,counterWindow:target.stun<=0});
 if(forward<=0.05||!result.connected){if(progress>=spec.activeEnd){attacker.punchSpent=true;if(attacker.isPlayer)setStatus(result.reason==='range'?'MISS · OUT OF RANGE':result.reason==='evaded'?'SLIP · COUNTER NOW':swept?'MISS · CHECK YOUR TARGET':'MISS · GLOVE DID NOT FIND THE LINE');}return;}
 attacker.punchSpent=true;
 if(result.blocked){playImpact(attacker.punch,true);if(result.counterOpportunity)target.counterT=.72;target.stamina=Math.max(0,target.stamina-result.staminaDamage);target.blockedHits++;target.health=Math.max(0,target.health-result.damage);if(attacker.isPlayer)setStatus('GUARD · CHANGE LEVEL OR CREATE AN ANGLE');else setStatus('BLOCKED · RESET YOUR POSITION');return;}
 playImpact(attacker.punch,false);
 let damage=applyCounterBonus(result.damage,attacker.counterReady);
 if(attacker.counterReady){attacker.counterReady=false;if(attacker.isPlayer)setStatus('COUNTER · PERFECT RESPONSE');}
 if(target.stun>0)damage*=1.12;
 target.health=Math.max(0,target.health-damage);target.stun=.25;target.hitFlash=.2;const knockdownBefore=target.knockdownT;const balanceState=applyBalanceDamage({health:target.health,balance:target.balance,knockdownT:target.knockdownT,knockdowns:target.knockdowns},balanceDamageForPunch(attacker.punch,true));target.health=balanceState.health;target.balance=balanceState.balance;target.knockdownT=balanceState.knockdownT;target.knockdowns=balanceState.knockdowns;
 const push=(attacker.isPlayer?1:-1)*(attacker.punch==='jab'?.65:1.05);
 target.vx+=push;target.vz+=Math.sign(dz||1)*.18;
 if(knockdownBefore<=0&&target.knockdownT>0){target.stun=0;target.vx+=push*1.45;setStatus(target.health<=0?'THREE KNOCKDOWNS · TKO':target.isPlayer?'DOWN · RECOVER BEFORE THE COUNT':'KNOCKDOWN · CHAMPION IS DOWN');}
 cameraShake=Math.max(cameraShake,attacker.punch==='cross'?.16:.11);
 if(attacker.isPlayer){attacker.cleanHits++;playerCombo=playerComboTimer>0?Math.min(5,playerCombo+1):1;playerComboTimer=2.2;hitStop=.035;if(target.knockdownT<=0)setStatus(`${attacker.punch.toUpperCase()} · CLEAN ${playerCombo} HIT COMBO`);}
 else{attacker.cleanHits++;if(target.knockdownT<=0)setStatus('CONTACT · MOVE YOUR HEAD');}
}
function moveFighter(f:Fighter,dt:number,ix:number,iz:number){
 f.prevX=f.x;f.prevZ=f.z;f.prevPunchT=f.punchT;
 f.cooldown=Math.max(0,f.cooldown-dt);f.counterT=Math.max(0,f.counterT-dt);f.queueT=Math.max(0,f.queueT-dt);if(f.queueT<=0)f.queuedPunch=null;f.comboT=Math.max(0,f.comboT-dt);f.stun=Math.max(0,f.stun-dt);f.dodgeT=Math.max(0,f.dodgeT-dt);f.hitFlash=Math.max(0,f.hitFlash-dt);f.punchT+=f.punch?dt:0;
 if(f.knockdownT>0){const before=f.knockdownT;const downState=advanceKnockdown({health:f.health,balance:f.balance,knockdownT:f.knockdownT,knockdowns:f.knockdowns},dt);f.knockdownT=downState.knockdownT;f.balance=downState.balance;setStatus(`${f.isPlayer?'YOU':'CHAMPION'} DOWN · COUNT ${Math.ceil(f.knockdownT)}`);f.vx*=Math.exp(-7*dt);f.vz*=Math.exp(-7*dt);f.x+=f.vx*dt;f.z+=f.vz*dt;if(before>0&&f.knockdownT===0){f.stun=.5;f.vx=f.vz=0;f.punch=null;f.punchSpent=false;f.block=false;if(f.isPlayer)setStatus('BACK UP · PROTECT YOUR BALANCE');}return;}
 if(f.punch&&f.punchT>=f.punchDuration){f.punch=null;f.punchT=0;f.prevPunchT=0;}
 const canMove=f.stun<=0;const maxSpeed=f.block?1.05:(f.punch?1.28:2.25);const accel=canMove?(f.punch?4.7:9.2):0;
 if(canMove){const next=stepFootwork({vx:f.vx,vz:f.vz},ix,iz,dt,{x:f.x,z:f.z,acceleration:accel,drag:ix||iz?3.8:7.8,maxSpeed});f.vx=next.vx;f.vz=next.vz;}else{f.vx*=Math.exp(-10*dt);f.vz*=Math.exp(-10*dt);}
 if(f.dodgeT>0){f.vx*=Math.exp(-.65*dt);f.vz*=Math.exp(-.65*dt);}
 if(f.queuedPunch&&!f.punch&&f.cooldown<=0&&f.queueT>0){const q=f.queuedPunch;f.queuedPunch=null;beginPunch(f,q);}
 f.x+=f.vx*dt;f.z+=f.vz*dt;
 const bounded=constrainToRing(f.x,f.z,f.vx,f.vz);f.x=bounded.x;f.z=bounded.z;f.vx=bounded.vx;f.vz=bounded.vz;
 const speed=Math.hypot(f.vx,f.vz);f.bob+=dt*(speed>.25?3.6+speed*2.4:1.25);f.balance=Math.min(100,f.balance+dt*(f.stun>0?1.2:3.1));f.stamina=Math.min(100,f.stamina+dt*staminaRecoveryRate(f.block,!!f.punch,speed>.25));
}
function updateAI(dt:number){
 const dx=player.x-enemy.x,dz=player.z-enemy.z,d=Math.hypot(dx,dz);enemy.facing=Math.PI/2;
 if(enemy.knockdownT>0){moveFighter(enemy,dt,0,0);return;}
 if(player.knockdownT>0){enemy.block=false;moveFighter(enemy,dt,0,0);return;}
 if(enemy.stun>0){enemy.block=false;moveFighter(enemy,dt,0,0);return;}
 enemy.aiThink-=dt;
 const orbit=Math.sin(performance.now()*.00055)*.24;
 const playerThreat=player.punch!==null&&d<2.15;
 const plan=opponentPlan(opponentStyle,enemy.stamina,playerThreat,player.targetBody,Math.sign(Math.sin(performance.now()*.00031))||1);
 const ix=d>plan.preferredDistance?Math.sign(dx)*plan.advance:(d<1.05?-Math.sign(dx)*.42:0);
 const iz=(Math.abs(dz)>.42?Math.sign(dz)*.32:0)+plan.lateral+orbit;
 if(enemy.aiThink<=0){
   if(playerThreat)enemy.guardBody=player.targetBody;
   enemy.block=plan.guardOnThreat;
   if(playerThreat&&Math.abs(dz)>.35&&enemy.stamina>18&&opponentStyle!=='pressure')startDodge(enemy,0,Math.sign(dz));
   enemy.aiThink=opponentStyle==='pressure'?.12:.18;
 }
 moveFighter(enemy,dt,ix,iz);
 if(d<plan.attackThreshold&&!enemy.punch&&enemy.cooldown<=0&&enemy.stamina>22&&!enemy.block){
   const choice=enemy.stamina<38?'jab':(opponentStyle==='pressure'?(enemy.cleanHits%2?'cross':'hook'):opponentStyle==='outboxer'?'jab':plan.punchBias);
   enemy.targetBody=player.block&&!player.guardBody&&Math.abs(dz)<.55;
   beginPunch(enemy,choice);
 }
}
function updateCamera(dt:number){
 camera.position.x-=lastShakeX;camera.position.y-=lastShakeY;lastShakeX=lastShakeY=0;
 const mid=V((player.x+enemy.x)*.5,0,(player.z+enemy.z)*.5);const separation=Math.hypot(player.x-enemy.x,player.z-enemy.z);
 const desiredZ=THREE.MathUtils.clamp(10.1+separation*.72,10.1,14.8);const desired=V(mid.x*.34,5.15+Math.min(.35,separation*.035),desiredZ+mid.z*.15);
 camera.position.lerp(desired,1-Math.exp(-dt*3.4));const look=V(mid.x,1.18,mid.z*.28);camera.lookAt(look);
 const desiredFov=THREE.MathUtils.clamp(37+separation*1.15,37,43);camera.fov=THREE.MathUtils.damp(camera.fov,desiredFov,2.8,dt);camera.updateProjectionMatrix();
 if(cameraShake>0){lastShakeX=(Math.random()-.5)*cameraShake;lastShakeY=(Math.random()-.5)*cameraShake*.55;camera.position.x+=lastShakeX;camera.position.y+=lastShakeY;cameraShake=Math.max(0,cameraShake-dt*2.4);}
}
function updateHud(){($('player-health') as HTMLElement).style.width=`${player.health}%`;($('enemy-health') as HTMLElement).style.width=`${enemy.health}%`;($('player-stamina') as HTMLElement).style.width=`${player.stamina}%`;($('enemy-stamina') as HTMLElement).style.width=`${enemy.stamina}%`;($('player-balance') as HTMLElement).style.width=`${player.balance}%`;($('enemy-balance') as HTMLElement).style.width=`${enemy.balance}%`;const m=Math.floor(roundTime/60),s=Math.floor(roundTime%60);$('clock').textContent=`${m}:${String(s).padStart(2,'0')}`;}
function endFight(){finished=true;paused=true;const verdict=scoreRound({health:player.health,stamina:player.stamina,cleanHits:player.cleanHits,blocked:player.blockedHits},{health:enemy.health,stamina:enemy.stamina,cleanHits:enemy.cleanHits,blocked:enemy.blockedHits});const won=enemy.health<=0||verdict==='player';const detail=`Clean shots ${player.cleanHits}–${enemy.cleanHits} · Health ${Math.round(player.health)}–${Math.round(enemy.health)}`;const headline=enemy.health<=0?'KNOCKOUT':player.health<=0?'DEFEAT':verdict==='even'?'DRAW':won?'DECISION · YOUR FIGHT':'DECISION · OPPONENT';showMessage(headline,enemy.health<=0?'A clean finish.':player.health<=0?'The champion takes it.':detail,'FIGHT AGAIN');setStatus(won?'VICTORY':verdict==='even'?'DRAW':'DEFEAT');}
function update(dt:number){if(!gameStarted||paused)return;roundTime=Math.max(0,roundTime-dt);
 const gp=navigator.getGamepads?.()[0];let ix=((keys.has('KeyD')||touchMove.has('right'))?1:0)-((keys.has('KeyA')||touchMove.has('left'))?1:0),iz=((keys.has('KeyS')||touchMove.has('down'))?1:0)-((keys.has('KeyW')||touchMove.has('up'))?1:0);
 if(gp){ix= Math.abs(gp.axes[0]??0)>.15?gp.axes[0]:ix;iz=Math.abs(gp.axes[1]??0)>.15?gp.axes[1]:iz;}
 const len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len;}
 player.facing=-Math.PI/2;player.targetBody=bodyTarget;player.block=keys.has('ShiftLeft')||keys.has('ShiftRight')||(gp?.buttons[4]?.pressed??false)||touchActions.has('block');const justPressed=(i:number)=>!!gp?.buttons[i]?.pressed&&!gamepadButtons.has(i);if(justPressed(0))beginPunch(player,'jab');if(justPressed(1))beginPunch(player,'cross');if(justPressed(2))beginPunch(player,'hook');if(justPressed(3))beginPunch(player,'uppercut');gamepadButtons.clear();gp?.buttons.forEach((b,i)=>{if(b.pressed)gamepadButtons.add(i);});
 moveFighter(player,dt,ix,iz);updateAI(dt);playerComboTimer=Math.max(0,playerComboTimer-dt);if(playerComboTimer<=0)playerCombo=0;
 // Keep the fighters oriented toward each other, even while circling.
 player.facing=-Math.PI/2;enemy.facing=Math.PI/2;
 resolvePunch(player,enemy);resolvePunch(enemy,player);
 // Soft body spacing prevents fighters from occupying the same space.
 const dx=enemy.x-player.x,dz=enemy.z-player.z,d=Math.hypot(dx,dz);if(player.knockdownT<=0&&enemy.knockdownT<=0&&d<.92&&d>.001){const push=(.92-d)*.5;player.x-=dx/d*push;enemy.x+=dx/d*push;player.z-=dz/d*push;enemy.z+=dz/d*push;}
 updateRig(player);updateRig(enemy);updateCamera(dt);updateHud();
 if(player.health<=0||enemy.health<=0||roundTime<=0)endFight();
}

function cycleOpponentStyle(){opponentStyle=opponentStyle==='counterpuncher'?'pressure':opponentStyle==='pressure'?'outboxer':'counterpuncher';$('style-button').textContent=`STYLE: ${opponentStyle.toUpperCase()}`;setStatus(`OPPONENT STYLE · ${opponentStyle.toUpperCase()}`);}
$('style-button').addEventListener('click',cycleOpponentStyle);
window.addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;
 if(e.code==='KeyJ')beginPunch(player,'jab');if(e.code==='KeyK')beginPunch(player,'cross');if(e.code==='KeyL')beginPunch(player,'hook');if(e.code==='KeyI')beginPunch(player,'uppercut');if(e.code==='Space')startDodge(player,(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0));if(e.code==='KeyB'){bodyTarget=!bodyTarget;setStatus(bodyTarget?'BODY TARGET · WORK THE RIBS':'HEAD TARGET · LOOK FOR THE OPENING');}if(e.code==='KeyN'){player.guardBody=!player.guardBody;setStatus(player.guardBody?'BODY GUARD · PROTECT THE RIBS':'HIGH GUARD · PROTECT THE HEAD');}if(e.code==='KeyF'&&player.punch&&player.punchT/player.punchDuration<PUNCHES[player.punch].startup){player.punch=null;player.cooldown=.12;player.stamina=Math.min(100,player.stamina+3);setStatus('FEINT · DRAW THE REACTION');}if(e.code==='KeyT')cycleOpponentStyle();if(e.code==='KeyM'){setMuted(!isMuted());$('audio-button').textContent=isMuted()?'SND OFF':'SND ON';}if(e.code==='Escape')togglePause();});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();touchMove.clear();touchActions.clear();player.block=false;enemy.block=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();touchMove.clear();touchActions.clear();if(gameStarted&&!finished){paused=true;showMessage('PAUSED','Fight paused while this tab is inactive.','RESUME');}}});
function togglePause(){if(!gameStarted||finished)return;paused=!paused;if(paused)showMessage('PAUSED','Take a breath. The fight waits.','RESUME');else hideMessage();}
$('pause-button').addEventListener('click',togglePause);$('audio-button').addEventListener('click',()=>{setMuted(!isMuted());$('audio-button').textContent=isMuted()?'SND OFF':'SND ON';});action.addEventListener('click',()=>{if(finished||!gameStarted)startFight();else{paused=false;hideMessage();}});
document.querySelectorAll<HTMLButtonElement>('#mobile-controls button').forEach(b=>{
 const actionName=b.dataset.action;
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);
  if(actionName==='jab'||actionName==='cross'||actionName==='hook'||actionName==='uppercut')beginPunch(player,actionName);
  if(actionName==='block')touchActions.add('block');
  if(actionName==='slip')startDodge(player);
  if(actionName==='body'){bodyTarget=!bodyTarget;setStatus(bodyTarget?'BODY TARGET':'HEAD TARGET');}
  if(actionName==='up'||actionName==='down'||actionName==='left'||actionName==='right')touchMove.add(actionName);
 });
 const release=()=>{touchActions.delete(actionName||'');touchMove.delete(actionName||'');};
 b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;showMessage('GRAPHICS PAUSED','The graphics context was interrupted. Reload the page to recover.','RELOAD');});
$('message-action').addEventListener('click',()=>{if(document.querySelector('#message-title')?.textContent==='GRAPHICS PAUSED')window.location.reload();});
window.addEventListener('resize',()=>{camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();renderer.setSize(window.innerWidth,window.innerHeight);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));});
let accumulator=0;const FIXED=1/60;let previous=performance.now();
renderer.setAnimationLoop((now: number)=>{const elapsed=Math.min((now-previous)/1000,.1);previous=now;if(!paused&&gameStarted){accumulator+=elapsed;let steps=0;while(accumulator>=FIXED&&steps<5){if(hitStop>0){hitStop=Math.max(0,hitStop-FIXED);}else update(FIXED);accumulator-=FIXED;steps++;}}else{updateRig(player);updateRig(enemy);}renderer.render(scene,camera);});
showMessage('FAME FIGHT','A new contender enters the ring. Learn the range. Own the center.','START FIGHT');updateRig(player);updateRig(enemy);updateHud();

const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateContact, PUNCHES, scoreRound } = require('../.test-build/combat.js');
const base = { kind:'jab', progress:.34, distance:1.2, lateral:.1, targetZone:'head', targetHeight:1.72, targetDucked:false, guarded:false, guardZone:'head', targetStamina:100, attackerStamina:100, counterWindow:false };
test('punch startup cannot register contact',()=>{const r=evaluateContact({...base,progress:.08});assert.equal(r.connected,false);assert.equal(r.reason,'startup');});
test('clean punch connects inside range and lane',()=>{const r=evaluateContact(base);assert.equal(r.connected,true);assert.equal(r.blocked,false);assert.ok(r.damage>0);});
test('punch outside reach misses and creates a counter opportunity',()=>{const r=evaluateContact({...base,distance:PUNCHES.jab.reach+.1});assert.equal(r.connected,false);assert.equal(r.reason,'range');assert.equal(r.counterOpportunity,true);});
test('lateral movement can take a target off the punch line',()=>{const r=evaluateContact({...base,lateral:1.1});assert.equal(r.connected,false);assert.equal(r.reason,'line');});
test('head slip evades head punches',()=>{const r=evaluateContact({...base,targetDucked:true});assert.equal(r.connected,false);assert.equal(r.reason,'evaded');});
test('correct guard reduces damage and drains guard stamina',()=>{const r=evaluateContact({...base,guarded:true,guardZone:'head'});assert.equal(r.blocked,true);assert.ok(r.damage<base.attackerStamina/10);assert.ok(r.staminaDamage>0);});
test('wrong guard level does not magically block',()=>{const r=evaluateContact({...base,guarded:true,guardZone:'body'});assert.equal(r.blocked,false);});
test('fatigue reduces punch damage without changing reach',()=>{const fresh=evaluateContact(base),tired=evaluateContact({...base,attackerStamina:0});assert.ok(tired.damage<fresh.damage);});
test('round scoring favors clean work over empty stamina',()=>{assert.equal(scoreRound({health:90,stamina:80,cleanHits:20,blocked:0},{health:90,stamina:100,cleanHits:2,blocked:0}),'player');});
test('decision score rewards damage dealt, not damage received',()=>{assert.equal(scoreRound({health:70,stamina:55,cleanHits:8,blocked:2},{health:40,stamina:45,cleanHits:5,blocked:1}),'player');});
test('punch active windows are ordered and recover before animation ends',()=>{for(const spec of Object.values(PUNCHES)){assert.ok(spec.startup>0);assert.ok(spec.activeEnd>spec.startup);assert.ok(spec.activeEnd<1);assert.ok(spec.reach>1);}});
test('a well-timed guard can create a counter opportunity',()=>{const r=evaluateContact({...base,guarded:true,guardZone:'head',counterWindow:true});assert.equal(r.blocked,true);assert.equal(r.counterOpportunity,true);});
test('jab, cross, hook and uppercut have different costs or timings',()=>{const values=Object.values(PUNCHES);assert.ok(new Set(values.map(x=>x.stamina)).size>1);assert.ok(new Set(values.map(x=>x.duration)).size>1);});
test('punch lane distance is measured against a finite segment',()=>{
 const { pointSegmentDistance2D } = require('../.test-build/combat.js');
 assert.equal(pointSegmentDistance2D(1,0.25,0,0,2,0),0.25);
 assert.ok(pointSegmentDistance2D(3,0,0,0,2,0)>0.9);
 assert.ok(pointSegmentDistance2D(-1,0,0,0,2,0)>0.9);
});

const boxing = require('../.test-build/boxing.js');
test('swept glove catches a fast pass through a target between frames',()=>{
 assert.equal(boxing.sweptCircleHit({x:0,z:0},{x:2,z:0},{x:1,z:.1},{x:1,z:.1},.2),true);
});
test('swept glove misses when its path stays outside target radius',()=>{
 assert.equal(boxing.sweptCircleHit({x:0,z:1},{x:2,z:1},{x:1,z:0},{x:1,z:0},.2),false);
});
test('swept contact accounts for target movement during the same step',()=>{
 assert.equal(boxing.sweptCircleHit({x:0,z:0},{x:2,z:0},{x:1,z:1},{x:1,z:-1},.15),true);
});
test('guard coverage requires correct level, facing and stamina',()=>{
 assert.equal(boxing.guardCovers(true,'head','head',1,50),true);
 assert.equal(boxing.guardCovers(true,'head','body',1,50),false);
 assert.equal(boxing.guardCovers(true,'head','head',-1,50),false);
 assert.equal(boxing.guardCovers(true,'head','head',1,0),false);
});
test('footwork normalizes diagonal input and respects speed cap',()=>{
 const v=boxing.stepFootwork({vx:0,vz:0},1,1,1/60,{x:0,z:0,acceleration:20,drag:2,maxSpeed:1.5});
 assert.ok(Math.hypot(v.vx,v.vz)<=1.500001);
});
test('footwork is stable across two half-steps versus one full step within tolerance',()=>{
 const opts={x:0,z:0,acceleration:8,drag:3,maxSpeed:4};
 const one=boxing.stepFootwork({vx:0,vz:0},1,0,1/30,opts);
 const half=boxing.stepFootwork(boxing.stepFootwork({vx:0,vz:0},1,0,1/60,opts),1,0,1/60,opts);
 assert.ok(Math.abs(one.vx-half.vx)<.02);
});
test('stamina recovery rewards rest more than active defense and punching',()=>{
 assert.ok(boxing.staminaRecoveryRate(false,false,false)>boxing.staminaRecoveryRate(true,false,false));
 assert.ok(boxing.staminaRecoveryRate(false,true,false)>boxing.staminaRecoveryRate(true,false,false));
});

test('counter bonus increases committed counter damage by twenty percent',()=>{
 assert.equal(boxing.applyCounterBonus(10,true),12);
 assert.equal(boxing.applyCounterBonus(10,false),10);
});

test('lateral slips are distinguished from forward or backward movement',()=>{
 assert.equal(boxing.isLateralSlip(true,0,2.65),true);
 assert.equal(boxing.isLateralSlip(true,2.65,0),false);
 assert.equal(boxing.isLateralSlip(false,0,2.65),false);
});
test('three opponent archetypes have materially different ranges and behavior',()=>{
 const pressure=boxing.opponentPlan('pressure',80,true,false,1);
 const counter=boxing.opponentPlan('counterpuncher',80,true,false,1);
 const outboxer=boxing.opponentPlan('outboxer',80,true,false,1);
 assert.ok(pressure.preferredDistance<counter.preferredDistance);
 assert.ok(outboxer.preferredDistance>counter.preferredDistance);
 assert.ok(pressure.advance>outboxer.advance);
 assert.equal(pressure.punchBias,'hook');
 assert.equal(outboxer.punchBias,'jab');
});
test('opponent pressure backs off when stamina is low',()=>{
 const fresh=boxing.opponentPlan('pressure',90,false,false,1);
 const tired=boxing.opponentPlan('pressure',15,false,false,1);
 assert.ok(tired.preferredDistance>fresh.preferredDistance);
});
test('heavy clean shots damage balance more than jabs',()=>{
 assert.ok(boxing.balanceDamageForPunch('uppercut',true)>boxing.balanceDamageForPunch('jab',true));
 assert.equal(boxing.balanceDamageForPunch('cross',false),0);
});
test('ring bounds clamp both axes and remove outward velocity',()=>{
 const p=boxing.constrainToRing(9,-9,3,-4,3.7,2.6);
 assert.equal(p.x,3.7);assert.equal(p.z,-2.6);assert.equal(p.vx,0);assert.equal(p.vz,0);
});
test('ring bounds preserve valid position and velocity',()=>{
 const p=boxing.constrainToRing(1,-1,.4,-.8,3.7,2.6);
 assert.deepEqual(p,{x:1,z:-1,vx:.4,vz:-.8});
});
test('counterpuncher protects the threatened target level',()=>{
 const plan=boxing.opponentPlan('counterpuncher',70,true,true,-1);
 assert.equal(plan.guardOnThreat,true);
 assert.equal(plan.punchBias,'hook');
});
test('head and body collision radii are intentionally different in the game resolver',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/main.ts'),'utf8');
 assert.match(source,/const hitRadius=attacker\.targetBody \? 0\.43 : 0\.31/);
});
test('the renderer and collision use the same punch reach specification',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/main.ts'),'utf8');
 assert.match(source,/punchKinematics\(p,spec\.startup,spec\.activeEnd,spec\.reach,leadOffset/);
 assert.match(source,/punchKinematics\(progress,spec\.startup,spec\.activeEnd,spec\.reach,leadOffset/);
 assert.match(source,/motion\.gloveReach/);
});
test('head-target line tolerance rejects a low body point',()=>{
 const r=evaluateContact({...base,targetHeight:1.18});
 assert.equal(r.connected,false);assert.equal(r.reason,'line');
});
test('a body-targeted punch uses the strike height of the selected punch',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/main.ts'),'utf8');
 assert.match(source,/targetZone==='head'\?\(slipped\?1\.28:1\.72\):spec\.height/);
});
test('shared punch kinematics start at the lead-hand offset and reach full extension',()=>{
 const { punchKinematics }=require('../.test-build/boxing.js');
 const start=punchKinematics(.2,.2,.55,1.78,.3,false);
 const end=punchKinematics(.55,.2,.55,1.78,.3,false);
 assert.equal(start.gloveReach,.3);
 assert.ok(Math.abs(end.gloveReach-1.78)<1e-10);
});
test('shared hook kinematics create a lateral arc at mid-extension',()=>{
 const { punchKinematics }=require('../.test-build/boxing.js');
 const middle=punchKinematics(.375,.2,.55,1.56,.3,true);
 assert.ok(Math.abs(middle.hookArc-.38)<1e-10);
});
test('shared punch kinematics keep straight punches on a straight lane',()=>{
 const { punchKinematics }=require('../.test-build/boxing.js');
 const middle=punchKinematics(.375,.2,.55,1.94,.38,false);
 assert.equal(middle.hookArc,0);
});
test('punch pose retracts after the active window instead of freezing at full extension',()=>{
 const { punchPoseDrive }=require('../.test-build/boxing.js');
 assert.ok(punchPoseDrive(.55,.2,.55)>.99);
 assert.ok(punchPoseDrive(.75,.2,.55)<punchPoseDrive(.6,.2,.55));
 assert.equal(punchPoseDrive(1,.2,.55),0);
});
test('balance loss enters a knockdown and preserves a one-count get-up state',()=>{
 const { applyBalanceDamage, advanceKnockdown }=require('../.test-build/boxing.js');
 const down=applyBalanceDamage({health:80,balance:5,knockdownT:0,knockdowns:0},7);
 assert.equal(down.knockdownT,4.8);assert.equal(down.knockdowns,1);assert.equal(down.balance,55);
 const stillDown=advanceKnockdown(down,4.7);
 assert.ok(stillDown.knockdownT>0);assert.equal(stillDown.balance,55);
 const standing=advanceKnockdown(stillDown,.2);
 assert.equal(standing.knockdownT,0);assert.equal(standing.balance,48);
});
test('a third knockdown produces a TKO state',()=>{
 const { applyBalanceDamage }=require('../.test-build/boxing.js');
 const down=applyBalanceDamage({health:43,balance:1,knockdownT:0,knockdowns:2},19);
 assert.equal(down.knockdowns,3);assert.equal(down.health,0);assert.equal(down.knockdownT,4.8);
});
test('balance cannot be damaged again while a fighter is already down',()=>{
 const { applyBalanceDamage }=require('../.test-build/boxing.js');
 const down={health:50,balance:55,knockdownT:2,knockdowns:1};
 assert.deepEqual(applyBalanceDamage(down,19),down);
});
test('body-target strike height is evaluated at the actual body plane',()=>{
 const r=evaluateContact({...base,targetZone:'body',targetHeight:1.18,strikeHeight:1.18});
 assert.equal(r.connected,true);
 const miss=evaluateContact({...base,targetZone:'body',targetHeight:1.18,strikeHeight:1.65});
 assert.equal(miss.connected,false);assert.equal(miss.reason,'line');
});

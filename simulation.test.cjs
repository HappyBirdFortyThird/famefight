const test = require('node:test');
const assert = require('node:assert/strict');
const boxing = require('../.test-build/boxing.js');
const { PUNCHES } = require('../.test-build/combat.js');

function random(seed) {
  let state = seed >>> 0;
  return () => { state = (1664525 * state + 1013904223) >>> 0; return state / 0x100000000; };
}

test('three-minute footwork stress test stays finite and inside the ring for every AI style', () => {
  for (const style of ['pressure', 'counterpuncher', 'outboxer']) {
    const rand = random(style.length * 92821);
    let x = 0, z = 0, vx = 0, vz = 0, stamina = 100;
    for (let frame = 0; frame < 180 * 60; frame++) {
      const threat = rand() > .83;
      const plan = boxing.opponentPlan(style, stamina, threat, rand() > .5, rand() > .5 ? 1 : -1);
      const inputX = (rand() * 2 - 1) * plan.advance;
      const inputZ = (rand() * 2 - 1) * (Math.abs(plan.lateral) + .5);
      const next = boxing.stepFootwork({ vx, vz }, inputX, inputZ, 1 / 60,
        { x, z, acceleration: 9.2, drag: 3.8, maxSpeed: 2.25 });
      vx = next.vx; vz = next.vz; x += vx / 60; z += vz / 60;
      const bounded = boxing.constrainToRing(x, z, vx, vz);
      ({ x, z, vx, vz } = bounded);
      stamina = Math.max(0, Math.min(100, stamina + (threat ? -0.08 : 0.05)));
      assert.ok(Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(vx) && Number.isFinite(vz));
      assert.ok(Math.abs(x) <= 3.72 && Math.abs(z) <= 2.67);
      assert.ok(Math.hypot(vx, vz) <= 2.250001);
      assert.ok(plan.attackThreshold > 0 && plan.preferredDistance > 0);
    }
  }
});

test('punch specs remain playable across the full attack/recovery cycle', () => {
  for (const [kind, spec] of Object.entries(PUNCHES)) {
    assert.ok(spec.stamina > 0 && spec.stamina < 30, `${kind} stamina`);
    assert.ok(spec.duration > .3 && spec.duration < .9, `${kind} duration`);
    assert.ok(spec.startup < spec.activeEnd && spec.activeEnd < 1, `${kind} active window`);
    assert.ok(spec.reach > 1.2 && spec.reach < 2.1, `${kind} reach`);
    assert.ok(spec.damage > 0 && spec.damage < 20, `${kind} damage`);
  }
});

test('opponent style decisions never ask for an attack from an impossible range', () => {
  for (const style of ['pressure', 'counterpuncher', 'outboxer']) {
    for (const stamina of [0, 10, 35, 70, 100]) {
      const plan = boxing.opponentPlan(style, stamina, true, false, 1);
      assert.ok(plan.attackThreshold >= 1.7 && plan.attackThreshold <= 2.1);
      assert.ok(plan.preferredDistance >= 1.1 && plan.preferredDistance <= 2.1);
      assert.ok(['jab', 'cross', 'hook', 'uppercut'].includes(plan.punchBias));
    }
  }
});

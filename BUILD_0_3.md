# Build 0.3 — combat rules and control refinement

## Purpose

The 0.2 prototype had a basic attack loop, but most combat outcomes were decided by a broad distance check and one active interval. That is too opaque for a boxing game: the player needs to understand why a punch missed, why a guard worked, and how fatigue changes offense. This pass separates the rules from rendering and makes the first combat decisions testable.

## Implemented changes

### 1. Renderer-independent combat definitions

`src/combat.ts` defines jab, cross, hook and uppercut data: stamina cost, total duration, startup, active end, reach, lateral tolerance, damage, guard damage, counter risk and nominal height. `evaluateContact` is a pure function: it receives a contact situation and returns a structured result without changing the Three.js scene.

The current evaluation sequence is:

1. Reject startup and recovery frames.
2. Check reach.
3. Check nominal target-height tolerance and distance to a finite punch segment (with a capsule-like lane tolerance).
4. Allow a head slip to evade a head attack.
5. Apply fatigue scaling.
6. Match high/body guard to the selected target zone.
7. Return clean or blocked damage and a counter-opportunity flag.

This is an intermediate rules model, not a final physical collision system. The next combat pass should replace the approximate lane check with swept glove volumes against head and torso hurt volumes, while keeping this pure rules layer responsible for legality and damage.

### 2. Better attack and movement presentation

- Punch pose now extends and retracts instead of remaining fully extended late in its animation.
- Idle fighters no longer swing their legs as if walking in place.
- Body guard has a separate toggle (`N`); target selection remains `B`.
- Feint cancellation is limited to the actual startup window for the selected punch.
- Gamepad face buttons are edge-triggered so holding a button does not repeatedly queue attacks.
- Added synthesized punch/impact audio through Web Audio, plus a mute toggle; no external audio files are required.
- Added torso/head hit response and focus-loss input cleanup; the bout pauses when the browser tab becomes inactive.
- Touch input includes directional movement, and touch guard is held/released correctly.
- The opponent uses a steadier tactical decision cadence rather than rolling a fresh random choice each tiny interval.

### 3. Decision scoring

At the bell, the decision function compares damage dealt, clean hits, blocked work and remaining stamina. The direction was explicitly corrected: a fighter is rewarded for reducing the opponent's health, not for losing their own health. Knockouts still end the fight immediately.

## Verification

Run `npm run test:rules`. The 14 tests cover startup, clean contact, reach, lateral misses, head evasion, correct guard, wrong guard, fatigue scaling, score direction, punch-spec invariants, and finite-segment geometry.

The test command passed in the development environment. A full Vite build could not be completed here because npm dependency installation timed out; therefore the Three.js application and Tauri executable are not claimed as freshly compiled or runtime-verified in this pass.

## Known limitations / next pass

- Current fighters are primitive procedural rigs. Replace with licensed or original GLB characters and authored boxing clips.
- The combat check uses fighter root distance and lateral separation, not actual moving glove trajectories. Implement swept segment/capsule hit tests and debug visualization.
- Head/body guard is a simple binary level choice. Add directional guard coverage, parry timing and stamina break behavior.
- Slip currently has a short movement burst; it needs authored head displacement, angle change, and explicit counter windows.
- AI is still one archetype and can read a small amount of player state too directly. Add reaction delay, perception and style profiles.
- Scoring is a prototype heuristic, not a three-judge round-by-round scoring model.
- Add deterministic replay seeds and regression scenarios before balance tuning.

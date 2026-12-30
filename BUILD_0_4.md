# Build 0.4 — movement and contact engineering pass

## Scope

This pass moves two important parts of the prototype out of ad-hoc scene logic and into renderer-independent, testable code. It is still a 2.5D boxing prototype: fighters move on the ring plane and target head/body lanes are represented by separate vertical gates. It is not full 3D skeletal collision or motion-capture boxing.

## Implemented

### Continuous glove-path contact

`src/boxing.ts` adds `sweptCircleHit`. Rather than testing only a single point at the end of a frame, the function considers the glove's previous and current positions relative to the target's previous and current positions. This catches a fast crossing that could otherwise pass between fixed simulation samples. The result is a 2D swept-circle test on the ring plane; the existing head/body height gate and punch-specific active window remain separate checks.

The game now derives a punch glove path from the move's active progress, reach and hook arc. Contact is only evaluated during the active window. A punch still registers at most once. The target's motion is included in the relative sweep, so a lateral slip can take the target away from the incoming path rather than relying on a blanket invulnerability flag.

### Footwork dynamics

`stepFootwork` centralizes acceleration, normalized diagonal input, exponential drag and a hard speed cap. Movement has slightly more deliberate acceleration and deceleration, reduced speed while punching/guarding, and firmer boundary response near the ropes. The fixed 60 Hz simulation remains authoritative.

### Defensive logic and counters

`guardCovers` requires a matching head/body guard, adequate facing and remaining stamina. A successful well-timed block creates a 0.72-second counter opportunity. The next punch started inside that window receives a 20% damage bonus, and the opportunity is consumed when the punch starts. This makes defense an offensive decision instead of merely reducing damage.

Slip evasion now relies on the moving-target collision path, rather than treating any active dodge as automatic head invulnerability. The head has a small procedural dip during a slip. High and body guard poses are raised closer to the face/ribs.

### Stamina economy

Recovery is differentiated: resting recovers fastest, active movement recovers less, punching recovery is slower, and holding guard is slowest. This is a small tuning foundation, not a final physiological model.

### Camera

Framing now considers full fighter separation rather than only X-axis distance. The camera smoothly adjusts distance and field of view as fighters spread out. This is still one broadcast-style dynamic camera, not a multi-camera cinematic director.

## Tests

The deterministic rules suite now has 22 tests, including:

- swept collision catches a fast glove crossing between frames;
- swept collision misses a path outside the hit radius;
- moving-target relative collision;
- correct guard level, facing and stamina;
- normalized diagonal footwork and speed caps;
- near-equivalent movement under two half-steps versus one full step;
- stamina recovery ordering and the counter damage multiplier.

Run `npm run test:rules` after installing project dependencies. In this work session, the pure TypeScript modules were compiled with the system TypeScript compiler and all 22 Node tests passed.

## Known limitations and next work

- The collision test is swept in the 2D ring plane, with a separate head/body height gate. It is not yet a 3D capsule/sphere sweep against rigged anatomy.
- The glove path is a procedural attack trajectory, not sampled from the rendered glove bone. The next major engineering step is to drive contact from actual animated glove transforms and rigged target volumes.
- The fighters remain procedural low-poly meshes. No mocap or authored skeletal animation is included.
- Counter timing and damage bonus need playtesting; deterministic unit tests prove the rule primitives, not that the combat is balanced or fun.
- Full Vite build and browser runtime could not be verified in this environment because `npm install` timed out. The source archive is not a compiled Windows executable.

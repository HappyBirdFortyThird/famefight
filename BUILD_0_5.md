# Fame Fight 0.5.0 — movement, collision and knockdown pass

## Main changes

- Reconciled the procedural glove pose with the collision trajectory. Both now use the same punch-specific reach, startup/active phase, lead-hand offset and hook arc.
- Swept 2D glove circles against separate head/body radii (0.31 m / 0.43 m) while retaining a vertical target-height gate. This prevents a fast glove crossing between fixed simulation frames from being missed.
- Tightened the vertical line tolerance and made body-targeted punches use the selected punch's body strike height. A lateral slip is distinguished from a forward/backward burst and can evade a head target.
- Added balance damage, a knockdown/get-up state, visible count messaging and a three-knockdown TKO rule. Balance recovers slowly while standing.
- Added pressure, counterpuncher and out-boxer AI plans, selectable with T or the STYLE button.
- Improved gait phase and foot lift, reset transient controls on fight restart, prevented pre-fight punch input, and fixed camera-shake accumulation by removing the previous shake before applying the next one.
- Added a balance HUD meter and a WebGL context-loss pause/reload path.

## Test coverage

The renderer-independent test suite contains 49 checks covering combat rules, swept moving-target collision, defensive coverage, ring constraints, opponent archetypes, and a deterministic three-minute movement stress run for each archetype. Project-level smoke tests verify the runtime HUD IDs, style selection, browser entry point, responsive controls, Tauri/frontend version agreement and fixed-step/context-loss wiring.

## Known limitations

- Collision is swept in the ring's 2D plane with a separate height gate; it is not a full 3D capsule-vs-mesh hitbox system.
- Fighters remain procedural low-poly models. Their arm and leg segments are not a production skeletal rig, and no motion-capture clips are included.
- Foot placement is procedural gait motion, not inverse-kinematics foot locking. The new punch pose and hit path share reach/offset values, but the full arm skeleton still needs an authored rig and bone-driven hit volumes.
- Knockdown is a timed gameplay state and visual lean, not a physically simulated ragdoll or referee animation.
- No compiled Windows installer is included.

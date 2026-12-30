# Fame Fight — staged implementation roadmap

The order is deliberate: a boxing game can have expensive models and still feel bad. Each stage has a gate; do not pile on content until the previous gate passes.

## Stage 0 — playable vertical slice (implemented; full app build still needs dependency install)

**Built:** ring, two placeholder fighters, dynamic camera, movement, four punches, guard, slip, stamina/health, simple opponent, HUD, browser project and Tauri wrapper.

**Verification:** pure combat-rule tests pass. The full Vite application has not been freshly built in this environment because dependency installation timed out; do not treat the build gate as passed yet.

## Stage 1 — make movement feel like boxing (partially implemented)

- Separate fighter simulation from rendering and raw input.
- Acceleration/deceleration, normalized diagonal movement, forward/back steps, lateral movement and speed/ring limits are implemented. Stance-aware pivots, turn-in-place and range-aware movement remain.
- Add foot plant/foot-slide diagnostics and a replayable movement test scene.
- Replace the simple camera with a camera director: framing bounds, dynamic zoom, opponent visibility, ring-edge awareness, configurable smoothing.

**Acceptance:** 60 FPS simulation remains stable under render-rate variation; no foot skating during standard steps; camera never loses either fighter during ordinary movement; player can circle, cut off the ring and reset distance without fighting the camera.

## Stage 2 — real boxing combat loop (partially implemented in 0.3–0.5)

**Implemented:** punch-specific startup/active windows, buffered inputs, stamina costs, guard level matching, head-slip evasion, fatigue scaling, single-contact-per-punch rule and pure rule tests.

**Still required:** full 3D skeletal glove collision, glancing contact, parry timing, robust cancel state machine and complete cross-product tests.

- Explicit state machine and action data definitions for each punch/defense.
- Buffered inputs, legal cancel windows, stamina costs and recovery windows.
- 2D swept glove circles against distinct head/body target radii, separate vertical target-height gate, no double-hit per punch, guard zones and lateral slip evasion are implemented. Full 3D skeletal hit volumes remain.
- Clean-hit, blocked-hit, glancing-hit and miss outcomes; counter window and vulnerability.

**Acceptance:** automated tests cover every punch against every defensive state; no hit registers outside validated reach/angle/height; no visual glove contact without matching combat result; input buffer behaves consistently at 30/60/120/144 Hz.

### 0.4–0.5 implementation update

- Shared punch kinematics now drive both the rendered glove pose and swept collision path (reach, lead-hand offset and hook arc).
- Head/body target radii, tighter vertical line checks, lateral-slip classification and a smooth punch retraction curve are implemented.
- Balance damage, timed knockdown/get-up state, count feedback and three-knockdown TKO are implemented.
- Pressure, counterpuncher and out-boxer opponent policies are selectable and covered by deterministic tests.
- Remaining Stage 2 work: replace procedural point paths with animated 3D glove bones and anatomical capsules; add glancing contact/parries and test all attack/defense combinations in a real browser build.

## Stage 3 — animation and impact quality

- Commission or create licensed, high-quality boxer models and motion clips (idle, guard, step, pivot, jab, cross, hook, uppercut, slip, roll, block, hit reactions, knockdown/get-up).
- Build a layered animation graph: locomotion base + punch/defense overlay + procedural torso/shoulder/head + foot IK.
- Add impact reaction profiles, hit stop, audio transients and controlled camera impulse.
- Evaluate motion capture vs hand-authored keyframes; clean transitions and root-motion extraction.

**Acceptance:** no obvious limb pops or foot sliding in standard combinations; punch anticipation/contact/recovery read clearly at full speed and slow motion; visual contact and audio timing align.

## Stage 4 — intelligent opponents and game modes (partially implemented)

- Pressure fighter, counterpuncher and out-boxer policies are implemented; a balanced archetype, deeper perception and tactical adaptation remain.
- Perception and decision budgets; punish repeated habits without cheating or reading hidden input.
- Basic scoring and a three-knockdown TKO/get-up state are implemented; three-round bouts, referee/count animation, difficulty tuning and training drills remain.
- Replays and telemetry for hit accuracy, distance, stamina use, defense success and frame pacing.

**Acceptance:** AI styles are distinguishable; each has exploitable weaknesses; all round/knockdown states recover correctly; balance tests run from seeded scenarios.

## Stage 5 — production presentation and assets

- Final ring/arena lighting, crowd tiers, licensed announcer/crowd/audio, menus, accessibility, controller remapping and save data.
- Fictional roster by default. Real celebrity likenesses, names, voices, logos or recognizable costumes require appropriate rights before commercial release; do not build a sellable product around unlicensed likenesses.
- Optional stylized Fame Fight presentation layer remains separate from the combat engine.

**Acceptance:** coherent visual identity; no placeholder assets in release path; audio/visual settings and accessibility options work; no copyrighted third-party game assets bundled.

## Stage 6 — browser + Windows hardening

- Browser matrix: Chrome, Edge and Firefox current stable; Windows desktop Tauri/WebView2.
- Performance profiling at 1080p, 1440p and 4K; optional 8K stress test on suitable hardware.
- Memory/leak checks, asset loading failures, suspend/resume, resize, focus loss, gamepad disconnect and input cleanup.
- Windows installer, signing plan, crash logs and versioned release pipeline.

**Acceptance:** repeatable install/build; no blocker bugs across test matrix; 60 FPS target on agreed baseline hardware; desktop and browser gameplay parity.

## Required regression tests (continuous)

1. Attack cannot hit twice from one punch.
2. Block reduces the correct attack only while guard is active and stamina remains.
3. Slip evades only when the hurt volume leaves the punch path; no blanket invulnerability.
4. Fighters cannot pass through one another or leave the ring.
5. Stamina never becomes negative and regenerates according to state.
6. Round timer and result state remain correct when tab focus is lost or the window is resized.
7. Simulation step is fixed; render frame rate does not change punch damage or active windows.
8. Gamepad unplug/replug and keyboard focus changes cannot leave guard permanently held.

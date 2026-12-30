# Changelog

## 0.5.0 — shared punch kinematics, balance and opponent archetypes

- Made the rendered glove pose and swept collision path share one `punchKinematics` function, including reach, lead-hand offset and hook arc.
- Added a dedicated pose-drive curve that retracts the glove after the active window rather than holding it extended through recovery.
- Added separate head/body target radii and tightened the vertical target-height tolerance.
- Added balance damage, a timed knockdown/get-up state, count feedback and three-knockdown TKO behavior.
- Added selectable pressure, counterpuncher and out-boxer opponent policies.
- Added a balance HUD meter, better procedural gait/foot lift, fight-restart input reset and camera-shake de-accumulation.
- Added project smoke tests and a deterministic three-minute movement stress test for all three AI styles.
- Verification: `npm run test:all` passes 49/49. A real Vite/Three.js build and hands-on browser test remain blocked because npm registry DNS is unavailable in this environment.


## 0.4.0 — footwork, swept contact and counterplay

- Added renderer-independent 2D swept-circle collision for moving glove paths against moving targets, preventing fast contacts from tunneling between fixed simulation samples.
- Derived punch paths from move progress, reach and hook arc; retained active windows and one-contact-per-punch behavior.
- Replaced ad-hoc velocity integration with tested acceleration, diagonal normalization, exponential drag and speed-cap footwork primitives.
- Added rope-boundary velocity response and refined movement/punch/guard speed limits.
- Added directional, stamina-aware guard coverage and a 0.72-second counter window after a successful block; the next committed punch gains a 20% counter bonus.
- Removed blanket head-slip invulnerability; evasion now depends on the moving-target path, with a small procedural head dip.
- Differentiated stamina recovery for rest, movement, punching and guarding.
- Improved idle guard hand placement and camera framing/FOV based on full fighter separation.
- Added 7 tests; pure rules suite passed 22/22 at this build.
- Documented explicit 2.5D collision limitations and next rig-driven collision milestone.


## 0.3.0 — combat rules and control pass

- Extracted punch definitions and contact evaluation into `src/combat.ts`, a renderer-independent rules module.
- Added finite punch-segment distance checks instead of relying only on raw lateral separation.
- Added per-punch startup/active windows, distinct reach and lane tolerance, fatigue-scaled damage, head/body guard matching and counter-opportunity results.
- Corrected the decision-score direction so damage dealt and clean work are rewarded rather than damage received.
- Improved punch animation extension/retraction timing and removed idle leg cycling when stationary.
- Added body-guard toggle, gamepad face-button edge detection, mobile directional controls and mobile body-target toggle.
- Reworked opponent decisions to use a steadier tactical cadence rather than fresh random decisions every fraction of a second.
- Added nine-plus deterministic combat-rule tests; `npm run test:rules` passes in this environment.
- Added lightweight synthesized punch/impact audio and mute control, without external sound assets.
- Added visible torso/head impact response and clears held input on focus loss; pauses when the browser tab becomes inactive.
- Updated desktop package version and development documentation.

## 0.2.0 — combat feel pass

- Directional evade input, head/body target toggle, early feint, short attack queue, combo reward and impact pause.
- Improved opponent lateral movement and less frequent guard decision changes.
- Updated touch actions and camera tracking.

## 0.1.0 — first playable slice

- Initial Three.js ring, procedural fighters, movement, basic punches, guard, evade, opponent and HUD.

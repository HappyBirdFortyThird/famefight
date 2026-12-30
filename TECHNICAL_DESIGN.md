# Fame Fight — technical design

## Product decision

Build one shared game core for **browser and Windows desktop**. Browser is the fastest route to a playable, testable build and frictionless sharing. Tauri 2 wraps the same production frontend in a Windows desktop app; it does not fork the combat code. The target is a premium-feeling boxing game, not a claim that a web renderer magically equals a large-budget Unreal production.

**Chosen feel:** hybrid simulation/arcade. Preserve boxing logic—range, stance, weight transfer, guard, stamina, body/head targets, counters and recovery—while keeping inputs immediate, buffered and legible. **Chosen camera:** dynamic three-quarter angle, tracking both fighters, opening up when they separate and tightening slightly for exchanges without hiding foot placement.

## Research translated into design rules

- *Fight Night Round 4*: treat impact as a whole-body event. A clean hit must visibly move the head, shoulders, torso and feet, not just subtract a health number. Its physics/physicality is a reference for impact response, not a reason to make every body part fully simulated from day one. Review: [GameRevolution](https://www.gamerevolution.com/review/42719-fight-night-round-4-review).
- *Fight Night Champion*: preserve the directness of its boxing controls, counters, combination flow and defensive choices. The player should think about what opening they are creating, not fight the input system. Review: [GamesRadar](https://www.gamesradar.com/fight-night-champion-review/).
- *Undisputed*: borrow the attention to stance, pivots, reach, stamina and target selection, while treating animation/collision alignment as a known risk to test rather than assuming visual realism automatically feels good. [GamingBolt review](https://gamingbolt.com/undisputed-review).
- *Sifu / Absolver*: study readable anticipation, clean transitions, defensive timing and choreography that remains understandable at speed. Sloclap's design discussion is useful because it connects animation and combat readability: [Unreal Engine interview](https://www.unrealengine.com/en-US/developer-interviews/sloclap-on-the-art-of-combat-in-sifu).

This is a focused reference set, not a claim to have exhaustively studied every fighting game ever made. The next research pass should compare frame-by-frame captures and controller feel across Punch-Out!!, Tekken, Virtua Fighter, UFC, Thrill of the Fight and additional boxing titles.

## Runtime architecture

### Shared stack

- **TypeScript** for gameplay, input, UI and testable combat rules.
- **Three.js / WebGL 2** for rendering. Use GLTF/GLB for final character, glove, ring and arena assets; keep asset loading behind a small asset interface.
- **Vite** for browser development and optimized production output.
- **Tauri 2** for a native Windows application using the same built frontend. Tauri uses the system WebView; validate WebGL2 support and GPU-driver behavior on target Windows machines.
- **Rapier 3D (planned, not yet integrated)** for selected physical interactions and controlled knockdown/ragdoll work. Do not delegate boxing rules to a general-purpose physics engine.

Three.js documents WebGLRenderer and recommends its renderer animation loop; see [renderer docs](https://threejs.org/docs/pages/WebGLRenderer) and [scene loop guide](https://threejs.org/manual/pages/creating-a-scene). Rapier's integration documentation recommends a fixed timestep and notes its default 1/60-second step; [integration parameters](https://rapier.rs/docs/user_guides/javascript/integration_parameters). Tauri's [Windows prerequisites](https://v2.tauri.app/start/prerequisites/) and [Windows installer guide](https://v2.tauri.app/distribute/windows-installer/) define the desktop build requirements.

### System boundaries

1. **Input layer:** keyboard, gamepad and touch map to semantic actions (`move`, `guard`, `slip`, `punch(kind, target)`). Rebindable; no gameplay code reads raw keycodes.
2. **Fighter controller:** stance, footwork, facing, acceleration, pivots, balance, stamina, stun and recovery. Movement is intentionally authored/kinematic first; use physics for the effects that benefit from it.
3. **Combat state machine:** neutral, startup, active, recovery, guard, slip, hit-stun, knockdown and get-up. Every action has explicit cancel rules, costs, active windows and recovery windows.
4. **Hit validation:** swept fist/glove volumes from previous to current pose, target hurt volumes, reach, angle, height, guard state and dodge state. Resolve exactly once per attack. Visual glove contact and gameplay hit confirmation must agree.
5. **Animation:** authored animation clips plus procedural layers for foot placement, torso lean, shoulder rotation, head movement, breathing, guard and impact. Do not use one generic interpolation for every punch.
6. **Presentation:** camera director, hit pause, restrained shake, sound, crowd and UI. Presentation must never alter the underlying combat result.
7. **AI:** opponent archetypes use the same combat legality rules as the player; choose actions from range, stamina, recovery, habits and openings. No impossible reaction to inputs the AI could not reasonably perceive.
8. **Platform shell:** browser build and Tauri desktop wrapper share gameplay modules and assets. Platform-specific code is isolated behind adapters.

## Core design standards

### Movement and camera

- A boxer has a stance, lead foot, reach envelope and turning rate; lateral movement and pivots matter as much as forward/back movement.
- Acceleration and deceleration are tunable curves, not instant velocity changes. Foot plants must resist visible skating.
- Camera tracks the pair's midpoint and separation, with bounded zoom and smoothing. Keep both heads and feet visible; prioritize readability over cinematic shake.
- Provide camera presets and sensitivity settings after the baseline has been validated.

### Punches and defense

Each punch has: anticipation, acceleration, active contact window, follow-through and recovery. Distinguish jab, straight/cross, hook and uppercut in trajectory, speed, reach, stamina cost, risk and counter vulnerability. Add body/head target selection after core trajectories are reliable.

Defense is not one invulnerable button: high guard reduces damage but taxes stamina; slip/roll moves the head off line; pullback and pivot change range/angle; counters reward a correctly timed defensive action. Add feints and combination buffering only after single actions are reliable.

### Hybrid damage model

Damage should depend on punch type, clean contact, target, guard, fatigue, momentum and accumulated damage. Impact response should be authored and bounded: head snap, torso rotation, weight shift, foot recovery and temporary stun. A physics-driven knockdown can be layered in later, but must be recoverable and deterministic enough to test.

### Performance targets

- 60 FPS baseline on a midrange integrated-GPU laptop at 1080p; 120 FPS option on capable hardware.
- Dynamic resolution/quality scaling before sacrificing input latency.
- Cap device pixel ratio by default; expose quality settings. 4K is a high-end target, not a universal minimum. 8K is an optional output experiment, not a gameplay requirement; character detail, animation, lighting and stable frame pacing matter more.
- Avoid per-frame allocations in hot paths; pool impact effects; keep crowd/arena detail scalable.

## Current prototype boundary

The 0.1 build is intentionally a movement/combat-feel sandbox. It uses primitive articulated fighters, simple AI, approximate range checks and basic hit response. It proves that the browser/desktop shared frontend launches and that the key gameplay loop exists. It does not yet prove final animation quality, physical collision fidelity, production balance or shipping performance.

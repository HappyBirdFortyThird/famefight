# FAME FIGHT — development project

**Build:** 0.5.0 · **Targets:** browser + Windows desktop via Tauri 2 · **Combat:** hybrid simulation/arcade · **Camera:** dynamic three-quarter.

Fame Fight is an evolving 3D boxing prototype. The browser and Windows desktop targets share one TypeScript/Three.js frontend. This is a development build, not a finished commercial boxing game, and this ZIP is not a compiled Windows installer.

## What is implemented

- 3D boxing ring, procedural low-poly fighters, arena lighting and dynamic camera tracking.
- Keyboard movement and four punches: jab, cross, hook and uppercut.
- High/body guard, head/body target selection, directional slip, early feint and buffered follow-up punches.
- Punch-specific startup/active timing, fatigue-scaled damage, guard stamina cost, hit reactions, combo tracking and hit-stop.
- A swept 2D glove path against moving target circles, with different head/body radii and a separate vertical target-height gate. The visual glove pose and collision use the same punch reach/offset kinematics.
- Balance meter, timed knockdown/get-up state, count messaging and three-knockdown TKO rule.
- Three opponent styles: pressure fighter, counterpuncher and out-boxer. Press `T` or the STYLE button to cycle them.
- Acceleration-based footwork, normalized diagonal input, exponential drag, speed caps and ring-boundary response.
- Fixed 60 Hz gameplay update, responsive HUD and touch movement/action controls.
- Procedural Web Audio punch/impact sounds with a mute toggle (`M`).
- Vite browser project and Tauri 2 Windows packaging configuration.

## Run in a browser (Windows beginner steps)

1. Install Node.js LTS from <https://nodejs.org/>.
2. Extract this ZIP into a normal folder, such as `Desktop\\fame-fight`.
3. Open the folder in File Explorer. Click the address bar, type `cmd`, and press Enter.
4. In the terminal, run `npm install` and wait for it to finish.
5. Run `npm run dev`.
6. Open the local address printed in the terminal (normally `http://127.0.0.1:1420`). Keep the terminal open while playing. Press `Ctrl+C` to stop.

## Controls

| Action | Keyboard |
|---|---|
| Move | W A S D |
| Jab | J |
| Cross | K |
| Hook | L |
| Uppercut | I |
| High guard | Hold Shift |
| Body guard | N (toggle) |
| Slip / evade | Space; combine with WASD for direction |
| Head / body target | B (toggle) |
| Feint | F during punch startup |
| Opponent style | T (cycle) |
| Sound mute | M |
| Pause | Esc |

A connected gamepad's left stick controls movement and face buttons 1–4 trigger jab, cross, hook and uppercut. Touch devices have on-screen movement and action controls. Physical gamepad and touch-device sessions have not yet been completed as part of this build's verification.

## Run tests

With Node.js and the project dependencies installed, run:

```bash
npm run test:all
```

The current suite has 49 automated tests. It covers punch timing/contact, swept moving-target collision, guard matching, fatigue, counters, footwork, ring bounds, balance damage, opponent archetypes, shared glove kinematics, page/HUD wiring and a deterministic three-minute movement stress run for each AI style.

## Build the Windows desktop app

The desktop wrapper is configured but must be built on a Windows machine with the native prerequisites installed.

1. Install Node.js LTS and Rust: <https://www.rust-lang.org/tools/install>.
2. Install Microsoft's **Desktop development with C++** workload in Visual Studio Build Tools. Tauri also needs WebView2, normally present on current Windows 10/11 installations.
3. In the project folder, run `npm install`.
4. Run `npm run desktop:dev` to open the desktop development window.
5. Run `npm run desktop:build` to create installers.
6. Installer output is under `src-tauri/target/release/bundle/`.

## Project layout

- `src/main.ts` — Three.js scene, fighter presentation, controls, game loop, opponent and HUD.
- `src/combat.ts` — renderer-independent punch data, contact and round-scoring rules.
- `src/boxing.ts` — swept collision, shared punch kinematics, footwork, guard, balance and opponent-style primitives.
- `src/audio.ts` — synthesized punch and impact audio.
- `tests/` — Node test suite, including deterministic simulation and project smoke tests.
- `src/style.css` and `index.html` — HUD and browser interface.
- `src-tauri/` — Windows desktop wrapper configuration.
- `docs/TECHNICAL_DESIGN.md` — architecture and design principles.
- `docs/ROADMAP.md` — staged production roadmap.
- `docs/BUILD_0_5.md` and `docs/TEST_REPORT_0_5.md` — current implementation and verification notes.

## Honest limitations

Fighters are low-poly procedural placeholders, not final rigged human characters. Contact uses swept circles in the ring's 2D plane with a separate height gate; it is not full 3D collision against actual skeletal glove and anatomical hit volumes. Foot placement is procedural rather than inverse-kinematics locked. Knockdown is a timed gameplay state and visual lean, not a physical ragdoll or referee animation. There is no motion-capture package, career mode, online multiplayer, licensed celebrity likeness, or finished sound package. The real Vite/Three.js browser build and Windows installer have not been verified in this environment because npm dependencies could not be installed. See `docs/TEST_REPORT_0_5.md` for exact verification boundaries.

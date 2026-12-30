# Next engine pass — required before content production

The current 0.2 prototype is a feel experiment. The next pass should be a structural rewrite of the combat core rather than adding more special moves to the current single file.

## Combat simulation model

1. **Fixed-step world:** retain a 60 Hz simulation with bounded catch-up; render interpolation must be separated from simulation state.
2. **Input command buffer:** timestamped commands with a configurable buffer window, consumed by legal state transitions. Do not directly start attacks from DOM handlers.
3. **Explicit states:** locomotion, guard, slip, punch startup, active, recovery, stun, knockdown and get-up. State transitions own stamina and cancel rules.
4. **Attack definitions:** each punch owns startup/active/recovery timing, reach, target level, stamina cost, damage, tracking limit and hit-volume trajectory.
5. **Swept contact:** sweep glove volumes between previous and current positions during active frames. Resolve one hit per attack against torso/head regions, not one arbitrary distance check.
6. **Defense resolution:** order contact, evade, guard, parry/counter and damage consistently. A slip should evade only if the attack path actually misses the target volume.
7. **Movement:** local-space forward/back/side movement, acceleration curves, footstep/plant events, pivot states and ring-boundary constraints. Avoid instantaneous positional corrections except collision recovery.
8. **AI:** perception and decision cadence separate from execution. Opponent archetypes should have readable tendencies, reaction delays, stamina budgets and punishable habits.

## Camera requirements

- Frame both fighters and preserve head/foot visibility during ordinary exchanges.
- Widen smoothly when separation increases; do not zoom so far out that punches become unreadable.
- Bias toward the active exchange without rotating through disorienting angles.
- Add short, damped impact response; never let camera shake obscure defensive reads.
- Keep a stable horizon and avoid camera movement driven by individual animation jitter.

## Performance targets

- Baseline: stable 60 fps on a representative integrated-GPU laptop at 1080p with medium settings.
- High tier: 120 fps where hardware allows, with adjustable shadows and effects.
- 4K: optional high-quality mode with dynamic resolution and shadow budgets.
- 8K: stress/experimental output only; never a release requirement or a proxy for visual fidelity.
- Profile CPU simulation and GPU rendering separately. Keep the crowd, lights, shadows and post-processing scalable.

## Test matrix

- Keyboard, gamepad, touch and focus-loss behavior.
- 30/60/120/144 Hz displays and tab-background/resume.
- Opponent and player pinned against each rope/corner.
- Simultaneous punch, guard, evade and stun transitions.
- Repeated button presses and buffered combos; no stuck states.
- Stamina at zero, health at zero, timeout, pause and restart.
- 10-minute soak test with no runaway timers, memory growth or simulation instability.

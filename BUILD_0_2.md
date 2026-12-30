# Fame Fight 0.2 — combat feel pass

## New work in this pass

- **Directional slip:** Space now uses the current WASD direction. A neutral Space input defaults to a backward/away evade. This makes defense a deliberate movement choice rather than a random lateral teleport.
- **Head/body target selection:** press `B` to switch target level. Body shots trade some immediate damage for a route around a high guard; the HUD status confirms the selected level.
- **Feints:** press `F` during the early part of a punch to cancel it, recover a small amount of stamina, and shorten the reset. This is a simple first implementation, not yet a full opponent-reaction system.
- **Buffered combinations:** a follow-up punch can be queued briefly while a punch or recovery is finishing. The intent is to avoid requiring frame-perfect key presses.
- **Combo reward:** clean player hits within a short window build a combo and add a modest damage bonus, capped to avoid runaway scaling.
- **Impact pause:** clean hits briefly pause the simulation to give contact more weight. The duration is intentionally short.
- **Opponent movement:** the opponent now varies its lateral movement and can retreat when crowded, instead of only walking directly toward the player.
- **Camera pass:** smoother tracking and more room as the fighters separate.
- **Touch controls:** added uppercut and slip buttons.

## Controls

| Input | Action |
|---|---|
| WASD | Move; combine with Space for directional slip |
| J / K / L / I | Jab / cross / hook / uppercut |
| B | Toggle head/body target |
| F | Feint during early punch startup |
| Shift | Guard |
| Space | Slip / evade in the current movement direction |
| Esc | Pause |

## Known limitations

The prototype still uses procedural primitive meshes, simplified range-based contact, and a small rule-based opponent. The new combo bonus is an arcade layer, not a simulation of boxing scoring. There is not yet true swept glove collision, authored motion capture, realistic body mechanics, multi-round judging, audio, or finished controller remapping. The next engineering pass should replace the contact approximation with explicit attack trajectories and swept hit volumes, then add a proper movement/stance state machine.

## Acceptance checks for this pass

1. `npm run build` completes without TypeScript errors.
2. `B` changes the target selection status and changes punch height.
3. `F` cancels only early punch startup, not a punch already committed.
4. Space with WASD changes evade direction; Space alone evades backward.
5. Follow-up attacks can queue briefly without requiring exact frame timing.
6. The player combo resets after the combo window expires.

# Runeball

A 2D physics side-scroller with no jump button: you only control the ball's momentum. Use slopes, bounces and mushrooms to get a rune-etched ball from the left side of each level to the golden star.

- **Physics:** [Planck.js](https://piqnt.com/planck.js/) (Box2D). The ball really rolls, driven by torque and friction.
- **Controls:** ← → / A D build momentum (hold the opposite way to brake) · R restart · Esc pause. Touch buttons ◀ ▶ appear on phones and tablets. Gamepads work too: d-pad or left stick to roll and to move through menus, A to confirm, B to go back, Start to pause, Back or Y to restart. The game pauses itself when you switch away.
- **Accessibility:** with the system "reduce motion" setting on, screen shake is turned off.
- **Levels:** 50 levels in `src/levels/index.ts`, built with the `surf()` / `island()` / `block()` helpers (`curve`, `easeIn` for ramp lips, `easeOut` for landings, `notch` for flush trampolines). They span 40+ m of height, with ski-jump flights of about 30 m.
- **Toys:** loop-the-loops, trampolines (return 1.12× your fall speed), boost pads, ice (`style: 'ice'`, no brakes), mushrooms, movers, seesaws, bridges, pendulums, gusting wind zones, pinball bumpers, conveyor belts, sticky mud (drags you to a crawl and swallows bounces), breakable glass (smash panes with speed, and a pane glows green as you approach once you are fast enough; glass floors crack under a hard landing; panes ahead of you are whole again after a respawn), low-gravity bubbles (gravity drops to a third inside, so you float across wide gaps). The camera zooms out with speed and height.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Learning bot

A headless bot learns to play any level by searching over input plans. It replays the real game logic in Node; the physics is deterministic, so a plan always plays out the same way.

```bash
npm run bot -- learn 7        # learn level 7 (1-based) and save the solution
npm run bot -- check all      # difficulty verdict per level: OK / TOO_EASY / UNSOLVED
npm run bot -- verify         # replay every saved solution (src/levels/solutions.json)
npm run bot -- play 7 "R20 N5 L3"   # replay a plan: R/N/L runs of 0.1 s; after the plan it holds right
npm run bot -- trace 7 --from 80 --to 130   # replay (saved plan by default) and print positions, deaths, gems
npm run bot -- quick all      # fast baselines only: hold→, casual wins, and where naive play gets stuck
npm run bot -- margin all     # forgiveness of each saved line: input changes nudged ±0.1/0.2 s, % that still win,
                              # and where the failed nudges die (add --why after the level for each tight spot)
npm run bot -- rehash 22       # after a cosmetic edit (gem, sign): re-stamp a stale solution if its plan still wins
```

A level is **OK** when the learner beats it but naive play doesn't: holding → must fail, random "casual" play must win less than 15% of the time, and the learner must need at least 25 replays. Levels marked `tutorial` may be easy.

In dev mode, `watch(n)` in the browser console replays the bot's saved run of level n, and `bot(levelIndex, seconds, [x, y]?)` is a simple hold-right autoplayer.

## Continuous improvement

`.claude/skills/improve/SKILL.md` defines an `/improve` task for Claude Code. Each run makes one improvement (a new level, mechanic, effect, visual, optimization or fix), gates it on the build and the bot, logs it in `IMPROVE_LOG.md` and commits it locally. Run it repeatedly with `/loop /improve`.

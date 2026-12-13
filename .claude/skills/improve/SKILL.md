---
name: improve
description: One iteration of autonomous Runeball improvement. It picks one improvement (new level, new mechanic, effects, visuals, performance, polish, bot/tooling), implements it, verifies it with the build and the learning bot, logs it and commits it locally. Built to run repeatedly with `/loop /improve`.
---

# Improve Runeball: one iteration

Each run makes **one** focused, finished improvement, verifies it, logs it in `IMPROVE_LOG.md`, and commits it locally. Run it repeatedly with `/loop /improve` (self-paced) or `/loop 30m /improve`.

## 1. Orient (keep it quick)

1. Run `git status --short`.
   - If there are uncommitted changes that `IMPROVE_LOG.md` says an earlier iteration started, finish or revert that work first. "Finish" means getting it to pass section 4; "revert" means restoring only those files.
   - If the changes look like the user's own edits (not mentioned in the log), **do not touch or commit them**. End the iteration and report what you found.
2. Read the last ~15 entries of `IMPROVE_LOG.md`.
3. Run `npm run bot -- verify`. If it fails, fixing that is this iteration's task.

## 2. Pick one category

Never repeat the previous iteration's category, and favour categories the log shows least of. Rough weights:

| Category | Weight | Examples |
|---|---|---|
| **new-level** | 30% | Append a new level that uses a fresh mix of mechanics and has a clear "trick" the player must learn |
| **mechanic** | 15% | A new object or terrain plus a level (new or reworked) that uses it: wind zones, conveyor belts, bumpers, gravity flips, portals, breakable glass, keys and gates, cannons, sticky mud, low-gravity bubbles, rails |
| **effects** | 15% | Juice: particles, screen effects, sound design (`src/audio/Sfx.ts`), landing and speed feedback, star and win celebration |
| **visuals** | 15% | Art polish: terrain detail, backgrounds and parallax, object art, lighting, new theme, UI and menus |
| **performance** | 10% | Profile first (rendering hot paths in `src/render/Renderer.ts`, allocations per frame, physics step cost) and measure before and after |
| **polish** | 10% | Bug fixes, control feel, camera, HUD, touch controls, level-select UX, accessibility |
| **bot** | 5% | Make the learner faster or smarter (`src/bot/learn.ts`), better difficulty metrics, tooling |
| **rework** | — | Make a non-tutorial level that `npm run bot -- check all` marks TOO_EASY genuinely require skill |

**Level cap: 50.** Count the entries in `LEVELS` (`src/levels/index.ts`). Once there are 50, stop adding levels and improve the existing game instead:
- Drop **new-level** and share its weight among the other categories.
- A **mechanic** goes into an existing level (reworked), never a new one.
- Reworking existing levels becomes a full category: retune difficulty or the margin, fix TOO_EASY or knife-edge spots, move unreachable or dull gems, and refresh signs and themes. The geometry rule below is lifted for this.

Keep the scope finishable in one iteration.

## 3. Rules

- **Momentum-only game:** no jump button; the player only holds ← / →. New mechanics must fit that.
- **Deterministic simulation:**
  - The bot replays inputs and expects identical results, in Node and in the browser.
  - Nothing that affects physics or game logic may use `Math.random`, `Date` or `performance.now`. That covers `src/game/World.ts`, `src/game/Ball.ts`, `Game.fixed()` and level objects.
  - Visual-only randomness (particles, background) is fine.
  - `Game.load()` must reset every piece of state that affects the simulation.
- **Levels:**
  - Built with the helpers in `src/levels/helpers.ts`. Read the design notes at the top of `src/levels/index.ts` first.
  - They progress left → right with the star at the far right, because the bot measures progress by x.
  - Give every level a unique `name`: saved solutions are keyed by it.
  - Append new levels to `LEVELS`. Never mark a new level `tutorial`. Never go past 50 levels (see the level cap above).
  - Don't change the geometry of an existing level unless that is the task.
  - Gems should be reachable, and some should sit off the obvious line.
- **Code:**
  - No new npm dependencies without a strong reason.
  - Match the existing style.
  - Keep `npm run build` warning-free.

## 4. Verify: everything must pass before committing

1. `npm run build`
2. `npm run bot -- verify`: every saved solution must still win.
   - If an intentional physics or mechanic change broke a solution, run `npm run bot -- learn <n>`.
   - If the level can't be learned again, the change broke the level: fix it or revert.
3. **For a new or changed level, `npm run bot -- check <n>` must say `OK`.** It runs the learner on 3 seeds and compares against holding → and random "casual" play.
   - While tuning, `npm run bot -- quick <n>` gives the hold→ and casual baselines in seconds, and where naive play gets stuck.
   - `npm run bot -- margin <n>` shows how forgiving the saved line is (input changes nudged ±0.1 s). A very low score (under ~30%) means human players face a knife-edge: consider widening that window. It measures the bot's line, not every possible line. Its "failed nudges end at x≈…" line shows *where* the line breaks; `margin <n> --why` lists each tight spot's sooner/later failure.
   - **UNSOLVED:** find the blocking spot from the bot's best x, reproduce it with `npm run bot -- play <n> "<plan>"` or watch it with `npm run bot -- trace <n> "<plan>" --from <x>`, then check the physics notes. Often a gap is physically impossible: mushroom launches are capped at |vx| 7, trampoline launches at |vx| 12. Make it fair.
   - **TOO_EASY:** add a real skill element: braking for a speed window, waiting for timing, rocking for a run-up, routing, or a precise launch. Making the level longer doesn't count.
   - Repeat until `OK`. A "hard" note (not every seed solved) is acceptable.
   - `check` saves the best solution to `src/levels/solutions.json`.
4. **After control or physics changes:** run `npm run bot -- check all`. No level may become UNSOLVED.
5. **Visual, effect or UX changes:** if a Vite dev server for this project is already running (`lsof -iTCP -sTCP:LISTEN -P | grep node`), check the change in Chrome.
   - In the dev console, `watch(n)` replays the bot's run of level n, and `game.mode = 'paused'` freezes a frame.
   - Don't start a second dev server for this project.
   - Close any tabs you open.

If verification can't pass within this iteration:
1. Revert only the files you touched, and delete any new files you created.
2. Log the attempt as `abandoned: <reason>`.
3. Commit just the log.

## 5. Record and commit

1. Append to `IMPROVE_LOG.md`:
   ```
   ## YYYY-MM-DD · <category> · <title>
   What changed and why (1–3 lines).
   Verified: build ✓ · verify 8/8 ✓ · check 8: OK (learner 3/3, replays [610, 820, 1404], hold→ fails x=40, casual 0/40)
   ```
2. If the change is visible to players (levels, mechanics, controls), update `README.md`.
3. Stage only the files you changed in this iteration, plus `src/levels/solutions.json` and `IMPROVE_LOG.md`.
4. Commit with `git commit -m "improve(<category>): <title>"`, ending with the attribution trailer from the system reminder.
5. **Never push, amend, force or rewrite history.**

## 6. Report

End with 2–4 lines: what changed, the verification results, and a suggestion for the next iteration.

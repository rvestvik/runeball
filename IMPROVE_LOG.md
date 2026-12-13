# Improve log

One entry per `/improve` iteration (newest last). See `.claude/skills/improve/SKILL.md`.

## 2026-12-12 · bot · Learning bot and difficulty check
Added a headless Game mode, a search-based learner (`src/bot/learn.ts`), the difficulty gate (`src/bot/assess.ts`), the `npm run bot` CLI and saved solutions (`src/levels/solutions.json`), plus `watch(n)` in the dev console.
Backlog: levels 3–6 are TOO_EASY (holding → wins); 1–2 are tutorials.

## 2026-12-12 · new-level · 7 Thorn Gorge
Rock out of a valley that's too tall to climb directly, brake to land on a short island, launch off a mushroom over spikes, then wait for a lift.
Verified: build ✓ · verify 7/7 ✓ · check 7: OK (learner 2/3, replays [504, —, 411], hold→ fails x=21.1, casual 0/40)

## 2026-12-12 · rework · 3 Timber Woods: time the swings
Holding → used to win. Added two wrecking-ball pendulums with different periods (L 9 and 7) over the water jump after the loop, plus a "time the swings…" sign. You now have to wait on the flat after the loop for a gap, because a fixed run-in gets knocked into the water.
Verified: build ✓ · verify 7/7 ✓ · check 3: OK (learner 3/3, replays [92, 73, 25], hold→ fails x=147.5, casual 1/40)
Backlog: levels 4–6 still TOO_EASY.

## 2026-12-12 · effects · Speed audio: rolling rumble and wind rush
Added a continuous sound bed to `Sfx`: one looped noise source split into a low-passed rumble (while rolling, scaling with speed) and a band-passed wind (above ~12 m/s, louder and brighter in the air). The game drives it every render frame; dying, pausing and winning fade it out. "Grounded" is held for 0.2 s so bouncy rolling doesn't chop the rumble.
Verified: build ✓ · verify 7/7 ✓ · browser: watch(1) shows rumble 0.1–0.22 rolling, wind up to ~0.09 in flight, silent when paused, no console errors

## 2026-12-12 · mechanic · Gusting wind zones; 4 Frozen Peaks reworked
New `wind` object: a box that pushes the ball sideways (`force` m/s²). It can gust on a deterministic cycle (`period`, `on`, `phase`, smooth 0.3 s ramps on world time). It draws as two-tone streaks behind the terrain that fade with the gust. Frozen Peaks (holding → used to win) now has a −20 headwind gusting over both ice jumps, with different periods (7 s and 5.5 s), so each jump needs its own wait for a lull. A sign on the stone rest platform hints at it.
Verified: build ✓ · verify 7/7 ✓ · check 4: OK (learner 3/3, replays [144, 103, 703], hold→ fails x=66.8, casual 4/40) · check all: no UNSOLVED (5, 6 still TOO_EASY)
Note: weaker wind (−14) leaked, since a faster run-in powered through. The design note in levels/index.ts records this.

## 2026-12-12 · new-level · 8 Gale Cliffs
Two jumps that are too long to clear on your own. A tailwind (+16) gusts over each gap, every 7 s with 25% on and every 5 s with 30% on, so you have to time the launch to ride the gust. Wait on the start plateau for gap 1, then brake on the flat after the checkpoint for gap 2. The landings start low (−4, −18) so a gust-assisted flight clears the edge instead of clipping its corner.
Verified: build ✓ · verify 8/8 ✓ · check 8: OK (learner 3/3, replays [75, 220, 57], hold→ fails x=91.5, casual 2/40)

## 2026-12-12 · visuals · Windsocks that warn of the next gust
Every wind zone gets a striped windsock on the approach side. It hangs limp in calm air, streams downwind with the live gust, and lifts halfway with a nervous flutter about 0.9 s before the next gust (it reads `windLevel` ahead of world time), so wind timing can be read rather than guessed. Render-only.
Verified: build ✓ · verify 8/8 ✓ · browser: level 8 calm/pre-gust/full gust and level 4 headwind (mirrored) look right, no console errors

## 2026-12-12 · performance · Headless games skip particles and trail
Profiled both sides. Browser rendering costs only ~1.3 ms/frame (terrain 0.4 ms), so it isn't a bottleneck. The headless sim the learner runs is ~90% planck. Game-side waste was in particles: nothing expires them headless, so the list sat at its 900 cap and every spawn (star sparkles every 4th step, dust) did an O(n) `shift()`. Particles now have an `enabled` flag, off for canvas-less games, and the ball trail is only kept when there is a renderer.
Measured (10× all saved solutions, 105,610 steps): 107k → 111k steps/s (+3.5%). Remaining cost is planck (revolute joints ~12%, solver, TOI), which can't change without altering physics.
Verified: build ✓ · verify 8/8 ✓ (identical times/deaths) · browser: particles and trail still active

## 2026-12-12 · polish · Newly added levels unlock for finished saves; best times on level cards
Bug: winning stored `unlocked = min(LEVELS.length-1, i+1)`, so a save that had beaten every level kept levels appended later (7, 8, …) locked forever. `unlocked` is now uncapped (clamped only where it's used as an index, via `nextLevel()`), and on load any save whose furthest-unlocked level already has a best result is moved forward and re-saved. Level cards also show your best time, or "new!" on an unlocked level you haven't beaten.
Verified: build ✓ · verify 8/8 ✓ · browser: faked a 6-level "all beaten" save → level 7 unlocked ("new!"), 8 locked, times shown, repair persisted (unlocked 5→6); the original save was restored afterwards

## 2026-12-12 · rework · 5 Sky Lifts: two tight lifts
Holding → used to win because it reached the "wait for it…" lift in sync. Changes: that lift's phase is shifted (1.2); a second lift gap (x 103–113, 4.3 s period, so one wait can't sync both) now splits the summit plateau, with a waiting dip like the first; both lifts use a new optional mover `dwell` of 0.04 (the default stays 0.18, so level 7 is unchanged). With the old long dwell, checkpoint retries and the learner's pause-and-go starting plans kept getting lucky.
Verified: build ✓ · verify 8/8 ✓ · check 5: OK (learner 3/3, replays [135, 42, 37], hold→ fails x=73.5, casual 2/40) · check all: no UNSOLVED (6 still TOO_EASY)

## 2026-12-12 · new-level · 9 Glacier Ferry
An ice bowl you can't brake in. Holding → just sloshes below the rim, so you rock (← / →) to build height and leave the rim as the ferry (5 s mover) docks. Then an ice ski jump over water, and a seesaw down to the star. The platform after the seesaw is lower than the seesaw's low end, since a higher one was an unclimbable wall (first check: UNSOLVED at x=173.5). Gems were moved onto the bot's line; one sits above the bowl rim as an off-line bonus.
Verified: build ✓ · verify 9/9 ✓ · check 9: OK (learner 3/3, replays [96, 72, 47], hold→ fails x=35.3, casual 0/40) · bot run takes 6/7 gems

## 2026-12-12 · rework · 6 Sunset Ridge: headwind over the last jump
Holding → used to win. A gusting headwind (−24, 6 s cycle, 80% on) now blows over the final boosted jump (x 270–296), so you wait for a lull (the windsock warns) before dropping in. The checkpoint at x=230 is removed: respawning just before the gate let any plan retry until the phase happened to line up (casual 7–13/40 and learner solves in 6 replays, even with a 0.36 s calm). Respawn is now at x=200, before the seesaw.
Verified: build ✓ · verify 9/9 ✓ · check 6: OK (learner 3/3, replays [159, 302, 434], hold→ fails x=285.6, casual 2/40)
Note: a sed that rewrote "force: -N, period…" accidentally hit level 4's wind lines too; verify flagged level 4 as changed, and the lines were restored exactly before committing. Match wind edits on x0.

## 2026-12-12 · effects · Gem combo chimes and per-star win bursts
Gems picked up within 1.6 s of each other chain into a chime that climbs a whole tone per pickup, with a sparkle overtone from the 4th on. Winning now adds a staggered confetti burst, ring, small shake and bell for each star past the first (0.45 s apart), so a 3-star finish feels bigger than a bare one. `starsFor` moved to Game.ts so the HUD and the celebration share one rule. The combo and burst state is feedback-only and is reset in `load()`.
Verified: build ✓ · verify 9/9 ✓ (identical) · browser: watch(9) gives gem(0…1) combos and one starChime for a 2-star win, no console errors

## 2026-12-12 · mechanic · Pinball bumpers; 10 Bumper Bay
New `bumper` object: a static round bumper. Any touch kicks the ball straight out along the contact normal at `power` m/s (default 16), keeping 30% of its sliding speed, with an 80 ms cooldown that resets in `load()`. It draws as a pink cap with a spinning star stud that swells and glows on a hit, plus a `bump` sound. Bumper Bay uses bumpers as stepping stones over a spike pit: you steer in the air to land on top of each one, because a side hit kicks you back. Then you drop onto a pit bumper and ride its kick up onto the ledge.
Verified: build ✓ · verify 10/10 ✓ · check 10: OK (learner 3/3, replays [272, 1313, 256], hold→ fails x=38.3, casual 0/40) · check all: every non-tutorial level OK · bot run takes 5/6 gems

## 2026-12-12 · visuals · Night theme (Bumper Bay)
New `night` theme: an indigo sky, a starfield (140 twinkling stars, the brightest with cross glints, drifting slightly with the camera), a cratered moon with a cool glow instead of the rayed sun, dark clouds and navy hill layers. A light moonlight tint goes over the world before the star, ball and particles are drawn, so those stay bright. There's a matching level-card gradient with a moon. Bumper Bay now uses it: neon pink bumpers under a night sky.
Verified: build ✓ · verify 10/10 ✓ · check 10: OK (theme change, same results) · browser: night renders, stars readable after a brightness bump, no console errors

## 2026-12-12 · new-level · 11 Midnight Drift
Night theme. A 14 m ice drop runs into a 10 m ice climb under a gusting headwind (−20, 6 s cycle, 50% on). Hit the climb in a lull, or you slide back into the ice valley and have to rock to rebuild speed. Then comes a bumper hop over spikes in a steady −4 breeze, with bumpers spaced tighter than in Bumper Bay to suit the slower run-up. The first tries were UNSOLVED (lull too short at 40%; bumpers too far apart at 9 m spacing for a ~10 m/s approach). Gems sit on the bot's line, plus a bonus behind the start.
Verified: build ✓ · verify 11/11 ✓ · check 11: OK (learner 3/3, replays [474, 256, 197], hold→ fails x=103.8, casual 0/40) · bot run takes 6/7 gems

## 2026-12-12 · bot · `trace` and `quick` commands
Turned the throwaway harness used while tuning levels into real CLI commands. `npm run bot -- trace <n> [plan] [--every s] [--from x] [--to x]` replays a plan (the saved one by default) and prints sampled position/velocity in an x window, plus every death, gem and checkpoint. `npm run bot -- quick <n|all>` gives just the hold→ and casual baselines in seconds, plus a histogram of where naive play gets stuck (the level's real obstacles); tutorials are labelled, not flagged. `runPlan` gained an optional `onStep` hook. The README and the improve skill mention both.
Verified: build ✓ · verify 11/11 ✓ · quick all matches check (only the tutorials win by holding →) · trace 11 shows gems/checkpoint/win correctly

## 2026-12-12 · polish · Keyboard navigation in the level select
The level select opens with focus on the next level to play. Arrow keys move by on-screen position, so they follow the 3- or 2-column grid at any width, wrapping left/right at row ends. Enter/Space start the focused level and Escape returns to the title. Focus rings are added for cards and buttons, and cards have aria-labels (stars, best time, locked). Fixed along the way: on the title screen, Enter on a focused button also fired the global "Enter = Play" shortcut, so Levels + Enter started a level *and* opened the menu. The shortcut now steps aside when a button has focus.
Verified: build ✓ · verify 11/11 ✓ · browser: focus starts on level 10, ← → 9, ↑ → 6, Esc → title (focus on Levels), Enter on a card starts it, Enter on Levels only opens the menu, unfocused Enter still plays

## 2026-12-12 · new-level · 12 Clockwork Grove
Bumpers combined with a pendulum, a mix no other level uses. A downhill run drops into a three-bumper hop over a spike pit, with a log swinging through the bounce arcs. You have to wait for it to pass before dropping in. Bumpers alone were trivial (without the swing the learner solves it on its first replay), so the swing is what makes it a timing gate. The first version was UNSOLVED: the last bounce couldn't climb 8 m back up to the exit, so the exit ledge was lowered to −4. There are four gems on the line, one at the top of a straight-up bumper bounce, and one behind the start.
Verified: build ✓ · verify 12/12 ✓ · check 12: OK (learner 3/3, replays [125, 278, 365], hold→ fails x=38.3, casual 0/40) · saved run takes 5/6 gems; the back gem is reachable by rolling left

## 2026-12-12 · effects · Surface-aware impacts
Landings now match the ground. Grass gives a cream puff with green flecks and a soft thud. Stone gives grey dust, grit and a sharp click. Ice gives a white puff, ice shards and a glassy tick, and rolling fast on ice leaves frost glints instead of dust. There's a new `debris` particle (chips that arc and fall) for impacts above ~7 m/s. Terrain fixtures carry their style as a visual-only tag (physics unchanged; only ice friction matters). The surface comes from contacts, with a short raycast fallback for impacts where the ball has already bounced clear. Both lookups run only when rendering.
Verified: build ✓ · tsc ✓ · verify 12/12 ✓ · browser: drop tests on stone/ice (L4), grass (L1), ice (L9) pick the right palette, no console errors

## 2026-12-12 · performance · Batched wind streaks, culled terrain and signs
Profiled render() per draw method in the browser (watch(n), 300 frames). On Midnight Drift, wind was the top cost at 0.455 ms/frame: ~180 streaks × 2 strokes, each with a fresh rgba string. Streaks now go into 4 opacity buckets, one path per bucket stroked twice, and off-screen streaks are skipped; drawWind now costs <0.11 ms. Terrain pieces, signs and checkpoints are now culled to the view, and sign text widths are cached (once the web font has loaded).
Measured render() mean, before → after: L11 1.95 → 1.57 ms (−20%), L4 1.23 → 1.10, L8 → 1.22; L6/L7 unchanged within the 0.1 ms timer resolution.
Verified: build ✓ · tsc ✓ · verify 12/12 ✓ · browser: wind streaks and signs look unchanged, no console errors

## 2026-12-12 · mechanic · Conveyor belts + 13 Conveyor Works
New `conveyor` object (x, y top, width, speed). While grounded on the belt, the ball is pulled toward the belt speed: grip 3/s, capped at 14 m/s², and it spins with the belt. It's deterministic and adds to the player's own push. It renders as a dark belt with sliding chevrons (orange when fast) and turning end rollers, and it's culled to the view. Level 13: a backward belt (−12) beats a standing start, since holding → settles at a backward creep, so you must roll back up the hill behind the start for a run-up. Then a +18 belt pushes you past your own 15 m/s top speed so a straight ramp clears the spike gap. Tuning: the curved kicker lost too much speed and was replaced by a straight 31° ramp; the landing was lowered; the first belt was lengthened to 24 m when casual play got to 5/40. A hilltop gem needs a rocked run-up.
Verified: build ✓ · tsc ✓ · verify 13/13 ✓ · check 13: OK (learner 3/3, replays [139, 69, 69], hold→ fails x=24.5, casual 2/40) · all 5 gems reachable · browser: belts render, no console errors

## 2026-12-12 · visuals · Factory theme (Conveyor Works)
New `factory` theme: a smoggy amber dusk sky with a dim sun and dusty clouds. Two parallax skyline layers of factory silhouettes (sawtooth or flat roofs, scattered lit windows, chimneys puffing smoke that rises, swells, fades and drifts; visual only and seeded per building), plus a near layer of dark pines. There's a matching level-card gradient. Conveyor Works now uses it in place of sunset. The first pass sat too low (hidden behind the level's flat ground), so the skyline layers were raised and the buildings enlarged.
Verified: build ✓ · tsc ✓ · verify 13/13 ✓ · browser: skyline, smoke and belts read clearly, no console errors

## 2026-12-12 · new-level · 14 Smelter Run
Factory theme, mixing belts and gusts. Two forward belts (+12) each feed a ramp over a spike gap with a gusting −30 headwind; jump into a gust and you drop short. You can't stand still on a belt, but holding ← against it only creeps, and that hover is how you wait for the lull. The gates run on 5 s and 4.3 s cycles (lull ~25%). The first design used a pendulum gate, but it often knocked the ball *forward* (hold→ won, casual 30/40), so it was swapped for wind. One gate left casual at 6/40, so a second was added. A 3.7 s second cycle let one learner seed's periodic-pause opener solve in 19 replays; 4.3 s fixed that.
Verified: build ✓ · verify 14/14 ✓ · check 14: OK (learner 3/3, replays [75, 58, 84], hold→ fails x=45.6, casual 0/40) · bot run takes 5/6 gems; the back gem is reachable by rolling left

## 2026-12-12 · effects · Gust howl and belt hum
Wind zones and conveyors now sound. A gust howl (a narrow low band of the bed's noise loop) follows the nearest wind zone's strength, scaled by closeness (full inside, fading over 22 m), and rises in pitch as the gust fills. You hear a gust coming and the lull arriving, which helps timing on Frozen Peaks, Gale Cliffs, Midnight Drift and Smelter Run. A belt motor hum (58 Hz saw, low-passed, 11 Hz flutter) grows as you near a conveyor and is full while riding one. Audio only, computed per frame from world state; it fades out outside play.
Verified: build ✓ · tsc ✓ · verify 14/14 ✓ · browser (audio unlocked, watch(14)): hum 0.11 on belts → 0 away; howl swells to ~0.48 approaching each gate in a gust and is ~0 when the bot jumps in the lull; no console errors

## 2026-12-12 · polish · Keyboard menus everywhere; Space works on buttons
Fixed: `Input` called preventDefault on Space globally, so Space never pressed a focused button. That includes the level-select cards (the earlier log entry claimed Space worked; only Enter had been tested). Space is now only swallowed when no button has focus. The title, pause and win panels are now keyboard-driven: opened from the keyboard, they focus their main button (Play / Resume / Next level); mouse and touch users get no stray focus ring. The arrow keys move between buttons, sharing the level grid's spatial `moveFocus`, and held keys from play are ignored so they can't jump the focus. Escape on the win screen opens the level select.
Verified: build ✓ · tsc ✓ · verify 14/14 ✓ · browser with real keys: title ↓ → Play, Space plays; Esc → pause (Resume focused), ↓ → Restart, Space restarts; pause → Levels via ↓↓ Space; ↑ + Space on a card starts it; win screen focuses Next, ↓ reaches Levels, Esc → level select; no console errors

## 2026-12-12 · new-level · 15 Cold Storage
Snow theme, mixing belts and ice. A +20 belt feeds an ice run (no brakes) to a stone kicker over a spike pit. The gap needs speed, but a full-speed arc clips a stone overhang above it, so you set your speed on the belt by braking against it with ← and letting go at the right moment. The gate appears twice (60 m on, 2 m down). Tuning:
- A narrow ledge failed, because landings keep rolling off the end.
- A curved ice kicker launched nearly vertically, and ice on the ramp ate speed.
- A sharp flat-to-ramp corner bounced the ball; an `easeIn` lip fixed it.
- The overhang height was found by sweeping apex vs. brake time.
- One gate was TOO_EASY (learner 3–11 replays), so a second was added and the landing nudged out until the fastest seed needed 40.
Verified: build ✓ · verify 15/15 ✓ · check 15: OK (learner 3/3, replays [40, 114, 416], hold→ fails x=57.3, casual 0/40) · bot run takes 5/6 gems; the back gem is reachable by rolling left · browser: renders, no console errors

## 2026-12-12 · visuals · Icicle overhangs in snow levels
In the snow theme, terrain pieces that float clear of the level, such as Cold Storage's two overhangs, now get a snow cap on top and a row of seeded icicles along their underside. The icicles have white glints, and the longest drip now and then (time-based, visual only). The overhangs now read as "icicles: don't clip them". A first pass hung icicles up to 1.1 m, but they don't collide and a good jump passes ~0.1 m under the block, so the ball appeared to fly *through* them; they're now capped at ~0.36 m so a good jump visibly squeezes under.
Verified: build ✓ · tsc ✓ · verify 15/15 ✓ · browser: L15 has 2 decorated pieces, L4 (snow, no floating pieces) has none; the ball squeezes under the icicles on the bot's run; no console errors

## 2026-12-12 · bot · `margin`: how forgiving is a level's line?
New `npm run bot -- margin <n|all>`. For the saved solution, every input change (including the plan's end, where it falls back to holding →) is moved 1 and 2 chunks (0.1 / 0.2 s) earlier and later, one at a time, and replayed. It reports the % of nudged runs that still win and the "tight" changes where both 0.1 s nudges fail. This is a proxy for how much timing slack a human gets; check only proves a level is solvable and not trivial. It measures the bot's particular line, not every line. Documented in the README and the improve skill.
First results: tutorials 100% / 100%. Tightest lines: 11 Midnight Drift 0% (tight at 6.5–8.4 s, the bumper hop), 10 Bumper Bay 30%, 15 Cold Storage 31%, 3 Timber Woods 40%. Candidates for a forgiveness pass.
Verified: build ✓ · tsc ✓ · verify 15/15 ✓ · margin all runs on every level (~1 min)

## 2026-12-12 · polish · Midnight Drift's bumper hop made forgiving
`margin` scored Midnight Drift's line at 0%: even one idle 0.1 s chunk after the plan killed the run, because four small bumpers in a −4 breeze amplified tiny approach differences. I swept variants with check + margin: r 1.2 bumpers gave 25%, no breeze 33%, three bigger bumpers (r 1.1, power 17, 11 m apart) with no breeze 54%. The last is now in place, and its remaining tight spots are all ≤5.6 s, in the ice climb, where lull timing is the intended skill. The hop gem was moved onto the new arc; the ice-climb gust is unchanged.
Verified: build ✓ · verify 15/15 ✓ · check 11: OK (learner 3/3, replays [44, 223, 111], hold→ fails x=103.4, casual 1/40) · margin 11: 0% → 54% (±0.1 s) · bot run takes 6/7 gems

## 2026-12-12 · new-level · 16 Spring Yard
A new skill: trampoline pumping. Each bounce returns 1.12× the fall speed, so bouncing in place builds height (peaks 4 → 5 → 6 → 7 → 8 m). Rolling onto the mat fast just bounces you into a spike strip and wall. You have to stop on the mat, pump, and steer right off the top of a bounce. The second wall (on the upper ledge, with its own notched trampoline) is a bounce taller. Tuning:
- The ball drifted off a 4 m mat before it got high enough, so the mat is now 6 m.
- An 8 m ledge 5 m away was unreachable from the apex, so the ledge is now 6 m high and 1.5 m past the mat.
- One gate was TOO_EASY (16 replays), so the second gate was added.
- The high gem was moved onto the drifting pumped arc and confirmed collectable.
Verified: build ✓ · verify 16/16 ✓ · check 16: OK (learner 3/3, replays [106, 82, 3388], hold→ fails x=13.0, casual 0/40) · margin 33% (±0.1 s) · bot run 5/7 gems; the high gem (extra pumping) and back gem confirmed reachable

## 2026-12-12 · effects · Trampoline pump feedback: apex marker and mat glow
Each trampoline bounce now shows a dashed marker with a small up-arrow at the height the ball will peak, fading as it gets there. The mat warms from orange to glowing yellow as the bounce strength builds and cools when you leave. On Spring Yard you can now *see* when a bounce will clear the wall instead of guessing. The state is visual only (charge / apexX / apexY / mark on the trampoline ent, set on the bounce event; the sim never reads it). The first predictions ran 0.15–0.19 m high: the fixed-step integration peaks at ~96.5% of the ideal v²/2g. With that factor applied, prediction matches actual within 0.01 m (4.15/4.14, 4.97/4.96, 5.86/5.86).
Verified: build ✓ · tsc ✓ · verify 16/16 ✓ · browser: marker and glow render on L16, predicted vs actual apex measured, no console errors

## 2026-12-12 · performance · Sign boards cached as bitmaps
Profiled render() per draw method on L1/L10/L13–16 (240 frames each). drawSign was the top draw cost almost everywhere (0.13–0.43 ms for one or two signs), since text was laid out and filled every frame. Each sign board (rounded board + text) is now rendered once to an offscreen canvas at the current zoom's resolution, re-rendered only if the camera zooms in past it, and stamped with drawImage. It's not cached until the web font has loaded, with a vector fallback before then. The post stays vector.
Measured, before → after: drawSign 0.21/0.19/0.21/0.43/0.15/0.13 → 0.075/0.066/0.081/0.079/0.071/0.053 ms; render() L13 1.00 → 0.92, L14 1.17 → 1.11, L15 1.02 → 0.91, L16 1.34 → 1.12, L10 1.72 → 1.66, L1 unchanged within noise.
Verified: build ✓ · tsc ✓ · verify 16/16 ✓ · browser: signs crisp when zoomed, 7 boards cached, no console errors

## 2026-12-12 · mechanic · Sticky mud + 17 Bog Run
New object `{ type: 'mud', x, y, width }`: a pool on flat ground. A rolling ball is dragged hard toward a stop (drag 3/s on vx, spin damped), so speed bleeds away over a few metres and self-drive crawls at about 2 m/s. Landings squelch in instead of bouncing (upward vy damped). It's drawn as a glossy brown slick with swelling, popping bubbles, with clods flicked up while churning through, mud splashes on impact and a low squelch sound. Level 17 Bog Run has two parts. First, a mud pool backed by a wall you can't crawl up: holding → falls 0.7 m short, so you swing up the hill behind you for a run-up. Second, a mud-floored pit: crawl to the trampoline in its middle and pump over the tall far wall. Dead ends:
- Valley rocking for a second jump doesn't work: the speed cap means swinging adds almost nothing to a straight run.
- A "land past the mud strip" gate doesn't work either: landing x jumps around unpredictably with swing length.
Verified: build ✓ · tsc ✓ · verify 17/17 ✓ · check 17: OK, hard (learner 2/3 seeds, replays-to-solve [566, 146, —] · hold→ fails at x=26.5 · casual 0/40 · best 17.6s) · margin 39% · gems: bot line 5/7, back-hill and pit-corner gems confirmed reachable · browser: mud renders over grass, no console errors

## 2026-12-12 · visuals · Swamp theme for Bog Run
New `swamp` theme: a misty green-gold sky with a low hazy sun and weeping-willow silhouettes (domed crowns, swaying fronds) on two parallax layers. A front bed of cattails (leaning stems, brown seed heads, blade leaves) sits low enough to peek over the pits, and fireflies drift on slow Lissajous paths between the hills, each pulsing on its own beat. A faint green tint lies over the world, and the level-select tile matches. Bog Run (17) now uses it. This is a theme change only; geometry is untouched. First pass: the cattail layer sat behind the terrain (base 0.84 → 0.75) and the fireflies were too faint.
Verified: build ✓ · tsc ✓ · verify 17/17 ✓ · browser: L17 at two moments, willows, cattails and fireflies visible, no console errors

## 2026-12-12 · polish · Bumper Bay hops made less chaotic (margin 30% → 45%)
`margin all` puts Bumper Bay (10) last at 30%. A scratch script replaying each tight input shift showed that *every* nudge, even at 1.4 s, died later on the stepping-stone bumpers (x 24–57): the four r 0.9 bumpers amplify any difference in arrival into a miss. Widening them to r 1.15 (same positions and power) gives each hop a broader sweet spot. r 1.3 tested worse (36%: the bot's new line is noisier), so it stays at 1.15. Other low scorers for a later pass: L15 31%, L16 33%, L17 39%, L3 40%.
Verified: build ✓ · verify 17/17 ✓ · check 10: OK (learner 3/3, replays [700, 156, 413], hold→ fails x=37.4, casual 0/40) · margin 10: ±0.1 s 45% (was 30%) · bot run still collects 5/6 gems

## 2026-12-12 · new-level · 18 Peat Hop
Throttle control. Peat islands sit over a spike bog, and they step up and down. Each has a short mud landing pad and a thin thorn plank hung 1.5 m over its run-up: a rolling ball passes under the plank, but an over-thrown landing arcs into it. Holding → always over-throws (dies on the first plank), so every hop wants its own amount of run-up. Swamp theme. Tuning:
- Belts as the launchers didn't work (exit speed ~15 m/s whatever you press), so I switched to plain flat run-ups.
- A spiked block's bare side face bounced over-throws safely back into the pad, so the plank is now 0.12 m thin and the spikes overhang its edge.
- 4 m pads were TOO_EASY (7 replays): 2.5 m pads plus bigger height steps fixed it.
The mud ends up as a brake more than a full stop.
Verified: build ✓ · verify 18/18 ✓ · check 18: OK (learner 3/3, replays [138, 543, 504], hold→ fails x=18.3, casual 0/40) · margin 56% · gems: bot line 6/7, back gem reachable

## 2026-12-12 · bot · margin shows where the line breaks
`runPlan` now records every death's position and time (`deathAt`). `margin` adds a summary line, "failed nudges end at x≈95×18 x≈55×9 …", bucketing each failed ±0.1/0.2 s nudge by where it ends: the first death *after* the nudge (the saved line may die earlier on its own; the first version wrongly blamed that), else the stall x. `margin <n> --why` lists each tight spot with its sooner/later failure ("5.2s N→R: sooner dies x54.0 · later dies x33.2"). This replaces the throwaway script used for the Bumper Bay fix. First findings: Bumper Bay's remaining fragility is the pit bumper (x≈95), Cold Storage's is the second gate (x 115–120), Spring Yard's is the upper trampoline (x≈35). README and the improve skill mention it.
Verified: build ✓ · tsc ✓ · verify 18/18 ✓ · check 18 unchanged (learner 3/3, [138, 543, 504]) · margin output checked on L10/15/16

## 2026-12-12 · effects · Deaths that read: shatter, red flash, falling whistle
Spike and thorn deaths used to look like a gem pickup (a peach sparkle). Now the ball shatters into chunky spinning shards in its own colours (new `Particles.shatter`, biased along its motion). An orange ring marks the spot, and a red flash closes in from the screen edges (`BallVis.hurt`, visual only, decays ≈0.45 s). The sound is a sharper crunch: a crack, the old buzz and a short glassy tinkle. Falling off the bottom no longer bursts particles off-screen where you can't see them. It plays a cartoon falling whistle with a distant thump instead, with a lighter shake. Water deaths are unchanged. First pass: the flash was invisible against the pale swamp sky, so it's now alpha 0.7 at the edges.
Verified: build ✓ · tsc ✓ · verify 18/18 ✓ (the bot's silent sfx stub covers `fall`) · browser: L18 thorn death, shards + ring + flash visible, no console errors

## 2026-12-12 · polish · Spring Yard: narrower spike strips (margin 33% → 55%)
The new `margin` failure report put Spring Yard's breaks almost entirely on the two 1.5 m spike strips between each trampoline and its wall (x≈12.7, x≈35): drifting a hand's width off the mat was instant death. The strips are now 1 m, still against the walls, leaving 0.5 m of plain ground beside each mat. Stopping on the mat still matters: rolling in fast still throws you onto the spikes. 0.8 m strips tested TOO_EASY (fastest seed 14 replays), so it stays at 1 m.
Verified: build ✓ · verify 18/18 ✓ · check 16: OK (learner 3/3, replays [37, 676, 167], hold→ fails x=13.0, casual 0/40) · margin 16: ±0.1 s 55% (was 33%) · bot run 5/7 gems as before

## 2026-12-12 · new-level · 19 Kite Yard
Trampoline + wind, a new pairing. The spike pit (13 → 40) is wider than any trampoline arc can carry, since launches cap at |vx| 12. A tailwind band (force 20) blows from 7 m up, over the pit only. Pump in the still air over the mat until the bounces reach band height, then drift off the top of a bounce and the wind carries you across. Holding → rolls onto the mat fast and dies at x 20. In the first version the band covered the mat, so the wind blew you off the mat mid-pump; it now starts at the mat's edge. Gems: 4 on the bot's line, one behind the start, and one up in the jet stream (25, 11.4) that needs a few more pumps, confirmed with a winning variant.
Verified: build ✓ · verify 19/19 ✓ · check 19: OK, hard (learner 2/3, replays [809, 654, —], hold→ fails x=20.1, casual 0/40) · margin 45%

## 2026-12-12 · performance · Firefly glow as a sprite
The swamp theme cost about 0.25–0.3 ms per frame over the same level drawn in day (L17 1.40 vs 1.18 ms, L18 1.48 vs 1.19). Its 34 fireflies each built a radial gradient and drew two shapes every frame. The glow (halo + core) is now rendered once to a 64 px offscreen canvas and stamped with drawImage at the pulse alpha. After: L17 1.30–1.33 / L18 1.35–1.38 swamp vs 1.28 / 1.30 day, so the theme overhead is down to ≈0.05 ms (noisy, 240 frames each). Lesson for benchmarking: setting `game.world.level.theme` mutates the shared LEVELS entry, so restore it between runs.
Verified: build ✓ · tsc ✓ · verify 19/19 ✓ · browser: fireflies still glow on L17, no console errors

## 2026-12-12 · mechanic · Breakable glass + 20 Glasshouse
New object `{ type: 'glass', x, y, width, height, strength? }`: a solid pane that shatters when the ball hits it at `strength` m/s or more along the contact normal. This is checked in pre-solve, so the ball sails through, keeping 80% of its speed, and the body is removed after the step. Softer hits just flash it. Because the rule uses the contact normal, it cuts both ways: an upright pane needs a fast run, and a glass floor breaks under a hard landing. Effects: glass shards (`shatter`) along the ball's motion, glitter, a bright smash with falling tinkles, and a shake. Level 20 Glasshouse has two parts. First, a 14.5 m/s pane 7 m from the start: holding → arrives too slow, so you swing up the hill behind. Second, a sharp ledge above an 11 m/s glass floor over spikes: flying off fast lands you through it, so you brake and roll down the ramp. Tuning:
- Pane 13 / floor 9 was TOO_EASY (5 replays).
- Floor 9 / 10 gave margins of 30% / 22%; 11 gives 50% with no tight spots, and full speed still breaks the floor.
- The pane was too pale and thin to read and the sign overlapped it, so the pane is now 0.7 m and tinted, and the sign has moved.
Verified: build ✓ · tsc ✓ · verify 20/20 ✓ · check 20: OK (learner 3/3, replays [229, 238, 46], hold→ fails x=16.1, casual 0/40) · margin 50% · gems: bot 4/6, both hill gems reachable · browser: pane, break and glass floor render, no console errors

## 2026-12-12 · effects · Glass cracks show how close you came
A soft hit on glass used to only flash it, so you couldn't tell a near miss from a feeble bump. Now each fresh knock plays a clear "tink", with a dry crackle once it's past half strength, and sparks fly from the contact point. The pane keeps a crack pattern: rays from the hardest knock so far, more and longer the closer it came to breaking, plus a chipped ring past ~65%. The pattern is drawn dark under white so it reads on pale glass. The crack state (`crack`, `cx`, `cy`) lives on the ent but is only drawn; the sim never reads it. Taps are de-duplicated by the existing `hit` flash so a ball resting against a pane doesn't spam them.
Verified: build ✓ · tsc ✓ · verify 20/20 ✓ · browser: L20 holding → into the 14.5 pane gives crack 0.74, rays + ring visible at the contact point, no console errors

## 2026-12-12 · new-level · 21 Crystal Spring
Trampoline + glass. A 10 m/s glass bridge, 5.5 m up, spans the spike pit beside the mat. A plain bounce can't reach it, a few pumps in place land on it softly, and a few too many come down hard enough to smash through (R7 L4 N60/N80 both die at x 26–29). It's Spring Yard's pump skill with a ceiling on how hard you go. Holding → bounces once under the bridge into the pit. A high gem over the mat tempts one pump too many; you have to land off the mat to start the bounce over. The first idea, a glass ceiling to pump through, is physically impossible: touching the ceiling kills the pump, and the first touch is at most √(52·0.25·h) ≈ 9.5 m/s for a 7 m ceiling. A 4.5 m bridge was TOO_EASY (6 replays), and 6.5 m was hard (2/3).
Verified: build ✓ · verify 21/21 ✓ · check 21: OK (learner 3/3, replays [423, 412, 391], hold→ fails x=20.9, casual 0/40) · margin 56% · gems: bot 4/6, back gem and high gem confirmed reachable

## 2026-12-12 · polish · Level select fits on wide screens
With 21 levels, the fixed 3-column grid made the level panel 1115 px tall on a 1600×798 window. It scrolled inside itself, so the title and the first rows were cut off, while most of the screen width sat unused. On wide screens the levels panel now widens and the grid gets more columns: 5 from 900 px, and 7 from 1240 px (21 levels = 3 neat rows). Phones keep 2 columns and mid sizes 3. Arrow-key navigation is spatial, so it works unchanged.
Verified: build ✓ · verify 21/21 ✓ · browser (1600 px): 7 columns, panel 564/564 (no scroll), all 21 tiles visible, arrow keys move focus across the grid

## 2026-12-12 · visuals · Birds ride the wind
Wind zones were only faint streaks, which wash out when a gust drops and are easy to miss on pale skies. Kite Yard's whole trick is a band of wind high over a pit. Tall zones (≥ 3 m) now carry one to four bird silhouettes gliding downwind at a steady pace, so they never jump when the gust changes. They bob gently and flap faster while the wind is blowing. They're clipped to the zone, culled outside the view, and drawn as a single path. Visual only.
Verified: build ✓ · tsc ✓ · verify 21/21 ✓ · browser: L19 band shows 4 flapping birds alongside the streaks, no console errors

## 2026-12-12 · polish · Cold Storage landings 0.1 m closer (margin 31% → 55%)
`margin 15 --why` showed both speed-window gates failing: too fast clips the icicle overhang, too slow falls short. This level is knife-edge in both directions. Sweeping the fixes: raising the overhangs 0.1–0.4 m lets holding → or casual play through, and moving the landings 0.2–0.6 m closer drops the fastest learner seed under 25 replays (TOO_EASY). Only a 0.1 m nudge on both landings (61.2 → 61.1, 121.8 → 121.7) keeps the gates real and still widens the line.
Verified: build ✓ · verify 21/21 ✓ · check 15: OK (learner 3/3, replays [91, 120, 142], hold→ fails x=57.3, casual 1/40) · margin 15: ±0.1 s 55% (was 31%) · bot run 5/6 gems

## 2026-12-12 · effects · "New level" unlock reveal on the win screen
Beating a level for the first time quietly opened the next one. Now the win screen shows a badge, "🔓 New level: 20 · Glasshouse", after the stars have popped. It slides in with a bounce, the lock hops, and a shine sweeps across it once. A rising three-note chime with a sparkle plays (`Sfx.newLevel`), and the Next level button pulses gently three times. It only appears when this win actually opened a level (not on replays, not after the last level).
Verified: build ✓ · tsc ✓ · verify 21/21 ✓ · browser: with saved progress backed up and set so L19 was the frontier, the bot's L19 win shows the badge and the pulsing button; saved progress restored afterwards; no console errors

## 2026-12-12 · bot · Dev replays no longer write the player's progress
`watch(n)` and the key-driven `bot()` helper went through the real win path, so every test replay saved a best time and unlocked levels in that browser's progress. Iterations had been quietly unlocking levels this way. `Game.noSave` (reset by `load()`, never read by the sim) is set by both helpers. `onWin` then skips the progress update, any 'New level' badge, and the save, and the win screen says "Replay: not saved". Real play is unchanged.
Verified: build ✓ · tsc ✓ · verify 21/21 ✓ · browser: watch(20) to the win screen leaves localStorage byte-identical, shows "Replay: not saved" and no badge, no console errors

## 2026-12-13 · new-level · 22 Gust Breaker (wind + glass)
A thick glass pane (strength 24) blocks a sunset valley floor. It's tougher than you can hit under your own power, even with a gust from a standing start. A gusting tailwind (force 14, period 6 s, on 30%) blows down the run. The trick: back up the hill behind the start, then roll down so you hit the pane while the gust is at your back. The wind carries you past 22 m/s, through the pane and over an 8 m spike pit onto lower ground. Holding → reaches the pane in a lull and bounces off. Tuning: shorter gusts alone left casual play at 6–9/40; pane 22.5 was TOO_EASY (one seed solved in 11 replays). Two gems were moved onto the line after the check (one was 1.7 m above a flat run); gems don't affect physics, so the saved plan's hash was recomputed.
Verified: build ✓ · verify 22/22 ✓ · check 22: OK, hard (learner 2/3, replays [1080, —, 73], hold→ fails x=37.1, casual 1/40) · margin 22: ±0.1 s 80% · bot run 4/5 gems (the fifth is up the start hill)

## 2026-12-13 · performance · Spikes: cull off-screen strips, batch the teeth
Profiled all 22 levels in the browser by timing `Renderer.render` over 2 s of each bot replay. Every level averages 0.4–1.0 ms (p95 ≤ 1.9 ms), far inside the 16 ms budget. The slowest is L10 Bumper Bay, and per-method timing there put `drawSpikes` on top (0.133 ms/frame). Spikes were never view-culled, and each tooth took three draw calls (fill, stroke, shade fill). Off-screen strips are now skipped, only teeth in view are drawn, and they're batched into one path filled and stroked once, plus one shading path. The teeth don't overlap, so it looks the same.
Measured: L10 drawSpikes 0.133 → 0.079 ms/frame (−40%); total L10 render 1.03 → 1.09 ms (within run-to-run noise, so the overall frame win is small).
Verified: build ✓ · tsc ✓ · verify 22/22 ✓ · browser: L16 spike strip renders identically, no console errors

## 2026-12-13 · visuals · Wind zones fade at the edges; Gust Breaker's windsock uncovered
First browser look at L22: the wind zone's pale fill ended in a hard horizontal edge, like a box against the sunset sky, and the start sign covered the windsock that times the gusts. The wind fill is now drawn as a core rectangle plus six bands at the top and bottom that fade to nothing over up to 1.5 m, so zones read as a current of air (all wind levels). The L22 sign moved from x 5 to x −0.5, so the sock stands clear. Signs don't affect physics, so the saved plan is unchanged and its level hash was recomputed.
Verified: build ✓ · tsc ✓ · verify 22/22 ✓ · browser: L22 sign and windsock separate, no hard band edge in the wind zone; L19 wind band still reads; no console errors

## 2026-12-13 · effects · Level title card
Every level has a subtitle that names its trick ("Let the wind hit for you"), but it only showed as a tooltip in level select. Starting a level now drops in a title card: "22 · Gust Breaker", then the subtitle in a cream pill, with a bouncy entrance. It holds for about 1.5 s and fades out by 2.3 s, and it never blocks input. It shows only when you arrive at a different level, not when restarting the same one. The bounce is disabled under prefers-reduced-motion.
Verified: build ✓ · tsc ✓ · verify 22/22 ✓ · browser: card visible at 0.9 s (pointer-events none), hidden by 2.9 s, not re-shown when the same level restarts, readable on sunset (L22) and night (L11); no console errors

## 2026-12-13 · polish · Timer shows your best, warms up once you're past it
Chasing a faster time meant remembering your best from the level-select tile. The HUD timer pill now carries a small "best 0:09.1" after the running time, and the digits use tabular figures so the pill doesn't jitter. Once the run passes your best, the pill turns a warm peach and the best label goes rust-coloured, so you know this attempt won't beat it (time to restart or just enjoy the gems). Levels you haven't beaten show only the timer. The label refreshes on each start, so a new best shows up on the next attempt.
Verified: build ✓ · tsc ✓ · verify 22/22 ✓ · browser: L1 shows "0:01.3 best 0:09.1" (not over), at t=20 over=true with peach pill; L20 (no best) shows only the time; no console errors

## 2026-12-13 · new-level · abandoned: 23 "Bog Loop" (mud + loop)
Idea: a loop too big to clear from flat ground (r 5.5 m beats hold→ at x=35, casual 1/40), so you climb the hill behind the start, through a mud patch at its foot, and roll down for speed. Abandoned because a loop isn't a barrier. The learner's line is just "R35 N8": it stalls near the top, drops back onto the loop's own floor, and rolls out the far side. Changing the mud width or hill height left the identical solution (TOO_EASY, replays [19, 20, 9]). Lesson for future levels: a failed loop must cost something (a hazard or drop where a stalled ball lands, or a loop built over a gap) before loop speed can be the skill check.
Verified: files reverted · verify 22/22 ✓

## 2026-12-13 · visuals · Stone gets a capstone edge, and snow on snowy levels
Grass has a green cap and ice a frosted one, but stone ended in a faint hairline, so masonry tops looked unfinished, and snowy levels showed bare stone under falling snow. Stone tops now get a dressed-stone coping: an outlined lighter capstone strip with a highlight. On snow-theme levels they get a soft white snow cap with a blue under-shadow and occasional snow lumps. The lumps come from surface tufts, now also generated for stone, and are drawn as one batched path. Stone runs outside the view are skipped.
Verified: build ✓ · tsc ✓ · verify 22/22 ✓ · browser: L15 Cold Storage kicker and floating ledge snow-capped; L13 Conveyor Works hill shows the capstone strip; no console errors

## 2026-12-13 · bot · `rehash` command for cosmetic level edits
Moving a gem or a sign changes a level's hash, which marks its saved solution stale even though the play is unchanged. I'd fixed that twice by hand with a scratch script that rebuilt the levels and recomputed FNV hashes. `npm run bot -- rehash <n|all>` now does it safely. It replays the saved plan and re-stamps the hash (plus time and deaths) only if the plan still wins. Otherwise it refuses and says to run `check`, because the edit changed the play. verify's stale note now suggests it. It isn't meant for physics changes, whose difficulty verdict needs a real `check`. Documented in the CLI header and README.
Verified: build ✓ · tsc ✓ · verify 22/22 ✓ · tested on a backed-up solutions.json: 22 "already current", 13 re-stamped (254b05b3 → 2eaef4cb), 17 with a broken plan refused; real file restored afterwards (13 and 17 keep their pre-existing stale flags)

## 2026-12-13 · new-level · 23 Spore Drift (mushroom + gusting wind)
A forest mushroom only throws you straight up (|vx| ≤ 7), nowhere near far enough to clear a 23 m thorn field. A gusting tailwind (force 19, period 6 s, on 23%) blows above it, so the trick is timing your bounce for a gust. In a lull you drop onto the thorns; as a gust starts, it carries you across at 25+ m/s. Holding → arrives mid-lull. Tuning showed a sharp cliff: on 20% passed but was a knife-edge (1/3 seeds, margin 17%), and on 27–30% was TOO_EASY (fastest seeds 7–10 replays). 23% with the phase moved so a direct run arrives mid-lull landed in between. Two gems were moved onto the real flight and bounce arcs afterwards with the new `rehash`.
Verified: build ✓ · tsc ✓ · verify 23/23 ✓ · check 23: OK (learner 3/3, replays [340, 98, 419], hold→ fails x=33.7, casual 0/40) · margin 23: ±0.1 s 56% · bot run 4/5 gems (the fifth is up the slope behind the start)

## 2026-12-13 · visuals · Windsocks step clear of launchers; L19/L23 signs make room
First browser look at L23 Spore Drift: the windsock, always planted 1.2 m upwind of its wind zone, stood right on the mushroom and against the sign. On L19 it stood on the trampoline mat. The renderer now picks each windsock spot once per level: it starts 1.2 m upwind and steps left past any mushroom (±1.4 m), trampoline or boost (half width + 0.8 m) until clear. The L23 and L19 signs moved left (5 → 2.5 and 2.5 → −2.5) so the sock has room. Signs don't affect play, so both saved plans were re-stamped with `rehash` after it confirmed they still win.
Verified: build ✓ · tsc ✓ · verify 23/23 ✓ · rehash 19/23 ✓ (plans still win, 11.4 s / 21.4 s) · browser: L23 sock between sign and mushroom, L19 sock left of the mat; no console errors

## 2026-12-13 · effects · Mushrooms burst into spores
A mushroom launch used the generic pink sparkle shared with other pickups. Now it bursts into spores (`Particles.spores`): a ring of soft pink and cream puffs shooting sideways from the cap and settling, plus golden and pink specks that drift upward for 1–1.8 s. The launch reads as the mushroom exhaling, and it fits the new forest level Spore Drift. Visual only, disabled in headless runs like all particles.
Verified: build ✓ · tsc ✓ · verify 23/23 ✓ · browser: L23 first launch shows the pink puff ring at the cap, with spores still drifting 0.5 s later; no console errors

## 2026-12-13 · polish · Menu buttons show their keyboard shortcuts
The game has handy keys: R restarts or replays, Esc pauses, resumes or leaves the win screen, and Enter goes to the next level. But they were only listed once in a hint line on the title screen. Pause and win buttons now carry small outlined key chips: Resume Esc, Restart R, Next level ⏎, Replay R, Levels Esc. They're hidden on touch devices (desktop-only). The Next button's dynamic label ("All done! 🎉" on the last level) now goes into its own span, so the chip survives.
Verified: build ✓ · tsc ✓ · verify 23/23 ✓ · browser: win and pause panels show the chips; pressing R on the win screen replayed, and Esc paused; no console errors

## 2026-12-13 · performance · Particles draw without per-particle save/restore or transforms
`Particles.draw` wrapped every particle in save/translate/(rotate/scale)/restore. I benchmarked a worst-case burst in the browser: 895 particles (300 confetti, 425 dust and spores, 150 sparks, 20 rings), drawn 200× per run, old and new back to back in the same tab. A first rewrite that reset rotated particles with `setTransform(base)` was slower (1.24–1.30 ms against 0.86–1.06 ms), so it was dropped. The kept version draws everything as world-space paths. Circles draw in place, sparks put the rotation into their star points, and confetti flakes compute their four rotated, flip-squashed corners. A single save/restore wraps the whole pass so styles don't leak into later drawing.
Measured: 895-particle draw 0.98 ms → 0.82 ms average (old 0.86–1.06 / new 0.75–0.90, 5 runs each), about −16%. Typical frames have under 150 particles, so the everyday gain is small.
Verified: build ✓ · tsc ✓ · verify 23/23 ✓ · browser: win confetti and sparkles and the L23 spore burst look unchanged; no console errors

## 2026-12-13 · new-level · abandoned: 24 "Belt Drop" (conveyor + glass floor)
Idea: a 20 m/s belt feeds a kicker over a spike pit, open on the near side and roofed with glass on the far side. Too slow drops into the open part; too fast smashes the glass (holding → lands at 12–15 m/s against strength 11–13), so you'd brake on the belt for a speed window. Abandoned because the window doesn't exist. Whatever the braking ("R8 L12…L28", coasting), the belt re-accelerates the ball, and it always leaves the kicker at about 13 m/s on the same arc (every plan died at x = 53.2). Braking long enough to matter rolls you back off the belt. Same lesson as L18's tuning: belts overpower braking, so a belt can't be the speed control. An earlier idea of pushing a crate into a pit to plug it also failed on paper: a rolling ball flies over narrow gaps on flat ground and can't climb a crate-height step.
Verified: files reverted · verify 23/23 ✓

## 2026-12-13 · visuals · Water gets shallows, drifting ripples and glints
Water, a hazard in 15 levels, was a gradient with six fixed highlight dashes however wide the pool, and it was drawn edge to edge even when mostly off-screen. Now only the visible stretch is drawn. It has a three-stop depth gradient, a pale shallows band just under the wavy surface line, up to three rows of drifting light ripples (alternating directions, fainter and slower with depth, spaced per metre so wide lakes get more), and occasional winking glints on the surface. Each layer is one batched path. Visual only.
Verified: build ✓ · tsc ✓ · verify 23/23 ✓ · browser: L1 pool shows the shallows band, ripple rows and surface line; no console errors

## 2026-12-13 · new-level · 24 Bell Gap (pendulum + jumps)
Night, stone. Twice, a kicker throws you over a thorn pit while a heavy bell (pendulum, bob r 2) swings through the flight path. Leave the lip as it swings away and you sail under; leave as it swings back and it swats you into the thorns. The two bells hang on different chains (9 m and 7.5 m, opposite starting swings), so they keep different rhythms and you have to wait and re-time on the landing between them. One bell alone was TOO_EASY (replays [14, 6, 13]). The pit also needs nearly full speed, so you can't just crawl to the lip. This is the first use of pendulums as a timing gate rather than an obstacle to dodge on the ground.
Verified: build ✓ · tsc ✓ · verify 24/24 ✓ · check 24: OK (learner 3/3, replays [128, 148, 83], hold→ fails x=40.3, casual 0/40) · margin 24: ±0.1 s 58% · bot run 4/5 gems (the fifth is up the slope behind the start)

## 2026-12-13 · visuals · Bronze bells for Bell Gap
Pendulums take an optional art-only `look: 'bell'` (default stays the grey boulder). It draws a bronze bell inside the same collision circle: a flared lip, shoulders and crown, a sheen gradient, decorative bands, a highlight and a crown loop for the chain. The clapper hangs in the mouth and lags the swing. Level 24's two pendulums use it, so the level finally shows what its name says. Physics unchanged; the level was re-stamped with `rehash 24`.
Verified: build ✓ · tsc ✓ · verify 24/24 ✓ · rehash 24 (plan still wins 9.4 s, 0 deaths) · browser: both bells render and swing correctly on the night sky; no console errors

## 2026-12-13 · effects · Bells ring when struck (and boulders knock)
Pendulum hits were silent. The bob's fixture now carries its entity, and a ball contact emits a `pendulum` event with the relative impact speed. It has a 0.12 s re-trigger guard, ignores grazes under 2.5 m/s, and is feedback only, so physics is untouched. Bells play a bronze chime built from inharmonic partials (hum 0.5, prime, minor-third tierce 1.2, quint, nominal 2, 2.76, ringing up to 2.2 s), louder for harder hits. They also show a golden ring and sparkles and shiver briefly, a damped wobble in the renderer. Boulders give a dull stony knock and grey debris. Both add a small screen shake that scales with the hit.
Verified: build ✓ · tsc ✓ · verify 24/24 ✓ · browser: holding → on L24 rang once at 19 m/s relative speed; the ring and sparkles show at the impact point; no console errors

## 2026-12-13 · polish · Level select keeps its title and Back button on small screens
With 24 levels, phones (portrait and landscape) had to scroll the whole panel, so "Choose a level" and Back scrolled out of view. Now only the card grid scrolls: the panel is a fixed flex column, and the grid is the scroller, with padding so card shadows and the focus ring aren't clipped. Opening the screen still focuses and scrolls to the next level. Short landscape screens (≤520 px tall) get a tighter header. The panel uses `92dvh` so mobile browser toolbars don't push it off-screen. Desktop is unchanged: all 24 still fit in 4 rows of 7 without scrolling.
Verified: build ✓ · verify 24/24 ✓ · browser: 390×844 and 844×390 iframes show the title and Back pinned with the grid scrolled to level 18; a 1568-wide window shows all 24 with no scroller; no console errors

## 2026-12-13 · performance · Terrain strokes only the visible stretch; tufts and petals batched
Profiled with every Renderer method wrapped. `drawTerrain` was the largest single cost on grass and ice levels (0.29–0.45 ms a frame, against 0.07 on short stone levels), and the cause was `polyline`: each surface run was stroked edge to edge 3–5 times a frame, however much was on screen. Runs are x-sorted (checked on all 24 levels), so `polyline` now binary-searches the visible index range, plus one point each side. Grass tufts are now two batched paths (one per shade) instead of one stroke each, and a flower's five petals are one fill instead of five. The output looks the same.
Measured, same harness, 5–6 s of bot replay each: terrain L1 0.45 → 0.19 ms, L6 0.42 → 0.19, L22 0.29 → 0.19 (whole render about 1.2 → 0.83–0.98 ms).
Verified: build ✓ · tsc ✓ · verify 24/24 ✓ · browser: L1 grass edge, tufts and flowers look unchanged; no console errors

## 2026-12-13 · new-level · 25 Teeter Steps (seesaw chain + spiked beams)
Forest. Three seesaws on pillars cross one long thorn pit, each resting with its far end raised, and a low thorn-topped stone beam sits over each landing pillar. Rush a plank and its raised end flings you into the beam and down into the pit. Ease on, let go once past the pivot, and it tips under you and sets you down beneath the beam. The beams are what make it work: without them a fast ball just hopped from raised end to raised end (hold → won, casual 38/40). Beams at 0.6 m were TOO_EASY (replays [15, 15, 18], margin 85%); lowering them to 0.3 m leaves just enough headroom under them. This is the first level built around seesaws. Gems: one on each landing pillar, plus one up the slope behind the start (roll left).
Verified: build ✓ · tsc ✓ · verify 25/25 ✓ · check 25: OK (learner 3/3, replays [180, 287, 332], hold→ fails x=28.3, casual 0/40) · margin 25: ±0.1 s 38% · bot run 4/5 gems; rolling left reaches the fifth

## 2026-12-13 · visuals · Hanging chains for Teeter Steps' thorn beams
Level 25's thorn beams floated in mid-air. Terrain pieces can now set an art-only `hang` flag, with a `beam()` helper that is `block()` plus `hang: true`. The renderer draws two steel chains from brackets on the beam's top up past the top of the view, culled to the view and batched per pass: links alternate face-on ovals and edge-on bars, with an outline pass then a steel pass. They're drawn behind the terrain, so the beam and its spikes sit in front. L25's three beams use it, and the level was re-stamped with `rehash 25`.
Verified: build ✓ · tsc ✓ · verify 25/25 ✓ · rehash 25 (plan still wins 14.5 s) · browser: three beams hang on chains running off the top of the screen; no console errors

## 2026-12-13 · effects · Seesaws thunk when they hit their stop
Seesaws tipped silently. Game now remembers each seesaw's angular speed from the last step. When a plank that was spinning (>0.5 rad/s) stops dead (to under 30% of that in one step), meaning it hit its limit, it plays a hollow wooden thunk (triangle and sine drops plus a short knock), puffs dust off the end that went down, and on hard slams adds a slight shake. It only reads the bodies, and the map is cleared in load(), so the simulation is untouched.
Verified: build ✓ · tsc ✓ · verify 25/25 ✓ · browser: the L25 bot run thunks 6 times (each plank's tip, k 0.54–0.82, and its softer swing back, k 0.26–0.33); no console errors

## 2026-12-13 · new-level · abandoned: 26 "Lift Shaft" (vertical lift)
Idea: a freight lift (vertical mover, the first one) rides up a spiked shaft to a high ledge. Roll on while it's down and it carries you up; arrive while it's away and you hit the far wall and drop. Then a run-down and a jump. Abandoned because hold→ won every variant: with phase 0/0.3/0.6, a narrow lift against the far wall, a longer dwell, and a second lift after a short landing island (casual 9–29/40). The cause: the hold→ baseline respawns and keeps holding, so a periodic lift that catches you whenever it's there eventually lines up with a retry. Even the overshoot meant to punish an unbraked jump landed on lift 2 whenever it was down. Lesson: a lift is a timing gate that retries beat, unless holding → also fails it deterministically, which needs a speed or route requirement independent of the lift's phase (as L24's bells and L25's beams have). Next attempt: pair the lift with something hold→ always fails, e.g. a thorn beam over the top exit that only a ball leaving the lift slowly can pass.
Verified: files reverted · verify 25/25 ✓

## 2026-12-13 · bot · quick/check say when hold→ only wins by retrying
The Lift Shaft attempt lost iterations to a hidden cause: hold→ "WINS" came only after respawning, because a periodic gate eventually lines up with a retry. `quick` and `check` now print `hold→ WINS clean`, or `WINS after N deaths (x≈…: retries beat a timing gate)` with where it died. `quick` also shows how many casual wins were clean, e.g. `casual 11/40 (2 clean)`. Documented in the CLI header. All 25 current levels show clean or failing hold→ runs. On the reverted Lift Shaft prototype it reports "WINS after 1 death (x≈22…)", and 9 of its 11 casual wins needed deaths.
Verified: build ✓ · tsc ✓ · verify 25/25 ✓ · quick all ✓ · prototype sanity check, then files restored

## 2026-12-13 · new-level · 26 Freight Lift (vertical lift + braking)
Factory. A narrow freight lift (2.4 m, the first vertical mover) stands in a 18 m thorn pit, flush with the ground when it's down. Arrive fast and you roll straight across it and off its far edge, so hold→ fails every time whatever the lift's phase. That's the fix for the abandoned Lift Shaft, where retries beat a lift-only timing gate. You must time your arrival for when it's down and brake to a stop on its 2.4 m top. It rides 10 m up to a ledge hung on chains (`beam()`); roll off, drop to the floor, and go to the star. A 3 m lift was TOO_EASY (one seed solved in 16 replays). Gems: the lift shaft, the ledge, the floor below the drop (a slower exit lands on it), and the slope behind the start (roll left).
Also fixed: last iteration's `holdText` was declared after the `check` branch used it, so `check` crashed with a TDZ ReferenceError (only `quick` had been tested). It's now a module-level function.
Verified: build ✓ · tsc ✓ · verify 26/26 ✓ · check 26: OK (learner 3/3, replays [121, 1400, 188], hold→ fails x=33.0, casual 0/40) · margin 26: ±0.1 s 94% · bot run 3/5 gems; the other two are reachable (rolling left gets the slope gem; a slow ledge exit gets the floor gem)

## 2026-12-13 · visuals · Vertical movers draw as freight lifts
Level 26's lift was drawn as a grassy floating rock platform with a dotted track. Movers with a vertical path now draw as a freight lift: two steel guide rails with cross-ties running from below the bottom stop to a headframe above the top stop, a pulley wheel on the headframe, two cables from the pulley to the deck's corners, and a steel deck with a yellow-and-black hazard-striped edge and a tapered steel underside. Horizontal movers keep their old look. Visual only.
Verified: build ✓ · tsc ✓ · verify 26/26 ✓ · browser: the L26 lift rides up its rails with the cables following the deck; no console errors

## 2026-12-13 · effects · Freight lifts clunk when they arrive at a stop
Lifts (vertical movers) arrived silently. Game now tracks each lift's vertical speed from the previous step. When it drops from moving (>0.15 m/s) to stopped, it plays a metallic clank with a latch tick (pitched slightly higher on arriving at the top) and puffs dust off both ends of the deck. Volume scales with the ball's distance, and it's silent beyond 22 m so far-off lifts don't nag. Riding the lift adds a slight shake on arrival. It only reads the bodies, and the map is cleared in load().
Verified: build ✓ · tsc ✓ · verify 26/26 ✓ · browser: the L26 run clunks at t=3, 6 and 9 s (top, bottom, top) at volumes 0.14 → 0.50 → 0.92 as the ball approaches; no console errors

## 2026-12-13 · new-level · 27 Rope Run (rope bridge + kickers under thorn beams)
Forest. A hill drops onto a sagging 12-plank rope bridge over thorns, then a run-down into a kicker, a 5 m thorn gap, and a thorn beam hung on chains over the gap. Then comes a second kicker over a 4 m gap under a lower beam on the flat. Each jump is a speed window: full speed sends you up into the beam and too slow falls short, and the two windows need different speeds. The bridge's sag eats momentum (a ball leaving it climbs out at about 7 m/s), so you push across the bridge and then brake on the way down.
Tuning, recorded because it generalises: the first layout put the kicker straight after the bridge and was UNSOLVED (exit only about 6–7 m/s, since bridges are speed traps, not speed sources). With one gate, the window was either TOO_EASY (beam 3.0–3.1, a seed in 8 replays) or a knife-edge (beam 2.9: OK but margin 19%). A second, different gate at a forgiving setting gave OK with margin 31%. Also fixed a start spawned inside the hill (the ball fell through) and a gem floating 1.7 m above the hillside.
Verified: build ✓ · tsc ✓ · verify 27/27 ✓ · check 27: OK (learner 3/3, replays [50, 32, 118], hold→ fails x=57.5, casual 0/40) · margin 27: ±0.1 s 31% · bot run 5/6 gems; rolling left reaches the sixth

## 2026-12-13 · polish · Rope Run's beams hang their thorns downward
In L27 the danger is the jump arc rising into a beam, but the beams' thorns sat on top pointing up, and the underside looked like plain safe stone. Spikes now take `down: true`: the strip hangs from y with its teeth pointing down (mirrored in the renderer), and the hazard sensor moves below the line. L27's two beams now carry downward thorns. They were raised so the lowest danger point sits where the old underside was, then a further 0.15 m, because instant death on the thorns is stricter than the old graze-and-bounce off a corner: unraised, margin fell to 12%; +0.3 gave 35%; +0.15 gave 41%. L25 keeps its upward thorns, because its slow path passes just under those beams.
Verified: build ✓ · tsc ✓ · verify 27/27 ✓ · check 27: OK (learner 3/3, replays [138, 146, 84], hold→ fails x=54.8, casual 0/40) · margin 27: ±0.1 s 41% (was 31%) · bot run 5/6 gems · browser: thorns hang under the beam over the jump; no console errors

## 2026-12-13 · performance · abandoned: settle rope bridges so their planks can sleep
Profiled the physics step for all 27 levels in the browser (2.5 s of bot replay each). Most cost 70–250 µs a step; L3 (417 µs) and L27 (253 µs) stand out, and almost all of it is planck's own solve (L3 320 µs). Both have rope bridges, and their 12 planks never sleep: each bridge starts straight, drops into its sag at load and keeps swinging at 1–2 m/s, a lightly damped pendulum (angularDamping 0.4 only). Tried plank linearDamping 1–4. Abandoned for two reasons. First, no measured gain: at damping 1 all 12 planks were still awake 1–5 s in on both levels, where the ball reaches the bridge early, and the step stayed at 278/253 µs. Second, any damping changes when the ball reaches later timed obstacles. At 1.5–4 it made L3 TOO_EASY: hold→ "WINS after 1–2 deaths" at its pendulum pair (x≈135–145), which the new retry-aware report flags.
Found: L3's closing pendulum gate (checkpoint at x=112, then two pendulums over water) is a timing gate that retries beat. hold→ fails there only because of its arrival phase, so it's a candidate for a future rework. A bridge fix would also need a real sleep test, e.g. a level with a bridge far from the start, or pre-settling planks at creation.
Verified: files reverted · verify 27/27 ✓

## 2026-12-13 · mechanic · Low-gravity bubbles + 28 Float Gap
New object `lowgrav {x0,x1,y0,y1,scale=0.3}`. While the ball's centre is inside, World applies an upward force cancelling (1 − scale) of gravity. It's deterministic and needs no state beyond an `inside` flag, which the renderer reads. It's drawn as a soft violet glow, brighter while you're inside, with a dashed rim drifting round it and bubbles rising lazily (one batched path, clipped to the zone). Level 28 "Float Gap" (night, stone) uses it: a kicker floats you across a 21.5 m thorn pit, impossible in normal gravity, but thorns hang from a beam at the bubble's ceiling, so at full speed the floaty arc rises into them. Then a second bubble jump (16 m pit, lower ceiling) needs a different speed. As in Rope Run, one gate was either trivial (solved in 3 replays) or a knife-edge (margin 14%), so a second, forgiving gate is what made it work.
Verified: build ✓ · tsc ✓ · verify 28/28 ✓ · check 28: OK (learner 3/3, replays [199, 73, 27], hold→ fails x=30.8, casual 0/40) · margin 28: ±0.1 s 70% · bot run 5/6 gems; rolling left reaches the sixth · browser: both bubbles, rising bubbles and hanging thorns render; no console errors · other levels unaffected (no lowgrav objects)

## 2026-12-13 · effects · Low-gravity bubbles whoomp when you cross their rim
Crossing a lowgrav rim had no feedback. Game now remembers whether the ball was inside each bubble last step (reading the world's `inside` flag, so the sim is untouched; cleared in load()). On a change it plays a sound: entering is a rising airy swell (two sine sweeps up plus a soft hiss), leaving a dropping tone with a little pop. It also releases 10 small hollow bubbles that rise and wobble, carried a little along the ball's motion, using a new `bubble` particle kind (no expansion, unlike `ring`). Silent while dead or replaying.
Verified: build ✓ · tsc ✓ · verify 28/28 ✓ · browser: the L28 run fires exactly 4 times (in/out of each bubble at x 23.2, 44.8, 62.8, 78.7), with bubbles visible at the rim; no console errors

## 2026-12-13 · new-level · 29 Moon Drift (low gravity + gusting headwind)
Sunset, stone. One long bubble jump over a 22 m thorn pit, with two skills in the same gate. Thorns hang from a beam at the bubble's ceiling, so a full-speed launch always rises into them and hold→ fails deterministically whatever the gusts. A gusting headwind (−22, period 5 s, on 45%) also blows inside the bubble, where at a third of gravity it shoves a floating ball back like a leaf. So you brake for a low arc and launch as a gust dies (the bot's line waits: 10.2 s against 6.6 s with a weak −14 wind). Without the ceiling, even −24 wind was TOO_EASY (hold→ simply launches between gusts), the same lesson as the lifts.
Correction to the previous entry: the bubble-rim whoomp is silent only while dead; it does play in bot replays (watch), which is how it was tested.
Verified: build ✓ · tsc ✓ · verify 29/29 ✓ · check 29: OK (learner 3/3, replays [1096, 134, 905], hold→ fails x=30.8, casual 0/40) · margin 29: ±0.1 s 67% · bot run 3/4 gems; rolling left reaches the fourth

## 2026-12-13 · visuals · Windsocks step back onto the lip; bubbles glow on warm skies
In L29 the windsock (the only cue for the gust timing) stood at the bottom of the thorn pit, because its spot 1.2 m upwind of the zone was over the pit and the ground ray found the floor. Sock placement now walks upwind, up to 16 m, while the ground there is more than 3 m below the ground a metre further upwind, so it stands on the launch lip (L29: x 23.8, y 1.4). Other levels' socks don't move (none are over a cliff edge). The low-gravity bubble was faint on the sunset palette, so it gets a slightly stronger fill and a soft two-pass glowing rim (a broad violet halo under a white line) beneath the dashed edge.
Verified: build ✓ · tsc ✓ · verify 29/29 ✓ · browser: L29 sock on the lip, bubble edge clear against the sunset; L28 night bubbles still look right; sock spots for L8/19/22/23 unchanged; no console errors

## 2026-12-13 · polish · Level select fits 29+ levels on wide screens again
At 29 levels the desktop grid (7 columns) had grown a fifth row and scrolled, with level 29 just peeking in. Wide screens now use 8 columns from 1240 px (cards min 124 px, gap 12) and 9 from 1500 px (panel up to 1440 px). That keeps the whole list in view (4 rows of 9 at 1600×800; 8 columns at 1300×760, scrolling only 14 px on that short window). No card name overflows. Phones and the small-height layout are unchanged.
Verified: build ✓ · verify 29/29 ✓ · browser: 1600-wide fits with no scroll; 1300×760 iframe shows 8 columns; no overflowing names; no console errors

## 2026-12-13 · new-level · 30 Glass Lantern (glass + low gravity)
Night, stone. Two bubble jumps over thorn pits, each landing against a tall (8 m) glass pane on the far ledge. Too slow and you bounce off the pane into the pit; too fast and the floaty arc rises into the thorns hanging from the bubble's ceiling. So the speed window's lower bound comes from the glass, not the gap. The second gate is wider (16 m) with a lower ceiling (4.6) and a weaker pane (9.5), so it wants a different speed. A short pane (4 m) was skimmed over at full speed; a single gate was TOO_EASY or a 0% margin knife-edge; the second gate fixed both.
Verified: build ✓ · tsc ✓ · verify 30/30 ✓ · check 30: OK (learner 3/3, replays [35, 55, 40], hold→ fails x=30.3, casual 0/40) · margin 30: ±0.1 s 83% · bot run 4/5 gems; rolling left reaches the fifth

## 2026-12-13 · visuals · Tall glass panes glow and stand on a footing
In L30 the 8 m × 0.4 m panes (the level's whole challenge) were a thin pale line against the night sky, easy to miss. Panes more than 4× taller than wide now get a soft cyan halo behind them (brightening on a hit, like the pane itself), a metal footing at the base and a small cap on top. Drawing only, with collision unchanged. The two upright 3.5 m panes in the Glasshouse levels (w 0.7 and 0.8) also qualify and get the same frame; flat glass floors are unchanged.
Verified: build ✓ · tsc ✓ · verify 30/30 ✓ · browser: L30 panes clearly visible at night with footing and cap (zoomed); no console errors. The Glasshouse panes were not viewed

## 2026-12-13 · effects · Big glass panes come down in a shard shower with a heavier crash
Every pane used to break the same way: one spray of 22 shards at the impact point and the same sound, whether a 3.5 m post or a 16 m floor. Now the rest of the pane falls too, in up to 12 small shard bursts spread along its long side (one per 1.2 m). The smash sound takes a size (long side / 10 m): bigger panes get a longer, lower noise burst, a low crash body (above 0.3) and up to 9 cascading tinkles spaced further apart. Feedback only, with the sim unchanged.
Verified: build ✓ · tsc ✓ · verify 30/30 ✓ · browser: the L30 8 m pane (size 0.8) leaves shards up its whole height, 92 particles; the L20 3.5 m post (size 0.35) gives 57; no console errors. Sound only traced, not heard; the 16 m floor break was not viewed

## 2026-12-13 · performance · Batched night-sky stars
Profiled render() per level by wrapping every renderer method (watch replays, 210 frames each). Night levels were the slowest (L28 1.4–1.5 ms, L30 1.3–1.4, against about 1.0 for day levels). The time was outside every draw method, in drawBackground, where drawStars did 140 separate fillStyle strings, paths and fills per frame (plus a stroke per bright star). Now each star's twinkle is computed once per frame into reused typed arrays, its brightness is rounded to 8 levels, and each level is one path: 8 fills and up to 8 glint strokes instead of about 150 calls. An A/B on the same paused frame shows the same stars at matching brightness.
Measured, same session, A/B by swapping the file: L28 1.38/1.47 → 1.23/1.22 ms; L30 1.44/1.32 → 1.26/1.21; L3 (day, no stars) 1.02/0.89 → 1.09/1.06 (noise). About 0.18 ms (13%) off every night frame.
Verified: build ✓ · tsc ✓ · verify 30/30 ✓ · browser: zoomed A/B of the L28 sky looks the same; no console errors

## 2026-12-13 · new-level · 31 Loop Ferry (rope bridge + loop + thorn-capped kickers)
Swamp. Combines two rarely used pieces, the bridge (2 uses before) and the loop (3). The bridge's sag eats your speed (hold→ even bounces back in it briefly), a long downhill gives it back, and the r 3.5 loop at the bottom needs it all (about 16 m/s), so you can't brake early. Then two kickers over thorn pits sit under hanging thorn beams at different heights (2.4 and 3.0 m over the lip; gaps 6 and 8 m), so after the loop you ease off to two different speeds. One gate alone was TOO_EASY (beam 2.2) or UNSOLVED (1.8); the second gate gave OK. The bridge gem was lowered into the sag (y −0.9) after the bot's run missed it, and the second sign was moved clear of the loop. Both were re-stamped with rehash.
Verified: build ✓ · tsc ✓ · verify 31/31 ✓ · check 31: OK (learner 3/3, replays [26, 64, 47], hold→ fails x=87.7, casual 0/40) · margin 31: ±0.1 s 46% · bot run 4/5 gems; rolling left reaches the fifth · browser: loop, beams and signs read clearly; no console errors

## 2026-12-13 · bot · `gems <n|all>`: which gems are reachable
Gem checks were manual (trace the saved line, trace "roll left", guess the rest). The new command runs the saved line and records each gem's `taken` flag through onStep. For the gems it misses, it tries probes in order: hold→, roll back left for 20/40/70/110 chunks then right, then the 40 casual plans. It stops as soon as every gem is accounted for, and prints which probe found each off-line gem; gems nothing reaches are flagged "check it by hand". All 31 levels take about 3 s.
First run flags 8 gems for a future rework: L7 Thorn Gorge (4, 7), (127, 6) and (160, 5.6); L8 (228, −20.2); L9 (38.5, 13); L19 (25, 11.4); L21 (8.6, 8.2); L26 (44, 0.6), the Freight Lift floor gem that an earlier entry claimed a slow exit reaches, which was never tested. Probes are naive, so some may still be reachable by skilled routes.
Verified: build ✓ · tsc ✓ · verify 31/31 ✓ · gems all runs clean (output above)

## 2026-12-13 · polish · Fix unreachable gems flagged by `gems all`
A gem is picked up when the ball's centre comes within 0.95 m (0.5 ball + 0.45 gem). Fixes:
- L7 Thorn Gorge: (4, 7) was buried about 1.9 m inside the left slope (surface y 8.9), so it moved to (4, 9.7). (127, 6) was 1.5 m over a ball riding the mover and moved to (127, 5.3). (160, 5.6) was 1.1 m over a rolling ball and moved to (160, 5.1).
- L8 Gale Cliffs: (228, −20.2) was past the star (x 222) and moved to (214, −20.3).
- L9 Glacier Ferry: (38.5, 13) floated 2.5 m over a flat ramp top with no launch and moved to (38.5, 11.3).
Kept: the L26 floor gem (44, 0.6) is a real skill gem. The saved plan with braking on the ledge (`N1 L6 R4 N1 R7 L14 N10 R18 N2 L7 N10 L2 R21 L12 N30`) takes it and still wins. The L19 jet-stream gem and the L21 extra-pump gem are deliberate pump-skill gems, still unproven (the probes don't pump).
Verified: build ✓ · verify 31/31 ✓ · rehash 7, 8, 9 (plans still win) · gems all: 3 remaining flags, all explained above

## 2026-12-13 · effects · Loops cheer when you make it round
Going through a loop had no payoff. Game now tracks, as feedback-only state cleared in load(), the ball's unwrapped angle around each loop's centre while it is within r + 0.6 of it. After about 333° swept (1.85π) it fires once: a whoosh sweeping up into a bright two-note chime (`sfx.loopDone`), 12 sparkle bursts spaced round the rim and a small shake. Leaving the loop resets it, so a slow ball that falls out and rolls back never cheers.
Verified: build ✓ · tsc ✓ · verify 31/31 ✓ · browser: fires exactly once per loop on every loop level: L3 (x 98.9), L6 (42.9 and 58.5), L31 (41.3); sparkle ring visible; no console errors. Sound traced, not heard

## 2026-12-13 · new-level · 32 Toadstool Toss (mushroom distance jumps)
Forest. Mushrooms were the least used launcher (4 uses). A mushroom's launch height is fixed, but it keeps the run speed sideways (at least 2.5 m/s, and holding → steers on toward 10 in the air), so the speed you arrive with sets the distance. Each of the two mushrooms (power 16, then 13) is followed by a thorn pit (too short), a landing pad, and a low hanging beam with upward thorns (too long; a ball that landed rolls underneath it). Two different powers and pad distances mean two different run-up speeds. OK on the first tuning pass. Renamed from "Spore Ferry" (too many "Ferry"s); the solution was moved with it and rehashed.
Verified: build ✓ · tsc ✓ · verify 32/32 ✓ · check 32: OK (learner 3/3, replays [86, 174, 46], hold→ fails x=32.6, casual 0/40) · margin 32: ±0.1 s 68% · gems 32: 3/5 on the line, 2 by probes, all reachable · browser: reads clearly; no console errors

## 2026-12-13 · polish · Honour "reduce motion": no screen shake
About 15 effects now shake the camera (landings, glass, bells, loops, lifts, seesaws, deaths, the win), but only the CSS intro honoured prefers-reduced-motion. Camera now has a static `reducedMotion` that reads the media query and follows it live; when on, shake is zeroed each frame. matchMedia doesn't exist in Node, so headless bots are untouched, and the shake was never part of the sim. README notes it.
Verified: build ✓ · tsc ✓ · verify 32/32 ✓ · browser: L20 replay's largest shake offset 0.155 m with the flag off, 0 with it on; no console errors

## 2026-12-13 · visuals · Mushrooms show their strength
Mushrooms in use range from power 13 to 21 but all looked the same, and L32 now asks for different run-ups at power 16 and 13. The cap colour now runs from golden (13) through the classic red (around 16–17) to crimson (21), and the stem carries 1–3 upward chevrons by tier (under 15, under 19, 19 and up). Drawing only; the collision shape is unchanged.
Verified: build ✓ · tsc ✓ · verify 32/32 ✓ · browser: L32 power-13 golden, L23 power-20 crimson with three chevrons (zoomed); no console errors

## 2026-12-13 · new-level · 33 Belt Toss (conveyors + mushroom distance jumps)
Factory, stone. Builds on L32's mushroom distance gates (pit too short, thorn-topped beam too long) but sets each run-up on a conveyor. The first belt runs against you (−8), so you push to arrive with enough; the second runs with you (+10), so even a stopped ball is delivered fast and you hold back. The powers differ (16 golden-red, then 13 golden). The bot's line also uses the mushroom's held-direction rule, deliberately tossing itself back once at the first mushroom to set up the approach. The terrain was switched from grass to stone to suit the factory; the plan still wins (rehash) and check was re-run.
Verified: build ✓ · tsc ✓ · verify 33/33 ✓ · check 33: OK (learner 3/3, replays [109, 61, 46], hold→ fails x=32.6, casual 0/40) · margin 33: ±0.1 s 36% · gems 33: all reachable · browser: belts, signs and mushrooms read clearly; no console errors

## 2026-12-13 · performance · Skip no-op HUD writes and audio glides
Profiling: physics is cheap in the browser (7–66 µs per step across all 33 levels, 900 synchronous steps each; L3's bridge and pendulums the highest). The JS heap counter was too coarse to attribute allocation, so I measured the churn directly. Every frame, onHud rewrote the timer and gem text and toggled a class (the timer only ticks every 0.1 s), and the sound bed queued 6 setTargetAtTime automation events. Now the HUD caches its last strings and the over-best flag and writes only on change, and Sfx.glide() skips an automation event when the target moved less than 1% (or 1e-4). Audio still glides to every real change.
Measured on an L22 replay, same tab, A/B by swapping the files: audio automation calls 360 → 76 per second; HUD DOM mutations 120.8 → 11.2 per second.
Verified: build ✓ · tsc ✓ · verify 33/33 ✓ · browser: HUD timer and gems still update; audio running; no console errors. Sound not judged by ear

## 2026-12-13 · new-level · 34 Swing Valley (rock for exactly enough)
Day, grass. A short level around a rarely used skill, rocking for a run-up. You start at the bottom of a U-valley whose 8 m right wall can't be climbed from a standstill (hold→ fails at x 22.3), so you rock to build energy. A kicker lip at the top throws you across a thorn gap under a hanging thorn beam 2.4 m above the lip, so a big rock flings you into it: rock up to just enough. Without the beam (or at 3 m, which the arc never reaches) it was TOO_EASY. Gems: two were misplaced in the first draft, one floating 3 m over the valley floor and one buried in the left wall (surface y 10.1 at x 3). Both were moved onto the slope surfaces and rehashed; gems now reports all 4 reachable.
Verified: build ✓ · tsc ✓ · verify 34/34 ✓ · check 34: OK (learner 3/3, replays [75, 335, 41], hold→ fails x=22.3, casual 1/40) · margin 34: ±0.1 s 58% · browser: valley, lip and beam read clearly; no console errors

## 2026-12-13 · bot · `margin` names the gate that's tight
margin reported tight spots as plan times and failures as 5 m x buckets, so finding the gate meant tracing by hand. Now each tight spot shows the ball's x on the saved line at that moment, e.g. "tight at 8.2s (x60)", and each failed nudge is blamed on the nearest thorn strip ("thorns" or "ceiling thorns", with its x range) or water within 3 m of the death, else "fell at x…". The summary groups failures by that killer. Caveat: a ball that grazes a ceiling beam and dies in the pit below is blamed on the pit.
Already useful: 27 of L31's 34 failed nudges die in the second gap's pit (x 80–88), so that is the gate to widen. L33's failures spread over all four thorn strips; L27's split between its two ceiling beams.
Verified: build ✓ · tsc ✓ · verify 34/34 ✓ · margin 31/33/27 --why outputs above

## 2026-12-13 · effects · A "whew" for skimming past thorns
Many levels now hinge on slipping just under (or over) thorns, with no reward for doing it well. Game now tracks, feedback-only and cleared in load(), the closest gap between the ball's surface and each strip's tips (the hazard sensor reaches 0.47 m off the base) while the ball is over the strip. When the ball leaves the strip sideways alive having come within 0.3 m, it fires once per strip per life: an airy swish with a small bright tick, crisper the closer it was (`sfx.whew`), and a few pale sparkles at the side that nearly touched. The first version re-fired on L23's long thorn field each time the ball rose out of range and came back; a pass now ends only on leaving the strip sideways.
Verified: build ✓ · tsc ✓ · verify 34/34 ✓ · browser: across all 34 bot runs it fires 0–2 times per level, almost all at the ceiling-thorn gates (L27 ×2, L28 ×2, L29, L30 ×2, L34; also L7, L23, L31 once); no console errors. Sound traced, not heard

## 2026-12-13 · new-level · 35 Mire Pane (brake for the kicker, then floor it through mud into glass)
Sunset, grass. Two opposite speed demands back to back. A kicker under a thorn beam (2.0 m over the lip, 5.5 m thorn gap) wants you slow. 14 m later a 3 m mud strip bleeds speed (14.5 → about 7 m/s at full speed), straight into a strength-6.8 glass pane that wants you nearly flat out on entering the mud. So you ease off for the jump and push the moment you land. Tuning, using the new margin killer names: a 6 m gap was a knife-edge (21%, every failure at the kicker), 5 m was TOO_EASY, and 5.5 m gives 80%, with failures split between the kicker ceiling and the pane.
Verified: build ✓ · tsc ✓ · verify 35/35 ✓ · check 35: OK (learner 3/3, replays [266, 44, 94], hold→ fails x=25.2, casual 1/40) · margin 35: ±0.1 s 80% · gems 35: all reachable · browser: reads clearly; no console errors

## 2026-12-13 · visuals · Mud pools read better: wet ground, splatter, glossy glint
Mud is a 0.36 m strip in dirt brown and easy to miss at speed (L35's single 3 m patch decides the glass smash). Each pool now soaks a dark wet band 0.8 m into the ground past both ends, has six clods flung onto the ground beside its edges (hash-placed, so stable per pool), and a brighter wet sheen with a slow glint drifting along it. Drawing only. A modest gain: on L17 the pools still read as low strips, and the real limit is their height. A bigger fix would draw the ball sinking into the mud (a front lip of mud over the ball), left for a later pass.
Verified: build ✓ · tsc ✓ · verify 35/35 ✓ · browser: L35 (zoomed: splatter, gloss) and L17's three pools checked; no console errors

## 2026-12-13 · effects · The ball wades through mud: sinks in, ploughs a bow wave
Follow-up to the mud visuals entry: pools sit low, so a ball rolling through them looked like it rolled over them. After drawing the ball, the renderer now draws a lip of mud over its lower part for any pool the ball is in (within ±0.75 m of it, clipped to the pool, with the same wobble and the pool's own gradient so there are no seams). The lip carries a bow wave heaped ahead of the ball and a small trough behind, scaled by speed (up to 0.22 m), plus a glossy line along it. Drawing only. Known limit: it draws after the night tint, so on a future night mud level it would look a shade brighter (no mud level is night today: L17, L18 and L35 are not).
Verified: build ✓ · tsc ✓ · verify 35/35 ✓ · browser: zoomed on L35 (11 m/s: half-sunk with a clear bow wave) and an L17 pool (lip blends after the gradient match); no console errors

## 2026-12-13 · new-level · 36 Long Ferry (ride a platform over thorns, then a capped kicker)
Snow, stone. A horizontal mover used as a long ferry instead of a gap filler: the platform (4 m) travels 16 m across a 20.2 m thorn pit (period 8 s, dwell 0.8 s). Board it and keep still, because rolling on drops you off its far end, so hold→ fails deterministically (x 33.1) and retries can't beat the timing. Step off at the far side and build speed from near a standstill over 10 m for a kicker under a thorn beam (2.2 m, gap 5.5). The ferry is the main test (33 of 35 failed nudges die in its pit); the kicker beam caught only one, so it is a lighter second check. In the browser the bot's line hops on the platform rather than sitting still, which also works.
Verified: build ✓ · tsc ✓ · verify 36/36 ✓ · check 36: OK (learner 3/3, replays [55, 119, 111], hold→ fails x=33.1, casual 2/40) · margin 36: ±0.1 s 50% · gems 36: all reachable (1 on the line, 3 by probes) · browser: reads clearly; no console errors

## 2026-12-13 · visuals · Moving platforms show their route: cable, end brackets, ghost stops
Horizontal movers drew a thin white dashed track that vanished on snow skies; on L36's 16 m ferry you couldn't see where the platform goes or stops. The track is now a two-tone dashed cable (dark under white) that reads on any background, with a small steel bracket at each end of the run and a faint dashed outline of the platform at both stops. Drawing only; lifts (vertical movers) keep their own art.
Verified: build ✓ · tsc ✓ · verify 36/36 ✓ · browser: L36 (snow, long ferry) and L9 (snow, short gap filler) both show the route clearly; no console errors

## 2026-12-13 · polish · Level select shows overall progress
A quick-baseline sweep (`quick all`) found nothing regressed (every non-tutorial level fails hold→; casual wins at most 4/40), and keyboard navigation of the grid already existed, so this turn adds a progress tally. Under "Choose a level", a line now reads e.g. "★ 22 / 108 · 11 of 36 levels cleared", computed from saved progress each time the grid opens, with aria-live so screen readers hear it. Spacing is tight so the 36-card grid still fits without scrolling at 1600×800 (547/547 px). It is hidden on very short screens (≤520 px tall).
Verified: build ✓ · tsc ✓ · verify 36/36 ✓ · browser: tally correct for the saved progress; grid fits without scroll; no console errors

## 2026-12-13 · new-level · 37 Bubble Bounce (pump a trampoline in low gravity to a height window)
Sky, stone. First pairing of a trampoline (power 10) with a low-gravity bubble (scale 0.5). In thin air the growing bounces balloon in height: pump until they clear an 8 m wall beside the mat, then drift right onto it before they grow into thorns hanging from the bubble's ceiling at 11.5 m. Hold→ carries you into the wall face (x 18.5). The window is real: failed nudges split between ceiling thorns (×5) and the wall (×4). Short, single-trick level.
Verified: build ✓ · tsc ✓ · verify 37/37 ✓ · check 37: OK (learner 3/3, replays [1889, 85, 34], hold→ fails x=18.5, casual 0/40) · margin 37: ±0.1 s 83% · gems 37: all reachable (2 on the line, 2 by probes) · browser: reads clearly; no console errors

## 2026-12-13 · performance · Terrain: cache the shading gradient, batch flower draws
Profiled first: every level renders in ~1 ms per frame (p95 ≤ 1.6 ms); per-method timing on L17 put terrain at the top (~0.25 ms). Two fixes in drawTerrainInner: the depth-shading gradient was rebuilt for every terrain piece every frame though it depends only on topY and style, so it is now made once and kept on the piece; flowers took three draw calls each, and are now one stroke for all stems, one fill per petal colour (flowers sorted by colour at build), and one fill for all centres. Measured as drawTerrain µs per frame over watch() replays, old vs new on the same tab, alternating runs: L1 224 → 202, L3 155 → 146, L17 204 → 159. A modest gain, and noisy (±30 µs between runs). One visual nuance: stems now all draw before petals, so one flower's stem can no longer overlap a neighbour's petals. The batched flowers were not seen in the browser (the paused L1 frame had none in view).
Verified: build ✓ · tsc ✓ · verify 37/37 ✓ · browser: no console errors

## 2026-12-13 · new-level · 38 Log Swing (time a jump past a swinging rock, then climb against a belt)
Forest, stone. Pendulums were among the least-used objects (5). A rock pendulum (length 8, starting angle −0.6) swings through a kicker's arc over a 7 m thorn pit: hold→ is swatted into it at the same moment every time (x 30.6), so retries can't beat the timing. Wait, and go as it swings away. Past the pit, a reverse belt (−10) runs toward a 4.6 m ramp: land with speed and keep pushing, or you stall at its foot. Tuning: a 5.5 m ramp with a −12 belt was a knife-edge (margin 22%, 2 of 3 seeds solved); 4.6 m with −10 makes both gates bite (failed nudges: 7 stall at the ramp, 4 hit the pit thorns). The gem over the pit moved from 3.7 to 2.0 m so the line can collect it.
Verified: build ✓ · tsc ✓ · verify 38/38 ✓ · check 38: OK (learner 3/3, replays [172, 60, 83], hold→ fails x=30.6, casual 2/40) · margin 38: ±0.1 s 70% · gems 38: all reachable (3 on the line, 1 by probes) · browser: reads clearly; no console errors

## 2026-12-13 · effects · Pendulums whoosh as they sweep through the bottom of a swing
L38 asks you to time a jump past a swinging rock, but the swing was silent. Each time a pendulum crosses straight down (its angle changes sign), `sfx.swing(k)` plays a low airy whoosh with a dull swish of rope, k = speed (|ω|·length, full at 12 m/s) × closeness to the ball (fading to zero at 24 m). It gives an audible rhythm to time against. Feedback only: it reads the bodies, uses a `pendSide` map cleared in load(), and is silent in the title demo. The range started at 14 m, but the L38 bot waits ~23 m out, so it heard only one sweep; at 24 m it hears them as it approaches.
Verified: build ✓ · tsc ✓ · verify 38/38 ✓ · browser: swing calls traced on watch() replays (L12: 2, k 0.71/0.48; L38: 3, k 0.22 → 0.47 → 0.11 as the ball nears and then passes); not listened to; no console errors

## 2026-12-13 · new-level · 39 Brake and Break (boost pad vs capped kicker vs glass pane)
Factory, stone. First level to combine a boost pad with glass. The pad (power 24) flings you far faster than a kicker under a thorn beam (2.2 m, gap 6) allows, so you brake on the run-in, but a glass pane (strength 13.8) 8 m past the landing needs real speed, so brake only just enough and push hard off the landing. Hold→ hits the beam (x 31.8). Tuning the pane: at 11–13.2 it never mattered (all failures at the beam); at 14.5 it was a knife-edge (margin 23%, 1 of 3 seeds); 16 was unsolved; at 13.8 both gates bite (failed nudges: 4 ceiling thorns, 3 stalled at the pane, 1 pit). In the browser the line clears the beam at 13.4 m/s and shatters the pane.
Verified: build ✓ · tsc ✓ · verify 39/39 ✓ · check 39: OK (learner 3/3, replays [154, 97, 472], hold→ fails x=31.8, casual 0/40) · margin 39: ±0.1 s 50% · gems 39: all reachable (3 on the line, 1 by probes) · browser: reads clearly; no console errors

## 2026-12-13 · visuals · Glass panes glow amber or green as you approach: are you fast enough?
Pane strength was invisible, so L35 and L39 ("fast for the glass") were guesswork. While the ball heads for an unbroken pane (within 9 m, moving toward it at ≥ 2 m/s), the pane's rim glows amber, brightening with speed, and turns a pulsing green once the speed along its face normal reaches its strength (the same test the world uses to break it). Upright panes read horizontal speed, floor panes falling speed. Drawing only.
Verified: build ✓ · tsc ✓ · verify 39/39 ✓ · browser: L39 just after landing amber (13.3 vs strength 13.8), then green at 13.9 before it shatters; L30 tall pane green (11 vs 10); no console errors

## 2026-12-13 · bot · `margin all` ranks every level and flags knife-edges
`margin all` printed 39 separate blocks, and spotting the weak levels meant sorting them by hand. It now ends with a summary: the six lowest ±0.1 s scores, then either the levels under 30% (knife-edges, rework candidates) or "no knife-edge levels" with the median. Single-level output is unchanged. First full survey (18.6 s): no knife-edges; lowest are 33 Belt Toss 36%, 25 Teeter Steps 38%, 17 Bog Run 39%, 3 Timber Woods 40%, 27 Rope Run 41%, 10 Bumper Bay 45%; median 58%.
Verified: build ✓ · tsc ✓ · verify 39/39 ✓ · margin all summary checked against the per-level lines

## 2026-12-13 · new-level · abandoned: 40 (bumper hammer, then a pendulum over mud)
abandoned: neither design reached a fair OK.
1. "Bumper Hammer": a bumper meant to fire you flat through a pane too strong to roll into. It can't work: bumpers kick straight away from their centre, so meeting one from the left always bats you back left (the trace showed vx +13.5 → −7.8). Noting it for future designs: a bumper only sends you right if you hit its right half.
2. "Wallow Swing": a rock swinging over 6 m of mud, a thorn trench behind, and a capped kicker after. The beam height had no fair setting. At 1.9 m the margin was 0% (all nudges die on the beam); at 1.95–2.2 m hold→ clears the beam at full speed and gets past the swing after one respawn (respawn re-phases the pendulum, so retries beat the timing); at 1.95 m with a shorter run the margin was 13%. The swing gate alone fails hold→ only on the first life, which `check` rightly treats as not a real gate.
Reverted src/levels/index.ts and solutions.json.
Verified: verify 39/39 ✓ after the revert

## 2026-12-13 · polish · Gamepad support
Keyboard and touch only until now. `Input` now polls gamepads (standard mapping) once per animation frame while one is connected: d-pad or left stick (±0.35 deadzone) rolls, Start pauses and resumes, Back/Select or Y restarts, and A presses the focused menu button or acts as Enter (play from the title, next level after a win). It feeds the same left/right flags as the keyboard, so the simulation is unchanged. Polling starts on `gamepadconnected` and stops when no pad remains. Not done: d-pad focus moves in menus (synthetic arrow keys would also reach the game's own key state).
Verified: build ✓ · tsc ✓ · verify 39/39 ✓ · browser, with a mocked navigator.getGamepads: A on the title starts play; stick right and d-pad left set right/left and clear on release; Start pauses then resumes; Y restarts (runTime 2.12 → 0.03). The one console error came from a Chrome extension reacting to the synthetic key event, not the game. No real pad tested.

## 2026-12-13 · new-level · 40 Gust Leap (capped kicker over a pit only a tailwind gust clears)
Sky, stone. A kicker under a thorn beam (2.05 m over the lip) caps your take-off speed, and the 9.5 m pit is too wide to clear at that speed unless a gusting tailwind (+18, period 6 s, on 25%) is blowing over it. So leave below full speed, as the gust rises. Hold→ always hits the beam (x 27.8), so retries can't beat the gust timing. Tuning: at 2.2 m the beam never caught hold→ (the gust alone was the gate, and respawns beat it); 2.0 m was a knife-edge (7%); a 10–10.5 m gap went hard or tight (17–25%); 2.05 m with 9.5 m gives 70%. The gem past the landing moved from x 41.5 to 47.5 because the gust carried every line over it. Some failed nudges bounce past the star to the bounds (stall at x≈60); the saved line doesn't.
Verified: build ✓ · tsc ✓ · verify 40/40 ✓ · check 40: OK (learner 3/3, replays [3554, 58, 58], hold→ fails x=27.8, casual 0/40) · margin 40: ±0.1 s 70% · gems 40: all reachable (3 on the line, 1 by probes) · browser: windsock and gust streaks read; the line slips under the beam mid-gust; no console errors

## 2026-12-13 · effects · Overshooting the star: it wobbles, an "aww" falls, sparkles mark it
On L40 a bouncing landing can carry the ball past the star without touching it, and nothing told you. Now, when the ball passes 1.6 m beyond the star (within 6 m of its height) during live play, the star shakes side to side (fading over ~0.7 s), `sfx.aww()` plays a soft two-step falling note, and a puff of sparkles marks the star. It re-arms once the ball is back on the near side, and is reset in load(). Feedback only: Game sets `renderer.starWobble`.
Verified: build ✓ · tsc ✓ · verify 40/40 ✓ · browser: on L40, a ball placed above and behind the star and flown over it fired aww once and the star tilted (wobble 0.93); a normal win can't trigger it (touching the star wins before x > star + 1.6); sound not listened to; no console errors

## 2026-12-13 · visuals · abandoned: depth haze in pits
abandoned: barely visible. The idea was to make pits read as drops (L27's bridge pit and L38's showed only distant hills) with a dark gradient behind the terrain, rising from the level's killY (12, then 16 m up, up to 0.62 alpha). Most killY values (−16 on 20 levels) sit far below what the camera shows, so in L27, L38, L11 and L5 the haze was at most a faint tint at the screen bottom. A real fix needs per-pit shading, keyed to each pit's walls and floor rather than the kill line. Most pits are cut into a single terrain piece (`to(x, -12)` walls), so that means detecting dips in the outline: a larger job than one iteration. Reverted src/render/Renderer.ts.
Verified: build ✓ after the revert (verify unaffected: rendering only)

## 2026-12-13 · new-level · 41 Gale Toss (mushroom distance jump in gusting wind, then a calm weaker one)
Swamp, grass. First mushroom + wind pairing. Gate 1: the L32 distance gate (mushroom power 16, 3.4 m thorn pit, 2.5 m pad, thorn-topped beam after) under a gusting headwind (−12, period 5 s, on 40%, phase 0.5). Full speed overshoots onto the beam in a lull, and a gust cuts any launch short into the pit, so arrive at a middling speed in a lull. Gate 2 is calm but weaker (power 13, 2.4 m pit), so it needs a slower run-up again. The wind gate alone was beaten by hold→ after a respawn (the gust's ramps re-phase), which is why gate 2 exists: it fails full speed every time.
Verified: build ✓ · tsc ✓ · verify 41/41 ✓ · check 41: OK (learner 3/3, replays [75, 46, 111], hold→ fails x=32.6, casual 1/40) · margin 41: ±0.1 s 75% (failures spread over all four thorn strips) · gems 41: all reachable (3 on the line, 1 by probes) · browser: launches in a lull (windsock limp); no console errors

## 2026-12-13 · polish · Gamepad menu navigation (d-pad/stick focus, A confirm, B back)
Follow-up to gamepad support: picking a level still needed a keyboard or mouse. The menu key handling in main.ts is now one function, `menuKeys()`, used by the keyboard listener and by a new `input.onPadKey` hook. The pad sends ArrowUp/Down/Left/Right (d-pad, or the stick past half tilt, on press only), Enter (A) and Escape (B) straight to it, with no synthetic DOM events, so nothing reaches the game's held-key state. That also ends the Chrome extension error from the old synthetic Enter. B on the pause screen resumes; pad menu keys are ignored during play.
Verified: build ✓ · tsc ✓ · verify 41/41 ✓ · browser, mocked pad: title d-pad down/down/up moves Play ↔ Levels; A on Levels opens the grid; right and stick-down move between cards; B returns to the title (focus on Levels); A on Play starts; Start pauses (focus Resume); down moves to Restart; B resumes; A in play is ignored; no console errors

## 2026-12-13 · performance · Swamp background: batch willow fronds and reed strokes
Profiled first, with temporary timers since removed. Render is ~1.1–1.25 ms per frame, and about half is unattributed: the sky background is 330–610 µs, particles only 26–52. Inside the background, per frame: hills ~110 µs everywhere; night stars and moon 254 µs (L11); swamp trees 312 µs (L17); the full-screen haze between layers is negligible (2–5 µs). So the swamp trees: each willow stroked its 7 fronds separately, and each reed did a stem, a head or leaf, one stroke apiece. Now a willow is one frond stroke, and a reed clump is three batched strokes (stems, blade leaves, seed heads, heads still on top). Swamp trees 312 → ~215 µs; the whole background on L17 and L31 ~612 → 500–543 µs (2 runs each). Same shapes; checked by eye in a zoomed L31 frame.
Verified: build ✓ · tsc ✓ · verify 41/41 ✓ · browser: willows and reeds unchanged by eye; no console errors

## 2026-12-13 · new-level · 42 Glass Ceiling (pump a trampoline until a bounce shatters the pane overhead)
Day, stone. First use of glass as a ceiling. A pane (strength 10) spans from just left of a trampoline (power 14) to an 8 m wall, 7 m up. Bounces under it can't clear the wall, so pump (keeping over the mat) until one strikes the glass hard enough to shatter it, then rise and drift right onto the wall. Tuning: the first pane stopped 2 m short of the wall, and every line rose through the gap (strengths 9/11/13 gave identical results), so it now reaches the wall. Soft hits on the pane seem to cost bounce energy: strength ≥ 12 was unsolved, 9 too easy, and a lower pane (5.5–6 m) left too little room to pump. Strength 10 at 7 m is OK but hard: the learner solved 1 of 3 seeds.
Verified: build ✓ · tsc ✓ · verify 42/42 ✓ · check 42: OK, hard (learner 1/3, replays [—, —, 93], hold→ fails x=18.1, casual 0/40) · margin 42: ±0.1 s 58% · gems 42: all reachable (3 on the line, 1 by probes) · browser: bounces under the pane, then it shatters and the ball rises past; no console errors

## 2026-12-13 · effects · Rope bridges clack under the ball and creak as you step on
The planned follow-up (cracks on soft glass hits) already existed (glassTap, plus crack rays that grow with the hardest knock), so this turn covers bridges, which were silent. Each plank the ball rolls onto plays `sfx.plank(k)`, a short hollow wooden clack, louder and higher with speed. Stepping onto either end plays `sfx.creak(k)`, a low rope stretch; landing again after a hop mid-bridge doesn't re-creak. Feedback only: a per-bridge plank index in a map cleared in load(), silent in the title demo.
Verified: build ✓ · tsc ✓ · verify 42/42 ✓ · browser, calls traced on watch() replays: L27 creak at x24, 9 fast clacks, then softer ones as the line brakes and rolls back on at the far end (x35); L31 creak at x10, 10 clacks, far-end creak at x21; not listened to; no console errors

## 2026-12-13 · bot · `margin` and `quick` name runs that overshoot the star
A failed run whose furthest x is more than 1 m past the star went over it without touching it, but it was reported as "stalled at x≈60" (L40), which reads like being stuck on the course. `margin` now buckets these as "overshot the star", and `quick` lists them as "overshot the star×n" instead of an x bucket. Survey with `margin all`: only L40 (5 failed nudges; its landing bounces carry the ball over the star) and L36 (1) have overshoots. That's a lead for a later rework: lower the star or lengthen the run-out on L40.
Verified: build ✓ · tsc ✓ · verify 42/42 ✓ · margin 40 now shows "overshot the star ×5"; margin 31 and quick 40 output otherwise unchanged

## 2026-12-13 · new-level · 43 Loop and Pane (flat out through a loop to smash glass, then ease off for a capped kicker)
Night, stone. First loop + glass pairing. Run down the hill flat out through a 3.5 m loop: a pane (strength 17.8) stands 6 m past it and only a full-speed loop exit breaks it (the line leaves at 18.5 m/s and the readiness glow shows green). A kicker under a thorn beam (2.0 m, gap 6) waits 10 m on, so ease off after the smash. Tuning: with a weak pane (11–15) or a long run-out, random play won 14–24/40, because either gate alone was forgiving. A 10 m run-out with the beam at 2.0 m brought casual to 1/40, but the pane never mattered until ~17.8. At 18.1 one seed solved in 12 replays (TOO_EASY); 18.5 was unsolved. A gem floating 1.5 m above the downhill moved onto the line (8.7, 0.9).
Verified: build ✓ · tsc ✓ · verify 43/43 ✓ · check 43: OK (learner 3/3, replays [44, 52, 72], hold→ fails x=51.5, casual 3/40) · margin 43: ±0.1 s 90% · gems 43: all reachable (3 on the line, 1 by probes) · browser: loop exit at 18.5 m/s, pane glowing green; no console errors

## 2026-12-13 · visuals · New desert theme (warm sky, far mesas, dunes with saguaros); L42 uses it
Eight themes, none warm and arid. `desert`: a bleached blue-to-sand sky, a distant layer of broad terracotta mesa hills, then two sandy dune layers dotted with saguaros. The new `cactus` tree type is one path per cactus: a rounded trunk with one or two upturned arms, seeded per position. Level-select cards get a matching `t-desert` gradient. L42 Glass Ceiling (stone terrain) switched from day to desert. A cosmetic change, so its solution was re-stamped with `rehash 42`; the plan still wins in 10.7 s. Noticed: with 43 levels the level grid now scrolls at 1600×800 (a fifth row); it already scrolls fine.
Verified: build ✓ · tsc ✓ · verify 43/43 ✓ · browser: L42 in desert (sky, dunes and cacti read; cacti a little sparse); card style applied (gradient computed); no console errors

## 2026-12-13 · new-level · abandoned: 44 Dune Drift (bubble jump under a swinging rock, desert)
Tried L29's bubble jump (low gravity 0.3 over a 22 m thorn pit, ceiling thorns) with a pendulum rock swinging through the float path, in the new desert theme. hold→ always failed at the ceiling and casual was 0–2/40, but the learner either slipped past the rock in 3–15 replays (TOO_EASY: split ceiling, short or low rocks, swing phases ±0.8/±1.0/±1.2) or failed outright (ceiling ≤5.4). Only a 5.5 m ceiling passed check (hard, 2/3), and its saved line died 4 times at the rock's back swing (x≈29.8, y≈4.5) before winning on a respawn re-phase: "retries beat a timing gate", which counts as a flaw. Simple clean lines (N a, R b, R60) all died at the same spot. Reverted. Lesson: a pendulum in a slow low-gravity float is all-or-nothing. The rock needs a window that recurs within one float (period ≲ float time), or a gentler ceiling-to-rock spacing.
Verified: reverted · verify 43/43 ✓

## 2026-12-13 · polish · Level select fits all 50 levels on wide, short screens
At 43 levels the grid scrolled again on a 1600×800 window (9 columns × 5 rows of 124 px cards; only 4 rows in view). A new `(min-width: 1240px) and (max-height: 900px)` rule uses ten columns of shorter cards (number 34→26 px, tighter padding, smaller name and stars; 124→94 px tall), so the full 50-level cap is 5 rows that all fit. Tall wide screens keep the roomier cards.
Verified: build ✓ · verify 43/43 ✓ · browser 1600×798: 43 cards scrollHeight 528 = clientHeight 528; with 7 cloned cards (50) still 528 = 528; names fit, no console errors

## 2026-12-13 · new-level · 44 Sand Trap (ease off for a low capped kicker, then push through sand for a higher one)
Desert, stone. Two thorn-capped kickers with a sand (mud) pool between: the first beam (2.0 m, gap 6) wants a modest jump, then 5 m of sand bleeds speed and the second beam (2.4 m, gap 6) after an 8 m run-up wants a harder push. The trick is braking early and then landing and driving hard. Tuning: a 7 m second gap after the sand was unsolvable (best x≈53–56). 5 m gaps with 4 m of sand let casual play win 4/40.
Verified: build ✓ · tsc ✓ · verify 44/44 ✓ · check 44: OK (learner 3/3, replays [254, 220, 296], hold→ fails x=25.5, casual 0/40) · margin 44: ±0.1 s 69% · gems 44: all reachable (3 on the line, 1 by probes) · browser: wading the sand between the two beams, no console errors

## 2026-12-13 · effects · Desert mud pools become sand: golden, rippled, puffing
L44 Sand Trap's pool was a glossy brown mud slick with bubbles under a desert sky. In the desert theme, mud objects now render as dry sand: a golden gradient (also on the lip over the wading ball), two rows of wind-ripple arcs, grains lifting off the surface, and pale scatter past the edges instead of wet clods; no sheen, glint or bubbles. Wading kicks up pale sand puffs plus golden grains instead of brown clods, and landing in it bursts sand (sound stays the mud thud). Same physics; other themes keep the mud art.
Verified: build ✓ · tsc ✓ · verify 44/44 ✓ · browser: L44 sand pool with ripples, grains and puffs behind the ball; no console errors

## 2026-12-13 · performance · Night starfield: per-star constants cached, one-pass level bucketing
Profiled the night background in the browser (300 frames at 1600×800, best of 6, fresh canvas per case, no readback): sky + moon 46–50 µs, stars ~56 µs on top, moon ≈0 (its glow costs the same as the day sun's). drawStars re-hashed 5–6 values per star every frame and scanned all 140 stars once per brightness level (8 levels × fill + glint = 16 passes). Now each star's x seed, height, radius, twinkle rate and base brightness are hashed once per star count into typed arrays, and stars are counting-sorted into their level buckets in one pass with reused scratch arrays (no per-frame allocation). Same look: the same hashes and draw order within each level.
Measured: night background 102 → 80 µs/frame (stars 56 → ~32 µs). Verified: build ✓ · tsc ✓ · verify 44/44 ✓ · browser: L10 starfield twinkles as before; no console errors

## 2026-12-13 · new-level · abandoned: 45 Black Ice (choose your speed on grass, then an icy drop into a capped kicker)
Idea: on ice you can barely push or brake, so the speed you carry off a grass hilltop onto an icy slope is the speed you jump with under a thorn beam. Every setting fell off a cliff. With a 3 m drop, gravity sets the bottom speed: gap 7.75 let casual win 15/40 with the learner done in 4 replays, while gap 8 was unsolved. With a 1 m drop the entry speed matters, but grass acceleration is strong, so 0.1 s of input moves the jump a lot: bars of 1.8–1.95 m were knife-edges (margin 0–27%), and 1.9/gap 5 was TOO_EASY (solved in 8 replays, margin 75%). There was no setting that is both OK and above ~30% margin. Reverted. Lesson: a single speed gate whose speed is chosen on high-acceleration ground has no middle. Pair it with a second gate at a different speed (the Sand Trap/Long Ferry recipe), or set the entry speed with something coarse (a mushroom, a fixed boost) and make the ice part of the skill.
Verified: reverted · verify 44/44 ✓

## 2026-12-13 · visuals · Desert stone becomes sandstone under drifted sand
Desert levels (L42, L44) used grey masonry under a sandy sky. In the desert theme, stone terrain now fills with a warm sandstone pattern in long, low courses (`makeStone` takes colours and course height; 12 px rows), capped like the snow theme's stone, with a golden sand strip, soft drift heaps and a few dry grass tufts. Beams get the same cap. Other themes are unchanged (same code path).
Verified: build ✓ · tsc ✓ · verify 44/44 ✓ · browser: L44 and L42 show sandstone, sand cap, drifts and tufts; no console errors

## 2026-12-13 · new-level · 45 Ice Relay (one speed for two capped kickers, with ice between)
Snow. A grass kicker under a thorn beam (2.0 m, gap 6) lands on an ice block. You can't push or brake on ice, and its 3 m dip adds the same speed whatever you bring, into a second capped kicker (beam 2.6 m, gap 7.5) onto stone. The speed you jump the first gap with has to suit both. This applies the Black Ice lesson: the ice speed gate paired with a second gate. Tuning: second gaps of 8–10 after a 2 m dip were unsolved; gap 7 was TOO_EASY (solved in 9 replays, a single release time); 7.5 is OK. The saved line dies once at the first beam and then wins from the restart (no timed objects, so it's a plain clean retry).
Verified: build ✓ · tsc ✓ · verify 45/45 ✓ · check 45: OK (learner 3/3, replays [141, 241, 382], hold→ fails x=25.5, casual 1/40) · margin 45: ±0.1 s 63% · gems 45: all reachable (3 on the line, 1 by probes) · browser: ice dip into the second beam reads; no console errors

## 2026-12-13 · bot · `clean <n|all>`: saved lines that die then win get trimmed to a clean run
Nine saved solutions won only after dying (the learner keeps a line that crashes, restarts and then wins). In levels that restart from the start with nothing timed, the part after the respawn is a clean run on its own. `clean` tries every opening cut of the plan and keeps the fastest win with 0 deaths, so `watch(n)` shows a real run and `margin` nudges the line a player would actually play. Applied with `clean all`: L4 Frozen Peaks 22.3 → 17.3 s, L10 Bumper Bay 19.4 → 15.3 s, L21 Crystal Spring 12.3 → 8.8 s, L45 Ice Relay 9.8 → 6.8 s, all now deathless. L7, L12, L18, L23 and L29 have no clean cut (checkpoint restarts or re-phased timers) and are left as is. Usage is documented in the cli header.
Verified: build ✓ · tsc ✓ · verify 45/45 ✓ · margins of the cleaned lines: L4 81%, L10 41%, L21 68%, L45 60% · `clean 45` again: "already clean"

## 2026-12-13 · polish · Pause when the window loses focus, not just when the tab is hidden
Hiding the tab already paused, but switching to another app with the game still visible (a second screen, or a window beside the browser) didn't. Held keys are dropped on blur, so the ball rolled on unattended, often into thorns. Now a window `blur` during play opens the pause screen too. Bot replays (`watch`, which run on autopilot) keep going. README notes it.
Verified: build ✓ · tsc ✓ · verify 45/45 ✓ · browser: blur in play → paused with the pause screen shown, Resume → play; blur during watch(3) → still playing; no console errors

## 2026-12-13 · new-level · 46 Catch the Ferry (capped kicker onto a shuttling platform)
Swamp. A kicker under a thorn beam (2.1 m) over a 17 m thorn pit; the only landing is a 4 m ferry shuttling x 31↔39 (period 4, dwell 0.3) that docks against the far ledge. Leave the lip at an easy speed just as the ferry swings back, then ride it across. First pairing of a speed cap with a timed landing. Tuning: a 2.2 m beam let the learner solve in 3 replays; 2.0 gave an 18.6 s line with margin 34%; 2.1 with the default dwell had margin 38% (pit timing). A longer dwell at the ends (0.3) widened the timing to margin 83%. The saved line is clean (no deaths).
Verified: build ✓ · tsc ✓ · verify 46/46 ✓ · check 46: OK (learner 3/3, replays [136, 103, 32], hold→ fails x=26.0, casual 1/40) · margin 46: ±0.1 s 83% · gems 46: all reachable (3 on the line, 1 by probes) · browser: landing on the ferry past the beam; no console errors

## 2026-12-13 · effects · Ferries sag and spring back when the ball lands on them
Landing on a horizontal mover now dips it: a render-only damped spring (up to 0.22 m × strength, 1.2 s) handed to `drawMover` via `renderer.moverDip`, and a few grass/earth crumbs shed from its rocky underside, scaled by the impact. It triggers in the fixed-step landing code (impact > 4.5), not on "grounded". L46's line only touches the ferry for a step (it bounces off at ~11 m/s and skims to the ledge), and the first frame-based version never fired for that reason. Lifts keep their own clunk. Physics is unchanged.
Verified: build ✓ · tsc ✓ · verify 46/46 ✓ · browser: watch(46) dips the ferry −0.19 m at landing (x 29.5), crumbs fall; no console errors

## 2026-12-13 · new-level · 47 Pane Relay (soft jump, hard smash, soft jump)
Factory, stone. Two thorn-capped kickers (beams 2.0 and 2.2 m, gaps 6) with a glass pane (strength 13) 10 m past the first landing. Ease off for the first beam, accelerate hard enough to smash the pane (the readiness glow shows green at ~13.5 m/s), and the glass's speed bleed sets up the second capped jump. Failed nudges split between the first beam and the pane holding (stalled at x≈40), so both halves matter. Strength 14 also passed but with a tighter margin (50%).
Verified: build ✓ · tsc ✓ · verify 47/47 ✓ · check 47: OK (learner 3/3, replays [99, 75, 46], hold→ fails x=25.5, casual 0/40) · margin 47: ±0.1 s 75% · clean line · gems 47: all reachable (3 on the line, 1 by probes) · browser: pane glowing green at 13.5 m/s; no console errors

## 2026-12-13 · performance · abandoned: no hotspot left worth taking (profile notes)
Profiled everything; nothing gave a measurable win, so no code change.
- **Backgrounds** (browser, 1600×800, per frame): 49–100 µs for every theme (swamp 100, night 88, day 70).
- **Full frames:** median 0.7–1.2 ms per frame (performance.now, 0.1 ms resolution) during each level's replay, with no outlier level. Re-rendering a frozen L3 frame costs 220 µs of CPU, and stubbing any single draw method saves under ~40 µs (noise level). The rest is GPU raster time, which CPU timing can't see.
- **Bot (Node `--cpu-prof` of `check 47`):** planck dominates (velocity solver 9%, TOI/Distance/sweeps ~15% from continuous collision on the ball, setRotAngle 5%). Game code: `fixed` 4%, ball step 3%, `seesawThunks` 1.3%.
- **Tried:** skipping `seesawThunks` (feedback only) when headless. `check 31/27/47` timings were unchanged within noise (19–20 s, ~23 s, ~3 s). Reverted.
- **Next time:** a real gain needs GPU-side work (fewer large gradient fills, or caching static layers to offscreen canvases) or fewer planck TOI events, which would change physics.
Verified: reverted · verify 47/47 ✓

## 2026-12-13 · visuals · Desert backdrop: real flat-topped mesas, more saguaros
The desert's "mesa" layer was just smooth rolling hills. Hill layers gain a `mesa` option: `mesaH` terraces the hill height into flat plateaus joined by steep risers (a smoothstep over the last fifth of each of ~2.6 steps), so the far range reads as table-topped buttes. The desert's far layer uses it (amp 4 → 5). Cactus spacing on the two dune layers tightened (8 → 5.5, 10 → 6.5), fixing the "cacti a little sparse" note from the theme's debut.
Verified: build ✓ · tsc ✓ · verify 47/47 ✓ · browser: L42 shows a plateau with a stepped edge behind the glass ceiling and denser cacti; L44 OK; no console errors

## 2026-12-13 · new-level · 48 Sandstorm (ease off for one capped kicker, drive through a headwind for the next)
Desert. Two thorn-capped kickers (beams 2.0 and 2.4 m, gaps 6 and 6.3) with a steady headwind (force −8) over the 8 m between them. Ease off for the first beam, then drive hard into the wind for the higher, wider second jump. Tuning: winds of 10–14 left the second gap unsolved; wind 8 with gap 6 was TOO_EASY (one seed in 14 replays, threshold 25); wind 9 was a knife-edge (margin 0%). Wind 8 with gap 6.3 is OK. The second sign overlapped the windsock, so it was dropped and the first now reads "ease off, then lean in".
Verified: build ✓ · tsc ✓ · verify 48/48 ✓ · check 48: OK (learner 3/3, replays [210, 361, 570], hold→ fails x=25.5, casual 0/40) · margin 48: ±0.1 s 50% · clean line · gems 48: all reachable (3 on the line, 1 by probes) · browser: wind streaks over the middle ledge between the beams; no console errors

## 2026-12-13 · effects · Desert wind becomes a sandstorm (dusty tint, warm streaks, skimming grains)
In the desert theme, wind zones get a sandy tint instead of pale blue, sand-coloured streaks with a brown under-stroke, and grains hopping downwind just above the ground (2.2 per metre, faster than the streaks, denser and brighter as the gust strengthens), all in one fill. The ground under each zone is sampled every 0.5 m once per level (`windGround`, cleared on load), so grains follow the terrain without per-frame raycasts. Other themes are unchanged.
Verified: build ✓ · tsc ✓ · verify 48/48 ✓ · browser: L48 shows grains skimming the ledge with warm streaks; L40 (sky) unchanged; no console errors

## 2026-12-13 · new-level · abandoned: 49 Conveyor Rush (capped kicker onto a fast belt, brake against it for a second capped kicker)
Template: Pane Relay with a forward conveyor across the middle ledge instead of the glass. With a belt at 10–12 m/s the ball settles near belt speed whatever you do, so the second gate takes care of itself (TOO_EASY: learner in 3–13 replays, plans of 2 input changes). With a belt at 16 m/s and lower second beams, braking against the belt is all-or-nothing. Beam 2.1 was solved in 8 replays; beam 2.0 was TOO_EASY *and* margin 0%; beam 1.9 was OK but margin 21% with a death `clean` can't trim; beam 1.8 with a longer belt was hard (1/3) with a 19.8 s line. Reverted. Lesson (as with Black Ice): a surface that sets your speed (belt, ice) makes a single speed gate binary. Belts work as obstacles to push through (L33, L38), not as speed-setters before a precise gate.
Verified: reverted · verify 48/48 ✓

## 2026-12-13 · polish · Crystal Spring's "pump too many" gem is now actually reachable
`gems all` still flagged three gems; an earlier entry had kept them as "deliberate skill gems, unproven". This time they were tested. L21's high gem (8.6, 8.2) was out of reach: the saved line peaks at y 5.9 over the mat; L10 R10 pumps peak at 7.0 (the gem needs the ball's centre within 0.95 m, so y ≥ 7.25); full L12 R12 rocks climb to 8–9.8 m, but on the mat's right side (x 10–11). Moved it to (10.4, 8.6): `R4 N19 L10 R2 L1 R11 L12 R12 L12 R12 L12 R12 L30` collects it at t 7.03. Still far above the normal line, so it stays a skill gem. Comment updated. Not fixed: L19's jet-stream gem (25, 11.4) needs y ≥ 10.45 at x 25, but the saved line crosses at 9.4. 40 random ±2-chunk mutations of the line only made the pumping worse (best 7.0), so it's still unproven and needs a smarter search. L26's floor gem remains proven (earlier entry).
Verified: build ✓ · verify 48/48 ✓ · rehash 21 (plan still wins in 8.8 s) · trace of the pumping plan: gem at x 10.2 ✓

## 2026-12-13 · bot · `gems` probes pumping: the saved line cut every second, then full rocks
`gems` only probed hold→, roll-back-left and casual play, so trampoline/rocking skill gems always showed as "check it by hand". After those probes, each level with gems still unaccounted for tries the saved line cut every 10 chunks, followed by four full rocks (`L k R k`, k = 8/10/12/14), then hold→ by default. They run only while gems are missing, and `gems all` still takes ~3.5 s. Result: L21's high pump gem (fixed last iteration) and L26's floor gem (a rocking brake on the ledge) are now proven automatically. Only L19's jet-stream gem (25, 11.4) is still flagged; a by-hand try of six rocks (k 9–13 from three cut points) didn't reach it either.
Verified: build ✓ · tsc ✓ · verify 48/48 ✓ · gems all: 1 flag left (L19), down from 3

## 2026-12-13 · new-level · 49 Rope Relay (soft capped kick, a rope bridge, then a long run-up for a high capped kick)
Forest. The proven two-kicker recipe, with a rope bridge (12 planks over a thorn pit) as the middle part. Kicker 1 has a 2.05 m thorn-capped beam over a 6 m gap, so you ease off. The bridge sags and soaks up speed. A 10 m run-up then leads to kicker 2: a 2.4 m beam over a 6.5 m gap, so you drive hard. Tuning: a 12 m run-up or a 2.1 m first beam was TOO_EASY (5–22 replays). An 8 m run-up or a 6.8 m gap was a knife-edge (6–17%). This setting is the sweet spot. The margin is 28%, mostly in the last gap; still below the ~30% target. Gems: one on the bridge, one behind the start (roll left).
Verified: build ✓ · tsc ✓ · verify 49/49 ✓ · check 49: OK (learner 3/3, replays [59, 66, 56], hold→ fails x=25.7, casual 2/40) · clean: already clean · margin 49: ±0.1 s 28%, ±0.2 s 33% · gems 4/4 · browser: bridge, beams and thorns read clearly at x 38; no console errors

## 2026-12-13 · effects · Takeoffs: grit flung off the lip and an airy lift
Leaving a ramp lip or kicker is the move most levels hinge on, but only the landing had feedback. Game now tracks, feedback-only and reset in load(), whether the ball was grounded last step, the surface it was on, and a 0.6 s cooldown. When it leaves the ground fast and rising (speed > 9, vy > 3.5, not on a loop), it fires two things. `particles.takeoff` throws chips in the surface's colours (grass flecks, grit, ice, sand) off the contact point, trailing the ball, plus a soft puff. `sfx.takeoff(k)` is a quick airy noise lift with a rising sine, scaled by launch speed.
Verified: build ✓ · tsc ✓ · verify 49/49 ✓ · browser: on L49's bot run it fires at x 24.4 and 55.3 (both kicker lips) and 67.8 (unchecked); none in L3's first 9 s; no console errors. Sound traced, not heard

## 2026-12-13 · new-level · 50 Last Light (speed kick, gentle low kick, then rebuild speed to smash the glass)
The final level (cap reached). Night theme. A thorn-capped kicker over a 6 m pit needs a firm run. The second kicker's beam hangs low (1.85 m) over a 5 m gap, so you brake right down and ease under it. Then a 14 m run to a glass wall (strength 14) in front of the star, so you build speed all over again. The first layout put the glass on the ledge *between* the kickers. **Finding:** broken glass stays broken after a respawn, so the learner's lines smashed the pane, died at the second kicker, then held → through the empty frame. Moving the glass last removes that. The same exploit probably exists in L47 Pane Relay (glass between its two kickers) and should be checked in a rework. Tuning: a 1.8 m second beam was a single precise release (±0.2 s 0%); 1.9 was TOO_EASY (5 replays).
Verified: build ✓ · tsc ✓ · verify 50/50 ✓ · check 50: OK (learner 3/3, replays [83, 61, 594], hold→ fails x=44.8, casual 0/40) · clean: already clean (0 deaths) · margin 50: ±0.1 s 63%, ±0.2 s 50% · gems 4/4 · browser: beams, glass and star read clearly at night; no console errors

## 2026-12-13 · rework · Glass panes ahead of you are whole again after a respawn (closes the smash-once-then-skip loophole)
Found last iteration: broken panes stayed broken after a death, so a pane guarding a speed gate in front of a later obstacle could be smashed once, then skipped on the next life by holding → (the learner did exactly that in an early L50 layout; L43 and L47 had the same shape). `GameWorld.restoreGlass(fromX)` now rebuilds the body of every broken pane at or past the respawn point and clears its crack. Game calls it in doRespawn, with a faint sparkle per restored pane. Panes behind an active checkpoint stay broken. Load already rebuilt the world, so a fresh run is unchanged. L43 Loop and Pane was borderline TOO_EASY after the change ([23, 75, 72]). Its pane strength is a cliff (18.2 too easy, 18.5 unsolved), and a 0.1 m lower beam was unsolved, so the kicker beam came down 0.05 m (bottom −0.85).
Verified: build ✓ · tsc ✓ · verify 50/50 ✓ · check on every level with glass: 20, 21, 22, 30, 35, 39, 42, 43, 47, 50 all OK (43: learner 3/3, replays [44, 75, 270], hold→ fails x=51.4, casual 0/40; margin 58%) · browser: holding → on L43 smashes the pane at x 39 and dies at the kicker; after the respawn the pane is whole; no console errors

## 2026-12-13 · visuals · Level select: gold 3-star cards, a glowing "next" card, a finale ribbon
With the list final at 50, the grid needed some way to read your progress at a glance. Cards with 3 stars get a gold frame and a slow glint across them. The next level to play (unlocked, not cleared) breathes a soft yellow glow. Level 50 wears a corner "finale" ribbon. The tally line turns gold once all 50 are cleared and gets a ✨ when every star is earned. Reduced motion: no glint, and a steady glow instead of the pulse.
Verified: build ✓ · tsc ✓ · verify 50/50 ✓ · browser: real progress puts the glow on card 18 (computed animation nextGlow; ring visible); 3-star gold shows on a card that has 3 stars and on cards forced for preview; the finale ribbon is legible and card 50's stars stay inside it; no console errors

## 2026-12-13 · rework · abandoned: lift Rope Relay's 28% margin
Tried to widen L49's last jump, where most failed nudges fall short (thorns x55–61). Raising the second beam (2.5, 2.6) or lowering it (2.1–2.3) changed nothing: the launch off kicker 2 never reaches the beam, so the gate is purely "carry enough speed off the bridge". The gap length is a cliff: 6.2–6.3 m was TOO_EASY (5 replays, margin 73–75%); 6.4 m was OK but still 28%; 6.45 m was TOO_EASY on one seed (21 replays) at 45%; 6.5 m (current) is OK at 28%. Reverted. If retried, the lever is the run-up and the bridge (a shorter bridge soaks less speed), not the beam. The beam could also come down until the launch actually brushes it, making the gate a true window.
Verified: reverted · verify 50/50 ✓

## 2026-12-13 · mechanic · abandoned: crumbling ledges (into Rope Relay → "Crumble Relay")
Built a `crumble` object: a stone slab, tagged as ground, that gives way `delay` s after the ball first rests on it (timer from world time, so deterministic), restored on respawn like glass, with a trembling, tumbling render and gritty sounds. Hosted it in L49 in place of the rope bridge. It didn't bite. The bridge was what soaked speed, so without it the level was TOO_EASY (learner 3 replays on every seed) at every setting tried: 2 m slabs with a 0.4 s delay; 2 m and 1 m slabs with 0.1–0.2 s; one 12 m causeway with a 0.9–1.6 s deadline; last gap widened to 7.5–8 m. The fast line crosses long before anything falls, and the first beam is the only real gate. (A trace that looked like slabs snagging at their seams was the plan braking.) Reverted everything. If retried, crumble needs a layout where you must arrive *slow*: right after a speed cap, or as a ledge you'd otherwise stop on to wait (a ferry, a lift, a pendulum).
Verified: reverted · build ✓ · verify 50/50 ✓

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

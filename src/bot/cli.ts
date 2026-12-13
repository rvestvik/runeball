// Node CLI for the learning bot. Run via `npm run bot -- <command>` (see tools/bot.mjs).
//
//   learn  <n|all> [--budget 3000] [--seed 1] [--polish 400]   learn plans and save the wins
//   check  <n|all> [--budget 4000] [--seeds 3]               difficulty verdict (OK / TOO_EASY / UNSOLVED)
//   verify                                                   replay every saved solution
//   play   <n> [plan]                                        replay one plan and print the result
//   trace  <n> [plan] [--every 0.25] [--from X] [--to X]     replay a plan, printing position/velocity samples,
//                                                            deaths, gems and checkpoints (default: saved plan)
//   quick  <n|all>                                           hold→ and casual-play baselines only (no learner):
//                                                            a fast first look while tuning a level
//                                                            (a hold→ win "after N deaths" means retries beat a timing
//                                                            gate: add something hold→ fails every time; casual wins
//                                                            show how many were clean)
//   margin <n|all>                                           how forgiving the saved line is: every input change
//                                                            nudged ±0.1 s / ±0.2 s, how many still win, and the
//                                                            tight spots where both 0.1 s nudges fail, plus where
//                                                            the failed nudges die, named by the thorns/water/fall that
//                                                            killed them (`--why`: one line per tight spot)
//   gems   <n|all>                                           which gems are reachable: those the saved line takes, then
//                                                            probe runs (hold→, roll back left first, casual play) for
//                                                            the rest; gems nothing reaches are flagged for a look by hand
//                                                            (and pumping: the saved line cut every second, then rocks)
//   rehash <n|all>                                           after a cosmetic edit (gem, sign, theme): re-stamp a
//                                                            stale saved solution with the level's new hash, only if
//                                                            its plan still wins. Not for physics changes: re-run check
//   clean <n|all>                                            saved lines that die and then win from the restart: drop
//                                                            the opening chunks up to the respawn, so the plan wins
//                                                            without dying (what watch() shows, and what margin nudges)
//
// Levels are numbered from 1 like the in-game HUD. Solutions live in src/levels/solutions.json.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../levels';
import { learn, type LearnOpts, type LearnResult } from './learn';
import { assess, casualPlan, DIFFICULTY, type Assessment } from './assess';
import { runPlan, type RunResult } from './sim';
import { CHUNK, decodePlan, encodePlan, levelHash } from './plan';

export interface SolutionEntry {
  hash: string;
  plan: string;
  /** game time of the solution, seconds */
  time: number;
  deaths: number;
  verdict?: string;
}
export interface SolutionFile {
  chunk: number;
  levels: Record<string, SolutionEntry>;
}

interface LearnTask {
  level: number;
  opts: Omit<LearnOpts, 'onProgress' | 'start'> & { start?: string };
}

// ---------- worker side ----------
if (!isMainThread && parentPort) {
  const t = workerData as LearnTask;
  const res = learn(LEVELS[t.level], { ...t.opts, start: t.opts.start ? decodePlan(t.opts.start) : undefined });
  parentPort.postMessage(res);
}

// ---------- main side ----------
const fmt = (n: number) => n.toFixed(1);

function parseArgs(argv: string[]) {
  const pos: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '1';
      flags[k] = v;
    } else pos.push(argv[i]);
  }
  return { pos, flags };
}

function levelsFor(target: string | undefined): number[] {
  if (!target || target === 'all') return LEVELS.map((_, i) => i);
  return target.split(',').map((s) => {
    const n = parseInt(s, 10);
    if (!(n >= 1 && n <= LEVELS.length)) throw new Error(`no level ${s} (1..${LEVELS.length})`);
    return n - 1;
  });
}

/** run learner tasks across CPU cores */
async function runPool(tasks: LearnTask[], self: string): Promise<LearnResult[]> {
  const out: LearnResult[] = new Array(tasks.length);
  let next = 0;
  const width = Math.max(1, Math.min(tasks.length, availableParallelism() - 1));
  const lane = async () => {
    while (next < tasks.length) {
      const i = next++;
      out[i] = await new Promise<LearnResult>((resolve, reject) => {
        const w = new Worker(self, { workerData: tasks[i] });
        w.once('message', resolve);
        w.once('error', reject);
      });
    }
  };
  await Promise.all(Array.from({ length: width }, lane));
  return out;
}

/** hold→ outcome; a win that needed deaths is retry luck against a timing gate, so say where it died */
function holdText(r: RunResult, win = 'WINS') {
  if (!r.won) return `fails x=${fmt(r.maxX)}`;
  if (!r.deaths) return `${win} clean`;
  const at = [...new Set(r.deathAt.map((d) => Math.round(d.x)))].slice(0, 4).map((x) => `x≈${x}`).join(' ');
  return `${win} after ${r.deaths} death${r.deaths > 1 ? 's' : ''} (${at}: retries beat a timing gate)`;
}

export async function main(argv: string[], self: string, solutionsPath: string) {
  const { pos, flags } = parseArgs(argv);
  const cmd = pos[0];
  const load = (): SolutionFile => {
    try {
      return JSON.parse(readFileSync(solutionsPath, 'utf8'));
    } catch {
      return { chunk: CHUNK, levels: {} };
    }
  };
  const store = load();
  const save = () => writeFileSync(solutionsPath, JSON.stringify(store, null, 2) + '\n');
  const record = (i: number, r: LearnResult, verdict?: string) => {
    const lv = LEVELS[i];
    const prev = store.levels[lv.name];
    const fresh = prev && prev.hash === levelHash(lv);
    // keep a faster existing solution for an unchanged level
    if (fresh && prev.time <= r.result.steps / 60 + 1e-6 && runPlan(lv, decodePlan(prev.plan)).won) {
      if (verdict) prev.verdict = verdict;
      return false;
    }
    store.levels[lv.name] = { hash: levelHash(lv), plan: encodePlan(r.plan), time: +(r.result.steps / 60).toFixed(2), deaths: r.result.deaths, verdict };
    return true;
  };

  if (cmd === 'learn') {
    const idx = levelsFor(pos[1]);
    const budget = +(flags.budget ?? 3000);
    const seed = +(flags.seed ?? 1);
    const polish = +(flags.polish ?? 400);
    const t0 = Date.now();
    const res = await runPool(
      idx.map((level) => ({ level, opts: { budget, seed, polish, start: store.levels[LEVELS[level].name]?.plan } })),
      self,
    );
    let failed = 0;
    idx.forEach((i, k) => {
      const r = res[k];
      const name = `${i + 1} · ${LEVELS[i].name}`;
      if (r.won) {
        const saved = !flags['no-save'] && record(i, r);
        console.log(`✓ ${name}: won in ${fmt(r.result.steps / 60)}s, ${r.result.deaths} deaths, solved after ${r.solvedAt} replays${saved ? ' (saved)' : ''}`);
      } else {
        failed++;
        console.log(`✗ ${name}: not solved in ${r.evals} replays, best x=${fmt(r.result.maxX)} (${r.result.end})`);
      }
    });
    if (!flags['no-save']) save();
    console.log(`done in ${fmt((Date.now() - t0) / 1000)}s`);
    return failed ? 1 : 0;
  }

  if (cmd === 'check') {
    const idx = levelsFor(pos[1]);
    const budget = +(flags.budget ?? DIFFICULTY.budget);
    const seeds = +(flags.seeds ?? DIFFICULTY.seeds);
    const polish = +(flags.polish ?? 400);
    const t0 = Date.now();
    const tasks: LearnTask[] = [];
    for (const level of idx) for (let s = 1; s <= seeds; s++) tasks.push({ level, opts: { budget, seed: s, polish } });
    const res = await runPool(tasks, self);
    let bad = 0;
    idx.forEach((i, k) => {
      const lv = LEVELS[i];
      const a: Assessment = assess(lv, res.slice(k * seeds, (k + 1) * seeds));
      const easyOk = a.verdict === 'TOO_EASY' && lv.tutorial;
      if (a.verdict === 'UNSOLVED' || (a.verdict === 'TOO_EASY' && !lv.tutorial)) bad++;
      const tag = easyOk ? 'TOO_EASY (tutorial: allowed)' : a.verdict;
      console.log(`${a.verdict === 'OK' || easyOk ? '✓' : '✗'} ${i + 1} · ${lv.name}: ${tag}`);
      console.log(
        `    learner ${a.solvedSeeds}/${a.seeds} seeds, replays-to-solve [${a.solveReplays.map((n) => n ?? '—').join(', ')}]` +
          ` · hold→ ${holdText(a.holdRight, 'wins')} · casual ${a.casualWins}/${a.casualTrials}` +
          (a.best?.won ? ` · best ${fmt(a.best.result.steps / 60)}s` : ''),
      );
      for (const r of a.reasons) console.log(`    - ${r}`);
      if (a.best?.won) record(i, a.best, a.verdict);
    });
    save();
    console.log(`done in ${fmt((Date.now() - t0) / 1000)}s`);
    return bad ? 1 : 0;
  }

  if (cmd === 'verify') {
    let bad = 0;
    LEVELS.forEach((lv, i) => {
      const name = `${i + 1} · ${lv.name}`;
      const s = store.levels[lv.name];
      if (!s) {
        bad++;
        console.log(`✗ ${name}: no saved solution (run: npm run bot -- learn ${i + 1})`);
        return;
      }
      const r = runPlan(lv, decodePlan(s.plan));
      const stale = s.hash !== levelHash(lv) ? ` [level changed since solved; cosmetic edit? npm run bot -- rehash ${i + 1}]` : '';
      if (r.won) console.log(`✓ ${name}: ${fmt(r.steps / 60)}s, ${r.deaths} deaths${stale}`);
      else {
        bad++;
        console.log(`✗ ${name}: saved plan no longer wins (x=${fmt(r.maxX)}, ${r.end})${stale} (run: npm run bot -- learn ${i + 1})`);
      }
    });
    return bad ? 1 : 0;
  }

  if (cmd === 'rehash') {
    let bad = 0;
    let changed = 0;
    for (const i of levelsFor(pos[1])) {
      const lv = LEVELS[i];
      const name = `${i + 1} · ${lv.name}`;
      const s = store.levels[lv.name];
      const h = levelHash(lv);
      if (!s) {
        if (pos[1] !== 'all') {
          bad++;
          console.log(`✗ ${name}: no saved solution`);
        }
        continue;
      }
      if (s.hash === h) {
        if (pos[1] !== 'all') console.log(`· ${name}: already current`);
        continue;
      }
      const r = runPlan(lv, decodePlan(s.plan));
      if (!r.won) {
        bad++;
        console.log(`✗ ${name}: saved plan no longer wins (x=${fmt(r.maxX)}, ${r.end}), so the edit changed the play: run check ${i + 1}`);
        continue;
      }
      console.log(`✓ ${name}: ${s.hash} → ${h} (plan still wins in ${fmt(r.steps / 60)}s, ${r.deaths} deaths)`);
      s.hash = h;
      s.time = +(r.steps / 60).toFixed(2);
      s.deaths = r.deaths;
      changed++;
    }
    if (changed) save();
    return bad ? 1 : 0;
  }

  if (cmd === 'clean') {
    let changed = 0;
    for (const i of levelsFor(pos[1])) {
      const lv = LEVELS[i];
      const name = `${i + 1} · ${lv.name}`;
      const s = store.levels[lv.name];
      if (!s || !s.deaths) {
        if (pos[1] !== 'all') console.log(`· ${name}: ${s ? 'already clean' : 'no saved solution'}`);
        continue;
      }
      const plan = decodePlan(s.plan);
      // the restart replays the level from scratch, so some suffix of the plan is a clean run on its own when
      // nothing timed re-phases on respawn: try every cut and keep the fastest clean win
      let best: { k: number; steps: number; gems: number } | null = null;
      for (let k = 1; k < plan.length; k++) {
        const r = runPlan(lv, plan.slice(k));
        if (r.won && !r.deaths && (!best || r.steps < best.steps)) best = { k, steps: r.steps, gems: r.gems };
      }
      if (!best) {
        console.log(`✗ ${name}: ${s.deaths} death(s), and no cut of the plan wins cleanly (it restarts at a checkpoint, or timed objects re-phase): left as is`);
        continue;
      }
      const before = s.time;
      s.plan = encodePlan(plan.slice(best.k));
      s.time = +(best.steps / 60).toFixed(2);
      s.deaths = 0;
      changed++;
      console.log(`✓ ${name}: dropped ${best.k} opening chunks · ${fmt(before)}s with deaths → ${fmt(s.time)}s clean (${best.gems} gems)`);
    }
    if (changed) save();
    return 0;
  }

  if (cmd === 'play') {
    const [i] = levelsFor(pos[1]);
    const text = pos.slice(2).join(' ') || store.levels[LEVELS[i].name]?.plan || '';
    const r = runPlan(LEVELS[i], decodePlan(text));
    console.log(JSON.stringify({ level: i + 1, plan: text || '(hold right)', ...r, time: +(r.steps / 60).toFixed(2) }));
    return r.won ? 0 : 1;
  }

  if (cmd === 'trace') {
    const [i] = levelsFor(pos[1]);
    const text = pos.slice(2).join(' ') || store.levels[LEVELS[i].name]?.plan || '';
    const every = Math.max(1, Math.round(+(flags.every ?? 0.25) * 60));
    const from = +(flags.from ?? -Infinity);
    const to = +(flags.to ?? Infinity);
    let deaths = 0;
    let gems = 0;
    let respawn = '';
    const r = runPlan(LEVELS[i], decodePlan(text), {
      onStep(g) {
        const b = g.world.ball;
        const p = b.getPosition();
        const v = b.getLinearVelocity();
        const t = (g.steps / 60).toFixed(2);
        if (g.deaths !== deaths) {
          deaths = g.deaths;
          console.log(`  ✗ death #${deaths} at t=${t} x=${fmt(p.x)} y=${fmt(p.y)}`);
        }
        if (g.gems !== gems) {
          gems = g.gems;
          console.log(`  ◆ gem ${gems}/${g.world.gemTotal} at t=${t} x=${fmt(p.x)}`);
        }
        const cp = g.world.ents.find((e) => e.kind === 'checkpoint' && e.active);
        const key = cp && cp.kind === 'checkpoint' ? `${cp.x}` : '';
        if (key !== respawn) {
          respawn = key;
          if (key) console.log(`  ⚑ checkpoint x=${key} at t=${t}`);
        }
        if (g.steps % every === 0 && b.isActive() && p.x >= from && p.x <= to) {
          console.log(`t=${t} x=${fmt(p.x)} y=${fmt(p.y)} vx=${fmt(v.x)} vy=${fmt(v.y)}`);
        }
      },
    });
    console.log(`${r.won ? 'WON' : r.end.toUpperCase()} in ${fmt(r.steps / 60)}s · deaths ${r.deaths} · gems ${r.gems}/${r.gemTotal} · max x ${fmt(r.maxX)}`);
    return r.won ? 0 : 1;
  }

  if (cmd === 'quick') {
    const idx = levelsFor(pos[1]);
    for (const i of idx) {
      const lv = LEVELS[i];
      const hold = runPlan(lv, []);
      const fails: number[] = [];
      let wins = 0;
      let clean = 0;
      for (let k = 0; k < DIFFICULTY.casualTrials; k++) {
        const r = runPlan(lv, casualPlan(k + 1));
        if (r.won) {
          wins++;
          if (!r.deaths) clean++;
        } else fails.push(r.maxX > lv.star[0] + 1 ? Infinity : Math.round(r.maxX));
      }
      const easy = hold.won || wins / DIFFICULTY.casualTrials >= DIFFICULTY.maxCasualWinRate;
      // where naive play gets stuck, most common first: the level's real obstacles
      const stuck = new Map<number, number>();
      // a run whose furthest x is past the star went over it without touching it: say so, not "stuck"
      for (const x of fails) {
        const key = x === Infinity ? x : Math.round(x / 5) * 5;
        stuck.set(key, (stuck.get(key) ?? 0) + 1);
      }
      const top = [...stuck]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([x, n]) => (x === Infinity ? `overshot the star×${n}` : `x≈${x}×${n}`))
        .join(' ');
      console.log(
        `${easy && !lv.tutorial ? '✗' : '·'} ${i + 1} · ${lv.name}${lv.tutorial ? ' (tutorial)' : ''}: hold→ ${holdText(hold)} · casual ${wins}/${DIFFICULTY.casualTrials}` +
          (wins ? ` (${clean} clean)` : '') +
          (top ? ` · stuck at ${top}` : ''),
      );
    }
    return 0;
  }

  if (cmd === 'gems') {
    // probes for gems off the saved line: hold→, roll back left for a while first, and casual play; then,
    // per level, pumping: the saved line cut every second, followed by four full rocks (L k R k)
    const probes: [string, string][] = [['hold→', '']];
    for (const k of [20, 40, 70, 110]) probes.push([`L${k} R300`, `L${k} R300`]);
    for (let k = 0; k < DIFFICULTY.casualTrials; k++) probes.push([`casual #${k + 1}`, encodePlan(casualPlan(k + 1))]);
    let flagged = 0;
    for (const i of levelsFor(pos[1])) {
      const lv = LEVELS[i];
      const gemsOf = (plan: string) => {
        const got = new Set<number>();
        runPlan(lv, decodePlan(plan), {
          onStep(g) {
            let k = 0;
            for (const e of g.world.ents) if (e.kind === 'gem') (e.taken && got.add(k), k++);
          },
        });
        return got;
      };
      const all = lv.objects.filter((o) => o.type === 'gem') as { x: number; y: number }[];
      const saved = store.levels[lv.name]?.plan;
      const line = saved !== undefined ? gemsOf(saved) : new Set<number>();
      const by = new Map<number, string>();
      const pumps: [string, string][] = [];
      if (saved !== undefined) {
        const acts = decodePlan(saved);
        for (let cut = 0; cut <= acts.length; cut += 10) {
          const head = encodePlan(acts.slice(0, cut));
          for (const k of [8, 10, 12, 14]) {
            const rock = Array(4).fill(`L${k} R${k}`).join(' ');
            pumps.push([`pumping (${head || 'start'} then ${rock})`, `${head} ${rock}`.trim()]);
          }
        }
      }
      for (const [name, plan] of [...probes, ...pumps]) {
        if (line.size + by.size >= all.length) break;
        for (const k of gemsOf(plan)) if (!line.has(k) && !by.has(k)) by.set(k, name);
      }
      const lost = all.map((_, k) => k).filter((k) => !line.has(k) && !by.has(k));
      flagged += lost.length;
      console.log(
        `${lost.length ? '!' : '✓'} ${i + 1} · ${lv.name}: ${line.size}/${all.length} on the saved line` +
          (saved === undefined ? ' (no saved solution)' : '') +
          (by.size ? ` · ${by.size} by probes` : '') +
          (lost.length ? ` · ${lost.length} not reached by any probe` : ''),
      );
      for (const [k, name] of by) console.log(`    ◆ (${fmt(all[k].x)}, ${fmt(all[k].y)}) by ${name}`);
      for (const k of lost) console.log(`    ? (${fmt(all[k].x)}, ${fmt(all[k].y)}) not reached: check it by hand`);
    }
    if (pos[1] === 'all') console.log(`${flagged} gem(s) not reached by the saved line or any probe`);
    return 0;
  }

  if (cmd === 'margin') {
    // for `margin all`: every level's ±0.1 s score, ranked at the end so knife-edges stand out
    const scores: { i: number; name: string; p1: number }[] = [];
    for (const i of levelsFor(pos[1])) {
      const lv = LEVELS[i];
      const text = store.levels[lv.name]?.plan;
      if (text === undefined) {
        console.log(`? ${i + 1} · ${lv.name}: no saved solution`);
        continue;
      }
      const plan = decodePlan(text);
      // ball x at every step of the saved line, so tight spots can say where the ball is
      const lineX: number[] = [];
      if (!runPlan(lv, plan, { onStep: (g) => void (lineX[g.steps] = g.world.ball.getPosition().x) }).won) {
        console.log(`✗ ${i + 1} · ${lv.name}: saved solution no longer wins`);
        continue;
      }
      const xAt = (t: number) => lineX[Math.min(lineX.length - 1, Math.max(1, Math.round(t * 60)))] ?? 0;
      // what killed a failed nudge: the nearest thorn strip or water to the death spot, else a fall
      const hazards: { name: string; x0: number; x1: number; y: number }[] = [];
      for (const o of lv.objects) {
        if (o.type === 'spikes') hazards.push({ name: o.down ? 'ceiling thorns' : 'thorns', x0: o.x - o.width / 2, x1: o.x + o.width / 2, y: o.y });
        else if (o.type === 'water') hazards.push({ name: 'water', x0: o.x0, x1: o.x1, y: o.y1 });
      }
      const killer = (x: number, y: number) => {
        let best = '';
        let bd = 3; // only blame a hazard within 3 m
        for (const h of hazards) {
          const dx = x < h.x0 ? h.x0 - x : x > h.x1 ? x - h.x1 : 0;
          const d = Math.hypot(dx, y - h.y);
          if (d < bd) {
            bd = d;
            best = `${h.name} x${fmt(h.x0)}–${fmt(h.x1)}`;
          }
        }
        return best || (y < lv.killY + 3 ? `fell at x${fmt(x)}` : `died at x${fmt(x)}`);
      };
      // change points: where the action differs from the previous one; the plan's end counts too,
      // since the ball then holds right
      const acts = [...plan, 1 as const];
      const cuts: number[] = [];
      for (let k = 1; k < acts.length; k++) if (acts[k] !== acts[k - 1]) cuts.push(k);
      // move the change point by d chunks: later = the earlier action runs on, sooner = the later one starts early
      const shifted = (cut: number, d: number) => {
        const p = acts.slice();
        if (d > 0) for (let k = cut; k < Math.min(p.length, cut + d); k++) p[k] = acts[cut - 1];
        else for (let k = Math.max(0, cut + d); k < cut; k++) p[k] = acts[cut];
        return p;
      };
      const wins = { 1: 0, 2: 0 };
      const tight: string[] = [];
      const why: string[] = [];
      // where failed nudges end: the first death after the nudge (the saved line may die earlier on its own),
      // else the furthest x of the stall/timeout. Bucketed to 5 m for the summary
      const fails = new Map<string, number>();
      const failAt = (r: ReturnType<typeof runPlan>, from: number) => {
        const d = r.deathAt.find((e) => e.t >= from);
        if (d) {
          const k = killer(d.x, d.y);
          return { key: k, s: `${k} (t${fmt(d.t)})` };
        }
        if (r.maxX > lv.star[0] + 1) return { key: 'overshot the star', s: `overshot the star (furthest x${fmt(r.maxX)})` };
        const k = `${r.end} at x≈${Math.round(r.maxX / 5) * 5}`;
        return { key: k, s: `${r.end} at x${fmt(r.maxX)}` };
      };
      const NAMES = { [-1]: 'L', 0: 'N', 1: 'R' } as Record<number, string>;
      for (const cut of cuts) {
        const ok: Record<number, boolean> = {};
        const notes: Record<number, string> = {};
        for (const d of [-2, -1, 1, 2]) {
          const r = runPlan(lv, shifted(cut, d));
          ok[d] = r.won;
          if (ok[d]) wins[Math.abs(d) as 1 | 2]++;
          else {
            const f = failAt(r, (cut + Math.min(0, d)) / 10);
            fails.set(f.key, (fails.get(f.key) ?? 0) + 1);
            notes[d] = f.s;
          }
        }
        if (!ok[-1] && !ok[1]) {
          tight.push(`${fmt(cut / 10)}s (x${Math.round(xAt(cut / 10))})`);
          why.push(`    ${fmt(cut / 10)}s at x${fmt(xAt(cut / 10))} ${NAMES[acts[cut - 1]]}→${NAMES[acts[cut]]}: sooner ${notes[-1]} · later ${notes[1]}`);
        }
      }
      const n = cuts.length * 2;
      const pct = (w: number) => `${Math.round((100 * w) / Math.max(1, n))}%`;
      if (cuts.length) scores.push({ i, name: lv.name, p1: Math.round((100 * wins[1]) / n) });
      console.log(
        `${tight.length ? '!' : '·'} ${i + 1} · ${lv.name}: ${cuts.length} input changes · ±0.1s wins ${pct(wins[1])} · ±0.2s wins ${pct(wins[2])}` +
          (tight.length ? ` · tight at ${tight.slice(0, 6).join(', ')}${tight.length > 6 ? ' …' : ''}` : ''),
      );
      if (fails.size) {
        const top = [...fails].sort((a, b) => b[1] - a[1]).slice(0, 4);
        console.log(`    failed nudges end at: ${top.map(([k, n]) => `${k} ×${n}`).join(' · ')}`);
      }
      if (flags.why) for (const l of why) console.log(l);
    }
    if (pos[1] === 'all' && scores.length) {
      scores.sort((a, b) => a.p1 - b.p1);
      const edge = scores.filter((s) => s.p1 < 30);
      console.log(`\nlowest margins (±0.1 s): ${scores.slice(0, 6).map((s) => `${s.i + 1} ${s.name} ${s.p1}%`).join(' · ')}`);
      console.log(
        edge.length
          ? `${edge.length} knife-edge level(s) under 30%: ${edge.map((s) => `${s.i + 1} ${s.name}`).join(', ')}`
          : `no knife-edge levels (all ≥ 30%); median ${scores[scores.length >> 1].p1}%`,
      );
    }
    return 0;
  }

  console.log(`usage: npm run bot -- <learn|check|verify|play|trace|quick|margin> [level|all] [--budget N] [--seed N] [--seeds N] [--polish N] [--no-save]`);
  return cmd ? 1 : 0;
}

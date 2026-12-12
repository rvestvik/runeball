// Node CLI for the learning bot. Run via `npm run bot -- <command>` (see tools/bot.mjs).
//
//   learn  <n|all> [--budget 3000] [--seed 1] [--polish 400]   learn plans and save the wins
//   check  <n|all> [--budget 4000] [--seeds 3]               difficulty verdict (OK / TOO_EASY / UNSOLVED)
//   verify                                                   replay every saved solution
//   play   <n> [plan]                                        replay one plan and print the result
//
// Levels are numbered from 1 like the in-game HUD. Solutions live in src/levels/solutions.json.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../levels';
import { learn, type LearnOpts, type LearnResult } from './learn';
import { assess, DIFFICULTY, type Assessment } from './assess';
import { runPlan } from './sim';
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
          ` · hold→ ${a.holdRight.won ? 'wins' : `fails at x=${fmt(a.holdRight.maxX)}`} · casual ${a.casualWins}/${a.casualTrials}` +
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
      const stale = s.hash !== levelHash(lv) ? ' [level changed since solved]' : '';
      if (r.won) console.log(`✓ ${name}: ${fmt(r.steps / 60)}s, ${r.deaths} deaths${stale}`);
      else {
        bad++;
        console.log(`✗ ${name}: saved plan no longer wins (x=${fmt(r.maxX)}, ${r.end})${stale} (run: npm run bot -- learn ${i + 1})`);
      }
    });
    return bad ? 1 : 0;
  }

  if (cmd === 'play') {
    const [i] = levelsFor(pos[1]);
    const text = pos.slice(2).join(' ') || store.levels[LEVELS[i].name]?.plan || '';
    const r = runPlan(LEVELS[i], decodePlan(text));
    console.log(JSON.stringify({ level: i + 1, plan: text || '(hold right)', ...r, time: +(r.steps / 60).toFixed(2) }));
    return r.won ? 0 : 1;
  }

  console.log(`usage: npm run bot -- <learn|check|verify|play> [level|all] [--budget N] [--seed N] [--seeds N] [--polish N] [--no-save]`);
  return cmd ? 1 : 0;
}

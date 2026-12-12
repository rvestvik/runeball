// Learns an input plan for a level by search over replays (the physics is deterministic,
// so a plan always plays out the same way).
//
// Strategy: keep a small elite of the best plans so far. Each step takes one parent and
// edits it near where it went wrong: the last death, or where it stopped making progress.
// It then replays the child from the start and keeps it if it scores better. Edits overwrite,
// insert or delete short runs of inputs, so the bot can learn to wait for a platform, back
// up for a run-up, or brake before a drop.
import type { Act } from '../game/Game';
import type { LevelDef } from '../levels/types';
import { CHUNK } from './plan';
import { runPlan, score, type RunResult } from './sim';

export interface LearnOpts {
  /** maximum number of replays */
  budget?: number;
  seed?: number;
  /** extra replays after the first win, spent on finding a faster run */
  polish?: number;
  /** longest run (game seconds) a plan may take */
  maxTime?: number;
  /** a plan to start from (for example a stale saved solution) */
  start?: Act[];
  onProgress?: (msg: string) => void;
}

export interface LearnResult {
  won: boolean;
  plan: Act[];
  result: RunResult;
  evals: number;
  /** replay count when the first win was found */
  solvedAt: number | null;
}

interface Cand {
  plan: Act[];
  res: RunResult;
  sc: number;
}

const ELITE = 12;

export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function learn(level: LevelDef, o: LearnOpts = {}): LearnResult {
  const R = rng(o.seed ?? 1);
  const budget = o.budget ?? 3000;
  const polish = o.polish ?? 0;
  const maxTime = o.maxTime ?? 90;
  const elite: Cand[] = [];
  let evals = 0;
  let solvedAt: number | null = null;
  let lastImprove = 0;

  const act = (): Act => {
    const r = R();
    return r < 0.45 ? 1 : r < 0.8 ? 0 : -1;
  };

  const tryPlan = (plan: Act[]) => {
    // the tail after a plan is "hold right", so trailing R's are redundant
    while (plan.length && plan[plan.length - 1] === 1) plan.pop();
    evals++;
    const res = runPlan(level, plan, { maxTime });
    // inputs after the win never matter
    if (res.won) plan.length = Math.min(plan.length, Math.ceil(res.steps / CHUNK));
    const sc = score(res);
    if (res.won && solvedAt === null) {
      solvedAt = evals;
      o.onProgress?.(`solved after ${evals} replays (${(res.steps / 60).toFixed(1)}s, ${res.deaths} deaths)`);
    }
    if (elite.length < ELITE || sc > elite[elite.length - 1].sc) {
      if (elite.some((c) => c.sc === sc)) return;
      if (!elite.length || sc > elite[0].sc) {
        lastImprove = evals;
        if (!res.won) o.onProgress?.(`#${evals} best x=${res.maxX.toFixed(1)} deaths=${res.deaths} ${res.end}`);
      }
      elite.push({ plan, res, sc });
      elite.sort((a, b) => b.sc - a.sc);
      if (elite.length > ELITE) elite.pop();
    }
  };

  const mutate = (p: Cand): Act[] => {
    const plan = p.plan.slice();
    const r = p.res;
    // focus on the moment things went wrong
    let failStep: number;
    if (r.won) failStep = r.deaths && R() < 0.6 ? r.lastDeathStep : Math.floor(R() * r.steps);
    else if (r.lastDeathStep >= r.stepAtMaxX - 30 && r.lastDeathStep > 0) failStep = r.lastDeathStep;
    else failStep = r.stepAtMaxX;
    const F = Math.max(1, Math.floor(failStep / CHUNK));
    while (plan.length < F + 2) plan.push(1);
    const back = Math.floor(R() ** 1.6 * Math.min(F, 80));
    const pos = Math.max(0, F - back);
    const op = R();
    if (op < 0.42) {
      // overwrite a run
      const len = 1 + Math.floor(R() * 14);
      const a = act();
      for (let i = pos; i < pos + len; i++) plan[i] = a;
    } else if (op < 0.64) {
      // insert a run (wait / back up), shifting the rest later
      const len = 1 + Math.floor(R() * 20);
      const a: Act = R() < 0.6 ? 0 : R() < 0.5 ? -1 : 1;
      plan.splice(pos, 0, ...Array<Act>(len).fill(a));
    } else if (op < 0.8) {
      // delete a run, shifting the rest earlier
      plan.splice(pos, 1 + Math.floor(R() * 10));
    } else if (op < 0.9) {
      // scattered flips around the focus
      const n = 1 + Math.floor(R() * 5);
      for (let k = 0; k < n; k++) {
        const i = Math.max(0, pos - 20 + Math.floor(R() * 30));
        while (plan.length <= i) plan.push(1);
        plan[i] = act();
      }
    } else {
      // copy a stretch from another elite plan (crossover)
      const other = elite[Math.floor(R() * elite.length)].plan;
      const len = 5 + Math.floor(R() * 40);
      for (let i = pos; i < pos + len && i < other.length; i++) plan[i] = other[i];
    }
    return plan;
  };

  // seeds: hold right, hold right with periodic pauses, a few random plans
  tryPlan(o.start ? o.start.slice() : []);
  tryPlan([]);
  for (const every of [20, 40]) {
    const plan: Act[] = [];
    for (let i = 0; i < 600; i++) plan.push(i % every < every - 6 ? 1 : 0);
    tryPlan(plan);
  }
  for (let k = 0; k < 4; k++) {
    const plan: Act[] = [];
    while (plan.length < 300) {
      const a = act();
      const n = 2 + Math.floor(R() * 20);
      for (let i = 0; i < n; i++) plan.push(a);
    }
    tryPlan(plan);
  }

  while (evals < budget) {
    if (solvedAt !== null && evals >= solvedAt + polish) break;
    // restart pressure: when stuck for long, mutate from anywhere in the elite, not just the top
    const stuck = evals - lastImprove > 300;
    const idx = Math.floor((stuck ? R() : R() ** 2.5) * elite.length);
    tryPlan(mutate(elite[idx]));
  }

  const best = elite[0];
  return { won: best.res.won, plan: best.plan, result: best.res, evals, solvedAt };
}

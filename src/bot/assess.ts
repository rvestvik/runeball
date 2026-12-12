// Difficulty gate for levels: the learning bot must be able to finish a level,
// but naive play must not (otherwise the level is "too easy").
import type { Act } from '../game/Game';
import type { LevelDef } from '../levels/types';
import { rng, type LearnResult } from './learn';
import { runPlan, type RunResult } from './sim';

export const DIFFICULTY = {
  /** replays the learner gets per seed */
  budget: 4000,
  /** independent learner runs; at least one must win */
  seeds: 3,
  /** "casual player" random plans tried */
  casualTrials: 40,
  /** too easy if this share of casual plans win */
  maxCasualWinRate: 0.15,
  /** too easy if the learner's fastest solve needs fewer replays than this */
  minReplaysToSolve: 25,
};

export type Verdict = 'OK' | 'TOO_EASY' | 'UNSOLVED';

export interface Assessment {
  verdict: Verdict;
  reasons: string[];
  holdRight: RunResult;
  casualWins: number;
  casualTrials: number;
  solvedSeeds: number;
  seeds: number;
  /** replays-to-solve per seed (null = not solved) */
  solveReplays: (number | null)[];
  best: LearnResult | null;
}

/** a mashing player: mostly right, with random pauses and taps left */
export function casualPlan(seed: number): Act[] {
  const R = rng(seed * 7919 + 13);
  const plan: Act[] = [];
  while (plan.length < 900) {
    const r = R();
    const a: Act = r < 0.7 ? 1 : r < 0.9 ? 0 : -1;
    const n = 3 + Math.floor(R() * 28);
    for (let i = 0; i < n; i++) plan.push(a);
  }
  return plan;
}

/** combine learner runs (done elsewhere, possibly in parallel) with the naive baselines */
export function assess(level: LevelDef, runs: LearnResult[], trials = DIFFICULTY.casualTrials): Assessment {
  const holdRight = runPlan(level, []);
  let casualWins = 0;
  for (let i = 0; i < trials; i++) if (runPlan(level, casualPlan(i + 1)).won) casualWins++;
  const solveReplays = runs.map((r) => r.solvedAt);
  const solved = runs.filter((r) => r.won);
  const best = solved.sort((a, b) => a.result.steps - b.result.steps)[0] ?? runs[0] ?? null;
  const reasons: string[] = [];
  let verdict: Verdict = 'OK';
  if (!solved.length) {
    verdict = 'UNSOLVED';
    reasons.push(`learner failed on all ${runs.length} seeds (best x=${best?.result.maxX.toFixed(1)})`);
  } else {
    const fastest = Math.min(...(solveReplays.filter((n) => n !== null) as number[]));
    if (holdRight.won) reasons.push('holding → wins');
    if (casualWins / trials >= DIFFICULTY.maxCasualWinRate) reasons.push(`casual play wins ${casualWins}/${trials}`);
    if (fastest < DIFFICULTY.minReplaysToSolve) reasons.push(`learner solved in ${fastest} replays`);
    if (reasons.length) verdict = 'TOO_EASY';
    if (solved.length < runs.length) reasons.push(`note: only ${solved.length}/${runs.length} seeds solved (hard)`);
  }
  return { verdict, reasons, holdRight, casualWins, casualTrials: trials, solvedSeeds: solved.length, seeds: runs.length, solveReplays, best };
}

// Headless level runner: the real Game logic and physics, no canvas, no audio.
import { Game, type Act } from '../game/Game';
import type { Sfx } from '../audio/Sfx';
import type { LevelDef } from '../levels/types';
import { STEP, pilotFor } from './plan';

const silentSfx = new Proxy({}, { get: () => () => {} }) as unknown as Sfx;
const noHooks = { onHud() {}, onWin() {} };
const noInput = { left: false, right: false, reset() {} };

export interface RunOpts {
  /** give up after this much game time (s) */
  maxTime?: number;
  /** give up when the ball has made no rightward progress for this long (s) */
  stallTime?: number;
  /** called after every fixed step (tooling: traces) */
  onStep?: (game: Game) => void;
}

export interface RunResult {
  won: boolean;
  end: 'won' | 'timeout' | 'stalled';
  steps: number;
  maxX: number;
  stepAtMaxX: number;
  deaths: number;
  lastDeathStep: number;
  gems: number;
  gemTotal: number;
  /** where the ball was on the step before each death, in order */
  deathAt: { x: number; y: number; t: number }[];
}

export function runPlan(level: LevelDef, plan: Act[], o: RunOpts = {}): RunResult {
  const game = new Game(null, noInput, silentSfx, noHooks);
  game.load(level, 0, 'play');
  game.autopilot = pilotFor(plan);
  const maxSteps = Math.round((o.maxTime ?? 90) / STEP);
  const stallSteps = Math.round((o.stallTime ?? 10) / STEP);
  const ball = () => game.world.ball;
  let maxX = ball().getPosition().x;
  let stepAtMaxX = 0;
  let lastDeathStep = -1;
  let deaths = 0;
  let end: RunResult['end'] = 'timeout';
  const deathAt: RunResult['deathAt'] = [];
  let last = { x: 0, y: 0 };
  while (game.steps < maxSteps) {
    const bp = ball().getPosition();
    last = { x: bp.x, y: bp.y };
    game.step();
    o.onStep?.(game);
    if (game.mode === 'won') {
      end = 'won';
      break;
    }
    if (game.deaths !== deaths) {
      deathAt.push({ x: last.x, y: last.y, t: game.steps * STEP });
      deaths = game.deaths;
      lastDeathStep = game.steps;
    }
    if (ball().isActive()) {
      const x = ball().getPosition().x;
      if (x > maxX + 0.05) {
        maxX = x;
        stepAtMaxX = game.steps;
      }
    }
    if (game.steps - stepAtMaxX > stallSteps) {
      end = 'stalled';
      break;
    }
  }
  return {
    won: end === 'won',
    end,
    steps: game.steps,
    maxX,
    stepAtMaxX,
    deaths: game.deaths,
    lastDeathStep,
    gems: game.gems,
    gemTotal: game.world.gemTotal,
    deathAt,
  };
}

/** higher is better: any win beats any loss; faster wins and further progress rank higher */
export function score(r: RunResult): number {
  if (r.won) return 1e7 - r.steps - r.deaths * 30;
  return r.maxX * 1000 - r.stepAtMaxX * 0.5 - r.deaths * 200;
}

// Dev-only autoplayer used for smoke-testing level completability.
import type { Game } from '../game/Game';
import { LEVELS } from '../levels';
import solutions from '../levels/solutions.json';
import { decodePlan, levelHash, pilotFor } from '../bot/plan';

export function installBot(game: Game, start: (i: number) => void) {
  const kd = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
  const ku = (k: string) => window.dispatchEvent(new KeyboardEvent('keyup', { key: k }));
  // expose for console poking: game.mode = 'paused' freezes a frame without the overlay
  (window as unknown as Record<string, unknown>).game = game;
  // watch(n): replay the learning bot's saved solution for level n (1-based), see `npm run bot`
  (window as unknown as Record<string, unknown>).watch = (n: number) => {
    const lv = LEVELS[n - 1];
    const sol = (solutions.levels as Record<string, { plan: string; hash: string; time: number }>)[lv?.name];
    if (!sol) return `no saved solution for level ${n}; run: npm run bot -- learn ${n}`;
    start(n - 1);
    game.autopilot = pilotFor(decodePlan(sol.plan));
    game.noSave = true;
    return `replaying ${lv.name} (${sol.time}s${sol.hash !== levelHash(lv) ? ', level changed since it was solved' : ''})`;
  };
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  (window as unknown as Record<string, unknown>).bot = async (lvl: number, secs = 40, at?: [number, number]) => {
    start(lvl);
    game.noSave = true;
    if (at) game.world.ball.setPosition({ x: at[0], y: at[1] });
    kd('ArrowRight');
    const log: string[] = [];
    let deaths = 0;
    let lastDead = false;
    let maxX = -99;
    const t0 = performance.now();
    while (performance.now() - t0 < secs * 1000) {
      await sleep(50);
      const w = game.world;
      const p = w.ball.getPosition();
      if (game.mode !== 'play') break;
      maxX = Math.max(maxX, p.x);
      const dead = !w.ball.isActive();
      if (dead && !lastDead) {
        deaths++;
        log.push(`die@${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      lastDead = dead;
    }
    ku('ArrowRight');
    const p = game.world.ball.getPosition();
    return { lvl, mode: game.mode, x: +p.x.toFixed(1), y: +p.y.toFixed(1), maxX: +maxX.toFixed(1), deaths, log: log.slice(0, 8) };
  };
}

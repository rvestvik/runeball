// Dev-only autoplayer used for smoke-testing level completability.
import type { Game } from '../game/Game';

export function installBot(game: Game, start: (i: number) => void) {
  const kd = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
  const ku = (k: string) => window.dispatchEvent(new KeyboardEvent('keyup', { key: k }));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  (window as unknown as Record<string, unknown>).bot = async (lvl: number, secs = 40, at?: [number, number]) => {
    start(lvl);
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
      if (game.ctrl.grounded) {
        const ahead = w.groundY(p.x + 2.2, p.y + 3);
        const wall = w.groundY(p.x + 1.2, p.y + 3);
        const stuck = Math.abs(w.ball.getLinearVelocity().x) < 0.6 && performance.now() - t0 > 600;
        if (ahead < p.y - 3 || wall > p.y - 0.1 || stuck) {
          kd(' ');
          setTimeout(() => ku(' '), 350);
        }
      }
    }
    ku('ArrowRight');
    const p = game.world.ball.getPosition();
    return { lvl, mode: game.mode, x: +p.x.toFixed(1), y: +p.y.toFixed(1), maxX: +maxX.toFixed(1), deaths, log: log.slice(0, 8) };
  };
}

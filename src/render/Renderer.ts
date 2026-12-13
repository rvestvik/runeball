import * as pl from 'planck';
import type { GameWorld, Ent } from '../game/World';
import { BALL_R, windLevel } from '../game/World';
import type { Camera } from '../game/Camera';
import type { Particles } from './Particles';
import { drawBackground, THEMES } from './background';
import type { P, TerrainDef } from '../levels/types';

// desert sand pools (mud objects in the desert theme)
const SAND_TOP = '#ecca8a';
const SAND_LOW = '#c99a58';
const OUTLINE = '#2d2a26';
const WIND_BUCKETS = 4;
const SIGN_FONT = '600 22px Fredoka, "Baloo 2", system-ui, sans-serif';
const SIGN_PAD = 3;

interface TerrainVis {
  path: Path2D;
  style: 'grass' | 'stone' | 'ice';
  topY: number;
  /** horizontal extent, for culling */
  minX: number;
  maxX: number;
  /** snow levels: icicles under floating pieces (overhangs), plus a snow cap on top */
  icicles?: { x: number; y: number; len: number; w: number }[];
  cap?: P[];
  /** chain anchor points on top of a hung piece */
  hang?: P[];
  runs: P[][];
  tufts: { x: number; y: number; a: number; h: number; c: number }[];
  flowers: { x: number; y: number; c: string; s: number }[];
  /** depth-shading gradient, made once (it depends only on topY and style) */
  shade?: CanvasGradient;
}

function hash(n: number) {
  const s = Math.sin(n * 91.345 + 47.853) * 43758.5453;
  return s - Math.floor(s);
}

const FLOWER_COLORS = ['#ffffff', '#ffe066', '#ff8fab', '#c3a6ff', '#ff6b6b'];

export interface BallVis {
  x: number;
  y: number;
  a: number;
  squash: number;
  squashAngle: number;
  visible: boolean;
  trail: { x: number; y: number }[];
  /** red hit flash 0..1 */
  hurt?: number;
}

export class Renderer {
  ctx: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  dpr = 1;
  private terrain: TerrainVis[] = [];
  private dirt: CanvasPattern | null = null;
  private stone: CanvasPattern | null = null;
  private ice: CanvasPattern | null = null;
  /** desert stone: warm sandstone in long, low courses */
  private sandstone: CanvasPattern | null = null;
  private world: GameWorld | null = null;

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.dirt = this.makeDirt();
    this.stone = this.makeStone();
    this.sandstone = this.makeStone(['#d9a46c', '#b07a46', 'rgba(255,240,210,0.18)'], 12);
    this.ice = this.makeIce();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  private makeDirt(): CanvasPattern | null {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.fillStyle = '#b5774a';
    g.fillRect(0, 0, S, S);
    const wrap = (fn: (dx: number, dy: number) => void) => {
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy);
    };
    // soft blotches
    for (let i = 0; i < 26; i++) {
      const x = hash(i * 7.1) * S;
      const y = hash(i * 3.7 + 50) * S;
      const r = 14 + hash(i + 900) * 26;
      g.fillStyle = hash(i + 33) > 0.5 ? 'rgba(140,80,40,0.18)' : 'rgba(210,150,100,0.14)';
      wrap((dx, dy) => {
        g.beginPath();
        g.ellipse(x + dx, y + dy, r * 1.5, r, 0, 0, Math.PI * 2);
        g.fill();
      });
    }
    // speckles
    for (let i = 0; i < 160; i++) {
      const x = hash(i * 1.3 + 7) * S;
      const y = hash(i * 2.9 + 100) * S;
      const r = 1 + hash(i + 200) * 3;
      g.fillStyle = hash(i + 300) > 0.45 ? 'rgba(80,42,20,0.35)' : 'rgba(255,220,170,0.18)';
      wrap((dx, dy) => {
        g.beginPath();
        g.ellipse(x + dx, y + dy, r * 1.4, r, hash(i) * 3, 0, Math.PI * 2);
        g.fill();
      });
    }
    // pebbles
    for (let i = 0; i < 16; i++) {
      const x = hash(i * 5.3 + 500) * S;
      const y = hash(i * 4.1 + 600) * S;
      const rx = 4 + hash(i + 11) * 6;
      const ry = 3 + hash(i + 12) * 3;
      const a = hash(i + 13) * 3;
      const shade = ['#a8988a', '#8f7f72', '#c4b2a0'][i % 3];
      wrap((dx, dy) => {
        g.fillStyle = shade;
        g.strokeStyle = 'rgba(60,35,20,0.7)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.ellipse(x + dx, y + dy, rx, ry, a, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath();
        g.ellipse(x + dx - rx * 0.3, y + dy - ry * 0.35, rx * 0.35, ry * 0.25, a, 0, Math.PI * 2);
        g.fill();
      });
    }
    const p = this.ctx.createPattern(c, 'repeat');
    p?.setTransform(new DOMMatrix().scale(0.024, -0.024));
    return p;
  }

  private makeIce(): CanvasPattern | null {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 64, 64);
    gr.addColorStop(0, '#bfe6f7');
    gr.addColorStop(1, '#93cfee');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    // cracks
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      let x = hash(i * 3.3) * 64;
      let y = hash(i * 7.1) * 64;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (hash(i * 11 + k) - 0.5) * 30;
        y += (hash(i * 13 + k) - 0.5) * 30;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 14; i++) g.fillRect(hash(i + 31) * 64, hash(i + 17) * 64, 4, 1.5);
    const p = this.ctx.createPattern(c, 'repeat');
    p?.setTransform(new DOMMatrix().scale(0.03, -0.03));
    return p;
  }

  private makeStone(colors = ['#9aa3ad', '#6b7480', 'rgba(255,255,255,0.12)'], course = 16): CanvasPattern | null {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = colors[0];
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = colors[1];
    g.lineWidth = 2;
    // `course`: row height; 64 must divide evenly so the tile repeats seamlessly
    for (let row = 0; row < 64 / course; row++) {
      const y = row * course;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(64, y);
      g.stroke();
      const off = row % 2 ? 16 : 0;
      for (let x = off; x < 64 + 16; x += 32) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + course);
        g.stroke();
      }
    }
    g.fillStyle = colors[2];
    for (let i = 0; i < 20; i++) g.fillRect(hash(i) * 64, hash(i + 9) * 64, 3, 2);
    const p = this.ctx.createPattern(c, 'repeat');
    p?.setTransform(new DOMMatrix().scale(0.025, -0.025));
    return p;
  }

  /** ground height under each wind zone's windsock (left edge, where the player approaches) */
  /** windsock spot per wind zone: just upwind of it, stepped clear of launchers so the pole never stands on one */
  private sock = new Map<Ent, { x: number; y: number }>();
  private signCache = new Map<string, { canvas: HTMLCanvasElement; bw: number; k: number }>();
  /** ground height under each wind zone, sampled every 0.5 m on first draw (sandstorm grains skim it) */
  private windGround = new Map<Ent, Float32Array>();
  /** reusable per-bucket streak lists for drawWind: [index, x, tail, len] × n */
  private windPaths: number[][] = Array.from({ length: WIND_BUCKETS }, () => []);

  setWorld(world: GameWorld) {
    this.world = world;
    this.sock.clear();
    this.windGround.clear();
    for (const e of world.ents) {
      if (e.kind !== 'wind') continue;
      let x = e.x0 - 1.2;
      // over a pit (ground far below the ground a metre upwind)? step back onto the lip so the sock is seen
      for (let k = 0; k < 16; k++) {
        if (world.groundY(x - 1, e.y1) - world.groundY(x, e.y1) > 3) x -= 1;
        else break;
      }
      for (let k = 0; k < 8; k++) {
        // left edge of the clearance around any launcher the pole would stand on
        let edge = Infinity;
        for (const o of world.ents) {
          const half = o.kind === 'mushroom' ? 1.4 : o.kind === 'trampoline' || o.kind === 'boost' ? o.width / 2 + 0.8 : -1;
          if (half > 0 && 'x' in o && Math.abs(o.x - x) < half) edge = Math.min(edge, o.x - half - 0.1);
        }
        if (edge === Infinity) break;
        x = edge;
      }
      this.sock.set(e, { x, y: world.groundY(x, e.y1) });
    }
    this.terrain = world.level.terrain.map((t, i) => this.buildTerrain(t, i));
    if (world.level.theme === 'snow') {
      world.level.terrain.forEach((t, i) => {
        const minY = Math.min(...t.poly.map((p) => p[1]));
        // only pieces that float clear of everything below have a visible underside. Icicles stay short
        // (they don't collide) so a good jump visibly squeezes under them rather than through them
        if (minY < world.level.killY + 3) return;
        const vis = this.terrain[i];
        const icicles: NonNullable<TerrainVis['icicles']> = [];
        let k = 0;
        for (let x = vis.minX + 0.15; x < vis.maxX - 0.1; x += 0.28 + hash(i * 31 + k * 1.7) * 0.22) {
          const r = hash(i * 17 + k++ * 3.1);
          icicles.push({ x, y: minY, len: 0.12 + r * r * 0.24, w: 0.1 + hash(k * 5.3 + i) * 0.08 });
        }
        vis.icicles = icicles;
        vis.cap = t.poly.slice(0, t.topCount);
      });
    }
  }

  private buildTerrain(t: TerrainDef, idx: number): TerrainVis {
    const path = new Path2D();
    t.poly.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    const top = t.poly.slice(0, t.topCount);
    const runs: P[][] = [];
    let cur: P[] = [];
    for (let i = 0; i < top.length - 1; i++) {
      const [x0, y0] = top[i];
      const [x1, y1] = top[i + 1];
      const dx = x1 - x0;
      const walkable = dx > 0.05 && Math.abs((y1 - y0) / dx) < 1.6;
      if (walkable) {
        if (!cur.length) cur.push(top[i]);
        cur.push(top[i + 1]);
      } else if (cur.length) {
        runs.push(cur);
        cur = [];
      }
    }
    if (cur.length) runs.push(cur);
    const tufts: TerrainVis['tufts'] = [];
    const flowers: TerrainVis['flowers'] = [];
    let seed = idx * 1000;
    const st = t.style ?? 'grass';
    if (st === 'grass' || st === 'ice' || st === 'stone') {
      for (const run of runs) {
        for (let i = 0; i < run.length - 1; i++) {
          const [x0, y0] = run[i];
          const [x1, y1] = run[i + 1];
          const len = Math.hypot(x1 - x0, y1 - y0);
          const a = Math.atan2(y1 - y0, x1 - x0);
          for (let d = 0; d < len; d += 0.22) {
            seed++;
            const x = x0 + (x1 - x0) * (d / len);
            const y = y0 + (y1 - y0) * (d / len);
            tufts.push({ x, y: y + 0.1, a: a + (hash(seed) - 0.5) * 0.5, h: 0.18 + hash(seed + 0.5) * 0.22, c: hash(seed + 0.7) });
            if (st === 'grass' && hash(seed * 1.7) > 0.965) {
              flowers.push({ x, y: y + 0.12, c: FLOWER_COLORS[Math.floor(hash(seed * 3.3) * FLOWER_COLORS.length)], s: 0.8 + hash(seed * 2.1) * 0.5 });
            }
          }
        }
      }
    }
    const xs = t.poly.map((p) => p[0]);
    const topY = Math.max(...top.map((p) => p[1]));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const inset = Math.min(0.6, (maxX - minX) * 0.2);
    const hang: P[] | undefined = t.hang ? [[minX + inset, topY], [maxX - inset, topY]] : undefined;
    flowers.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : a.x - b.x));
    return { path, style: t.style ?? 'grass', topY, minX, maxX, hang, runs, tufts, flowers };
  }

  render(world: GameWorld, cam: Camera, particles: Particles, ball: BallVis, alpha: number, time: number) {
    const { ctx, w, h, dpr } = this;
    const ppm = cam.ppm;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(ctx, THEMES[world.level.theme], w, h, cam.x + cam.ox, cam.y, ppm, time);

    // world transform: y up
    const cx = cam.x + cam.ox;
    const cy = cam.y + cam.oy;
    ctx.setTransform(dpr * ppm, 0, 0, -dpr * ppm, dpr * (w / 2 - cx * ppm), dpr * (h / 2 + cy * ppm));
    const viewX0 = cx - w / 2 / ppm - 2;
    const viewX1 = cx + w / 2 / ppm + 2;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // behind-terrain items
    for (const e of world.ents) {
      if (e.kind === 'sign' && e.x > viewX0 - 8 && e.x < viewX1 + 8) this.drawSign(e, ppm);
      if (e.kind === 'checkpoint' && e.x > viewX0 - 2 && e.x < viewX1 + 2) this.drawCheckpoint(e, time);
      if (e.kind === 'pendulum') this.drawPendulumRope(e, alpha);
    }

    // wind sits behind the terrain so it only reads in open air
    for (const e of world.ents) if (e.kind === 'wind' && e.x1 > viewX0 && e.x0 < viewX1) this.drawWind(e, time, viewX0, viewX1);
    for (const e of world.ents) if (e.kind === 'lowgrav' && e.x1 > viewX0 && e.x0 < viewX1) this.drawLowGrav(e, time);
    for (const e of world.ents) if (e.kind === 'loop') this.drawLoop(e, false);
    this.drawChains(viewX0, viewX1, cy + h / 2 / ppm + 1);
    this.drawTerrain(time, viewX0, viewX1);

    for (const e of world.ents) {
      switch (e.kind) {
        case 'water':
          break;
        case 'crate':
          this.drawCrate(e, alpha);
          break;
        case 'seesaw':
          this.drawSeesaw(e, alpha);
          break;
        case 'mover':
          this.drawMover(e, alpha);
          break;
        case 'mushroom':
          this.drawMushroom(e);
          break;
        case 'spikes':
          if (e.x + e.width / 2 > viewX0 && e.x - e.width / 2 < viewX1) this.drawSpikes(e, viewX0, viewX1);
          break;
        case 'gem':
          if (!e.taken) this.drawGem(e, time);
          break;
        case 'bridge':
          this.drawBridge(e, alpha);
          break;
        case 'pendulum':
          this.drawPendulum(e, alpha, world.time);
          break;
        case 'trampoline':
          this.drawTrampoline(e);
          break;
        case 'boost':
          this.drawBoost(e, time);
          break;
        case 'wind':
          this.drawWindsock(e, world.time, time);
          break;
        case 'bumper':
          this.drawBumper(e, time);
          break;
        case 'conveyor':
          if (e.x + e.width / 2 > viewX0 && e.x - e.width / 2 < viewX1) this.drawConveyor(e, world.time);
          break;
        case 'glass':
          if (!e.broken && e.x + e.width / 2 > viewX0 && e.x - e.width / 2 < viewX1) this.drawGlass(e, world, time);
          break;
        case 'mud':
          if (e.x + e.width / 2 > viewX0 && e.x - e.width / 2 < viewX1) this.drawMud(e, time, world.level.theme === 'desert');
          break;
      }
    }

    // night: moonlight tint over the world; the star, ball and particles stay bright on top
    const tint = THEMES[world.level.theme].tint;
    if (tint) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    this.drawStar(world.level.star, time);
    if (ball.visible) {
      this.drawBall(world, ball);
      this.drawMudFront(world, ball, time);
    }
    for (const e of world.ents) if (e.kind === 'loop') this.drawLoop(e, true);
    for (const e of world.ents) if (e.kind === 'water' && e.x1 > viewX0 && e.x0 < viewX1) this.drawWater(e, time, viewX0, viewX1);
    particles.draw(ctx);

    // soft vignette
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(20,30,50,0.22)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    // hazard hit: a red flash closing in from the edges
    const hurt = ball.hurt ?? 0;
    if (hurt > 0.01) {
      const rg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (0.1 + 0.3 * (1 - hurt)), w / 2, h / 2, Math.max(w, h) * 0.65);
      rg.addColorStop(0, 'rgba(255,40,20,0)');
      rg.addColorStop(0.55, `rgba(230,40,25,${0.22 * hurt})`);
      rg.addColorStop(1, `rgba(200,20,15,${0.7 * hurt})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /** icicles hanging under an overhang, a snow cap on its top, and the odd drip from the longest */
  private drawIcicles(t: TerrainVis, time: number) {
    const ctx = this.ctx;
    const ice = t.icicles!;
    ctx.fillStyle = '#d8f1ff';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    for (const c of ice) {
      ctx.moveTo(c.x - c.w, c.y + 0.02);
      ctx.lineTo(c.x, c.y - c.len);
      ctx.lineTo(c.x + c.w, c.y + 0.02);
    }
    ctx.fill();
    ctx.stroke();
    // a white glint down each icicle's left side
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    for (const c of ice) {
      ctx.moveTo(c.x - c.w * 0.45, c.y - 0.04);
      ctx.lineTo(c.x - c.w * 0.1, c.y - c.len * 0.7);
    }
    ctx.stroke();
    // drips (visual only, time-based)
    ctx.fillStyle = 'rgba(190,230,255,0.85)';
    for (let i = 0; i < ice.length; i++) {
      const c = ice[i];
      if (c.len < 0.28) continue;
      const u = (time * 0.45 + hash(i * 7.3)) % 1;
      if (u > 0.5) continue;
      const fall = u * 2;
      ctx.globalAlpha = 1 - fall;
      ctx.beginPath();
      ctx.arc(c.x, c.y - c.len - 0.08 - fall * fall * 2.6, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // snow cap
    if (t.cap) {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.42;
      this.polyline(t.cap, 0, 0.1);
      ctx.strokeStyle = '#f6fbff';
      ctx.lineWidth = 0.3;
      this.polyline(t.cap, 0, 0.1);
    }
  }

  /** chains holding up hung terrain pieces: links from each anchor up past the top of the view */
  private drawChains(x0: number, x1: number, top: number) {
    const ctx = this.ctx;
    const step = 0.36;
    for (const t of this.terrain) {
      if (!t.hang || t.maxX < x0 || t.minX > x1) continue;
      for (const [ax, ay] of t.hang) {
        const yEnd = Math.min(top, ay + 60);
        // links alternate face-on (ovals) and edge-on (bars); outline pass then steel pass
        for (const pass of [0, 1]) {
          ctx.strokeStyle = pass ? '#9aa2ab' : OUTLINE;
          ctx.lineWidth = pass ? 0.06 : 0.13;
          ctx.beginPath();
          let k = 0;
          for (let y = ay + 0.15; y < yEnd; y += step, k++) {
            if (k % 2 === 0) {
              ctx.moveTo(ax + 0.1, y + step / 2);
              ctx.ellipse(ax, y + step / 2, 0.1, step * 0.62, 0, 0, Math.PI * 2);
            } else {
              ctx.moveTo(ax, y - 0.04);
              ctx.lineTo(ax, y + step + 0.04);
            }
          }
          ctx.stroke();
        }
        // bracket bolted to the beam
        ctx.fillStyle = '#5d646c';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.roundRect(ax - 0.16, ay - 0.04, 0.32, 0.22, 0.05);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  private drawTerrain(time: number, x0: number, x1: number) {
    this.cullX0 = x0;
    this.cullX1 = x1;
    this.drawTerrainInner(time, x0, x1);
    this.cullX0 = -Infinity;
    this.cullX1 = Infinity;
  }

  private drawTerrainInner(time: number, x0: number, x1: number) {
    const ctx = this.ctx;
    for (const t of this.terrain) {
      if (t.maxX < x0 || t.minX > x1) continue;
      // fill
      const desert = this.world?.level.theme === 'desert';
      ctx.fillStyle = (t.style === 'stone' ? (desert ? this.sandstone : this.stone) : t.style === 'ice' ? this.ice : this.dirt) ?? '#b5774a';
      ctx.fill(t.path);
      // depth shading
      ctx.save();
      ctx.clip(t.path);
      let g = t.shade;
      if (!g) {
        g = t.shade = ctx.createLinearGradient(0, t.topY, 0, t.topY - 9);
        if (t.style === 'ice') {
          g.addColorStop(0, 'rgba(40,90,140,0)');
          g.addColorStop(1, 'rgba(30,70,120,0.45)');
        } else {
          g.addColorStop(0, 'rgba(60,30,10,0)');
          g.addColorStop(1, 'rgba(50,25,10,0.55)');
        }
      }
      ctx.fillStyle = g;
      ctx.fillRect(x0, t.topY - 200, x1 - x0, 201);
      // inner top shadow under grass
      if (t.style === 'grass') {
        ctx.strokeStyle = 'rgba(70,35,15,0.35)';
        ctx.lineWidth = 0.9;
        for (const run of t.runs) this.polyline(run, 0, -0.15);
      }
      ctx.restore();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.09;
      ctx.stroke(t.path);
      if (t.icicles) this.drawIcicles(t, time);

      if (t.style === 'grass') {
        for (const run of t.runs) {
          if (run[run.length - 1][0] < x0 || run[0][0] > x1) continue;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 0.62;
          this.polyline(run, 0, 0.02);
          ctx.strokeStyle = '#3e9b3a';
          ctx.lineWidth = 0.48;
          this.polyline(run, 0, 0.02);
          ctx.strokeStyle = '#62c94f';
          ctx.lineWidth = 0.3;
          this.polyline(run, 0, 0.08);
          ctx.strokeStyle = 'rgba(200,255,150,0.55)';
          ctx.lineWidth = 0.07;
          this.polyline(run, 0, 0.2);
        }
        // tufts
        // tufts: one batched path per shade
        const sway = time * 2;
        ctx.lineWidth = 0.06;
        for (const dark of [true, false]) {
          ctx.strokeStyle = dark ? '#4fb843' : '#79d65e';
          ctx.beginPath();
          for (const tf of t.tufts) {
            if (tf.x < x0 || tf.x > x1 || tf.c > 0.5 !== dark) continue;
            const s = Math.sin(sway + tf.x * 0.8) * 0.05;
            ctx.moveTo(tf.x, tf.y);
            ctx.quadraticCurveTo(tf.x + s, tf.y + tf.h * 0.6, tf.x + s * 2 + (tf.c - 0.5) * 0.12, tf.y + tf.h);
          }
          ctx.stroke();
        }
        // flowers batched: all stems in one stroke, petals in one fill per colour (flowers are sorted by
        // colour), then all centres in one fill. Each flower's petals are separate subpaths, as before.
        const fl = t.flowers;
        ctx.strokeStyle = '#3a8f35';
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        for (const f of fl) {
          if (f.x < x0 || f.x > x1) continue;
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(f.x + Math.sin(sway * 0.7 + f.x) * 0.04, f.y + 0.35 * f.s);
        }
        ctx.stroke();
        let colour = '';
        for (const f of fl) {
          if (f.x < x0 || f.x > x1) continue;
          if (f.c !== colour) {
            if (colour) ctx.fill();
            colour = f.c;
            ctx.fillStyle = colour;
            ctx.beginPath();
          }
          const fx = f.x + Math.sin(sway * 0.7 + f.x) * 0.04;
          const fy = f.y + 0.35 * f.s;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            const px = fx + Math.cos(a) * 0.08 * f.s;
            const py = fy + Math.sin(a) * 0.08 * f.s;
            ctx.moveTo(px + 0.065 * f.s, py);
            ctx.arc(px, py, 0.065 * f.s, 0, Math.PI * 2);
          }
        }
        if (colour) ctx.fill();
        ctx.fillStyle = '#ffb703';
        ctx.beginPath();
        for (const f of fl) {
          if (f.x < x0 || f.x > x1) continue;
          const fx = f.x + Math.sin(sway * 0.7 + f.x) * 0.04;
          const fy = f.y + 0.35 * f.s;
          ctx.moveTo(fx + 0.05 * f.s, fy);
          ctx.arc(fx, fy, 0.05 * f.s, 0, Math.PI * 2);
        }
        ctx.fill();
      } else if (t.style === 'ice') {
        // snow-dusted, glossy cap
        for (const run of t.runs) {
          if (run[run.length - 1][0] < x0 || run[0][0] > x1) continue;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 0.4;
          this.polyline(run, 0, 0.02);
          ctx.strokeStyle = '#e8f7ff';
          ctx.lineWidth = 0.28;
          this.polyline(run, 0, 0.04);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.08;
          this.polyline(run, 0, 0.12);
        }
        // glints sliding along the surface
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (const tf of t.tufts) {
          if (tf.x < x0 || tf.x > x1) continue;
          const tw = Math.sin(time * 3 + tf.c * 40);
          if (tw < 0.85) continue;
          const r = (tw - 0.85) * 1.2;
          ctx.beginPath();
          ctx.moveTo(tf.x - r, tf.y);
          ctx.lineTo(tf.x, tf.y + r * 0.3);
          ctx.lineTo(tf.x + r, tf.y);
          ctx.lineTo(tf.x, tf.y - r * 0.3);
          ctx.fill();
        }
      } else if (desert) {
        // sandstone under a drift of sand: a golden cap with soft heaps, and a few dry grass tufts
        for (const run of t.runs) {
          if (run[run.length - 1][0] < x0 || run[0][0] > x1) continue;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 0.42;
          this.polyline(run, 0, 0.04);
          ctx.strokeStyle = '#ecca8a';
          ctx.lineWidth = 0.3;
          this.polyline(run, 0, 0.06);
          ctx.strokeStyle = 'rgba(255,245,215,0.6)';
          ctx.lineWidth = 0.06;
          this.polyline(run, 0, 0.16);
        }
        ctx.fillStyle = '#ecca8a';
        ctx.beginPath();
        for (const tf of t.tufts) {
          if (tf.x < x0 || tf.x > x1 || tf.c < 0.88) continue;
          const r = 0.12 + tf.h * 0.6;
          ctx.moveTo(tf.x + r, tf.y + 0.02);
          ctx.ellipse(tf.x, tf.y + 0.02, r, r * 0.55, 0, 0, Math.PI, true);
        }
        ctx.fill();
        ctx.strokeStyle = '#a8924e';
        ctx.lineWidth = 0.05;
        ctx.beginPath();
        for (const tf of t.tufts) {
          if (tf.x < x0 || tf.x > x1 || tf.c > 0.035) continue;
          for (const k of [-1, 0, 1]) {
            ctx.moveTo(tf.x, tf.y + 0.05);
            ctx.lineTo(tf.x + k * 0.14, tf.y + 0.05 + tf.h * (k ? 1.1 : 1.5));
          }
        }
        ctx.stroke();
      } else if (this.world?.level.theme === 'snow') {
        // stone under a soft snow cap with a few lumps, so snowy levels don't show bare masonry tops
        for (const run of t.runs) {
          if (run[run.length - 1][0] < x0 || run[0][0] > x1) continue;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 0.42;
          this.polyline(run, 0, 0.04);
          ctx.strokeStyle = '#f2f8fc';
          ctx.lineWidth = 0.3;
          this.polyline(run, 0, 0.06);
          ctx.strokeStyle = 'rgba(160,190,215,0.6)';
          ctx.lineWidth = 0.05;
          this.polyline(run, 0, -0.07);
        }
        ctx.fillStyle = '#f2f8fc';
        ctx.beginPath();
        for (const tf of t.tufts) {
          if (tf.x < x0 || tf.x > x1 || tf.c < 0.86) continue;
          const r = 0.1 + tf.h * 0.5;
          ctx.moveTo(tf.x + r, tf.y + 0.02);
          ctx.arc(tf.x, tf.y + 0.02, r, 0, Math.PI, true);
        }
        ctx.fill();
      } else {
        // dressed-stone coping: a lighter capstone strip along the top, with a highlight
        for (const run of t.runs) {
          if (run[run.length - 1][0] < x0 || run[0][0] > x1) continue;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 0.36;
          this.polyline(run, 0, 0.01);
          ctx.strokeStyle = '#a3a8b0';
          ctx.lineWidth = 0.22;
          this.polyline(run, 0, 0.02);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 0.05;
          this.polyline(run, 0, 0.08);
        }
      }
    }
  }

  /** visible x range for polyline culling (set by drawTerrain; infinite elsewhere) */
  private cullX0 = -Infinity;
  private cullX1 = Infinity;

  /** stroke a run of points; runs are x-sorted, so only the stretch inside the view (plus one point each
   *  side) is drawn: long surfaces were stroked edge to edge several times a frame */
  private polyline(pts: P[], dx: number, dy: number) {
    const ctx = this.ctx;
    const n = pts.length;
    let i0 = 0;
    let i1 = n - 1;
    if (n > 8 && this.cullX0 > -Infinity) {
      let lo = 0;
      let hi = n - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (pts[m][0] < this.cullX0) lo = m + 1;
        else hi = m;
      }
      i0 = Math.max(0, lo - 1);
      lo = i0;
      hi = n - 1;
      while (lo < hi) {
        const m = (lo + hi + 1) >> 1;
        if (pts[m][0] > this.cullX1) hi = m - 1;
        else lo = m;
      }
      i1 = Math.min(n - 1, lo + 1);
    }
    ctx.beginPath();
    ctx.moveTo(pts[i0][0] + dx, pts[i0][1] + dy);
    for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i][0] + dx, pts[i][1] + dy);
    ctx.stroke();
  }

  private bodyXf(b: pl.Body, alpha: number) {
    return this.world!.xf(b, alpha);
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  private drawCrate(e: Extract<Ent, { kind: 'crate' }>, alpha: number) {
    const ctx = this.ctx;
    const { x, y, a } = this.bodyXf(e.body, alpha);
    const s = e.size / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    this.roundRect(-s, -s, s * 2, s * 2, 0.08);
    ctx.fillStyle = '#e0a35f';
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    ctx.stroke();
    // planks
    ctx.strokeStyle = '#a8662f';
    ctx.lineWidth = 0.05;
    for (const k of [-s / 3, s / 3]) {
      ctx.beginPath();
      ctx.moveTo(-s + 0.15, k);
      ctx.lineTo(s - 0.15, k);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a4f22';
    ctx.lineWidth = 0.14;
    this.roundRect(-s + 0.1, -s + 0.1, s * 2 - 0.2, s * 2 - 0.2, 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s + 0.15, -s + 0.15);
    ctx.lineTo(s - 0.15, s - 0.15);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(-s + 0.1, s - 0.18, s * 2 - 0.2, 0.06);
    ctx.restore();
  }

  private drawSeesaw(e: Extract<Ent, { kind: 'seesaw' }>, alpha: number) {
    const ctx = this.ctx;
    const [px, py] = e.pivot;
    // pivot base
    ctx.fillStyle = '#8d96a0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 0.55, py - 0.75);
    ctx.lineTo(px + 0.55, py - 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const { x, y, a } = this.bodyXf(e.body, alpha);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    this.plank(e.length, 0.3);
    ctx.fillStyle = '#c0c8d0';
    ctx.beginPath();
    ctx.arc(0, 0, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private plank(len: number, th: number) {
    const ctx = this.ctx;
    this.roundRect(-len / 2, -th / 2, len, th, th / 2);
    ctx.fillStyle = '#d4934f';
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,60,20,0.45)';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(-len / 2 + 0.2, 0);
    ctx.lineTo(len / 2 - 0.2, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,190,0.5)';
    ctx.beginPath();
    ctx.moveTo(-len / 2 + 0.2, th / 2 - 0.06);
    ctx.lineTo(len / 2 - 0.2, th / 2 - 0.06);
    ctx.stroke();
  }

  /** vertical mover: a freight lift with guide rails, a headframe with a pulley, and cables to the deck */
  private drawLift(e: Extract<Ent, { kind: 'mover' }>, alpha: number) {
    const ctx = this.ctx;
    const cx = e.from[0];
    const hw = e.width / 2;
    const y0 = Math.min(e.from[1], e.to[1]) - 3;
    const top = Math.max(e.from[1], e.to[1]) + 3.2;
    const { y } = this.bodyXf(e.body, alpha);
    // guide rails (behind the deck), with cross-ties
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? '#7d858e' : OUTLINE;
      ctx.lineWidth = pass ? 0.1 : 0.18;
      ctx.beginPath();
      for (const sx of [-1, 1]) {
        ctx.moveTo(cx + sx * (hw - 0.15), y0);
        ctx.lineTo(cx + sx * (hw - 0.15), top);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,66,74,0.55)';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (let ty = y0 + 0.6; ty < top - 0.4; ty += 1.4) {
      ctx.moveTo(cx - hw + 0.15, ty);
      ctx.lineTo(cx + hw - 0.15, ty + 0.7);
    }
    ctx.stroke();
    // headframe beam and pulley
    ctx.fillStyle = '#5d646c';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    this.roundRect(cx - hw - 0.2, top - 0.1, e.width + 0.4, 0.45, 0.1);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9aa2ab';
    ctx.beginPath();
    ctx.arc(cx, top - 0.35, 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(cx, top - 0.35, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // cables from the pulley to the deck's corners
    ctx.strokeStyle = '#3b3f45';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (const sx of [-1, 1]) {
      ctx.moveTo(cx + sx * 0.38, top - 0.35);
      ctx.lineTo(cx + sx * (hw - 0.35), y + 0.25);
    }
    ctx.stroke();
    // deck: steel plate with hazard stripes on its edge
    ctx.save();
    ctx.translate(cx, y);
    ctx.fillStyle = '#6f7882';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(-hw + 0.2, -0.25);
    ctx.lineTo(-hw * 0.5, -0.75);
    ctx.lineTo(hw * 0.5, -0.75);
    ctx.lineTo(hw - 0.2, -0.25);
    ctx.fill();
    ctx.stroke();
    this.roundRect(-hw, -0.25, e.width, 0.5, 0.08);
    ctx.fillStyle = '#ffc93c';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#2b2b30';
    ctx.beginPath();
    for (let sx = -hw - 0.5; sx < hw + 0.5; sx += 0.5) {
      ctx.moveTo(sx, -0.25);
      ctx.lineTo(sx + 0.25, -0.25);
      ctx.lineTo(sx + 0.5, 0.25);
      ctx.lineTo(sx + 0.25, 0.25);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
    ctx.stroke();
    ctx.fillStyle = '#c3cad1';
    ctx.fillRect(-hw + 0.05, 0.13, e.width - 0.1, 0.08);
    ctx.restore();
  }

  private drawMover(e: Extract<Ent, { kind: 'mover' }>, alpha: number) {
    const ctx = this.ctx;
    if (Math.abs(e.from[0] - e.to[0]) < 0.01) {
      this.drawLift(e, alpha);
      return;
    }
    // track: a two-tone cable (dark under light) that reads on any sky, snow included
    ctx.setLineDash([0.18, 0.22]);
    ctx.strokeStyle = 'rgba(40,48,60,0.45)';
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    ctx.moveTo(e.from[0], e.from[1]);
    ctx.lineTo(e.to[0], e.to[1]);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 0.06;
    ctx.stroke();
    ctx.setLineDash([]);
    // where it stops: a faint dashed ghost of the platform and a bracket at each end of the run
    const ghw = e.width / 2;
    for (const p of [e.from, e.to]) {
      ctx.strokeStyle = 'rgba(40,48,60,0.28)';
      ctx.lineWidth = 0.06;
      ctx.setLineDash([0.2, 0.18]);
      this.roundRect(p[0] - ghw, p[1] - 0.25, e.width, 0.5, 0.18);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#5b6573';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.05;
      this.roundRect(p[0] - 0.09, p[1] - 0.22, 0.18, 0.44, 0.06);
      ctx.fill();
      ctx.stroke();
    }
    const { x, y } = this.bodyXf(e.body, alpha);
    const hw = e.width / 2;
    ctx.save();
    ctx.translate(x, y + (this.moverDip.get(e.body) ?? 0));
    // underside rock
    ctx.fillStyle = '#9b6a43';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(-hw, 0.1);
    ctx.lineTo(hw, 0.1);
    ctx.quadraticCurveTo(hw * 0.6, -0.9, 0, -0.9);
    ctx.quadraticCurveTo(-hw * 0.6, -0.9, -hw, 0.1);
    ctx.fill();
    ctx.stroke();
    this.roundRect(-hw, -0.25, e.width, 0.5, 0.18);
    ctx.fillStyle = '#b5774a';
    ctx.fill();
    ctx.stroke();
    this.roundRect(-hw - 0.05, 0.02, e.width + 0.1, 0.3, 0.15);
    ctx.fillStyle = '#5cc94a';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(210,255,170,0.6)';
    ctx.fillRect(-hw + 0.2, 0.2, e.width - 0.4, 0.05);
    ctx.restore();
  }

  private drawMushroom(e: Extract<Ent, { kind: 'mushroom' }>) {
    const ctx = this.ctx;
    const sq = e.squish;
    ctx.save();
    ctx.translate(e.x, e.y);
    // stem
    this.roundRect(-0.25, 0, 0.5, 0.62 - sq * 0.2, 0.12);
    ctx.fillStyle = '#fbeed5';
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    ctx.stroke();
    // strength reads at a glance: 1–3 upward chevrons on the stem, and a cap from golden (soft) to crimson (strong)
    const k = Math.max(0, Math.min(1, (e.power - 13) / 8));
    const tiers = e.power < 15 ? 1 : e.power < 19 ? 2 : 3;
    ctx.strokeStyle = '#d9a86a';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (let i = 0; i < tiers; i++) {
      const cy = 0.14 + i * 0.13;
      ctx.moveTo(-0.12, cy);
      ctx.lineTo(0, cy + 0.07);
      ctx.lineTo(0.12, cy);
    }
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    // cap
    ctx.translate(0, 0.55 - sq * 0.2);
    ctx.scale(1 + sq * 0.35, 1 - sq * 0.45);
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.92, 0.52, 0, 0, Math.PI);
    ctx.quadraticCurveTo(0, -0.12, 0.92, 0);
    // golden (255,170,60) → red (255,77,90) at the classic power 16–17 → crimson (205,30,85)
    const r = k < 0.45 ? 255 : Math.round(255 - (k - 0.45) / 0.55 * 50);
    const gg = k < 0.45 ? Math.round(170 - (k / 0.45) * 93) : Math.round(77 - (k - 0.45) / 0.55 * 47);
    const b = k < 0.45 ? Math.round(60 + (k / 0.45) * 30) : Math.round(90 - (k - 0.45) / 0.55 * 5);
    ctx.fillStyle = `rgb(${r},${gg},${b})`;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const [sx, sy, r] of [[-0.45, 0.22, 0.13], [0.1, 0.38, 0.11], [0.5, 0.18, 0.1], [-0.12, 0.15, 0.07]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.75, 0.4, 0, Math.PI * 0.6, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrampoline(e: Extract<Ent, { kind: 'trampoline' }>) {
    const ctx = this.ctx;
    const hw = e.width / 2;
    const sq = e.squish;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    // legs
    ctx.fillStyle = '#4b5563';
    for (const lx of [-hw + 0.2, hw - 0.2]) {
      this.roundRect(lx - 0.08, 0, 0.16, 0.5, 0.05);
      ctx.fill();
      ctx.stroke();
    }
    // springs
    const matY = 0.5 - sq * 0.22;
    ctx.strokeStyle = '#c0c8d0';
    ctx.lineWidth = 0.05;
    const n = Math.max(3, Math.round(e.width / 0.7));
    for (let i = 0; i < n; i++) {
      const sx = -hw + 0.35 + (i * (e.width - 0.7)) / (n - 1);
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const yy = 0.4 + ((matY - 0.4) * k) / 6;
        ctx.lineTo(sx + (k % 2 ? 0.08 : -0.08), yy);
      }
      ctx.stroke();
    }
    // frame
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    this.roundRect(-hw, 0.32, e.width, 0.14, 0.07);
    ctx.fillStyle = '#2f80ed';
    ctx.fill();
    ctx.stroke();
    // mat (dips in the middle when squished)
    ctx.beginPath();
    ctx.moveTo(-hw + 0.1, matY);
    ctx.quadraticCurveTo(0, matY - sq * 0.5, hw - 0.1, matY);
    ctx.lineTo(hw - 0.1, matY + 0.2);
    ctx.quadraticCurveTo(0, matY + 0.2 - sq * 0.5, -hw + 0.1, matY + 0.2);
    ctx.closePath();
    // the mat warms from orange toward glowing yellow as bounces build
    const c = e.charge;
    ctx.fillStyle = `rgb(255,${Math.round(159 + 80 * c)},${Math.round(28 + 120 * c)})`;
    if (c > 0.25) {
      ctx.shadowColor = 'rgba(255,230,120,0.9)';
      ctx.shadowBlur = 18 * c;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(-hw + 0.3, matY + 0.14);
    ctx.quadraticCurveTo(0, matY + 0.14 - sq * 0.5, hw - 0.3, matY + 0.14);
    ctx.stroke();
    ctx.restore();
    // where this bounce will peak: a dashed marker with a little up-arrow, fading as the ball gets there
    if (e.mark > 0.05) {
      const top = e.apexY + BALL_R;
      ctx.save();
      ctx.globalAlpha = Math.min(1, e.mark * 1.3);
      ctx.setLineDash([0.25, 0.18]);
      ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(45,42,38,0.55)';
      ctx.lineWidth = 0.18;
      ctx.beginPath();
      ctx.moveTo(e.apexX - 1.4, top);
      ctx.lineTo(e.apexX + 1.4, top);
      ctx.stroke();
      ctx.strokeStyle = `rgb(255,${Math.round(200 + 40 * c)},120)`;
      ctx.lineWidth = 0.1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff3c4';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.04;
      ctx.beginPath();
      ctx.moveTo(e.apexX - 0.16, top + 0.1);
      ctx.lineTo(e.apexX, top + 0.34);
      ctx.lineTo(e.apexX + 0.16, top + 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /** wind zone: a faint tinted box with streaks drifting downwind; everything fades with the gust */
  /** low-gravity bubble: a soft violet glow with a wobbling rim and bubbles drifting slowly upward */
  private drawLowGrav(e: Extract<Ent, { kind: 'lowgrav' }>, time: number) {
    const ctx = this.ctx;
    const w = e.x1 - e.x0;
    const h = e.y1 - e.y0;
    const r = Math.min(1.6, w / 4, h / 4);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(e.x0, e.y0, w, h, r);
    const g = ctx.createLinearGradient(0, e.y0, 0, e.y1);
    g.addColorStop(0, `rgba(170,140,255,${e.inside ? 0.32 : 0.24})`);
    g.addColorStop(1, 'rgba(140,190,255,0.12)');
    ctx.fillStyle = g;
    ctx.fill();
    // soft glowing rim so the edge reads on warm skies too (sunset, factory)
    ctx.strokeStyle = 'rgba(120,90,220,0.22)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 0.18;
    ctx.stroke();
    ctx.setLineDash([0.5, 0.35]);
    ctx.lineDashOffset = -time * 0.6;
    ctx.strokeStyle = 'rgba(225,210,255,0.75)';
    ctx.lineWidth = 0.08;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.clip();
    // bubbles rising at a lazy pace, one batched path
    ctx.strokeStyle = 'rgba(245,240,255,0.7)';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    const n = Math.round((w * h) / 5);
    for (let i = 0; i < n; i++) {
      const bx = e.x0 + hash(i * 1.7 + e.x0) * w + Math.sin(time * 0.8 + i) * 0.25;
      const rise = (hash(i * 2.3 + 0.5) * h + time * (0.5 + hash(i) * 0.6)) % h;
      const by = e.y0 + rise;
      const br = 0.08 + hash(i * 3.1) * 0.16;
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawWind(e: Extract<Ent, { kind: 'wind' }>, time: number, viewX0: number, viewX1: number) {
    const ctx = this.ctx;
    const w = e.x1 - e.x0;
    const h = e.y1 - e.y0;
    const dir = Math.sign(e.force) || 1;
    const lv = e.level;
    // in the desert the wind is a sandstorm: a dusty tint, warm streaks and grains skimming the ground
    const sand = this.world?.level.theme === 'desert';
    const tint = sand ? '236,200,140' : '220,240,255';
    ctx.save();
    ctx.beginPath();
    ctx.rect(e.x0, e.y0, w, h);
    ctx.clip();
    // soft fill, fading in from the upwind edge
    const g = ctx.createLinearGradient(dir > 0 ? e.x0 : e.x1, 0, dir > 0 ? e.x1 : e.x0, 0);
    g.addColorStop(0, `rgba(${tint},${(sand ? 0.08 : 0.04) + 0.12 * lv})`);
    g.addColorStop(1, `rgba(${tint},${0.02 + 0.04 * lv})`);
    ctx.fillStyle = g;
    // drawn in horizontal bands that fade out toward the top and bottom, so the zone reads as a
    // current of air rather than a pale box with hard edges (ground-level edges stay hidden anyway)
    const fade = Math.min(1.5, h / 3);
    const bands = 6;
    const bh = fade / bands;
    ctx.globalAlpha = 1;
    ctx.fillRect(e.x0, e.y0 + fade, w, h - fade * 2);
    for (let b = 0; b < bands; b++) {
      ctx.globalAlpha = (b + 0.5) / bands;
      ctx.fillRect(e.x0, e.y0 + b * bh, w, bh + 0.01);
      ctx.fillRect(e.x0, e.y1 - (b + 1) * bh - 0.01, w, bh + 0.01);
    }
    ctx.globalAlpha = 1;
    // streaks: fixed lanes, drifting at a speed that follows the gust (time-based, visual only)
    const n = Math.max(6, Math.round((w * h) / 9));
    const speed = 6 + Math.abs(e.force) * 0.6;
    ctx.lineCap = 'round';
    // streaks are batched into a few opacity buckets (one path each, stroked twice) instead of
    // two strokes per streak; streaks outside the view are skipped
    const paths = this.windPaths;
    for (let b = 0; b < WIND_BUCKETS; b++) paths[b].length = 0;
    for (let i = 0; i < n; i++) {
      const r1 = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
      const r2 = Math.abs((Math.sin(i * 78.233) * 12543.123) % 1);
      const len = 1.2 + r2 * 1.8;
      const span = w + len * 2;
      const t = (time * speed * (0.7 + r2 * 0.6) + r1 * span) % span;
      const x = dir > 0 ? e.x0 - len + t : e.x1 + len - t;
      const tail = x - dir * len * (0.4 + 0.6 * lv);
      if (Math.max(x, tail) < viewX0 - 0.5 || Math.min(x, tail) > viewX1 + 0.5) continue;
      paths[Math.min(WIND_BUCKETS - 1, Math.floor(r2 * WIND_BUCKETS))].push(i, x, tail, len);
    }
    for (let b = 0; b < WIND_BUCKETS; b++) {
      const list = paths[b];
      if (!list.length) continue;
      ctx.beginPath();
      for (let k = 0; k < list.length; k += 4) {
        const i = list[k];
        const x = list[k + 1];
        const tail = list[k + 2];
        const len = list[k + 3];
        const r1 = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
        const fy = e.y0 + 0.4 + r1 * (h - 0.8) + Math.sin(time * 3 + i) * 0.12;
        ctx.moveTo(x, fy);
        ctx.quadraticCurveTo(x - (dir * len) / 2, fy + 0.15, tail, fy);
      }
      const op = (0.15 + 0.6 * lv) * (0.5 + ((b + 0.5) / WIND_BUCKETS) * 0.5);
      // a soft blue under-stroke keeps white streaks readable on pale skies
      ctx.strokeStyle = sand ? `rgba(150,100,50,${(op * 0.5).toFixed(3)})` : `rgba(70,120,170,${(op * 0.45).toFixed(3)})`;
      ctx.lineWidth = 0.16 + 0.06 * lv;
      ctx.stroke();
      ctx.strokeStyle = sand ? `rgba(255,238,205,${op.toFixed(3)})` : `rgba(255,255,255,${op.toFixed(3)})`;
      ctx.lineWidth = 0.07 + 0.05 * lv;
      ctx.stroke();
    }
    // sandstorm: grains hopping downwind along the ground (the zone's lowest metre and a half), quicker
    // than the streaks, all in one fill
    if (sand && lv > 0.05 && this.world) {
      let gy = this.windGround.get(e);
      if (!gy) {
        gy = new Float32Array(Math.ceil(w / 0.5) + 1);
        for (let k = 0; k < gy.length; k++) gy[k] = this.world.groundY(e.x0 + k * 0.5, e.y1);
        this.windGround.set(e, gy);
      }
      const grains = Math.round(w * 2.2);
      const gs = speed * 1.6;
      ctx.fillStyle = `rgba(214,165,95,${(0.35 + 0.5 * lv).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < grains; i++) {
        const r1 = hash(i * 3.7 + e.x0);
        const r2 = hash(i * 9.1 + e.y0);
        const t = (time * gs * (0.6 + r2 * 0.8) + r1 * w) % w;
        const x = dir > 0 ? e.x0 + t : e.x1 - t;
        if (x < viewX0 - 0.2 || x > viewX1 + 0.2) continue;
        const hop = Math.abs(Math.sin(time * (5 + r2 * 4) + i)) * (0.15 + r1 * 0.5);
        const y = gy[Math.min(gy.length - 1, Math.round((x - e.x0) / 0.5))] + 0.04 + r2 * 0.9 + hop;
        const r = 0.035 + r1 * 0.04;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    // a few birds riding the wind (tall zones only): they glide downwind at a steady pace and flap
    // harder while it gusts, so the zone reads as moving air even when its streaks fade
    if (h >= 3) {
      const birds = Math.max(1, Math.min(4, Math.round((w * h) / 70)));
      const bs = 4 + Math.abs(e.force) * 0.25;
      ctx.strokeStyle = 'rgba(45,42,38,0.75)';
      ctx.lineWidth = 0.12;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < birds; i++) {
        const r1 = hash(i * 5.3 + e.x0);
        const r2 = hash(i * 9.1 + e.y0);
        const span = w + 4;
        const t = (time * bs * (0.8 + r2 * 0.4) + r1 * span) % span;
        const x = dir > 0 ? e.x0 - 2 + t : e.x1 + 2 - t;
        if (x < viewX0 - 1 || x > viewX1 + 1) continue;
        const y = e.y0 + 0.8 + r2 * (h - 1.6) + Math.sin(time * 0.9 + i * 2.3) * 0.35;
        const flap = Math.sin(time * (4 + 8 * lv) + i * 1.7);
        const ws = 0.6 + r1 * 0.25; // half wingspan
        const tip = 0.16 + 0.28 * flap;
        ctx.moveTo(x - ws, y + tip);
        ctx.quadraticCurveTo(x - ws * 0.45, y + 0.16 + flap * 0.06, x, y);
        ctx.quadraticCurveTo(x + ws * 0.45, y + 0.16 + flap * 0.06, x + ws, y + tip);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * windsock on the approach to a wind zone: it fills with the current gust and starts to lift
   * about a second before the next one, so the player can time a launch
   */
  private drawWindsock(e: Extract<Ent, { kind: 'wind' }>, simTime: number, time: number) {
    const spot = this.sock.get(e);
    if (!spot) return;
    const gy = spot.y;
    const ctx = this.ctx;
    const dir = Math.sign(e.force) || 1;
    const now = e.level;
    const soon = windLevel(e, simTime + 0.9);
    // inflation: the live gust, plus a nervous lift when one is coming
    const fill = Math.max(now, soon * 0.45);
    const x = spot.x;
    const top = gy + 2.6;
    ctx.save();
    // pole
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.16;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x, top + 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#d9dde3';
    ctx.lineWidth = 0.08;
    ctx.stroke();
    // sock: hangs down when calm, streams downwind when full
    ctx.translate(x, top);
    const droop = (1 - fill) * 1.25;
    const flap = Math.sin(time * (6 + 10 * fill)) * (0.06 + 0.18 * fill) + (soon > now + 0.2 ? Math.sin(time * 23) * 0.08 : 0);
    ctx.rotate(dir * (-droop + flap));
    ctx.scale(dir, 1);
    const len = 1.5 + 0.3 * fill;
    const segs = 4;
    for (let i = segs - 1; i >= 0; i--) {
      const a = (i / segs) * len;
      const b = ((i + 1) / segs) * len;
      const ra = 0.3 - (i / segs) * 0.14;
      const rb = 0.3 - ((i + 1) / segs) * 0.14;
      const wob = Math.sin(time * 9 + i) * 0.04 * (1 - fill * 0.5);
      ctx.beginPath();
      ctx.moveTo(a, ra + wob);
      ctx.lineTo(b, rb + wob);
      ctx.lineTo(b, -rb + wob);
      ctx.lineTo(a, -ra + wob);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#f4f1ea' : '#e8553f';
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.05;
      ctx.stroke();
    }
    // mouth ring
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.08, 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#b8bec7';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** glass pane: a pale translucent slab with a frame, diagonal glints, and a white flash when tapped */
  /**
   * readiness glow: while the ball heads for a pane, its rim glows amber, turning green once the ball is
   * fast enough to break it (speed along the pane's face normal ≥ strength, as the world checks).
   * Upright panes read horizontal speed, floor panes falling speed.
   */
  private drawGlassReady(e: Extract<Ent, { kind: 'glass' }>, world: GameWorld, time: number) {
    if (!world.ball.isActive()) return;
    const p = world.ball.getPosition();
    const v = world.ball.getLinearVelocity();
    const upright = e.height >= e.width;
    let dist: number;
    let vn: number;
    if (upright) {
      if (p.y < e.y - 1 || p.y > e.y + e.height + 1) return;
      dist = Math.abs(p.x - e.x) - e.width / 2 - BALL_R;
      vn = (e.x - p.x) * v.x > 0 ? Math.abs(v.x) : 0;
    } else {
      if (Math.abs(p.x - e.x) > e.width / 2 + 0.5 || p.y < e.y) return;
      dist = p.y - BALL_R - (e.y + e.height);
      vn = v.y < 0 ? -v.y : 0;
    }
    if (dist > 9 || dist < -0.2 || vn < 2) return;
    const near = 1 - Math.max(0, dist) / 9;
    const ready = vn >= e.strength;
    const r = Math.min(1, vn / e.strength);
    const ctx = this.ctx;
    const pulse = ready ? 0.75 + 0.25 * Math.sin(time * 18) : 1;
    ctx.save();
    ctx.globalAlpha = near * (0.35 + 0.5 * r) * pulse;
    ctx.strokeStyle = ready ? '#6dff8f' : '#ffb347';
    ctx.lineWidth = ready ? 0.32 : 0.22;
    ctx.lineJoin = 'round';
    ctx.strokeRect(e.x - e.width / 2 - 0.16, e.y - 0.16, e.width + 0.32, e.height + 0.32);
    ctx.restore();
  }

  private drawGlass(e: Extract<Ent, { kind: 'glass' }>, world: GameWorld, time: number) {
    const ctx = this.ctx;
    const x0 = e.x - e.width / 2;
    const w = e.width;
    const h = e.height;
    this.drawGlassReady(e, world, time);
    ctx.save();
    // tall thin panes read as a stray line, especially at night: give them a soft halo behind
    const tall = h > w * 4;
    if (tall) {
      const g = ctx.createLinearGradient(x0 - 0.7, 0, x0 + w + 0.7, 0);
      g.addColorStop(0, 'rgba(150,215,245,0)');
      g.addColorStop(0.5, `rgba(170,225,255,${0.28 + 0.3 * e.hit})`);
      g.addColorStop(1, 'rgba(150,215,245,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x0 - 0.7, e.y, w + 1.4, h);
    }
    ctx.fillStyle = `rgba(150,215,245,${0.62 + 0.35 * e.hit})`;
    ctx.fillRect(x0, e.y, w, h);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.09;
    ctx.strokeRect(x0, e.y, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 0.05;
    ctx.strokeRect(x0 + 0.06, e.y + 0.06, w - 0.12, h - 0.12);
    if (tall) {
      // a metal footing and cap so it stands as a pane, not a line
      ctx.fillStyle = '#7d8a96';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.rect(x0 - 0.22, e.y, w + 0.44, 0.32);
      ctx.rect(x0 - 0.12, e.y + h - 0.2, w + 0.24, 0.2);
      ctx.fill();
      ctx.stroke();
    }
    // glints: short diagonal streaks clipped to the pane
    ctx.beginPath();
    ctx.rect(x0, e.y, w, h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 0.08;
    const long = Math.max(w, h);
    for (let d = 0.4; d < long; d += 1.6) {
      const ax = w >= h ? x0 + d : x0;
      const ay = w >= h ? e.y : e.y + d;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 0.6, ay + 0.6);
      ctx.moveTo(ax + 0.25, ay);
      ctx.lineTo(ax + 0.6, ay + 0.35);
      ctx.stroke();
    }
    // cracks: rays from the hardest knock so far, longer and more numerous the closer it came to breaking
    if (e.crack > 0.3) {
      const k = (e.crack - 0.3) / 0.65;
      const rays = 3 + Math.round(k * 5);
      const len = 0.4 + k * Math.max(w, h) * 0.45;
      ctx.beginPath();
      for (let i = 0; i < rays; i++) {
        let a = (i / rays) * Math.PI * 2 + hash(e.x * 3 + i) * 0.8;
        let x = e.cx;
        let y = e.cy;
        ctx.moveTo(x, y);
        const segs = 3;
        for (let sgi = 0; sgi < segs; sgi++) {
          a += (hash(e.y * 5 + i * 7 + sgi) - 0.5) * 0.9;
          x += (Math.cos(a) * len) / segs;
          y += (Math.sin(a) * len) / segs;
          ctx.lineTo(x, y);
        }
      }
      // a ring of chips around the impact once it is close
      if (k > 0.5) {
        ctx.moveTo(e.cx + 0.12 + 0.12 * k, e.cy);
        ctx.arc(e.cx, e.cy, 0.12 + 0.12 * k, 0, Math.PI * 2);
      }
      // dark under white so the cracks read on the pale glass
      ctx.strokeStyle = 'rgba(30,70,100,0.65)';
      ctx.lineWidth = 0.07;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 0.035;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** mud pool: a glossy brown slick over the ground with slow bubbles swelling and popping */
  /**
   * the ball wading through mud: a lip of mud drawn over its lower part, with a bow wave heaped up ahead
   * of it that grows with speed, so you can see it sink and plough
   */
  private drawMudFront(world: GameWorld, ball: BallVis, time: number) {
    for (const e of world.ents) {
      if (e.kind !== 'mud') continue;
      const x0 = e.x - e.width / 2;
      const x1 = e.x + e.width / 2;
      const top = e.y + 0.36;
      if (ball.x < x0 - 0.3 || ball.x > x1 + 0.3 || ball.y - BALL_R > top || ball.y - BALL_R < e.y - 0.3) continue;
      const ctx = this.ctx;
      const vx = world.ball.getLinearVelocity().x;
      const dir = Math.sign(vx) || 1;
      const wave = Math.min(0.22, Math.abs(vx) * 0.025);
      const a = Math.max(x0, ball.x - 0.75);
      const b = Math.min(x1, ball.x + 0.75);
      if (b <= a) continue;
      const n = 10;
      ctx.beginPath();
      ctx.moveTo(a, e.y);
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n;
        const edge = Math.min(1, (x - x0) / 0.4, (x1 - x) / 0.4);
        // bow wave: a bump just ahead of the ball, a small trough behind
        const u = (x - ball.x) * dir;
        const bump = wave * Math.exp(-((u - 0.45) ** 2) / 0.05) - wave * 0.4 * Math.exp(-((u + 0.45) ** 2) / 0.06);
        ctx.lineTo(x, e.y + (top - e.y) * edge + Math.sin(time * 1.3 + x * 2.1) * 0.025 * edge + bump * edge);
      }
      ctx.lineTo(b, e.y);
      ctx.closePath();
      // the pool's own gradient, so the lip blends into it without seams
      const sand = world.level.theme === 'desert';
      const g = ctx.createLinearGradient(0, top, 0, e.y - 0.3);
      g.addColorStop(0, sand ? SAND_TOP : '#7a5434');
      g.addColorStop(1, sand ? SAND_LOW : '#4a2f1a');
      ctx.fillStyle = g;
      ctx.fill();
      // a glossy line along the lip (a dry highlight in sand), only across the ball's width so it blends in
      ctx.strokeStyle = sand ? 'rgba(255,248,225,0.55)' : 'rgba(255,236,200,0.45)';
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      for (let i = 2; i <= n - 2; i++) {
        const x = a + ((b - a) * i) / n;
        const u = (x - ball.x) * dir;
        const bump = wave * Math.exp(-((u - 0.45) ** 2) / 0.05) - wave * 0.4 * Math.exp(-((u + 0.45) ** 2) / 0.06);
        const y = top - 0.06 + Math.sin(time * 1.3 + x * 2.1) * 0.025 + bump;
        if (i === 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  /** `sand`: the desert's dry version: golden, rippled by the wind, grains drifting off the crests, no gloss */
  private drawMud(e: Extract<Ent, { kind: 'mud' }>, time: number, sand = false) {
    const ctx = this.ctx;
    const x0 = e.x - e.width / 2;
    const x1 = e.x + e.width / 2;
    const top = e.y + 0.36; // high enough to bury the grass tufts
    // wet ground soaking out past both ends, so a pool reads from afar even on dark dirt
    for (const [ex, dir] of [[x0, -1], [x1, 1]] as const) {
      const wg = ctx.createLinearGradient(ex, 0, ex + dir * 0.8, 0);
      wg.addColorStop(0, sand ? 'rgba(240,205,140,0.7)' : 'rgba(50,32,16,0.55)');
      wg.addColorStop(1, sand ? 'rgba(240,205,140,0)' : 'rgba(50,32,16,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(Math.min(ex, ex + dir * 0.8), e.y - 0.06, 0.8, 0.14);
    }
    // splatter: clods flung onto the ground just past the edges
    ctx.fillStyle = sand ? '#e6bf7c' : '#6b4729';
    ctx.strokeStyle = sand ? 'rgba(150,105,50,0.6)' : 'rgba(45,30,18,0.8)';
    ctx.lineWidth = 0.03;
    for (let k = 0; k < 6; k++) {
      const h = hash(e.x * 5.7 + k * 13.1);
      const side = k % 2 ? 1 : -1;
      const cx = (side > 0 ? x1 : x0) + side * (0.15 + h * 0.6);
      const r = 0.05 + hash(k * 3.7 + e.x) * 0.06;
      ctx.beginPath();
      ctx.ellipse(cx, e.y + r * 0.5, r * 1.4, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // body: slightly rounded ends, wobbling surface
    ctx.beginPath();
    ctx.moveTo(x0 - 0.05, e.y - 0.05);
    const n = Math.max(4, Math.round(e.width / 0.8));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (e.width * i) / n;
      const edge = Math.min(1, (x - x0) / 0.4, (x1 - x) / 0.4);
      ctx.lineTo(x, e.y + (top - e.y) * edge + Math.sin(time * 1.3 + x * 2.1) * 0.025 * edge);
    }
    ctx.lineTo(x1 + 0.05, e.y - 0.05);
    ctx.lineTo(x1 + 0.05, e.y - 0.3);
    ctx.lineTo(x0 - 0.05, e.y - 0.3);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, top, 0, e.y - 0.3);
    g.addColorStop(0, sand ? SAND_TOP : '#7a5434');
    g.addColorStop(1, sand ? SAND_LOW : '#4a2f1a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.06;
    ctx.stroke();
    if (sand) {
      // wind ripples: short shallow arcs in rows, and a few grains drifting off the surface downwind
      ctx.strokeStyle = 'rgba(150,100,45,0.45)';
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      for (let row = 0; row < 2; row++) {
        const ry = top - 0.12 - row * 0.15;
        for (let x = x0 + 0.35 + row * 0.25; x < x1 - 0.45; x += 0.55) {
          ctx.moveTo(x, ry);
          ctx.quadraticCurveTo(x + 0.15, ry + 0.06, x + 0.3, ry);
        }
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,205,0.85)';
      for (let k = 0; k < Math.max(2, Math.round(e.width / 1.5)); k++) {
        const h = hash(e.x * 2.3 + k * 9.7);
        const ph = (time * (0.5 + h * 0.4) + h * 5) % 1;
        const gx = x0 + 0.3 + ((h * 0.8 + ph * 0.25) % 1) * (e.width - 0.6);
        ctx.beginPath();
        ctx.arc(gx, top + 0.04 + Math.sin(ph * Math.PI) * 0.25, 0.035 * (1 - ph), 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // wet sheen: a bright glossy band with a slow-drifting glint
    ctx.strokeStyle = 'rgba(255,236,200,0.5)';
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.moveTo(x0 + 0.35, top - 0.07);
    ctx.lineTo(x1 - 0.35, top - 0.07);
    ctx.stroke();
    const gl = x0 + 0.5 + (((time * 0.4 + hash(e.x)) % 1) * Math.max(0.1, e.width - 1));
    ctx.strokeStyle = 'rgba(255,250,235,0.8)';
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(gl, top - 0.07);
    ctx.lineTo(gl + 0.35, top - 0.07);
    ctx.stroke();
    // darker speckles in the body
    ctx.fillStyle = 'rgba(40,24,10,0.35)';
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.9) {
      const h = hash(x * 7.3);
      ctx.beginPath();
      ctx.arc(x + h * 0.4, e.y - h * 0.2, 0.04 + h * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
    // bubbles: each slot swells then pops on its own cycle
    for (let x = x0 + 0.5; x < x1 - 0.4; x += 1.3) {
      const h = hash(x * 3.1 + e.y);
      const ph = (time * (0.35 + h * 0.3) + h * 7) % 1;
      if (ph > 0.75) continue;
      const r = 0.05 + ph * 0.13;
      const bx = x + h * 0.6;
      ctx.fillStyle = '#86603b';
      ctx.strokeStyle = 'rgba(45,42,38,0.7)';
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.arc(bx, top, r, Math.PI, 0, true);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,210,0.5)';
      ctx.beginPath();
      ctx.arc(bx - r * 0.35, top + r * 0.45, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** conveyor: dark belt between two rollers, with chevrons sliding the way it runs */
  private drawConveyor(e: Extract<Ent, { kind: 'conveyor' }>, simTime: number) {
    const ctx = this.ctx;
    const x0 = e.x - e.width / 2;
    const dir = Math.sign(e.speed) || 1;
    const H = 0.6;
    ctx.save();
    // body
    ctx.fillStyle = '#3b3d46';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.09;
    this.roundRect(x0, e.y - H, e.width, H, H / 2);
    ctx.fill();
    ctx.stroke();
    // moving chevrons on the belt face (clipped to it); their drift is tied to sim time
    ctx.save();
    this.roundRect(x0 + 0.05, e.y - H + 0.08, e.width - 0.1, H - 0.16, (H - 0.16) / 2);
    ctx.clip();
    const gap = 0.9;
    const off = (((simTime * e.speed) % gap) + gap) % gap;
    ctx.strokeStyle = Math.abs(e.speed) > 10 ? '#ff9f43' : '#ffd23f';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    for (let x = x0 - gap + off; x < x0 + e.width + gap; x += gap) {
      ctx.moveTo(x - dir * 0.18, e.y - 0.12);
      ctx.lineTo(x + dir * 0.06, e.y - H / 2);
      ctx.lineTo(x - dir * 0.18, e.y - H + 0.12);
    }
    ctx.stroke();
    ctx.restore();
    // end rollers, turning with the belt
    for (const rx of [x0 + H / 2, x0 + e.width - H / 2]) {
      ctx.save();
      ctx.translate(rx, e.y - H / 2);
      ctx.rotate((-simTime * e.speed) / (H / 2));
      ctx.fillStyle = '#9aa0ad';
      ctx.beginPath();
      ctx.arc(0, 0, H / 2 - 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#5c616d';
      ctx.lineWidth = 0.06;
      ctx.beginPath();
      ctx.moveTo(-0.16, 0);
      ctx.lineTo(0.16, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** pinball bumper: dark rim, bright cap, flashes and swells when hit */
  private drawBumper(e: Extract<Ent, { kind: 'bumper' }>, time: number) {
    const ctx = this.ctx;
    const r = e.r * (1 + 0.12 * e.hit);
    ctx.save();
    ctx.translate(e.x, e.y);
    // glow
    if (e.hit > 0.05) {
      ctx.fillStyle = `rgba(255,120,190,${0.35 * e.hit})`;
      ctx.beginPath();
      ctx.arc(0, 0, r + 0.5 * e.hit + 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#3a3340';
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    ctx.stroke();
    // cap
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    ctx.fillStyle = e.hit > 0.3 ? '#ffe3f1' : '#ff5fa8';
    ctx.fill();
    ctx.stroke();
    // star stud, gently spinning
    ctx.rotate(time * 0.8);
    ctx.fillStyle = '#fff6a8';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rr = i % 2 ? r * 0.16 : r * 0.38;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 0.04;
    ctx.stroke();
    // shine
    ctx.rotate(-time * 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, r * 0.35, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBoost(e: Extract<Ent, { kind: 'boost' }>, time: number) {
    const ctx = this.ctx;
    const hw = e.width / 2;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(e.dir, 1);
    this.roundRect(-hw, -0.05, e.width, 0.16, 0.06);
    ctx.fillStyle = '#3a3340';
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.06;
    ctx.stroke();
    const glow = 0.5 + 0.5 * e.flash;
    ctx.fillStyle = `rgba(255,200,60,${0.25 + 0.4 * e.flash})`;
    this.roundRect(-hw - 0.1, 0.06, e.width + 0.2, 0.5 + e.flash * 0.6, 0.2);
    ctx.fill();
    // chevrons scroll in the boost direction
    ctx.save();
    this.roundRect(-hw, -0.05, e.width, 0.7, 0.06);
    ctx.clip();
    const step = 0.6;
    const off = (time * 3) % step;
    ctx.strokeStyle = `rgba(255,225,107,${0.6 + 0.4 * glow})`;
    ctx.lineWidth = 0.1;
    for (let x = -hw - step + off; x < hw + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0.42);
      ctx.lineTo(x + 0.2, 0.22);
      ctx.lineTo(x, 0.02);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  /** loop track: the ring behind everything, plus a front lip over the ball on the lower half */
  private drawLoop(e: Extract<Ent, { kind: 'loop' }>, front: boolean) {
    const ctx = this.ctx;
    const R = e.r + 0.18;
    if (!front) {
      // support pillars
      ctx.fillStyle = '#7b8794';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.07;
      for (const sx of [-0.5, 0.5]) {
        this.roundRect(e.cx + sx * e.r * 0.9 - 0.15, e.y - 0.1, 0.3, e.r * 0.9, 0.08);
        ctx.fill();
        ctx.stroke();
      }
      // thick rail band
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(e.cx, e.cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.36;
      ctx.strokeStyle = '#9aa3ad';
      ctx.stroke();
      ctx.lineWidth = 0.08;
      ctx.strokeStyle = '#d8dee4';
      ctx.beginPath();
      ctx.arc(e.cx, e.cy, R - 0.1, 0, Math.PI * 2);
      ctx.stroke();
      // bolts
      ctx.fillStyle = '#4b5563';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(e.cx + Math.cos(a) * R, e.cy + Math.sin(a) * R, 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // translucent outer lip on the lower arcs so the ball looks "inside" the track
      ctx.strokeStyle = 'rgba(70,80,95,0.55)';
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      ctx.arc(e.cx, e.cy, R + 0.2, -Math.PI * 0.95, -Math.PI * 0.05);
      ctx.stroke();
    }
  }

  private drawSpikes(e: Extract<Ent, { kind: 'spikes' }>, viewX0: number, viewX1: number) {
    if (e.down) {
      // hanging teeth: the same strip mirrored about its base line
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(0, 2 * e.y);
      ctx.scale(1, -1);
      this.drawSpikes({ ...e, down: false }, viewX0, viewX1);
      ctx.restore();
      return;
    }
    const ctx = this.ctx;
    const n = Math.max(2, Math.round(e.width / 0.4));
    const sw = e.width / n;
    const x0 = e.x - e.width / 2;
    ctx.fillStyle = '#5b4636';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.06;
    this.roundRect(x0 - 0.05, e.y - 0.05, e.width + 0.1, 0.16, 0.05);
    ctx.fill();
    ctx.stroke();
    // teeth in view only, batched: one path filled and stroked once, then one path for the shading
    // (was three draw calls per tooth). The teeth don't overlap, so it looks the same.
    const i0 = Math.max(0, Math.floor((viewX0 - x0) / sw));
    const i1 = Math.min(n, Math.ceil((viewX1 - x0) / sw));
    if (i1 <= i0) return;
    ctx.beginPath();
    for (let i = i0; i < i1; i++) {
      const bx = x0 + i * sw;
      ctx.moveTo(bx + 0.02, e.y + 0.1);
      ctx.lineTo(bx + sw / 2, e.y + 0.62);
      ctx.lineTo(bx + sw - 0.02, e.y + 0.1);
      ctx.closePath();
    }
    ctx.fillStyle = '#dfe6ea';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let i = i0; i < i1; i++) {
      const bx = x0 + i * sw;
      ctx.moveTo(bx + sw / 2, e.y + 0.6);
      ctx.lineTo(bx + sw - 0.04, e.y + 0.12);
      ctx.lineTo(bx + sw / 2, e.y + 0.12);
      ctx.closePath();
    }
    ctx.fillStyle = '#9aa7b0';
    ctx.fill();
  }

  private drawWater(e: Extract<Ent, { kind: 'water' }>, time: number, viewX0: number, viewX1: number) {
    const ctx = this.ctx;
    // only the visible stretch: wide lakes were drawn edge to edge every frame
    const xs = Math.max(e.x0, Math.floor(viewX0 / 0.2) * 0.2);
    const xe = Math.min(e.x1, viewX1);
    const depth = e.y1 - e.y0;
    const g = ctx.createLinearGradient(0, e.y1, 0, e.y0);
    g.addColorStop(0, 'rgba(79,195,247,0.8)');
    g.addColorStop(Math.min(0.6, 2.5 / depth), 'rgba(24,138,214,0.86)');
    g.addColorStop(1, 'rgba(2,96,170,0.92)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(xs, e.y0);
    const top = (x: number) => e.y1 + Math.sin(x * 2.2 + time * 2.5) * 0.06 + Math.sin(x * 0.9 - time * 1.7) * 0.05;
    for (let x = xs; x <= xe + 0.001; x += 0.2) ctx.lineTo(x, top(x));
    ctx.lineTo(xe, top(xe));
    ctx.lineTo(xe, e.y0);
    ctx.closePath();
    ctx.fill();
    // pale shallows just under the surface
    ctx.strokeStyle = 'rgba(190,240,255,0.28)';
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    for (let x = xs; x <= xe + 0.001; x += 0.2) (x === xs ? ctx.moveTo(x, top(x) - 0.22) : ctx.lineTo(x, top(x) - 0.22));
    ctx.stroke();
    // surface line
    ctx.strokeStyle = '#e1f7ff';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    for (let x = xs; x <= xe + 0.001; x += 0.2) (x === xs ? ctx.moveTo(x, top(x)) : ctx.lineTo(x, top(x)));
    ctx.stroke();
    // drifting light ripples: rows of short wavy dashes, fainter and slower with depth
    ctx.lineCap = 'round';
    for (let row = 0; row < 3; row++) {
      const d = 0.55 + row * 0.85;
      if (d > depth - 0.3) break;
      const spacing = 2.4 + row * 0.6;
      const drift = (row % 2 ? -1 : 1) * time * (0.5 - row * 0.12);
      const k0 = Math.floor((xs - drift) / spacing) - 1;
      ctx.strokeStyle = `rgba(255,255,255,${(0.26 - row * 0.07).toFixed(2)})`;
      ctx.lineWidth = 0.06;
      ctx.beginPath();
      for (let k = k0; ; k++) {
        const x = k * spacing + drift + hash(k * 3.1 + row) * 0.8;
        if (x > xe) break;
        if (x < xs || x + 0.9 > xe) continue;
        const y = e.y1 - d + Math.sin(time * 1.3 + k * 1.9) * 0.08;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 0.45, y + 0.1, x + 0.9, y);
      }
      ctx.stroke();
    }
    // glints winking on the surface
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    for (let k = Math.ceil(xs / 1.3); k * 1.3 < xe; k++) {
      const tw = Math.sin(time * 2.6 + k * 7.3);
      if (tw < 0.9) continue;
      const x = k * 1.3 + hash(k) * 0.6;
      const y = top(x) - 0.04;
      const r = (tw - 0.9) * 2.4;
      ctx.moveTo(x - r, y);
      ctx.lineTo(x, y + r * 0.35);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y - r * 0.35);
      ctx.closePath();
    }
    ctx.fill();
  }

  private drawGem(e: Extract<Ent, { kind: 'gem' }>, time: number) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 3 + e.x) * 0.12;
    const spin = Math.cos(time * 2.2 + e.x * 0.5);
    ctx.save();
    ctx.translate(e.x, e.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 0.8);
    glow.addColorStop(0, 'rgba(160,240,255,0.7)');
    glow.addColorStop(1, 'rgba(160,240,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-0.8, -0.8, 1.6, 1.6);
    ctx.scale(0.35 + Math.abs(spin) * 0.65, 1);
    ctx.beginPath();
    ctx.moveTo(0, 0.42);
    ctx.lineTo(0.32, 0.12);
    ctx.lineTo(0, -0.42);
    ctx.lineTo(-0.32, 0.12);
    ctx.closePath();
    ctx.fillStyle = '#38c7f2';
    ctx.fill();
    ctx.strokeStyle = '#0d4f7a';
    ctx.lineWidth = 0.06;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0.42);
    ctx.lineTo(-0.32, 0.12);
    ctx.lineTo(0, 0.12);
    ctx.closePath();
    ctx.fillStyle = '#b8f2ff';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -0.42);
    ctx.lineTo(0.32, 0.12);
    ctx.lineTo(0, 0.12);
    ctx.closePath();
    ctx.fillStyle = '#1e94c8';
    ctx.fill();
    ctx.restore();
  }

  private drawCheckpoint(e: Extract<Ent, { kind: 'checkpoint' }>, time: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 2.4);
    ctx.stroke();
    ctx.strokeStyle = '#e8e2d5';
    ctx.lineWidth = 0.07;
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 2.45, 0.12, 0, Math.PI * 2);
    ctx.fill();
    // flag
    const amp = e.active ? 0.1 : 0.03;
    const t = time * 5 + e.wave;
    ctx.beginPath();
    ctx.moveTo(0.04, 2.35);
    const len = 1.1;
    for (let i = 1; i <= 8; i++) {
      const fx = (i / 8) * len;
      ctx.lineTo(fx, 2.35 + Math.sin(t - i * 0.7) * amp * (i / 8) - (e.active ? 0 : (i / 8) * 0.15));
    }
    for (let i = 8; i >= 0; i--) {
      const fx = (i / 8) * len;
      ctx.lineTo(fx, 1.75 + Math.sin(t - i * 0.7) * amp * (i / 8) - (e.active ? 0 : (i / 8) * 0.15));
    }
    ctx.closePath();
    ctx.fillStyle = e.active ? '#3bd16f' : '#c9c3b8';
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.06;
    ctx.stroke();
    ctx.restore();
  }

  private drawBridge(e: Extract<Ent, { kind: 'bridge' }>, alpha: number) {
    const ctx = this.ctx;
    const pts = e.planks.map((p) => this.bodyXf(p, alpha));
    // posts
    for (const x of [e.x0, e.x1]) {
      ctx.fillStyle = '#8a5a33';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.07;
      this.roundRect(x - 0.12, e.y - 0.2, 0.24, 1.4, 0.08);
      ctx.fill();
      ctx.stroke();
    }
    // rope rail
    ctx.strokeStyle = '#7a5532';
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.moveTo(e.x0, e.y + 1.05);
    for (const p of pts) ctx.lineTo(p.x, p.y + 0.9);
    ctx.lineTo(e.x1, e.y + 1.05);
    ctx.stroke();
    ctx.lineWidth = 0.04;
    for (const p of pts) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + 0.9);
      ctx.stroke();
    }
    for (const p of pts) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      this.plank(e.plankW - 0.06, 0.28);
      ctx.restore();
    }
  }

  private drawPendulumRope(e: Extract<Ent, { kind: 'pendulum' }>, alpha: number) {
    const ctx = this.ctx;
    const { a } = this.bodyXf(e.body, alpha);
    const [ax, ay] = e.anchor;
    const bx = ax + Math.sin(a) * e.length;
    const by = ay - Math.cos(a) * e.length;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = '#c9a26b';
    ctx.lineWidth = 0.07;
    ctx.stroke();
    ctx.fillStyle = '#6b7480';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.arc(ax, ay, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private drawPendulum(e: Extract<Ent, { kind: 'pendulum' }>, alpha: number, simTime: number) {
    const ctx = this.ctx;
    const { a } = this.bodyXf(e.body, alpha);
    const [ax, ay] = e.anchor;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a);
    ctx.translate(0, -e.length);
    const r = e.radius;
    if (e.look === 'bell') {
      // a struck bell shivers for a moment
      const since = simTime - e.hitAt;
      if (since >= 0 && since < 1) ctx.rotate(Math.sin(since * 55) * Math.exp(-since * 5) * 0.07 * e.hitK);
      this.drawBell(r, a);
      ctx.restore();
      return;
    }
    const g = ctx.createRadialGradient(-r * 0.3, r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#b9c0c8');
    g.addColorStop(1, '#6f7882');
    ctx.fillStyle = g;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const rr = r * (0.93 + hash(i + ax) * 0.07);
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,40,50,0.4)';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.1);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.stroke();
    // metal band where rope attaches
    ctx.fillStyle = '#4a4f57';
    ctx.fillRect(-0.12, r * 0.85, 0.24, 0.2);
    ctx.restore();
  }

  /** bronze bell filling the pendulum's collision circle (local frame: +y points at the pivot) */
  private drawBell(r: number, swing: number) {
    const ctx = this.ctx;
    const lipY = -r * 0.78;
    // clapper hangs straight down, so it lags the swing a little inside the mouth
    ctx.save();
    ctx.rotate(-swing * 0.6);
    ctx.strokeStyle = '#3b2a14';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.2);
    ctx.lineTo(0, lipY - r * 0.05);
    ctx.stroke();
    ctx.fillStyle = '#5a4020';
    ctx.beginPath();
    ctx.arc(0, lipY - r * 0.1, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // body: crown, shoulders, waist and a flared lip
    const g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, '#8a5a1c');
    g.addColorStop(0.35, '#e8bb55');
    g.addColorStop(0.55, '#f6d98a');
    g.addColorStop(1, '#9a6522');
    ctx.fillStyle = g;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    ctx.moveTo(-r * 0.98, lipY);
    ctx.quadraticCurveTo(-r * 0.62, lipY + r * 0.25, -r * 0.6, r * 0.25);
    ctx.bezierCurveTo(-r * 0.58, r * 0.92, r * 0.58, r * 0.92, r * 0.6, r * 0.25);
    ctx.quadraticCurveTo(r * 0.62, lipY + r * 0.25, r * 0.98, lipY);
    ctx.quadraticCurveTo(0, lipY - r * 0.16, -r * 0.98, lipY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // decorative bands and a highlight
    ctx.strokeStyle = 'rgba(90,55,15,0.55)';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, r * 0.32);
    ctx.quadraticCurveTo(0, r * 0.22, r * 0.6, r * 0.32);
    ctx.moveTo(-r * 0.86, lipY + r * 0.14);
    ctx.quadraticCurveTo(0, lipY + r * 0.02, r * 0.86, lipY + r * 0.14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,215,0.7)';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, r * 0.6);
    ctx.quadraticCurveTo(-r * 0.42, r * 0.05, -r * 0.6, lipY + r * 0.2);
    ctx.stroke();
    // crown loop where the chain attaches
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.arc(0, r * 0.88, r * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawSign(e: Extract<Ent, { kind: 'sign' }>, ppm: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = '#8a5a33';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.07;
    this.roundRect(-0.14, 0, 0.28, 2.6, 0.07);
    ctx.fill();
    ctx.stroke();
    // board in sign units (22 per metre, y down); stamped from a cached bitmap once the font is in
    ctx.scale(1 / 22, -1 / 22);
    const img = this.signBoard(e.text, ppm);
    if (img) ctx.drawImage(img.canvas, -img.bw / 2 - SIGN_PAD, -84 - SIGN_PAD, img.bw + SIGN_PAD * 2, 40 + SIGN_PAD * 2);
    else {
      ctx.font = SIGN_FONT;
      this.paintSignBoard(ctx, e.text, ctx.measureText(e.text).width + 36, 0, 0);
    }
    ctx.restore();
  }

  /** board + text, with its top-left at (ox, oy) + (-bw/2, -84) in sign units */
  private paintSignBoard(c: CanvasRenderingContext2D, text: string, bw: number, ox: number, oy: number) {
    c.font = SIGN_FONT;
    c.fillStyle = '#e8b878';
    c.strokeStyle = OUTLINE;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(ox - bw / 2, oy - 84, bw, 40, 8);
    c.fill();
    c.stroke();
    c.fillStyle = '#5a3a1e';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, ox, oy - 63);
  }

  /**
   * a sign's board rendered once to an offscreen canvas (text is the costly part of a sign). Sized for
   * the current zoom and re-rendered only when the zoom grows past it; not cached until the web font
   * has loaded, so the board never sticks in a fallback font
   */
  private signBoard(text: string, ppm: number): { canvas: HTMLCanvasElement; bw: number } | null {
    const k = Math.min(8, Math.ceil(((ppm * this.dpr) / 22) * 2) / 2); // bitmap px per sign unit
    const hit = this.signCache.get(text);
    if (hit && hit.k >= k) return hit;
    if (document.fonts?.check?.(SIGN_FONT) === false) return null;
    const canvas = document.createElement('canvas');
    const c = canvas.getContext('2d')!;
    c.font = SIGN_FONT;
    const bw = c.measureText(text).width + 36;
    canvas.width = Math.ceil((bw + SIGN_PAD * 2) * k);
    canvas.height = Math.ceil((40 + SIGN_PAD * 2) * k);
    c.scale(k, k);
    c.lineJoin = 'round';
    this.paintSignBoard(c, text, bw, bw / 2 + SIGN_PAD, 84 + SIGN_PAD);
    const entry = { canvas, bw, k };
    this.signCache.set(text, entry);
    return entry;
  }

  /** set by the game when the ball overshoots the star: 1 → 0, shakes it side to side */
  starWobble = 0;
  /** feedback only: a ferry's springy sag after the ball lands on it (metres, by body) */
  moverDip = new Map<object, number>();

  private drawStar([x, y]: P, time: number) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 2) * 0.15;
    ctx.save();
    ctx.translate(x, y + bob);
    if (this.starWobble > 0) ctx.rotate(Math.sin(time * 26) * 0.35 * this.starWobble);
    const pulse = 1 + Math.sin(time * 4) * 0.08;
    const glow = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 2.2 * pulse);
    glow.addColorStop(0, 'rgba(255,236,120,0.85)');
    glow.addColorStop(0.4, 'rgba(255,220,90,0.3)');
    glow.addColorStop(1, 'rgba(255,220,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-2.5, -2.5, 5, 5);
    // rays
    ctx.save();
    ctx.rotate(time * 0.6);
    ctx.fillStyle = 'rgba(255,245,180,0.35)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0.3, -0.08);
      ctx.lineTo(1.8 * pulse, 0);
      ctx.lineTo(0.3, 0.08);
      ctx.fill();
    }
    ctx.restore();
    ctx.rotate(Math.sin(time * 1.5) * 0.25);
    const star = (R: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? R : r;
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
    };
    star(0.85, 0.4);
    ctx.fillStyle = '#ffc61a';
    ctx.fill();
    ctx.strokeStyle = '#8a4b00';
    ctx.lineWidth = 0.09;
    ctx.stroke();
    star(0.55, 0.26);
    ctx.fillStyle = '#ffe680';
    ctx.fill();
    // eyes
    ctx.fillStyle = '#5a3200';
    ctx.beginPath();
    ctx.ellipse(-0.14, 0.05, 0.05, 0.08, 0, 0, Math.PI * 2);
    ctx.ellipse(0.14, 0.05, 0.05, 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3200';
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.arc(0, -0.08, 0.1, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  private drawBall(world: GameWorld, b: BallVis) {
    const ctx = this.ctx;
    const R = BALL_R;
    // trail
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      const k = i / b.trail.length;
      ctx.fillStyle = `rgba(255,190,120,${0.18 * k})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, R * (0.5 + 0.5 * k), 0, Math.PI * 2);
      ctx.fill();
    }
    // shadow via raycast
    let hitY: number | null = null;
    let hitFrac = 1;
    world.pw.rayCast(pl.Vec2(b.x, b.y), pl.Vec2(b.x, b.y - 6), (f, p, _n, frac) => {
      if (f.isSensor() || f.getBody() === world.ball) return -1;
      if (frac < hitFrac) {
        hitFrac = frac;
        hitY = p.y;
      }
      return frac;
    });
    if (hitY !== null) {
      const d = b.y - R - (hitY as number);
      const k = Math.max(0, 1 - d / 5);
      ctx.fillStyle = `rgba(30,20,10,${0.28 * k})`;
      ctx.beginPath();
      ctx.ellipse(b.x, (hitY as number) + 0.03, R * (0.6 + 0.5 * k), 0.12 * k + 0.02, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    // squash & stretch along an axis
    const s = Math.max(-0.3, Math.min(0.3, b.squash));
    ctx.rotate(b.squashAngle);
    ctx.scale(1 - s, 1 + s * 0.8);
    ctx.rotate(-b.squashAngle);

    // body
    const g = ctx.createRadialGradient(-R * 0.35, R * 0.4, R * 0.1, 0, 0, R * 1.05);
    g.addColorStop(0, '#ffc27a');
    g.addColorStop(0.55, '#ff7a3d');
    g.addColorStop(1, '#d9442a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    // rotating rune markings
    ctx.save();
    ctx.rotate(b.a);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = '#fff1d6';
    ctx.lineWidth = 0.065;
    // band
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.98, R * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    // rune ᚱ on one side
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.moveTo(-0.1, 0.38);
    ctx.lineTo(-0.1, 0.13);
    ctx.moveTo(-0.1, 0.38);
    ctx.lineTo(0.08, 0.3);
    ctx.lineTo(-0.1, 0.24);
    ctx.lineTo(0.1, 0.13);
    ctx.stroke();
    // rune ᛟ on the other
    ctx.beginPath();
    ctx.moveTo(-0.12, -0.38);
    ctx.lineTo(0, -0.27);
    ctx.lineTo(0.12, -0.38);
    ctx.moveTo(-0.12, -0.12);
    ctx.lineTo(0.08, -0.28);
    ctx.moveTo(0.12, -0.12);
    ctx.lineTo(-0.08, -0.28);
    ctx.stroke();
    // dots on band
    ctx.fillStyle = '#fff1d6';
    for (const x of [-0.38, 0.38]) {
      ctx.beginPath();
      ctx.arc(x, 0, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // shading (fixed light)
    const sh = ctx.createRadialGradient(-R * 0.3, R * 0.35, R * 0.5, 0, 0, R);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(120,20,0,0.35)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    // highlight
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-R * 0.38, R * 0.45, R * 0.22, R * 0.13, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(-R * 0.12, R * 0.62, R * 0.06, 0, Math.PI * 2);
    ctx.fill();
    // outline
    ctx.strokeStyle = '#4a1a0c';
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

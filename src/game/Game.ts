import * as pl from 'planck';
import { GameWorld, BALL_R, GRAVITY } from './World';
import { BallController } from './Ball';
import { Camera } from './Camera';
import { Particles } from '../render/Particles';
import { Renderer, type BallVis } from '../render/Renderer';

import type { Sfx } from '../audio/Sfx';
import type { LevelDef } from '../levels/types';

const DT = 1 / 60;
const MAX_SPEED = 45;
const TRAMP_GAIN = 1.12;
const TRAMP_MAX = 36;
const TRAMP_VX = 12;

export type Mode = 'demo' | 'play' | 'paused' | 'won';

/** 1 star for finishing, +1 for half the gems, +1 for all of them */
export const starsFor = (gems: number, total: number) => 1 + (gems >= Math.ceil(total / 2) ? 1 : 0) + (gems >= total ? 1 : 0);
/** gems picked up within this many seconds of each other chain into a rising chime */
const GEM_COMBO_GAP = 1.6;
/** seconds between the extra win bursts for the 2nd and 3rd star */
const STAR_BURST_GAP = 0.45;
/** impact particles per terrain look: a dust puff plus chips that arc and fall */
/** shards of the ball (its gradient stops plus the rune line) */
const GLASS_SHARDS = ['#d8f3ff', '#a8dcf5', '#ffffff', '#7cc4e8'] as const;
const BALL_SHARDS = ['#ffc27a', '#ff7a3d', '#d9442a', '#fff1d6'] as const;

const SURFACE_FX = {
  grass: { dust: '#e9dcc0', chips: ['#6fbf4a', '#4e9a36', '#a3d96b', '#b5774a'] },
  stone: { dust: '#d9d4cc', chips: ['#8d8a86', '#b8b3ab', '#6c6966'] },
  ice: { dust: '#eef8ff', chips: ['#ffffff', '#cdeeff', '#9fd6f5'] },
  mud: { dust: '#8a6440', chips: ['#5e3f22', '#7a5532', '#a07a4e'] },
  // desert levels' mud pools are drawn as sand: pale puffs and golden grains instead of wet clods
  sand: { dust: '#f3dcae', chips: ['#e2b871', '#c9964f', '#f0d39a'] },
  none: { dust: '#e9dcc0', chips: ['#d8c9a8', '#b5a585'] },
} as const;

export interface GameHooks {
  onHud(time: number, gems: number, gemTotal: number): void;
  onWin(time: number, gems: number, gemTotal: number): void;
}

/** What the game reads from the player each step (the keyboard Input, or a bot). */
export interface Controls {
  left: boolean;
  right: boolean;
  reset(): void;
}

/** -1 = left, 0 = nothing, 1 = right */
export type Act = -1 | 0 | 1;

export class Game {
  world!: GameWorld;
  ctrl = new BallController();
  cam = new Camera();
  particles = new Particles();
  /** null when running headless (bot / tests) */
  renderer: Renderer | null = null;
  mode: Mode = 'demo';
  levelIndex = 0;
  /** when set, drives the ball instead of the player: called once per fixed step */
  autopilot: ((step: number) => Act) | null = null;
  /** dev runs (watch/bot replays): a win here must not touch the player's saved progress */
  noSave = false;
  /** fixed steps simulated since load() */
  steps = 0;
  deaths = 0;
  private pilot: Controls = { left: false, right: false, reset() {} };
  private acc = 0;
  private last = 0;
  private clock = 0;
  runTime = 0;
  gems = 0;
  private respawn: [number, number] = [0, 0];
  private deadTimer = 0;
  /** feedback only: the ball went past the star without touching it; `starMiss` fades 1 → 0 to wobble it */
  private starPassed = false;
  private starMiss = 0;
  /** visual only: red flash after a hazard hit, 1 → 0 */
  private hurt = 0;
  private prevV = { x: 0, y: 0 };
  /** feedback only: grounded last step, and a cooldown so a bumpy run doesn't spray takeoff puffs */
  private wasGrounded = false;
  private takeoffCd = 0;
  private lastSurf: keyof typeof SURFACE_FX = 'none';
  private trail: { x: number; y: number }[] = [];
  private rollDust = 0;
  private winTimer = 0;
  private winStars = 0;
  // feedback only (sound pitch), never read by the physics
  private gemCombo = 0;
  private lastGemT = -99;
  private demoT = 0;
  private mushroomCd = 0;
  private trampCd = 0;
  private bumperCd = 0;
  /** feedback only: each seesaw's angular speed last step, to spot it slamming into its stop */
  private seesawSpin = new Map<object, number>();
  /** feedback only: each lift's vertical speed last step, to clunk when it arrives at a stop */
  private liftSpeed = new Map<object, number>();
  /** feedback only: each ferry's landing dip (age, strength), which the renderer draws as a springy sag */
  private dips = new Map<object, { age: number; a: number }>();
  /** feedback only: whether the ball was inside each low-gravity bubble last step */
  private inBubble = new Map<object, boolean>();
  /** feedback only: ball's unwrapped angle swept round each loop while near it, and whether it already cheered */
  private loopSweep = new Map<object, { last: number; swept: number; done: boolean }>();
  /** feedback only: closest the ball's surface came to each thorn strip's tips during the current pass */
  private thornGap = new Map<object, { min: number; deaths: number; fired: boolean }>();
  /** feedback only: which side of its anchor each pendulum was on last frame, to hear it sweep through */
  private pendSide = new Map<object, number>();
  /** feedback only: which plank of each rope bridge the ball last rolled over (-1 = off it) */
  private bridgePlank = new Map<object, number>();
  private boostCd = 0;

  /** pass canvas = null for a headless game: no rendering, no animation loop; drive it with step() */
  constructor(
    canvas: HTMLCanvasElement | null,
    private input: Controls,
    private sfx: Sfx,
    private hooks: GameHooks,
  ) {
    if (!canvas) {
      this.particles.enabled = false;
      return;
    }
    const renderer = new Renderer(canvas);
    this.renderer = renderer;
    const onResize = () => {
      renderer.resize();
      this.cam.resize(renderer.w, renderer.h);
    };
    window.addEventListener('resize', onResize);
    onResize();
    requestAnimationFrame((t) => this.frame(t));
  }

  /** a seesaw that stops dead (it hit its limit) thunks and kicks dust off the end that went down.
   *  Reads the bodies only, so the simulation is untouched. */
  private seesawThunks(w: GameWorld) {
    const bp = w.ball.getPosition();
    for (const e of w.ents) {
      // pendulums: a whoosh each time one sweeps through the bottom of its swing, louder the faster it
      // goes and the closer the ball is, so you can hear the rhythm you're timing
      // rope bridges: a wooden clack for every plank rolled onto (louder and higher with speed), and a rope
      // creak as you step on
      if (e.kind === 'bridge') {
        let idx = -1;
        if (bp.x > e.x0 && bp.x < e.x1 && w.ball.isActive()) {
          const k = Math.min(e.planks.length - 1, Math.floor((bp.x - e.x0) / e.plankW));
          const py = e.planks[k].getPosition().y;
          if (bp.y > py && bp.y - py < BALL_R + 0.45) idx = k;
        }
        const was = this.bridgePlank.get(e) ?? -1;
        if (idx !== was) {
          this.bridgePlank.set(e, idx);
          if (idx >= 0 && this.mode !== 'demo') {
            const sp = Math.abs(w.ball.getLinearVelocity().x);
            // creak only when stepping on at an end, not when landing again after a hop mid-bridge
            if (was < 0) {
              if (bp.x - e.x0 < 1.5 || e.x1 - bp.x < 1.5) this.sfx.creak(Math.min(1, sp / 12));
            }
            else if (sp > 0.8) this.sfx.plank(Math.min(1, sp / 14));
          }
        }
        continue;
      }
      if (e.kind === 'pendulum') {
        const a = e.body.getAngle();
        const side = Math.sign(Math.sin(a));
        const was = this.pendSide.get(e);
        this.pendSide.set(e, side);
        if (was !== undefined && side !== 0 && was !== 0 && side !== was) {
          const speed = Math.abs(e.body.getAngularVelocity()) * e.length;
          const bx = e.anchor[0];
          const by = e.anchor[1] - e.length;
          const near = 1 - Math.min(1, Math.hypot(bp.x - bx, bp.y - by) / 24);
          const k = Math.min(1, speed / 12) * near;
          if (k > 0.05 && this.mode !== 'demo') this.sfx.swing(k);
        }
        continue;
      }
      // thorns: skim past the tips (within 0.3 m) and live, and you get a little "whew"
      if (e.kind === 'spikes') {
        const half = e.width / 2 - 0.12;
        const over = Math.abs(bp.x - e.x) < half && w.ball.isActive();
        const gap = e.down ? e.y - 0.47 - (bp.y + BALL_R) : bp.y - BALL_R - (e.y + 0.47);
        let st = this.thornGap.get(e);
        // a new life re-arms every strip
        if (st && st.deaths !== this.deaths) {
          this.thornGap.delete(e);
          st = undefined;
        }
        if (over) {
          if (!st) this.thornGap.set(e, (st = { min: Infinity, deaths: this.deaths, fired: false }));
          if (gap > -0.05) st.min = Math.min(st.min, gap);
        } else if (st && st.min < Infinity) {
          // the pass ends when the ball leaves the strip sideways; one cheer per strip per life
          const min = st.min;
          st.min = Infinity;
          if (min < 0.3 && !st.fired && this.deadTimer <= 0 && this.mode === 'play') {
            st.fired = true;
            this.sfx.whew(1 - Math.max(0, min) / 0.3);
            this.particles.sparkle(bp.x, bp.y + (e.down ? BALL_R : -BALL_R), 5, '#c9f7ff', 2.5);
          }
        }
        continue;
      }
      // loops: once the ball has swept most of the way round, a rising whoosh and a ring of sparks on the rim
      if (e.kind === 'loop') {
        const dx = bp.x - e.cx;
        const dy = bp.y - e.cy;
        const near = Math.hypot(dx, dy) < e.r + 0.6 && w.ball.isActive();
        const a = Math.atan2(dy, dx);
        const st = this.loopSweep.get(e);
        if (!near) {
          if (st) this.loopSweep.delete(e);
        } else if (!st) {
          this.loopSweep.set(e, { last: a, swept: 0, done: false });
        } else {
          let d = a - st.last;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          st.swept += d;
          st.last = a;
          if (!st.done && Math.abs(st.swept) > Math.PI * 1.85 && this.mode === 'play' && this.deadTimer <= 0) {
            st.done = true;
            this.sfx.loopDone();
            for (let k = 0; k < 12; k++) {
              const t = (k / 12) * Math.PI * 2;
              this.particles.sparkle(e.cx + Math.cos(t) * e.r, e.cy + Math.sin(t) * e.r, 2, k % 2 ? '#fff6a8' : '#bfe8ff', 2.5);
            }
            this.cam.shake = Math.max(this.cam.shake, 0.12);
          }
        }
        continue;
      }
      // low-gravity bubbles: a soft whoomp and a puff of bubbles crossing the rim, in or out
      if (e.kind === 'lowgrav') {
        const was = this.inBubble.get(e) ?? e.inside;
        this.inBubble.set(e, e.inside);
        if (was !== e.inside && this.mode === 'play' && this.deadTimer <= 0) {
          this.sfx.bubble(e.inside);
          this.particles.bubbles(bp.x, bp.y, 10, w.ball.getLinearVelocity().x * 0.15);
        }
        continue;
      }
      // lifts (vertical movers) clunk on arrival at either stop, if the ball is near enough to hear
      if (e.kind === 'mover' && Math.abs(e.from[0] - e.to[0]) < 0.01) {
        const vy = e.body.getLinearVelocity().y;
        const prev = this.liftSpeed.get(e) ?? 0;
        this.liftSpeed.set(e, vy);
        if (Math.abs(prev) > 0.15 && Math.abs(vy) < 0.02) {
          const p = e.body.getPosition();
          const near = Math.hypot(bp.x - p.x, bp.y - p.y);
          if (near < 22) {
            this.sfx.clunk(prev > 0, 1 - near / 22);
            for (const sx of [-1, 1]) this.particles.dust(p.x + sx * (e.width / 2 - 0.2), p.y - 0.3, 3, 0.5, '#c9c3b8');
            if (near < 3) this.cam.shake = Math.max(this.cam.shake, 0.07);
          }
        }
        continue;
      }
      if (e.kind !== 'seesaw') continue;
      const spin = e.body.getAngularVelocity();
      const prev = this.seesawSpin.get(e) ?? 0;
      this.seesawSpin.set(e, spin);
      if (Math.abs(prev) < 0.5 || Math.abs(spin) > Math.abs(prev) * 0.3) continue;
      const k = Math.min(1, Math.abs(prev) / 2.5);
      const a = e.body.getAngle();
      const side = prev > 0 ? -1 : 1; // spinning counter-clockwise brings the left end down
      const ex = e.pivot[0] + Math.cos(a) * side * e.length * 0.5;
      const ey = e.pivot[1] + Math.sin(a) * side * e.length * 0.5;
      this.sfx.thunk(k);
      this.particles.dust(ex, ey - 0.1, 3 + Math.round(k * 6), 0.8);
      if (k > 0.5) this.cam.shake = Math.max(this.cam.shake, 0.06 * k);
    }
  }

  load(level: LevelDef, index: number, mode: Mode) {
    this.levelIndex = index;
    this.world = new GameWorld(level);
    // snap signs & checkpoints to the ground
    for (const e of this.world.ents) {
      if (e.kind === 'sign' || e.kind === 'checkpoint') e.y = this.world.groundY(e.x, e.y + 0.5);
    }
    this.renderer?.setWorld(this.world);
    this.ctrl.reset();
    // everything that affects the simulation is reset so runs replay identically
    this.autopilot = null;
    this.noSave = false;
    this.steps = 0;
    this.deaths = 0;
    this.acc = 0;
    this.prevV = { x: 0, y: 0 };
    this.wasGrounded = false;
    this.takeoffCd = 0;
    this.rollDust = 0;
    this.mushroomCd = 0;
    this.trampCd = 0;
    this.bumperCd = 0;
    this.seesawSpin.clear();
    this.liftSpeed.clear();
    this.dips.clear();
    this.inBubble.clear();
    this.loopSweep.clear();
    this.thornGap.clear();
    this.pendSide.clear();
    this.bridgePlank.clear();
    this.boostCd = 0;
    this.particles.list.length = 0;
    this.respawn = [...level.start];
    this.runTime = 0;
    this.gems = 0;
    this.deadTimer = 0;
    this.starPassed = false;
    this.starMiss = 0;
    this.hurt = 0;
    this.winTimer = 0;
    this.winStars = 0;
    this.gemCombo = 0;
    this.lastGemT = -99;
    this.trail = [];
    this.mode = mode;
    this.demoT = 0;
    this.input.reset();
    const p = this.world.ball.getPosition();
    this.cam.snap(p.x, p.y);
    this.hooks.onHud(0, 0, this.world.gemTotal);
  }

  private frame(t: number) {
    requestAnimationFrame((tt) => this.frame(tt));
    const now = t / 1000;
    let dt = this.last ? now - this.last : DT;
    this.last = now;
    if (dt > 0.25) dt = 0.25;
    if (!this.world || !this.renderer) return;
    const renderer = this.renderer;
    this.clock += dt;

    if (this.mode !== 'paused') {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= DT && steps < 6) {
        this.fixed(DT);
        this.acc -= DT;
        steps++;
      }
      if (steps === 6) this.acc = 0;
      this.particles.update(dt);
      this.hurt = Math.max(0, this.hurt - dt * 2.2);
    }

    const alpha = this.mode === 'paused' ? 1 : this.acc / DT;
    const bx = this.world.xf(this.world.ball, alpha);
    const v = this.world.ball.getLinearVelocity();
    const lv = this.world.level;
    if (this.mode === 'demo') {
      this.demoT += dt;
      const span = lv.bounds.x1 - lv.bounds.x0;
      const x = lv.bounds.x0 + span * (0.5 - 0.5 * Math.cos(this.demoT * 0.04));
      this.cam.update(dt, x, this.world.groundY(x, 12) + 2.5, 0, renderer.w, renderer.h, lv.bounds.x0, lv.bounds.x1, lv.killY + 2);
    } else if (this.mode !== 'paused') {
      const speed = Math.hypot(v.x, v.y);
      const air = this.ctrl.grounded ? 0 : bx.y - this.world.groundY(bx.x, bx.y);
      this.cam.update(dt, bx.x, bx.y, v.x, renderer.w, renderer.h, lv.bounds.x0, lv.bounds.x1, lv.killY + 2, speed, air, v.y);
    }

    const live = this.mode === 'play' && this.deadTimer <= 0;
    // overshot the star: it wobbles, an "aww" falls and a puff of sparkles marks it, so you know to turn
    // back. Re-arms once the ball is back on the near side.
    {
      const [sx, sy] = lv.star;
      if (bx.x < sx) this.starPassed = false;
      else if (live && !this.starPassed && bx.x > sx + 1.6 && Math.abs(bx.y - sy) < 6) {
        this.starPassed = true;
        this.starMiss = 1;
        this.sfx.aww();
        this.particles.sparkle(sx, sy, 10, '#fff6a8', 3);
      }
      this.starMiss = Math.max(0, this.starMiss - dt * 1.4);
      renderer.starWobble = this.starMiss;
    }
    // ferry landing dips (set in the fixed step on impact), decayed and handed to the renderer
    {
      renderer.moverDip.clear();
      for (const [b, d] of this.dips) {
        d.age += dt;
        if (d.age > 1.2) this.dips.delete(b);
        else renderer.moverDip.set(b, -0.22 * d.a * Math.exp(-d.age * 5) * Math.cos(d.age * 17));
      }
    }
    this.sfx.rush(live ? Math.hypot(v.x, v.y) : 0, this.ctrl.grounded);
    if (live) this.ambience(bx.x, bx.y);
    else this.sfx.ambience(0, 0);

    const vis: BallVis = {
      x: bx.x,
      y: bx.y,
      a: bx.a,
      squash: this.ctrl.squash,
      squashAngle: this.ctrl.squashAngle,
      visible: this.deadTimer <= 0 && this.mode !== 'demo',
      trail: this.trail,
      hurt: this.hurt,
    };
    renderer.render(this.world, this.cam, this.particles, vis, alpha, this.clock);
  }

  /** advance one fixed physics step (1/60 s); used by the render loop and by headless bots */
  step() {
    this.fixed(DT);
  }

  private get ctl(): Controls {
    return this.autopilot ? this.pilot : this.input;
  }

  private fixed(dt: number) {
    if (this.autopilot) {
      const a = this.autopilot(this.steps);
      this.pilot.left = a < 0;
      this.pilot.right = a > 0;
    }
    this.steps++;
    const w = this.world;
    const ball = w.ball;
    const pa = this.mode === 'play' && this.deadTimer <= 0;

    if (this.deadTimer > 0) {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) this.doRespawn();
    }

    this.mushroomCd -= dt;
    this.trampCd -= dt;
    this.bumperCd -= dt;
    this.boostCd -= dt;
    if (pa) {
      this.ctrl.step(dt, w, this.ctl);
      this.applyBoosts();
    }

    w.step(dt);

    if (this.mode === 'play' && this.deadTimer <= 0) this.runTime += dt;

    // world events
    for (const ev of w.events) {
      if (this.mode !== 'play' || this.deadTimer > 0) break;
      const p = ball.getPosition();
      switch (ev.type) {
        case 'gem':
          if (ev.ent.taken) break;
          ev.ent.taken = true;
          this.gems++;
          this.gemCombo = this.runTime - this.lastGemT < GEM_COMBO_GAP ? this.gemCombo + 1 : 0;
          this.lastGemT = this.runTime;
          this.sfx.gem(this.gemCombo);
          this.particles.sparkle(ev.ent.x, ev.ent.y, 14, '#b8f2ff', 4);
          this.particles.ring(ev.ent.x, ev.ent.y, '#b8f2ff');
          break;
        case 'checkpoint':
          if (!ev.ent.active) {
            for (const e of w.ents) if (e.kind === 'checkpoint') e.active = false;
            ev.ent.active = true;
            this.respawn = [ev.ent.x, ev.ent.y + 1];
            this.sfx.checkpoint();
            this.particles.sparkle(ev.ent.x + 0.5, ev.ent.y + 2.1, 12, '#a6ffbf', 3);
          }
          break;
        case 'mushroom': {
          if (this.mushroomCd <= 0) {
            this.mushroomCd = 0.15;
            // keep travel direction even if we hit the side of the mushroom
            const side = p.y < ev.ent.y + 0.9;
            const held = (this.ctl.right ? 1 : 0) - (this.ctl.left ? 1 : 0);
            const raw = side ? ev.vx : ball.getLinearVelocity().x;
            const sgn = held !== 0 ? held : Math.sign(raw || 1);
            const vx = side || held !== 0 ? sgn * Math.max(Math.abs(raw), 2.5) : raw;
            if (side) ball.setPosition(pl.Vec2(p.x, Math.max(p.y, ev.ent.y + 1.15)));
            // launches are mostly vertical so fast approaches don't slam into walls
            ball.setLinearVelocity(pl.Vec2(Math.max(-7, Math.min(7, vx)), ev.ent.power));
            ev.ent.squish = 1;
            this.ctrl.squash = -0.3;
            this.ctrl.squashAngle = Math.PI / 2;
            this.sfx.boing();
            this.particles.spores(ev.ent.x, ev.ent.y + 1, 14);
          }
          break;
        }
        case 'trampoline': {
          const t = ev.ent;
          // only the mat is springy; hitting the frame from the side is just a wall
          if (this.trampCd > 0 || p.y < t.y + 0.75) break;
          this.trampCd = 0.15;
          const vy = Math.min(TRAMP_MAX, Math.max(t.power, -ev.vy * TRAMP_GAIN));
          // the mat grips: horizontal speed is tamed so bounce chains stay steerable
          const vx = Math.max(-TRAMP_VX, Math.min(TRAMP_VX, ev.vx));
          ball.setLinearVelocity(pl.Vec2(vx, vy));
          t.squish = 1;
          // pump feedback (visual only): mat glow and a marker where this bounce will peak
          t.charge = Math.min(1, vy / TRAMP_MAX);
          t.apexX = p.x + vx * (vy / -GRAVITY);
          // ×0.965: the fixed-step integration peaks slightly under the ideal v²/2g (measured)
          t.apexY = p.y + (0.965 * vy * vy) / (2 * -GRAVITY);
          t.mark = 1;
          this.ctrl.squash = -0.3;
          this.ctrl.squashAngle = Math.PI / 2;
          this.sfx.boing(1 + Math.min(1, vy / TRAMP_MAX) * 0.6);
          this.particles.sparkle(p.x, t.y + 0.7, 10, '#c9f0ff', 4);
          if (vy > 22) this.cam.shake = 0.15;
          break;
        }
        case 'bumper': {
          if (this.bumperCd > 0) break;
          this.bumperCd = 0.08;
          const b = ev.ent;
          let nx = p.x - b.x;
          let ny = p.y - b.y;
          const d = Math.hypot(nx, ny) || 1;
          nx /= d;
          ny /= d;
          // kick straight out along the contact normal; a little of the sliding speed survives
          const v = ball.getLinearVelocity();
          const along = v.x * -ny + v.y * nx;
          ball.setLinearVelocity(pl.Vec2(nx * b.power - ny * along * 0.3, ny * b.power + nx * along * 0.3));
          b.hit = 1;
          this.ctrl.squash = -0.3;
          this.ctrl.squashAngle = Math.atan2(ny, nx);
          this.sfx.bump();
          this.particles.ring(b.x, b.y, '#ff9fd0');
          this.particles.sparkle(p.x - nx * BALL_R, p.y - ny * BALL_R, 8, '#ffd6ec', 4);
          break;
        }
        case 'glass': {
          // shards spray through along the ball's motion; the pane's outline dissolves into glitter
          const e = ev.ent;
          const long = Math.max(e.width, e.height);
          this.sfx.glass(Math.hypot(ev.vx, ev.vy), Math.min(1, long / 10));
          this.particles.shatter(p.x, p.y, ev.vx * 0.8, ev.vy * 0.8, 22, GLASS_SHARDS);
          // the rest of the pane comes down too: a shard shower along its whole length, so big panes collapse
          const along = e.width >= e.height;
          const steps = Math.min(12, Math.floor(long / 1.2));
          for (let i = 0; i < steps; i++) {
            const t = (i + 0.5) / steps;
            const sx = along ? e.x - e.width / 2 + t * e.width : e.x;
            const sy = along ? e.y + e.height / 2 : e.y + t * e.height;
            this.particles.shatter(sx, sy, ev.vx * 0.15, 0, 3, GLASS_SHARDS);
          }
          this.particles.sparkle(e.x, e.y + e.height / 2, 14, '#e8f8ff', 4);
          this.ctrl.squash = 0.25;
          this.ctrl.squashAngle = Math.atan2(ev.ny, ev.nx);
          this.cam.shake = Math.max(this.cam.shake, 0.25);
          break;
        }
        case 'pendulum': {
          const e = ev.ent;
          if (e.look === 'bell') {
            this.sfx.bell(ev.speed);
            this.particles.ring(ev.x, ev.y, '#ffe08a');
            this.particles.sparkle(ev.x, ev.y, 4 + Math.round(e.hitK * 8), '#ffd76a', 4);
          } else {
            this.sfx.knock(ev.speed);
            this.particles.debris(ev.x, ev.y, 3 + Math.round(e.hitK * 5), 0.6, ['#9aa3ad', '#6f7882']);
          }
          this.cam.shake = Math.max(this.cam.shake, 0.08 + 0.17 * e.hitK);
          break;
        }
        case 'glassTap':
          this.sfx.glassTap(ev.k);
          this.particles.sparkle(ev.ent.cx, ev.ent.cy, 3 + Math.round(ev.k * 6), '#e8f8ff', 2);
          break;
        case 'hazard':
          this.die(ev.water);
          break;
        case 'star':
          this.win();
          break;
      }
    }
    w.events.length = 0;
    this.seesawThunks(w);

    if (this.mode === 'play' && this.deadTimer <= 0) {
      const p = ball.getPosition();
      const v = ball.getLinearVelocity();
      if (p.y < w.level.killY) this.die(false);

      // keep crazy speeds in check so the ball never tunnels through terrain
      const sp = Math.hypot(v.x, v.y);
      if (sp > MAX_SPEED) ball.setLinearVelocity(pl.Vec2((v.x / sp) * MAX_SPEED, (v.y / sp) * MAX_SPEED));

      // impacts -> squash, dust, sound
      const dvx = v.x - this.prevV.x;
      const dvy = v.y - this.prevV.y;
      const imp = Math.hypot(dvx, dvy);
      if (imp > 4.5) {
        const ang = Math.atan2(dvy, dvx);
        this.ctrl.squash = Math.min(0.3, imp / 40);
        this.ctrl.squashAngle = ang;
        const surf = !this.renderer
          ? null
          : w.ballMud()
            ? w.level.theme === 'desert'
              ? 'sand'
              : 'mud'
            : (w.ballSurface() ?? w.surfaceAlong(p.x, p.y, -Math.cos(ang) * 1.5, -Math.sin(ang) * 1.5));
        this.sfx.land(imp, surf === 'sand' ? 'mud' : surf);
        const ix = p.x - Math.cos(ang) * BALL_R;
        const iy = p.y - Math.sin(ang) * BALL_R;
        const look = SURFACE_FX[surf ?? 'none'];
        this.particles.dust(ix, iy, Math.min(14, Math.floor(imp)), 0.6 + imp / 20, look.dust);
        if (imp > 7) this.particles.debris(ix, iy, Math.min(12, Math.floor(imp / 2)), 0.5 + imp / 30, look.chips);
        if (imp > 12) this.cam.shake = Math.min(0.35, imp / 60);
        // a ferry (horizontal mover) hit hard enough to thud sags and springs back, shedding crumbs
        if (this.renderer) {
          const gb = w.ballGround();
          const e = gb?.body.isKinematic() ? w.ents.find((o) => o.kind === 'mover' && o.body === gb.body) : undefined;
          if (e && e.kind === 'mover' && Math.abs(e.from[0] - e.to[0]) > 0.01) {
            const a = Math.min(1, Math.max(0.3, imp / 12));
            this.dips.set(e.body, { age: 0, a });
            const bp = e.body.getPosition();
            this.particles.debris(bp.x, bp.y - 0.7, Math.round(2 + a * 4), 0.3, SURFACE_FX.grass.chips);
          }
        }
      }
      this.prevV = { x: v.x, y: v.y };

      // takeoff: leaving the ground fast and rising (a ramp lip, a kicker) flings grit off the lip and
      // gives a quick airy lift. Feedback only; grounded state comes from the controller, already stepped.
      this.takeoffCd -= DT;
      if (this.renderer) {
        if (this.ctrl.grounded) {
          const s = w.ballMud() ? (w.level.theme === 'desert' ? 'sand' : 'mud') : w.ballSurface();
          this.lastSurf = s ?? 'none';
        } else if (this.wasGrounded && this.takeoffCd <= 0 && v.y > 3.5 && sp > 9 && !this.ctrl.onLoop) {
          this.takeoffCd = 0.6;
          const k = Math.min(1, (sp - 9) / 12);
          const look = SURFACE_FX[this.lastSurf];
          const gx = p.x - this.ctrl.groundN.x * BALL_R;
          const gy = p.y - this.ctrl.groundN.y * BALL_R;
          this.particles.takeoff(gx, gy, Math.sign(v.x) || 1, Math.round(5 + k * 7), look.chips, look.dust);
          this.sfx.takeoff(k);
        }
      }
      this.wasGrounded = this.ctrl.grounded;

      // mud: sticky clods flicked up behind a ball churning through it
      if (this.ctrl.grounded && Math.abs(v.x) > 0.6 && w.ballMud()) {
        this.rollDust += dt * (Math.abs(v.x) + 2);
        if (this.rollDust > 0.7) {
          this.rollDust = 0;
          const bx = p.x - Math.sign(v.x) * 0.35;
          if (w.level.theme === 'desert') {
            // sand sprays and drifts rather than flicking up in sticky clods
            this.particles.dust(bx, p.y - BALL_R + 0.15, 1, 0.5 + Math.abs(v.x) * 0.04, SURFACE_FX.sand.dust);
            this.particles.debris(bx, p.y - BALL_R + 0.1, 1, 0.4, SURFACE_FX.sand.chips);
          } else this.particles.debris(bx, p.y - BALL_R + 0.1, 1, 0.5, SURFACE_FX.mud.chips);
        }
      } else if (this.ctrl.grounded && Math.abs(v.x) > 7) {
        // rolling dust
        this.rollDust += dt * Math.abs(v.x);
        if (this.rollDust > 1.5) {
          this.rollDust = 0;
          const look = SURFACE_FX[w.ballSurface() ?? 'none'];
          if (look === SURFACE_FX.ice) this.particles.sparkle(p.x - Math.sign(v.x) * 0.3, p.y - BALL_R, 1, '#e8f7ff', 1.5);
          else this.particles.dust(p.x - Math.sign(v.x) * 0.3, p.y - BALL_R, 1, 0.6, look.dust);
        }
      }

      // trail (render-only)
      if (this.renderer) {
        this.trail.push({ x: p.x, y: p.y });
        const speed = Math.hypot(v.x, v.y);
        const maxTrail = speed > 22 ? 14 : speed > 9 ? 8 : speed > 6 ? 4 : 0;
        while (this.trail.length > maxTrail) this.trail.shift();
      }

      this.hooks.onHud(this.runTime, this.gems, w.gemTotal);
    }

    // star sparkles
    if (Math.random() < 0.25) {
      const [sx, sy] = w.level.star;
      this.particles.sparkle(sx + (Math.random() - 0.5) * 1.6, sy + (Math.random() - 0.5) * 1.6, 1, '#fff6a8', 0.6);
    }

    if (this.mode === 'won') {
      const prevT = this.winTimer;
      this.winTimer += dt;
      // one extra burst + chime per star beyond the first
      for (let k = 1; k < this.winStars; k++) {
        const at = STAR_BURST_GAP * k;
        if (prevT < at && this.winTimer >= at) {
          const [sx, sy] = w.level.star;
          this.sfx.starChime(k);
          this.particles.confetti(sx, sy + 0.5, 45 + 25 * k);
          this.particles.ring(sx, sy, k === 2 ? '#ffd23f' : '#fff6a8');
          this.particles.sparkle(sx, sy, 18, k === 2 ? '#ffd23f' : '#fff6a8', 6 + 2 * k);
          this.cam.shake = 0.08 * k;
        }
      }
      // ball celebrates: float toward the star
      const [sx, sy] = w.level.star;
      const p = ball.getPosition();
      ball.setLinearVelocity(pl.Vec2((sx - p.x) * 3, (sy - p.y) * 3 + 0.9));
      ball.setAngularVelocity(-10);
    }
  }

  /** audio-only: how loud nearby gusts and belts should be at the ball's position */
  private ambience(x: number, y: number) {
    let gust = 0;
    let belt = 0;
    for (const e of this.world.ents) {
      if (e.kind === 'wind') {
        // full inside the zone, fading out over 22 m
        const dx = Math.max(e.x0 - x, 0, x - e.x1);
        const dy = Math.max(e.y0 - y, 0, y - e.y1);
        gust = Math.max(gust, e.level * Math.max(0, 1 - Math.hypot(dx, dy) / 22));
      } else if (e.kind === 'conveyor') {
        const dx = Math.max(Math.abs(x - e.x) - e.width / 2, 0);
        const dy = Math.max(Math.abs(y - e.y) - 1, 0);
        belt = Math.max(belt, Math.max(0, 1 - Math.hypot(dx, dy) / 14));
      }
    }
    this.sfx.ambience(gust, belt * belt);
  }

  /** boost pads: on contact, push the ball to at least the pad's speed along the ground */
  private applyBoosts() {
    const w = this.world;
    const ball = w.ball;
    const p = ball.getPosition();
    for (const e of w.ents) {
      if (e.kind !== 'boost') continue;
      if (Math.abs(p.x - e.x) > e.width / 2 || p.y < e.y - 0.2 || p.y > e.y + 1.4) continue;
      const v = ball.getLinearVelocity();
      // tangent of the ground (or flat if airborne just above the pad)
      const n = this.ctrl.grounded ? this.ctrl.groundN : { x: 0, y: 1 };
      const tx = n.y * e.dir;
      const ty = -n.x * e.dir;
      const along = v.x * tx + v.y * ty;
      if (along < e.power) {
        ball.setLinearVelocity(pl.Vec2(v.x + tx * (e.power - along), v.y + ty * (e.power - along)));
        ball.setAngularVelocity((-e.dir * e.power) / BALL_R);
        if (this.boostCd <= 0) {
          this.boostCd = 0.4;
          e.flash = 1;
          this.sfx.whoosh();
          this.particles.sparkle(p.x, p.y, 12, '#ffe16b', 5);
          this.cam.shake = 0.12;
        }
      }
    }
  }

  private die(water: boolean) {
    if (this.deadTimer > 0) return;
    this.deaths++;
    const p = this.world.ball.getPosition();
    const v = this.world.ball.getLinearVelocity();
    const fell = !water && p.y < this.world.level.killY;
    if (water) {
      this.sfx.splash();
      this.particles.splash(p.x, p.y, 26);
      this.cam.shake = 0.3;
    } else if (fell) {
      // out of sight below: a falling whistle, no burst nobody can see
      this.sfx.fall();
      this.cam.shake = 0.12;
    } else {
      // hazard: the ball shatters into its own colours, carried along its motion, with a red flash
      this.sfx.die();
      this.particles.shatter(p.x, p.y, v.x, v.y, 18, BALL_SHARDS);
      this.particles.sparkle(p.x, p.y, 10, '#ffe0b8', 5);
      this.particles.ring(p.x, p.y, '#ff6a4a');
      this.hurt = 1;
      this.cam.shake = 0.4;
    }
    this.deadTimer = 0.8;
    this.trail.length = 0;
    this.world.ball.setActive(false);
  }

  private doRespawn() {
    const b = this.world.ball;
    b.setActive(true);
    b.setTransform(pl.Vec2(this.respawn[0], this.respawn[1]), 0);
    b.setLinearVelocity(pl.Vec2(0, 0));
    b.setAngularVelocity(0);
    const it = this.world.interp.find((i) => i.body === b);
    if (it) {
      it.px = this.respawn[0];
      it.py = this.respawn[1];
    }
    this.prevV = { x: 0, y: 0 };
    this.ctrl.reset();
    for (const g of this.world.restoreGlass(this.respawn[0])) this.particles.sparkle(g.cx, g.cy, 10, '#dff6ff', 2);
    this.particles.ring(this.respawn[0], this.respawn[1], '#ffffff');
    this.particles.sparkle(this.respawn[0], this.respawn[1], 12, '#ffffff', 3);
  }

  private win() {
    if (this.mode !== 'play') return;
    this.mode = 'won';
    this.winStars = starsFor(this.gems, this.world.gemTotal);
    const [sx, sy] = this.world.level.star;
    this.sfx.win();
    this.particles.confetti(sx, sy, 90);
    this.particles.sparkle(sx, sy, 30, '#fff6a8', 7);
    this.particles.ring(sx, sy, '#fff6a8');
    this.world.ball.setGravityScale(0);
    this.hooks.onWin(this.runTime, this.gems, this.world.gemTotal);
  }

  pause(p: boolean) {
    if (p && this.mode === 'play') this.mode = 'paused';
    else if (!p && this.mode === 'paused') {
      this.mode = 'play';
      this.last = 0;
    }
  }
}

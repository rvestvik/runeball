import * as pl from 'planck';
import type { LevelDef, ObjDef, P } from '../levels/types';

export const GRAVITY = -26;
export const BALL_R = 0.5;
/** conveyor pull: grip (1/s) toward the belt speed, capped at this acceleration (m/s²) */
const CONVEYOR_GRIP = 3;
const CONVEYOR_ACCEL = 14;
/** mud drag (1/s) on a ball rolling through it: speed decays as e^(-k·t), self-drive tops out ≈ 2 m/s */
const MUD_DRAG = 3;
/** share of its speed the ball keeps after punching through a pane */
const GLASS_KEEP = 0.8;

export type Ent =
  | { kind: 'crate'; body: pl.Body; size: number }
  | { kind: 'seesaw'; body: pl.Body; length: number; pivot: P }
  | { kind: 'mover'; body: pl.Body; from: P; to: P; width: number; period: number; phase: number; dwell: number }
  | { kind: 'mushroom'; x: number; y: number; power: number; squish: number }
  | { kind: 'spikes'; x: number; y: number; width: number; down: boolean }
  | { kind: 'water'; x0: number; x1: number; y0: number; y1: number }
  | { kind: 'gem'; x: number; y: number; taken: boolean; body: pl.Body; hue: number }
  | { kind: 'checkpoint'; x: number; y: number; active: boolean; wave: number }
  | { kind: 'bridge'; planks: pl.Body[]; plankW: number; x0: number; x1: number; y: number }
  | { kind: 'pendulum'; body: pl.Body; anchor: P; length: number; radius: number; look: 'rock' | 'bell'; hitAt: number; hitK: number }
  | { kind: 'sign'; x: number; y: number; text: string }
  | {
      kind: 'trampoline'; x: number; y: number; width: number; power: number; squish: number;
      /** visual only: last bounce strength 0..1, and the predicted apex marker (fades with `mark`) */
      charge: number; apexX: number; apexY: number; mark: number;
    }
  | { kind: 'boost'; x: number; y: number; width: number; dir: 1 | -1; power: number; flash: number }
  | { kind: 'loop'; x: number; y: number; r: number; cx: number; cy: number; phase: 'A' | 'B' }
  | { kind: 'bumper'; x: number; y: number; r: number; power: number; hit: number }
  | { kind: 'conveyor'; body: pl.Body; x: number; y: number; width: number; speed: number }
  | { kind: 'mud'; x: number; y: number; width: number }
  | { kind: 'glass'; body: pl.Body; x: number; y: number; width: number; height: number; strength: number; broken: boolean; brokeAt: number; hit: number;
      /** visual only: hardest soft hit so far (0..1 of strength) and where it landed, for the crack pattern */
      crack: number; cx: number; cy: number }
  | { kind: 'lowgrav'; x0: number; x1: number; y0: number; y1: number; scale: number; inside: boolean }
  | { kind: 'wind'; x0: number; x1: number; y0: number; y1: number; force: number; period: number; on: number; phase: number; level: number };

export type LoopPart = 'in' | 'main' | 'out';

/** terrain look, for effects only (physics cares only about ice) */
export type Surface = 'grass' | 'stone' | 'ice';

export type FxTag =
  | { kind: 'ground'; ice?: boolean; style?: Surface }
  | { kind: 'trampoline'; ent: Extract<Ent, { kind: 'trampoline' }> }
  | { kind: 'loop'; ent: Extract<Ent, { kind: 'loop' }>; part: LoopPart }
  | { kind: 'ball' }
  | { kind: 'solid'; pend?: Extract<Ent, { kind: 'pendulum' }> }
  | { kind: 'gem'; ent: Extract<Ent, { kind: 'gem' }> }
  | { kind: 'star' }
  | { kind: 'hazard'; water?: boolean }
  | { kind: 'checkpoint'; ent: Extract<Ent, { kind: 'checkpoint' }> }
  | { kind: 'mushroom'; ent: Extract<Ent, { kind: 'mushroom' }> }
  | { kind: 'bumper'; ent: Extract<Ent, { kind: 'bumper' }> }
  | { kind: 'glass'; ent: Extract<Ent, { kind: 'glass' }> };

export type WorldEvent =
  | { type: 'gem'; ent: Extract<Ent, { kind: 'gem' }> }
  | { type: 'checkpoint'; ent: Extract<Ent, { kind: 'checkpoint' }> }
  | { type: 'hazard'; water: boolean }
  | { type: 'star' }
  | { type: 'mushroom'; ent: Extract<Ent, { kind: 'mushroom' }>; vx: number }
  | { type: 'bumper'; ent: Extract<Ent, { kind: 'bumper' }> }
  | { type: 'glass'; ent: Extract<Ent, { kind: 'glass' }>; vx: number; vy: number; nx: number; ny: number }
  | { type: 'glassTap'; ent: Extract<Ent, { kind: 'glass' }>; k: number }
  | { type: 'trampoline'; ent: Extract<Ent, { kind: 'trampoline' }>; vx: number; vy: number }
  | { type: 'pendulum'; ent: Extract<Ent, { kind: 'pendulum' }>; speed: number; x: number; y: number };

interface Interp {
  body: pl.Body;
  px: number;
  py: number;
  pa: number;
}

function tagOf(f: pl.Fixture): FxTag | undefined {
  return f.getUserData() as FxTag | undefined;
}

export class GameWorld {
  pw: pl.World;
  ground: pl.Body;
  ball!: pl.Body;
  ents: Ent[] = [];
  events: WorldEvent[] = [];
  private shattered: Extract<Ent, { kind: 'glass' }>[] = [];
  interp: Interp[] = [];
  time = 0;
  gemTotal = 0;

  constructor(public level: LevelDef) {
    this.pw = new pl.World({ gravity: pl.Vec2(0, GRAVITY) });
    this.ground = this.pw.createBody();

    for (const t of level.terrain) {
      const pts = dedupe(t.poly).map(([x, y]) => pl.Vec2(x, y));
      const ice = t.style === 'ice';
      this.ground.createFixture({
        shape: pl.Chain(pts, true),
        // friction mixes as sqrt(a·b) with the ball's 1.0, so ice ends up ≈ 0.03
        friction: ice ? 0.001 : 0.9,
        userData: (ice ? { kind: 'ground', ice: true, style: 'ice' } : { kind: 'ground', style: t.style ?? 'grass' }) satisfies FxTag,
      });
    }
    // invisible side walls
    for (const x of [level.bounds.x0, level.bounds.x1]) {
      this.ground.createFixture({
        shape: pl.Edge(pl.Vec2(x, -60), pl.Vec2(x, 120)),
        friction: 0,
        userData: { kind: 'solid' } satisfies FxTag,
      });
    }

    // star goal
    const [sx, sy] = level.star;
    this.ground.createFixture({
      shape: pl.Circle(pl.Vec2(sx, sy), 0.9),
      isSensor: true,
      userData: { kind: 'star' } satisfies FxTag,
    });

    for (const o of level.objects) this.addObject(o);
    this.createBall(level.start);

    this.pw.on('begin-contact', (c) => this.onBegin(c));
    this.pw.on('pre-solve', (c) => this.onPreSolve(c));
  }

  createBall([x, y]: P) {
    this.ball = this.pw.createBody({
      type: 'dynamic',
      position: pl.Vec2(x, y),
      bullet: true,
      angularDamping: 0.35,
      linearDamping: 0.02,
      allowSleep: false,
    });
    this.ball.createFixture({
      shape: pl.Circle(BALL_R),
      density: 1,
      friction: 1,
      restitution: 0.58,
      userData: { kind: 'ball' } satisfies FxTag,
    });
    this.track(this.ball);
  }

  /** find ground height under x (top-most surface below y) */
  groundY(x: number, fromY: number): number {
    let best = fromY;
    let bestFrac = 2;
    this.pw.rayCast(pl.Vec2(x, fromY + 1), pl.Vec2(x, fromY - 30), (f, p, _n, frac) => {
      const tag = tagOf(f);
      if (f.isSensor() || !tag || tag.kind !== 'ground') return -1;
      if (frac < bestFrac) {
        bestFrac = frac;
        best = p.y;
      }
      return frac;
    });
    return best;
  }

  private track(body: pl.Body) {
    const p = body.getPosition();
    this.interp.push({ body, px: p.x, py: p.y, pa: body.getAngle() });
  }

  private addObject(o: ObjDef) {
    const pw = this.pw;
    switch (o.type) {
      case 'crate': {
        const size = o.size ?? 1.2;
        const body = pw.createBody({ type: 'dynamic', position: pl.Vec2(o.x, o.y) });
        body.createFixture({
          shape: pl.Box(size / 2, size / 2),
          density: 0.15,
          friction: 0.25,
          userData: { kind: 'solid' } satisfies FxTag,
        });
        this.track(body);
        this.ents.push({ kind: 'crate', body, size });
        break;
      }
      case 'seesaw': {
        const body = pw.createBody({ type: 'dynamic', position: pl.Vec2(o.x, o.y), angularDamping: 0.6 });
        body.createFixture({
          shape: pl.Box(o.length / 2, 0.15),
          density: 0.5,
          friction: 0.9,
          userData: { kind: 'solid' } satisfies FxTag,
        });
        const lim = o.limit ?? 0.35;
        pw.createJoint(
          pl.RevoluteJoint(
            { enableLimit: true, lowerAngle: -lim, upperAngle: lim },
            this.ground,
            body,
            pl.Vec2(o.x, o.y),
          ),
        );
        body.setAngle(lim);
        this.track(body);
        this.ents.push({ kind: 'seesaw', body, length: o.length, pivot: [o.x, o.y] });
        break;
      }
      case 'mover': {
        const body = pw.createBody({ type: 'kinematic', position: pl.Vec2(o.from[0], o.from[1]) });
        body.createFixture({
          shape: pl.Box(o.width / 2, 0.25),
          friction: 1,
          userData: { kind: 'solid' } satisfies FxTag,
        });
        this.track(body);
        this.ents.push({ kind: 'mover', body, from: o.from, to: o.to, width: o.width, period: o.period, phase: o.phase ?? 0, dwell: o.dwell ?? 0.18 });
        break;
      }
      case 'mushroom': {
        const ent = { kind: 'mushroom' as const, x: o.x, y: o.y, power: o.power ?? 16, squish: 0 };
        const capPts: pl.Vec2[] = [];
        const n = 7;
        for (let i = 0; i <= n; i++) {
          const a = Math.PI * (i / n);
          capPts.push(pl.Vec2(o.x + Math.cos(a) * 0.85, o.y + 0.55 + Math.sin(a) * 0.45));
        }
        this.ground.createFixture({
          shape: pl.Box(0.22, 0.3, pl.Vec2(o.x, o.y + 0.3)),
          friction: 0.8,
          userData: { kind: 'mushroom', ent } satisfies FxTag,
        });
        this.ground.createFixture({
          shape: pl.Polygon(capPts),
          friction: 0.8,
          userData: { kind: 'mushroom', ent } satisfies FxTag,
        });
        this.ents.push(ent);
        break;
      }
      case 'spikes': {
        this.ground.createFixture({
          shape: pl.Box(o.width / 2 - 0.12, 0.22, pl.Vec2(o.x, o.y + (o.down ? -0.25 : 0.25))),
          isSensor: true,
          userData: { kind: 'hazard' } satisfies FxTag,
        });
        // solid base so it is not a hole
        this.ents.push({ kind: 'spikes', x: o.x, y: o.y, width: o.width, down: !!o.down });
        break;
      }
      case 'water': {
        const hw = (o.x1 - o.x0) / 2;
        const hh = (o.y1 - o.y0) / 2;
        this.ground.createFixture({
          shape: pl.Box(hw, hh - 0.15, pl.Vec2(o.x0 + hw, o.y0 + hh - 0.15)),
          isSensor: true,
          userData: { kind: 'hazard', water: true } satisfies FxTag,
        });
        this.ents.push({ kind: 'water', x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1 });
        break;
      }
      case 'gem': {
        const body = pw.createBody({ type: 'static', position: pl.Vec2(o.x, o.y) });
        const ent = { kind: 'gem' as const, x: o.x, y: o.y, taken: false, body, hue: 0 };
        body.createFixture({ shape: pl.Circle(0.45), isSensor: true, userData: { kind: 'gem', ent } satisfies FxTag });
        this.gemTotal++;
        this.ents.push(ent);
        break;
      }
      case 'checkpoint': {
        const ent = { kind: 'checkpoint' as const, x: o.x, y: o.y, active: false, wave: Math.random() * 6 };
        this.ground.createFixture({
          shape: pl.Box(0.4, 2, pl.Vec2(o.x, o.y + 2)),
          isSensor: true,
          userData: { kind: 'checkpoint', ent } satisfies FxTag,
        });
        this.ents.push(ent);
        break;
      }
      case 'bridge': {
        const planks: pl.Body[] = [];
        const w = (o.x1 - o.x0) / o.planks;
        const yc = o.y - 0.14;
        let prev = this.ground;
        for (let i = 0; i < o.planks; i++) {
          const b = pw.createBody({ type: 'dynamic', position: pl.Vec2(o.x0 + w * (i + 0.5), yc), angularDamping: 0.4 });
          b.createFixture({
            shape: pl.Box(w / 2 - 0.03, 0.14),
            density: 0.6,
            friction: 0.9,
            userData: { kind: 'solid' } satisfies FxTag,
          });
          pw.createJoint(pl.RevoluteJoint({}, prev, b, pl.Vec2(o.x0 + w * i, yc)));
          planks.push(b);
          this.track(b);
          prev = b;
        }
        pw.createJoint(pl.RevoluteJoint({}, prev, this.ground, pl.Vec2(o.x1, yc)));
        this.ents.push({ kind: 'bridge', planks, plankW: w, x0: o.x0, x1: o.x1, y: o.y });
        break;
      }
      case 'pendulum': {
        const r = o.radius ?? 0.9;
        const body = pw.createBody({ type: 'dynamic', position: pl.Vec2(o.x, o.y), angularDamping: 0 });
        const ent = { kind: 'pendulum' as const, body, anchor: [o.x, o.y] as P, length: o.length, radius: r, look: o.look ?? 'rock', hitAt: -9, hitK: 0 };
        body.createFixture({
          shape: pl.Circle(pl.Vec2(0, -o.length), r),
          density: 3,
          friction: 0.5,
          restitution: 0.2,
          userData: { kind: 'solid', pend: ent } satisfies FxTag,
        });
        pw.createJoint(pl.RevoluteJoint({}, this.ground, body, pl.Vec2(o.x, o.y)));
        body.setAngle(o.angle ?? 1);
        this.track(body);
        this.ents.push(ent);
        break;
      }
      case 'bumper': {
        const ent = { kind: 'bumper' as const, x: o.x, y: o.y, r: o.r ?? 0.9, power: o.power ?? 16, hit: 0 };
        this.ground.createFixture({
          shape: pl.Circle(pl.Vec2(o.x, o.y), ent.r),
          friction: 0,
          userData: { kind: 'bumper', ent } satisfies FxTag,
        });
        this.ents.push(ent);
        break;
      }
      case 'conveyor': {
        const body = pw.createBody();
        body.createFixture({
          shape: pl.Box(o.width / 2, 0.3, pl.Vec2(o.x, o.y - 0.3), 0),
          friction: 0.9,
          userData: { kind: 'solid' } satisfies FxTag,
        });
        this.ents.push({ kind: 'conveyor', body, x: o.x, y: o.y, width: o.width, speed: o.speed });
        break;
      }
      case 'glass': {
        const body = pw.createBody({ type: 'static', position: pl.Vec2(o.x, o.y + o.height / 2) });
        const ent = {
          kind: 'glass' as const, body, x: o.x, y: o.y, width: o.width, height: o.height,
          strength: o.strength ?? 13, broken: false, brokeAt: 0, hit: 0, crack: 0, cx: o.x, cy: o.y + o.height / 2,
        };
        GameWorld.glassFixture(ent);
        this.ents.push(ent);
        break;
      }
      case 'mud':
        this.ents.push({ kind: 'mud', x: o.x, y: o.y, width: o.width });
        break;
      case 'wind':
        this.ents.push({
          kind: 'wind', x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, force: o.force,
          period: o.period ?? 0, on: o.on ?? 1, phase: o.phase ?? 0, level: 0,
        });
        break;
      case 'lowgrav':
        this.ents.push({ kind: 'lowgrav', x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, scale: o.scale ?? 0.3, inside: false });
        break;
      case 'sign':
        this.ents.push({ kind: 'sign', x: o.x, y: o.y, text: o.text });
        break;
      case 'trampoline': {
        const width = o.width ?? 3;
        const ent = { kind: 'trampoline' as const, x: o.x, y: o.y, width, power: o.power ?? 14, squish: 0, charge: 0, apexX: o.x, apexY: o.y, mark: 0 };
        this.ground.createFixture({
          shape: pl.Box(width / 2, 0.3, pl.Vec2(o.x, o.y + 0.3)),
          friction: 0.6,
          userData: { kind: 'trampoline', ent } satisfies FxTag,
        });
        this.ents.push(ent);
        break;
      }
      case 'boost':
        this.ents.push({ kind: 'boost', x: o.x, y: o.y, width: o.width ?? 3, dir: o.dir ?? 1, power: o.power ?? 26, flash: 0 });
        break;
      case 'loop': {
        const ent = { kind: 'loop' as const, x: o.x, y: o.y, r: o.r, cx: o.x, cy: o.y + o.r, phase: 'A' as const as 'A' | 'B' };
        // angles in degrees, counter-clockwise from +x; the ball runs the loop CCW (enters moving right)
        const arc = (a0: number, a1: number, part: LoopPart) => {
          const n = Math.max(4, Math.round(((a1 - a0) / 360) * 64));
          const pts: pl.Vec2[] = [];
          for (let i = 0; i <= n; i++) {
            const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
            pts.push(pl.Vec2(ent.cx + Math.cos(a) * o.r, ent.cy + Math.sin(a) * o.r));
          }
          this.ground.createFixture({ shape: pl.Chain(pts, false), friction: 0.9, userData: { kind: 'loop', ent, part } satisfies FxTag });
        };
        arc(-90, -15, 'out');
        arc(-15, 195, 'main');
        arc(195, 270, 'in');
        this.ents.push(ent);
        break;
      }
    }
  }

  private onBegin(c: pl.Contact) {
    const fa = c.getFixtureA();
    const fb = c.getFixtureB();
    const ta = tagOf(fa);
    const tb = tagOf(fb);
    let other: FxTag | undefined;
    if (ta?.kind === 'ball') other = tb;
    else if (tb?.kind === 'ball') other = ta;
    else return;
    if (!other) return;
    switch (other.kind) {
      case 'gem':
        if (!other.ent.taken) this.events.push({ type: 'gem', ent: other.ent });
        break;
      case 'star':
        this.events.push({ type: 'star' });
        break;
      case 'hazard':
        this.events.push({ type: 'hazard', water: !!other.water });
        break;
      case 'checkpoint':
        this.events.push({ type: 'checkpoint', ent: other.ent });
        break;
      case 'mushroom':
        this.events.push({ type: 'mushroom', ent: other.ent, vx: this.ball.getLinearVelocity().x });
        break;
      case 'bumper':
        this.events.push({ type: 'bumper', ent: other.ent });
        break;
      case 'trampoline': {
        const v = this.ball.getLinearVelocity();
        this.events.push({ type: 'trampoline', ent: other.ent, vx: v.x, vy: v.y });
        break;
      }
      case 'solid': {
        // feedback only: how hard ball and pendulum bob met (relative speed), with a short re-trigger guard
        const e = other.pend;
        if (!e || this.time - e.hitAt < 0.12) break;
        const p = this.ball.getPosition();
        const vb = this.ball.getLinearVelocity();
        const vp = e.body.getLinearVelocityFromWorldPoint(p);
        const speed = Math.hypot(vb.x - vp.x, vb.y - vp.y);
        if (speed < 2.5) break;
        e.hitAt = this.time;
        e.hitK = Math.min(1, speed / 16);
        this.events.push({ type: 'pendulum', ent: e, speed, x: p.x, y: p.y });
        break;
      }
    }
  }

  /** loops: one-way arcs so the ball can get in, go round once, and get out */
  private onPreSolve(c: pl.Contact) {
    const fa = c.getFixtureA();
    const fb = c.getFixtureB();
    const ta = tagOf(fa);
    const tb = tagOf(fb);
    const glassTag = ta?.kind === 'glass' ? ta : tb?.kind === 'glass' ? tb : undefined;
    if (glassTag) {
      this.glassContact(c, glassTag.ent);
      return;
    }
    const loopTag = ta?.kind === 'loop' ? ta : tb?.kind === 'loop' ? tb : undefined;
    if (!loopTag) return;
    const other = loopTag === ta ? fb : fa;
    if (other.getBody() !== this.ball) {
      c.setEnabled(false);
      return;
    }
    const e = loopTag.ent;
    const p = this.ball.getPosition();
    const d = Math.hypot(p.x - e.cx, p.y - e.cy);
    if (d > e.r) {
      c.setEnabled(false);
      return;
    }
    if (loopTag.part === 'in' && e.phase === 'A') c.setEnabled(false);
    if (loopTag.part === 'out' && e.phase === 'B') c.setEnabled(false);
  }

  /** glass: shatter on a hard enough hit (the ball sails on, a little slowed); a softer hit just taps it */
  private glassContact(c: pl.Contact, e: Extract<Ent, { kind: 'glass' }>) {
    if (e.broken) {
      c.setEnabled(false);
      return;
    }
    const n = c.getWorldManifold(null)?.normal;
    if (!n) return;
    const v = this.ball.getLinearVelocity();
    const vn = Math.abs(v.x * n.x + v.y * n.y);
    if (vn >= e.strength) {
      e.broken = true;
      e.brokeAt = this.time;
      c.setEnabled(false);
      this.shattered.push(e);
      this.events.push({ type: 'glass', ent: e, vx: v.x, vy: v.y, nx: n.x, ny: n.y });
    } else if (vn > 4) {
      const k = Math.min(0.95, vn / e.strength);
      // a fresh knock (not the same contact pressing on): tap sound, and the cracks grow if it was harder
      if (e.hit < 0.15) this.events.push({ type: 'glassTap', ent: e, k });
      e.hit = Math.max(e.hit, k);
      if (k > e.crack) {
        const p = this.ball.getPosition();
        e.crack = k;
        // contact point: the ball centre clamped to the pane
        e.cx = Math.max(e.x - e.width / 2, Math.min(e.x + e.width / 2, p.x));
        e.cy = Math.max(e.y, Math.min(e.y + e.height, p.y));
      }
    }
  }

  private updateLoops() {
    const p = this.ball.getPosition();
    for (const e of this.ents) {
      if (e.kind !== 'loop') continue;
      const dx = p.x - e.cx;
      const dy = p.y - e.cy;
      const d = Math.hypot(dx, dy);
      if (d > e.r + 1) e.phase = 'A';
      else if (d < e.r && e.phase === 'A' && dy > e.r * 0.25 && dx < -e.r * 0.15) e.phase = 'B';
    }
  }

  step(dt: number) {
    for (const it of this.interp) {
      const p = it.body.getPosition();
      it.px = p.x;
      it.py = p.y;
      it.pa = it.body.getAngle();
    }
    this.time += dt;
    // kinematic movers: drive velocity toward eased path target
    for (const e of this.ents) {
      if (e.kind === 'mover') {
        const t = this.time + dt;
        // travel, then dwell at each end so the ball can board / leave
        const u = (((t / e.period + e.phase / 2) % 1) + 1) % 1;
        const dwell = e.dwell;
        const ease = (k: number) => (1 - Math.cos(Math.min(1, Math.max(0, k)) * Math.PI)) / 2;
        const s = u < 0.5 ? ease((u - dwell) / (0.5 - dwell)) : 1 - ease((u - 0.5 - dwell) / (0.5 - dwell));
        const tx = e.from[0] + (e.to[0] - e.from[0]) * s;
        const ty = e.from[1] + (e.to[1] - e.from[1]) * s;
        const p = e.body.getPosition();
        e.body.setLinearVelocity(pl.Vec2((tx - p.x) / dt, (ty - p.y) / dt));
      } else if (e.kind === 'mushroom' || e.kind === 'trampoline') {
        e.squish *= Math.exp(-dt * 8);
        if (e.kind === 'trampoline') {
          e.mark *= Math.exp(-dt * 1.1);
          e.charge *= Math.exp(-dt * 0.35);
        }
      } else if (e.kind === 'boost') {
        e.flash *= Math.exp(-dt * 4);
      } else if (e.kind === 'glass') {
        e.hit *= Math.exp(-dt * 5);
      } else if (e.kind === 'bumper') {
        e.hit *= Math.exp(-dt * 7);
      } else if (e.kind === 'wind') {
        e.level = windLevel(e, this.time);
        const p = this.ball.getPosition();
        if (e.level > 0 && p.x > e.x0 && p.x < e.x1 && p.y > e.y0 && p.y < e.y1) {
          this.ball.applyForceToCenter(pl.Vec2(e.force * e.level * this.ball.getMass(), 0), true);
        }
      } else if (e.kind === 'lowgrav') {
        // cancel (1 - scale) of gravity while the ball's centre is inside
        const p = this.ball.getPosition();
        e.inside = p.x > e.x0 && p.x < e.x1 && p.y > e.y0 && p.y < e.y1;
        if (e.inside) this.ball.applyForceToCenter(pl.Vec2(0, -GRAVITY * (1 - e.scale) * this.ball.getMass()), true);
      }
    }
    this.driveConveyors();
    this.dragMud(dt);
    this.updateLoops();
    this.pw.step(dt, 8, 4);
    // panes broken this step: drop their bodies, and the ball pays a little speed for punching through
    for (const e of this.shattered) {
      this.pw.destroyBody(e.body);
      const v = this.ball.getLinearVelocity();
      this.ball.setLinearVelocity(pl.Vec2(v.x * GLASS_KEEP, v.y * GLASS_KEEP));
    }
    this.shattered.length = 0;
  }

  private static glassFixture(ent: Extract<Ent, { kind: 'glass' }>) {
    ent.body.createFixture({ shape: pl.Box(ent.width / 2, ent.height / 2), friction: 0.4, userData: { kind: 'glass', ent } satisfies FxTag });
  }

  /**
   * on respawn, panes broken ahead of the respawn point are whole again: otherwise a pane guarding a
   * later gate could be smashed once, then skipped on the next life. Panes behind a checkpoint stay
   * broken. Returns the restored panes (for a little sparkle).
   */
  restoreGlass(fromX: number) {
    const out: Extract<Ent, { kind: 'glass' }>[] = [];
    for (const e of this.ents) {
      if (e.kind !== 'glass' || !e.broken || e.x < fromX) continue;
      e.body = this.pw.createBody({ type: 'static', position: pl.Vec2(e.x, e.y + e.height / 2) });
      GameWorld.glassFixture(e);
      e.broken = false;
      e.hit = 0;
      e.crack = 0;
      out.push(e);
    }
    return out;
  }

  /**
   * belts drag a grounded ball toward their speed, like friction against a moving surface;
   * the pull is capped so the player can still fight it (or add to it)
   */
  private driveConveyors() {
    let g: ReturnType<GameWorld['ballGround']> | undefined;
    for (const e of this.ents) {
      if (e.kind !== 'conveyor') continue;
      g ??= this.ballGround();
      if (!g || g.body !== e.body) continue;
      const v = this.ball.getLinearVelocity();
      const m = this.ball.getMass();
      const a = Math.max(-CONVEYOR_ACCEL, Math.min(CONVEYOR_ACCEL, (e.speed - v.x) * CONVEYOR_GRIP));
      this.ball.applyForceToCenter(pl.Vec2(a * m, 0), true);
      // spin the ball with the belt so it looks carried rather than skidding
      this.ball.applyTorque(-a * m * BALL_R * 0.5, true);
    }
  }

  /** the mud pool the ball is rolling in, if any (deterministic: position only) */
  ballMud(): Extract<Ent, { kind: 'mud' }> | null {
    const p = this.ball.getPosition();
    for (const e of this.ents) {
      if (e.kind !== 'mud') continue;
      if (Math.abs(p.x - e.x) < e.width / 2 && p.y - BALL_R < e.y + 0.25 && p.y > e.y - 1) return e;
    }
    return null;
  }

  /** mud: heavy drag on velocity and spin while the ball sits in a pool */
  private dragMud(dt: number) {
    if (!this.ballMud()) return;
    const v = this.ball.getLinearVelocity();
    const m = this.ball.getMass();
    this.ball.applyForceToCenter(pl.Vec2(-v.x * MUD_DRAG * m, 0), true);
    // squelch: a landing sinks in instead of bouncing back out
    if (v.y > 0) this.ball.setLinearVelocity(pl.Vec2(v.x, v.y * Math.exp(-dt * 30)));
    this.ball.setAngularVelocity(this.ball.getAngularVelocity() * Math.exp(-dt * MUD_DRAG * 1.5));
  }

  /** interpolated transform */
  xf(body: pl.Body, alpha: number): { x: number; y: number; a: number } {
    const p = body.getPosition();
    const a = body.getAngle();
    const it = this.interp.find((i) => i.body === body);
    if (!it) return { x: p.x, y: p.y, a };
    return { x: it.px + (p.x - it.px) * alpha, y: it.py + (p.y - it.py) * alpha, a: it.pa + (a - it.pa) * alpha };
  }

  /** terrain style the ball is touching, if any (effects only) */
  ballSurface(): Surface | null {
    for (let ce = this.ball.getContactList(); ce; ce = ce.next) {
      const c = ce.contact;
      if (!c.isTouching()) continue;
      const fa = c.getFixtureA();
      const tag = tagOf(fa.getBody() === this.ball ? c.getFixtureB() : fa);
      if (tag?.kind === 'ground') return tag.style ?? 'grass';
    }
    return null;
  }

  /** terrain style hit by a short ray from (x, y) along (dx, dy): for impacts where the ball has already bounced clear */
  surfaceAlong(x: number, y: number, dx: number, dy: number): Surface | null {
    let found: Surface | null = null;
    this.pw.rayCast(pl.Vec2(x, y), pl.Vec2(x + dx, y + dy), (f, _p, _n, frac) => {
      const tag = tagOf(f);
      if (f.isSensor() || !tag || tag.kind !== 'ground') return -1;
      found = tag.style ?? 'grass';
      return frac;
    });
    return found;
  }

  /** returns ground normal if ball is touching a walkable surface */
  ballGround(): { nx: number; ny: number; body: pl.Body; ice: boolean; loop: boolean } | null {
    let best: { nx: number; ny: number; body: pl.Body; ice: boolean; loop: boolean } | null = null;
    for (let ce = this.ball.getContactList(); ce; ce = ce.next) {
      const c = ce.contact;
      if (!c.isTouching() || !c.isEnabled()) continue;
      const fa = c.getFixtureA();
      const fb = c.getFixtureB();
      if (fa.isSensor() || fb.isSensor()) continue;
      const tag = tagOf(fa.getBody() === this.ball ? fb : fa);
      const wm = c.getWorldManifold(null);
      if (!wm) continue;
      let nx = wm.normal.x;
      let ny = wm.normal.y;
      // normal points A -> B; we want it pointing from surface to ball
      if (fa.getBody() === this.ball) {
        nx = -nx;
        ny = -ny;
      }
      const loop = tag?.kind === 'loop';
      const ice = tag?.kind === 'ground' && !!tag.ice;
      // on a loop any wall counts as ground so the ball can drive along it
      if (loop) return { nx, ny, body: ce.other!, ice: false, loop: true };
      if (ny > 0.45 && (!best || ny > best.ny)) best = { nx, ny, body: ce.other!, ice, loop: false };
    }
    return best;
  }
}

/** 0..1 strength of a wind zone at time t: constant, or gusting on a cycle with smooth ramps */
export function windLevel(e: { period: number; on: number; phase: number }, t: number): number {
  if (e.period <= 0 || e.on >= 1) return 1;
  const ramp = 0.3;
  const u = ((((t / e.period + e.phase) % 1) + 1) % 1) * e.period;
  const len = e.on * e.period;
  if (u >= len) return 0;
  const k = Math.min(1, u / ramp, (len - u) / ramp);
  return k * k * (3 - 2 * k);
}

function dedupe(pts: P[]): P[] {
  const out: P[] = [];
  for (const p of pts) {
    const l = out[out.length - 1];
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.02) out.push(p);
  }
  const f = out[0];
  const l = out[out.length - 1];
  if (out.length > 2 && Math.hypot(f[0] - l[0], f[1] - l[1]) <= 0.02) out.pop();
  return out;
}

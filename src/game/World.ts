import * as pl from 'planck';
import type { LevelDef, ObjDef, P } from '../levels/types';

export const GRAVITY = -26;
export const BALL_R = 0.5;

export type Ent =
  | { kind: 'crate'; body: pl.Body; size: number }
  | { kind: 'seesaw'; body: pl.Body; length: number; pivot: P }
  | { kind: 'mover'; body: pl.Body; from: P; to: P; width: number; period: number; phase: number }
  | { kind: 'mushroom'; x: number; y: number; power: number; squish: number }
  | { kind: 'spikes'; x: number; y: number; width: number }
  | { kind: 'water'; x0: number; x1: number; y0: number; y1: number }
  | { kind: 'gem'; x: number; y: number; taken: boolean; body: pl.Body; hue: number }
  | { kind: 'checkpoint'; x: number; y: number; active: boolean; wave: number }
  | { kind: 'bridge'; planks: pl.Body[]; plankW: number; x0: number; x1: number; y: number }
  | { kind: 'pendulum'; body: pl.Body; anchor: P; length: number; radius: number }
  | { kind: 'sign'; x: number; y: number; text: string };

export type FxTag =
  | { kind: 'ground' }
  | { kind: 'ball' }
  | { kind: 'solid' }
  | { kind: 'gem'; ent: Extract<Ent, { kind: 'gem' }> }
  | { kind: 'star' }
  | { kind: 'hazard'; water?: boolean }
  | { kind: 'checkpoint'; ent: Extract<Ent, { kind: 'checkpoint' }> }
  | { kind: 'mushroom'; ent: Extract<Ent, { kind: 'mushroom' }> };

export type WorldEvent =
  | { type: 'gem'; ent: Extract<Ent, { kind: 'gem' }> }
  | { type: 'checkpoint'; ent: Extract<Ent, { kind: 'checkpoint' }> }
  | { type: 'hazard'; water: boolean }
  | { type: 'star' }
  | { type: 'mushroom'; ent: Extract<Ent, { kind: 'mushroom' }>; vx: number };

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
  interp: Interp[] = [];
  time = 0;
  gemTotal = 0;

  constructor(public level: LevelDef) {
    this.pw = new pl.World({ gravity: pl.Vec2(0, GRAVITY) });
    this.ground = this.pw.createBody();

    for (const t of level.terrain) {
      const pts = dedupe(t.poly).map(([x, y]) => pl.Vec2(x, y));
      this.ground.createFixture({
        shape: pl.Chain(pts, true),
        friction: 0.9,
        userData: { kind: 'ground' } satisfies FxTag,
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
      restitution: 0.32,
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
          density: 0.25,
          friction: 0.3,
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
        this.ents.push({ kind: 'mover', body, from: o.from, to: o.to, width: o.width, period: o.period, phase: o.phase ?? 0 });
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
          shape: pl.Box(o.width / 2 - 0.12, 0.22, pl.Vec2(o.x, o.y + 0.25)),
          isSensor: true,
          userData: { kind: 'hazard' } satisfies FxTag,
        });
        // solid base so it is not a hole
        this.ents.push({ kind: 'spikes', x: o.x, y: o.y, width: o.width });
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
        body.createFixture({
          shape: pl.Circle(pl.Vec2(0, -o.length), r),
          density: 3,
          friction: 0.5,
          restitution: 0.2,
          userData: { kind: 'solid' } satisfies FxTag,
        });
        pw.createJoint(pl.RevoluteJoint({}, this.ground, body, pl.Vec2(o.x, o.y)));
        body.setAngle(o.angle ?? 1);
        this.track(body);
        this.ents.push({ kind: 'pendulum', body, anchor: [o.x, o.y], length: o.length, radius: r });
        break;
      }
      case 'sign':
        this.ents.push({ kind: 'sign', x: o.x, y: o.y, text: o.text });
        break;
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
        const s = (1 - Math.cos(((t / e.period) * 2 + e.phase) * Math.PI)) / 2;
        const tx = e.from[0] + (e.to[0] - e.from[0]) * s;
        const ty = e.from[1] + (e.to[1] - e.from[1]) * s;
        const p = e.body.getPosition();
        e.body.setLinearVelocity(pl.Vec2((tx - p.x) / dt, (ty - p.y) / dt));
      } else if (e.kind === 'mushroom') {
        e.squish *= Math.exp(-dt * 8);
      }
    }
    this.pw.step(dt, 8, 4);
  }

  /** interpolated transform */
  xf(body: pl.Body, alpha: number): { x: number; y: number; a: number } {
    const p = body.getPosition();
    const a = body.getAngle();
    const it = this.interp.find((i) => i.body === body);
    if (!it) return { x: p.x, y: p.y, a };
    return { x: it.px + (p.x - it.px) * alpha, y: it.py + (p.y - it.py) * alpha, a: it.pa + (a - it.pa) * alpha };
  }

  /** returns ground normal if ball is touching a walkable surface */
  ballGround(): { nx: number; ny: number; body: pl.Body } | null {
    let best: { nx: number; ny: number; body: pl.Body } | null = null;
    for (let ce = this.ball.getContactList(); ce; ce = ce.next) {
      const c = ce.contact;
      if (!c.isTouching()) continue;
      const fa = c.getFixtureA();
      const fb = c.getFixtureB();
      if (fa.isSensor() || fb.isSensor()) continue;
      const wm = c.getWorldManifold(null);
      if (!wm) continue;
      let nx = wm.normal.x;
      let ny = wm.normal.y;
      // normal points A -> B; we want it pointing from surface to ball
      if (fa.getBody() === this.ball) {
        nx = -nx;
        ny = -ny;
      }
      if (ny > 0.45 && (!best || ny > best.ny)) best = { nx, ny, body: ce.other! };
    }
    return best;
  }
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

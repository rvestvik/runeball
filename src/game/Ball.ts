import * as pl from 'planck';
import type { GameWorld } from './World';
import type { Input } from '../input/Input';

const MAX_W = 26; // rad/s  (~13 m/s)
const TORQUE = 3.4;
const GROUND_ACCEL = 9;
const AIR_ACCEL = 9;
const AIR_MAX = 9;
const JUMP_V = 11.2;

export class BallController {
  grounded = false;
  groundN = { x: 0, y: 1 };
  coyote = 0;
  jumpBuf = 0;
  jumpLock = 0;
  jumping = false;
  /** visual squash 0..1 and its axis angle */
  squash = 0;
  squashAngle = 0;
  jumped = false;

  reset() {
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumpLock = 0;
    this.jumping = false;
    this.squash = 0;
  }

  step(dt: number, w: GameWorld, input: Input) {
    const b = w.ball;
    const m = b.getMass();
    const v = b.getLinearVelocity();
    const g = w.ballGround();
    this.grounded = !!g;
    if (g) {
      this.groundN = { x: g.nx, y: g.ny };
      if (this.jumpLock <= 0) this.coyote = 0.11;
      if (v.y <= 0.5) this.jumping = false;
    } else this.coyote -= dt;
    this.jumpLock -= dt;

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      const wv = b.getAngularVelocity();
      // negative angular velocity = rolling right
      const spinToward = -wv * dir;
      if (spinToward < MAX_W) {
        const reversing = v.x * dir < -0.5;
        b.applyTorque(-dir * TORQUE * (reversing ? 1.6 : 1), true);
      }
      if (this.grounded) {
        // push along the surface tangent
        const tx = this.groundN.y;
        const ty = -this.groundN.x;
        const along = v.x * tx + v.y * ty;
        if (along * dir < MAX_W * 0.5) b.applyForceToCenter(pl.Vec2(tx * dir * GROUND_ACCEL * m, ty * dir * GROUND_ACCEL * m), true);
      } else if (v.x * dir < AIR_MAX) {
        b.applyForceToCenter(pl.Vec2(dir * AIR_ACCEL * m, 0), true);
      }
    }

    // moving platforms: help the ball ride along instead of rolling off
    if (g && g.body.isKinematic()) {
      const pv = g.body.getLinearVelocity();
      const rel = pv.x - v.x;
      const k = dir === 0 ? 14 : 4;
      b.applyForceToCenter(pl.Vec2(rel * k * m, 0), true);
      if (dir === 0) b.setAngularVelocity(b.getAngularVelocity() * 0.8);
    }

    if (input.takeJump()) this.jumpBuf = 0.14;
    this.jumpBuf -= dt;
    this.jumped = false;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      const nx = this.grounded ? this.groundN.x : 0;
      const vy = Math.max(v.y, 0) * 0.4 + JUMP_V;
      b.setLinearVelocity(pl.Vec2(v.x + nx * 2.5, vy));
      this.jumpBuf = 0;
      this.coyote = 0;
      this.jumpLock = 0.15;
      this.jumping = true;
      this.jumped = true;
      this.squash = -0.25;
      this.squashAngle = Math.PI / 2;
    }
    // variable jump height: release early to cut the jump
    if (this.jumping && !input.jumpHeld && v.y > 0) {
      b.applyForceToCenter(pl.Vec2(0, -30 * m), true);
    }
    this.squash *= Math.exp(-dt * 10);
  }
}

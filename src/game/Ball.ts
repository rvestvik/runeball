import * as pl from 'planck';
import type { GameWorld } from './World';
import type { Controls } from './Game';

// Momentum-only control: the player can only spin/push the ball left or right.
// Height comes from slopes, bounces and mushrooms.
const MAX_W = 30; // rad/s of self-driven spin (~15 m/s); gravity can push beyond this
const TORQUE = 3.6;
const GROUND_ACCEL = 6;
const ICE_ACCEL = 1.6;
const AIR_ACCEL = 7;
const AIR_MAX = 10;

export class BallController {
  grounded = false;
  groundN = { x: 0, y: 1 };
  onIce = false;
  onLoop = false;
  /** visual squash 0..1 and its axis angle */
  squash = 0;
  squashAngle = 0;

  reset() {
    this.grounded = false;
    this.squash = 0;
  }

  step(dt: number, w: GameWorld, input: Controls) {
    const b = w.ball;
    const m = b.getMass();
    const v = b.getLinearVelocity();
    const g = w.ballGround();
    this.grounded = !!g;
    this.onIce = !!g?.ice;
    this.onLoop = !!g?.loop;
    if (g) this.groundN = { x: g.nx, y: g.ny };

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      const wv = b.getAngularVelocity();
      // negative angular velocity = rolling right
      const spinToward = -wv * dir;
      const reversing = v.x * dir < -0.5;
      if (spinToward < MAX_W) b.applyTorque(-dir * TORQUE * (reversing ? 1.6 : 1), true);
      if (this.grounded) {
        // push along the surface tangent
        const tx = this.groundN.y;
        const ty = -this.groundN.x;
        const along = v.x * tx + v.y * ty;
        if (along * dir < MAX_W * 0.5) {
          const k = this.onIce ? ICE_ACCEL : GROUND_ACCEL * (reversing ? 1.4 : 1);
          b.applyForceToCenter(pl.Vec2(tx * dir * k * m, ty * dir * k * m), true);
        }
      } else if (v.x * dir < AIR_MAX) {
        b.applyForceToCenter(pl.Vec2(dir * AIR_ACCEL * m, 0), true);
      }
    }

    // loops: press lightly into the track so fast runs stay glued on
    if (g && g.loop && Math.hypot(v.x, v.y) > 8) {
      b.applyForceToCenter(pl.Vec2(-g.nx * 8 * m, -g.ny * 8 * m), true);
    }

    // moving platforms: help the ball ride along instead of rolling off
    if (g && g.body.isKinematic()) {
      const pv = g.body.getLinearVelocity();
      const rel = pv.x - v.x;
      const k = dir === 0 ? 14 : 4;
      b.applyForceToCenter(pl.Vec2(rel * k * m, 0), true);
      if (dir === 0) b.setAngularVelocity(b.getAngularVelocity() * 0.8);
    }

    this.squash *= Math.exp(-dt * 10);
  }
}

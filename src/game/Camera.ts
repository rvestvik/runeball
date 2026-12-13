/** honour the OS "reduce motion" setting: no screen shake (absent in Node, so headless bots are unaffected) */
const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export class Camera {
  /** when true, camera shake is suppressed; follows the OS setting live, and can be set directly */
  static reducedMotion = motionQuery?.matches ?? false;
  x = 0;
  y = 0;
  ppm = 50; // pixels per meter (base * zoom)
  basePpm = 50;
  /** 1 = normal, smaller = zoomed out for speed and big air */
  zoom = 1;
  shake = 0;
  ox = 0;
  oy = 0;
  private look = 0;
  private lookY = 0;

  resize(w: number, h: number) {
    this.basePpm = Math.max(11, Math.min(h / 25, w / 34));
    this.ppm = this.basePpm * this.zoom;
  }

  snap(x: number, y: number) {
    this.x = x;
    this.y = y + 1.5;
    this.look = 0;
    this.lookY = 0;
    this.zoom = 1;
    this.ppm = this.basePpm;
  }

  /**
   * @param speed ball speed (m/s), drives zoom-out
   * @param air height of the ball above the ground below it (m)
   * @param vy vertical speed, to look ahead toward the landing
   */
  update(dt: number, tx: number, ty: number, vx: number, viewW: number, viewH: number, x0: number, x1: number, minY: number, speed = 0, air = 0, vy = 0) {
    // zoom: out quickly for speed / height, back in slowly
    const zs = Math.max(0, Math.min(1, (speed - 12) / 22));
    const za = Math.max(0, Math.min(1, (air - 3) / 14));
    const target = 1 - 0.45 * Math.max(zs, za);
    const kz = 1 - Math.exp(-dt * (target < this.zoom ? 2.5 : 0.8));
    this.zoom += (target - this.zoom) * kz;
    this.ppm = this.basePpm * this.zoom;

    const halfW = viewW / this.ppm / 2;
    const halfH = viewH / this.ppm / 2;
    this.look += (Math.max(-1, Math.min(1, vx / 10)) * Math.min(10, halfW * 0.35) - this.look) * (1 - Math.exp(-dt * 2));
    // look ahead vertically when falling/rising fast so the landing is visible
    const ly = Math.max(-1, Math.min(1, vy / 20)) * halfH * 0.35;
    this.lookY += (ly - this.lookY) * (1 - Math.exp(-dt * 2));
    let gx = tx + this.look;
    let gy = ty + 2.5 + this.lookY;
    gx = Math.max(x0 + halfW, Math.min(x1 - halfW, gx));
    if (x1 - x0 < halfW * 2) gx = (x0 + x1) / 2;
    gy = Math.max(minY + halfH, gy);
    const kx = 1 - Math.exp(-dt * 6);
    const ky = 1 - Math.exp(-dt * (4 + Math.min(6, Math.abs(vy) / 4)));
    this.x += (gx - this.x) * kx;
    this.y += (gy - this.y) * ky;
    this.shake *= Math.exp(-dt * 9);
    if (Camera.reducedMotion) this.shake = 0;
    this.ox = (Math.random() * 2 - 1) * this.shake;
    this.oy = (Math.random() * 2 - 1) * this.shake;
  }
}

motionQuery?.addEventListener('change', (e) => (Camera.reducedMotion = e.matches));

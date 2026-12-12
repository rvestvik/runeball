export class Camera {
  x = 0;
  y = 0;
  ppm = 50; // pixels per meter
  shake = 0;
  ox = 0;
  oy = 0;
  private look = 0;

  resize(w: number, h: number) {
    this.ppm = Math.max(18, Math.min(h / 12.5, w / 17));
  }

  snap(x: number, y: number) {
    this.x = x;
    this.y = y + 1.5;
    this.look = 0;
  }

  update(dt: number, tx: number, ty: number, vx: number, viewW: number, viewH: number, x0: number, x1: number, minY: number) {
    const halfW = viewW / this.ppm / 2;
    const halfH = viewH / this.ppm / 2;
    this.look += (Math.max(-1, Math.min(1, vx / 10)) * Math.min(4, halfW * 0.3) - this.look) * (1 - Math.exp(-dt * 2));
    let gx = tx + this.look;
    let gy = ty + 1.5;
    gx = Math.max(x0 + halfW, Math.min(x1 - halfW, gx));
    if (x1 - x0 < halfW * 2) gx = (x0 + x1) / 2;
    gy = Math.max(minY + halfH, gy);
    const kx = 1 - Math.exp(-dt * 6);
    const ky = 1 - Math.exp(-dt * 4);
    this.x += (gx - this.x) * kx;
    this.y += (gy - this.y) * ky;
    this.shake *= Math.exp(-dt * 9);
    this.ox = (Math.random() * 2 - 1) * this.shake;
    this.oy = (Math.random() * 2 - 1) * this.shake;
  }
}

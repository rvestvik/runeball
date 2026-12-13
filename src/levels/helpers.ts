import type { P, TerrainDef } from './types';

/** Fluent builder for a terrain top surface, left to right. */
export class Surface {
  pts: P[] = [];
  constructor(x: number, y: number) {
    this.pts.push([x, y]);
  }
  get last(): P {
    return this.pts[this.pts.length - 1];
  }
  to(x: number, y: number): this {
    this.pts.push([x, y]);
    return this;
  }
  /** smoothstep slope from current point to (x, y) */
  curve(x: number, y: number, steps = 12): this {
    const [x0, y0] = this.last;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const s = t * t * (3 - 2 * t);
      this.pts.push([x0 + (x - x0) * t, y0 + (y - y0) * s]);
    }
    return this;
  }
  /** quadratic: flat at the start, steepest at the end (ramp lips, kickers) */
  easeIn(x: number, y: number, steps = 12): this {
    const [x0, y0] = this.last;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.pts.push([x0 + (x - x0) * t, y0 + (y - y0) * t * t]);
    }
    return this;
  }
  /** quadratic: steepest at the start, flat at the end (landing slopes, run-outs) */
  easeOut(x: number, y: number, steps = 12): this {
    const [x0, y0] = this.last;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.pts.push([x0 + (x - x0) * t, y0 + (y - y0) * (1 - (1 - t) * (1 - t))]);
    }
    return this;
  }
  /** flat run with a 0.6 m pocket at cx for a flush trampoline: place it at (cx, y - 0.6) */
  notch(cx: number, w: number): this {
    const y = this.last[1];
    return this.to(cx - w / 2, y).to(cx - w / 2, y - 0.6).to(cx + w / 2, y - 0.6).to(cx + w / 2, y);
  }
  /** cosine hill from current point to x, peaking h above, ending at same height */
  hill(x: number, h: number, steps = 18): this {
    const [x0, y0] = this.last;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.pts.push([x0 + (x - x0) * t, y0 + (h * (1 - Math.cos(t * Math.PI * 2))) / 2]);
    }
    return this;
  }
  /** close downward to make a solid chunk */
  solid(bottom = -20, style: TerrainDef['style'] = 'grass'): TerrainDef {
    const top = this.pts;
    const first = top[0];
    const last = top[top.length - 1];
    return { poly: [...top, [last[0], bottom], [first[0], bottom]], topCount: top.length, style };
  }
}

export const surf = (x: number, y: number) => new Surface(x, y);

/** Floating island with rounded, tapered underside. */
export function island(x0: number, x1: number, y: number, depth = 1.6, style: TerrainDef['style'] = 'grass'): TerrainDef {
  const top: P[] = [
    [x0, y],
    [x1, y],
  ];
  const under: P[] = [];
  const n = 10;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = x1 + (x0 - x1) * t;
    const d = Math.sin(t * Math.PI) ** 0.8 * depth;
    under.push([x, y - 0.25 - d]);
  }
  return { poly: [...top, [x1, y - 0.25], ...under, [x0, y - 0.25]], topCount: 2, style };
}

/** Stone beam hanging in mid-air on two chains (the chains are art only). */
export function beam(x0: number, x1: number, y0: number, y1: number, style: TerrainDef['style'] = 'stone'): TerrainDef {
  return { ...block(x0, x1, y0, y1, style), hang: true };
}

/** Rectangular stone pillar/block. */
export function block(x0: number, x1: number, y0: number, y1: number, style: TerrainDef['style'] = 'stone'): TerrainDef {
  return {
    poly: [
      [x0, y1],
      [x1, y1],
      [x1, y0],
      [x0, y0],
    ],
    topCount: 2,
    style,
  };
}

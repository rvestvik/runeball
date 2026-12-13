import type { LevelDef } from '../levels/types';

export interface Theme {
  sky: [string, string, string];
  sun: string;
  sunPos: [number, number]; // fraction of screen
  layers: { color: string; tree: string; trunk: string; f: number; base: number; amp: number; freq: number; trees: 'round' | 'pine' | 'factory' | 'willow' | 'reeds' | 'cactus' | 'none'; spacing: number; scale: number; mesa?: boolean }[];
  haze: string;
  cloud: string;
  /** night themes: a moon instead of the sun, a starfield, and a tint laid over the world */
  moon?: boolean;
  stars?: number;
  tint?: string;
  /** drifting glowing motes in front of the hills */
  fireflies?: number;
}

export const THEMES: Record<LevelDef['theme'], Theme> = {
  day: {
    sky: ['#3fa9f5', '#8fd3ff', '#e2f6ff'],
    sun: '#fff4b0',
    sunPos: [0.82, 0.16],
    haze: 'rgba(226,246,255,0.35)',
    cloud: '#ffffff',
    layers: [
      { color: '#a9d9c8', tree: '#93cdb6', trunk: '#93cdb6', f: 0.12, base: 0.62, amp: 3.5, freq: 0.06, trees: 'none', spacing: 9, scale: 0.7 },
      { color: '#86c97a', tree: '#6db966', trunk: '#7a6a4a', f: 0.28, base: 0.7, amp: 2.2, freq: 0.1, trees: 'round', spacing: 7, scale: 0.8 },
      { color: '#5fb554', tree: '#3f9a43', trunk: '#6b4f2f', f: 0.5, base: 0.8, amp: 1.6, freq: 0.14, trees: 'round', spacing: 9, scale: 1.1 },
    ],
  },
  forest: {
    sky: ['#5cc7b2', '#a6e6c8', '#f1fbe3'],
    sun: '#fffbd0',
    sunPos: [0.2, 0.14],
    haze: 'rgba(240,251,227,0.35)',
    cloud: '#fbfff6',
    layers: [
      { color: '#9ccfae', tree: '#86c29e', trunk: '#86c29e', f: 0.12, base: 0.6, amp: 3, freq: 0.07, trees: 'pine', spacing: 2.6, scale: 0.7 },
      { color: '#6db37a', tree: '#559f68', trunk: '#4f6b44', f: 0.28, base: 0.7, amp: 2, freq: 0.1, trees: 'pine', spacing: 3.2, scale: 0.95 },
      { color: '#3f8f4c', tree: '#2c763b', trunk: '#5a3f26', f: 0.5, base: 0.82, amp: 1.4, freq: 0.15, trees: 'pine', spacing: 4.5, scale: 1.3 },
    ],
  },
  sky: {
    sky: ['#4f8ff7', '#9cc8ff', '#f4f9ff'],
    sun: '#fff8c8',
    sunPos: [0.75, 0.12],
    haze: 'rgba(244,249,255,0.45)',
    cloud: '#ffffff',
    layers: [
      { color: '#cfe3fb', tree: '#cfe3fb', trunk: '#cfe3fb', f: 0.1, base: 0.74, amp: 2.5, freq: 0.05, trees: 'none', spacing: 9, scale: 1 },
      { color: '#a8d8a0', tree: '#8cc887', trunk: '#8c7a5a', f: 0.25, base: 0.86, amp: 1.6, freq: 0.09, trees: 'round', spacing: 8, scale: 0.7 },
      { color: '#74c266', tree: '#58ad52', trunk: '#6b4f2f', f: 0.45, base: 0.95, amp: 1.2, freq: 0.12, trees: 'round', spacing: 11, scale: 1 },
    ],
  },
  snow: {
    sky: ['#6aa8e0', '#b9dcf5', '#f2f9ff'],
    sun: '#fffdf0',
    sunPos: [0.78, 0.15],
    haze: 'rgba(242,249,255,0.4)',
    cloud: '#ffffff',
    layers: [
      { color: '#dbe9f5', tree: '#c9dcec', trunk: '#c9dcec', f: 0.12, base: 0.6, amp: 4.5, freq: 0.06, trees: 'none', spacing: 9, scale: 0.7 },
      { color: '#c2d9ec', tree: '#7fa7a0', trunk: '#7fa7a0', f: 0.28, base: 0.7, amp: 2.4, freq: 0.1, trees: 'pine', spacing: 3, scale: 0.9 },
      { color: '#eef6fc', tree: '#4f7f72', trunk: '#4f7f72', f: 0.5, base: 0.82, amp: 1.6, freq: 0.14, trees: 'pine', spacing: 4.5, scale: 1.25 },
    ],
  },
  night: {
    sky: ['#0e1036', '#2a2f74', '#5b4f9a'],
    sun: '#f4f1dc',
    sunPos: [0.78, 0.18],
    haze: 'rgba(40,46,110,0.32)',
    cloud: '#3b3f86',
    moon: true,
    stars: 140,
    tint: 'rgba(70,80,170,0.16)',
    layers: [
      { color: '#3a3a82', tree: '#33337a', trunk: '#33337a', f: 0.12, base: 0.62, amp: 3.5, freq: 0.06, trees: 'none', spacing: 9, scale: 0.7 },
      { color: '#2c2c6a', tree: '#25255e', trunk: '#25255e', f: 0.28, base: 0.72, amp: 2.2, freq: 0.1, trees: 'round', spacing: 6, scale: 0.8 },
      { color: '#1f1f52', tree: '#191946', trunk: '#191946', f: 0.5, base: 0.82, amp: 1.6, freq: 0.14, trees: 'pine', spacing: 5, scale: 1.2 },
    ],
  },
  // smoggy industrial dusk: sawtooth-roofed sheds and smoking chimneys (`trunk` is the smoke colour)
  factory: {
    sky: ['#5d6078', '#c98f63', '#f0cf9c'],
    sun: '#ffdca0',
    sunPos: [0.3, 0.3],
    haze: 'rgba(214,160,112,0.3)',
    cloud: '#c9b2a0',
    layers: [
      { color: '#a08a8a', tree: '#9a8384', trunk: 'rgba(205,185,170,0.5)', f: 0.12, base: 0.5, amp: 0.6, freq: 0.06, trees: 'factory', spacing: 8, scale: 1.1 },
      { color: '#79666f', tree: '#715e68', trunk: 'rgba(190,170,160,0.6)', f: 0.28, base: 0.6, amp: 0.5, freq: 0.1, trees: 'factory', spacing: 11, scale: 1.5 },
      { color: '#54474f', tree: '#4a3e46', trunk: '#4a3e46', f: 0.5, base: 0.7, amp: 0.8, freq: 0.14, trees: 'pine', spacing: 7, scale: 1 },
    ],
  },
  // misty bog: weeping willows, cattail beds and fireflies under a low, hazy green sun
  swamp: {
    sky: ['#4f6f62', '#9fb88c', '#e4e6b4'],
    sun: '#f3efc0',
    sunPos: [0.24, 0.3],
    haze: 'rgba(205,215,170,0.34)',
    cloud: '#d8dfc4',
    fireflies: 34,
    tint: 'rgba(90,120,60,0.08)',
    layers: [
      { color: '#8fa78a', tree: '#839c80', trunk: '#839c80', f: 0.12, base: 0.6, amp: 1.2, freq: 0.06, trees: 'willow', spacing: 7, scale: 0.75 },
      { color: '#6d8a64', tree: '#5f7c58', trunk: '#4f6648', f: 0.28, base: 0.72, amp: 0.9, freq: 0.1, trees: 'willow', spacing: 9, scale: 1.05 },
      { color: '#4c6845', tree: '#3d5838', trunk: '#8a5a33', f: 0.5, base: 0.75, amp: 0.6, freq: 0.14, trees: 'reeds', spacing: 1.8, scale: 1.25 },
    ],
  },
  // dry and warm: a bleached sky, banded mesas far off, then dunes dotted with saguaros
  desert: {
    sky: ['#4f9fd8', '#a9d6ec', '#fbe8c4'],
    sun: '#fff6cf',
    sunPos: [0.8, 0.13],
    haze: 'rgba(251,232,196,0.38)',
    cloud: '#fffaf0',
    layers: [
      { color: '#d9a07a', tree: '#d9a07a', trunk: '#d9a07a', f: 0.1, base: 0.62, amp: 5, freq: 0.035, trees: 'none', spacing: 9, scale: 0.7, mesa: true },
      { color: '#e4b47c', tree: '#8fa86a', trunk: '#8fa86a', f: 0.26, base: 0.72, amp: 1.6, freq: 0.08, trees: 'cactus', spacing: 5.5, scale: 0.75 },
      { color: '#e9c48a', tree: '#5f8f4a', trunk: '#4c7a3c', f: 0.5, base: 0.82, amp: 1.1, freq: 0.12, trees: 'cactus', spacing: 6.5, scale: 1.1 },
    ],
  },
  sunset: {
    sky: ['#5b4fb8', '#ff8f6b', '#ffd38a'],
    sun: '#ffe3a1',
    sunPos: [0.7, 0.42],
    haze: 'rgba(255,190,130,0.3)',
    cloud: '#ffd9c2',
    layers: [
      { color: '#c78aa8', tree: '#b97a9a', trunk: '#b97a9a', f: 0.12, base: 0.62, amp: 3.5, freq: 0.06, trees: 'none', spacing: 9, scale: 0.7 },
      { color: '#9a6496', tree: '#875488', trunk: '#875488', f: 0.28, base: 0.72, amp: 2.2, freq: 0.1, trees: 'round', spacing: 6, scale: 0.8 },
      { color: '#6b4777', tree: '#573a66', trunk: '#4a3050', f: 0.5, base: 0.82, amp: 1.6, freq: 0.14, trees: 'pine', spacing: 5, scale: 1.2 },
    ],
  },
};

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** mesas: terrace a hill height into flat tops joined by steep risers (a smoothstep over the last fifth of
 *  each step), so a far range reads as table-topped buttes rather than rolling hills */
function mesaH(hgt: number): number {
  const steps = 2.6;
  const v = hgt * steps;
  const base = Math.floor(v);
  const t = Math.min(1, Math.max(0, (v - base - 0.8) / 0.2));
  return (base + t * t * (3 - 2 * t)) / steps;
}

function hillH(u: number, freq: number, seed: number): number {
  return (
    Math.sin(u * freq + seed) * 0.5 +
    Math.sin(u * freq * 2.3 + seed * 1.7) * 0.3 +
    Math.sin(u * freq * 5.1 + seed * 0.3) * 0.12 +
    0.6
  );
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  w: number,
  h: number,
  camX: number,
  camY: number,
  ppm: number,
  time: number,
) {
  // sky
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, theme.sky[0]);
  g.addColorStop(0.55, theme.sky[1]);
  g.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // sun, or moon and stars
  const sx = w * theme.sunPos[0];
  const sy = h * theme.sunPos[1];
  const sr = Math.min(w, h) * 0.07;
  if (theme.stars) drawStars(ctx, theme.stars, w, h, camX, time);
  if (theme.moon) drawMoon(ctx, sx, sy, sr * 0.85, theme.sun);
  else {
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 4);
    glow.addColorStop(0, 'rgba(255,250,210,0.75)');
    glow.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.05);
    ctx.fillStyle = 'rgba(255,255,230,0.22)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.beginPath();
      ctx.moveTo(sr * 1.2, -sr * 0.18);
      ctx.lineTo(sr * 2.6, 0);
      ctx.lineTo(sr * 1.2, sr * 0.18);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = theme.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // clouds
  drawClouds(ctx, theme, w, h, camX, ppm, time, 0.06, 0.18, 0.75);

  const unit = Math.max(ppm * 0.9, h / 40); // background keeps a readable scale when zoomed out
  for (let li = 0; li < theme.layers.length; li++) {
    const L = theme.layers[li];
    const seed = li * 13.37 + 2;
    const baseY = h * L.base + Math.min(h * 0.25, Math.max(-h * 0.3, camY * ppm * L.f * 0.6));
    const ox = camX * L.f;
    const toU = (px: number) => ox + (px - w / 2) / unit;
    const yAt = L.mesa ? (u: number) => baseY - mesaH(hillH(u, L.freq, seed)) * L.amp * unit : (u: number) => baseY - hillH(u, L.freq, seed) * L.amp * unit;

    // trees behind the hill silhouette line
    if (L.trees !== 'none') {
      const u0 = toU(-100);
      const u1 = toU(w + 100);
      const k0 = Math.floor(u0 / L.spacing);
      const k1 = Math.ceil(u1 / L.spacing);
      for (let k = k0; k <= k1; k++) {
        const r = hash(k * 3.1 + li * 101);
        if (r < 0.25) continue;
        const u = (k + hash(k + li * 7) * 0.8) * L.spacing;
        const px = w / 2 + (u - ox) * unit;
        const py = yAt(u) + 4;
        const s = unit * L.scale * (0.7 + hash(k * 9.7 + li) * 0.6);
        if (L.trees === 'round') roundTree(ctx, px, py, s, L.tree, L.trunk);
        else if (L.trees === 'factory') factory(ctx, px, py, s, L.tree, L.trunk, k * 7 + li * 131, time);
        else if (L.trees === 'willow') willow(ctx, px, py, s, L.tree, L.trunk, k * 5 + li * 37, time);
        else if (L.trees === 'reeds') reeds(ctx, px, py, s, L.tree, L.trunk, k * 3 + li * 17, time);
        else if (L.trees === 'cactus') cactus(ctx, px, py, s, L.tree, k * 11 + li * 29);
        else pineTree(ctx, px, py, s, L.tree);
      }
    }

    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let px = 0; px <= w + 8; px += 8) ctx.lineTo(px, yAt(toU(px)));
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // fireflies hang in the air between the middle hills and the front bed
    if (theme.fireflies && li === theme.layers.length - 2) drawFireflies(ctx, theme.fireflies, w, h, camX, time);

    // atmospheric haze between layers
    if (li < theme.layers.length - 1) {
      ctx.fillStyle = theme.haze;
      ctx.fillRect(0, 0, w, h);
    }
  }
}

/** weeping willow: a stout trunk under a domed crown with long fronds that sway */
function willow(ctx: CanvasRenderingContext2D, x: number, base: number, s: number, leaf: string, trunk: string, seed: number, time: number) {
  const h = s * (2.2 + hash(seed) * 0.8);
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, base);
  ctx.quadraticCurveTo(x - s * 0.1, base - h * 0.5, x - s * 0.05, base - h);
  ctx.lineTo(x + s * 0.08, base - h);
  ctx.quadraticCurveTo(x + s * 0.12, base - h * 0.5, x + s * 0.26, base);
  ctx.fill();
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.ellipse(x, base - h, s * 1.3, s * 0.75, 0, Math.PI, 0);
  ctx.fill();
  // hanging fronds
  ctx.strokeStyle = leaf;
  ctx.lineCap = 'round';
  ctx.lineWidth = s * 0.22;
  const sway = Math.sin(time * 0.7 + seed) * s * 0.12;
  // all seven fronds in one stroke (same colour and width)
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const fx = x - s * 1.2 + (i * s * 2.4) / 6;
    const len = h * (0.55 + hash(seed + i * 1.3) * 0.3) * (1 - Math.abs(i - 3) / 6);
    ctx.moveTo(fx, base - h);
    ctx.quadraticCurveTo(fx + sway * 0.5, base - h + len * 0.5, fx + sway, base - h + len);
  }
  ctx.stroke();
}

/** a clump of cattails: thin leaning stems with brown seed heads */
function reeds(ctx: CanvasRenderingContext2D, x: number, base: number, s: number, leaf: string, head: string, seed: number, time: number) {
  const n = 3 + Math.floor(hash(seed) * 3);
  ctx.lineCap = 'round';
  // batched by style: all stems, then all blade leaves, then all seed heads (heads still draw on top)
  const lean = (i: number, r: number) => (r - 0.5) * s * 0.5 + Math.sin(time * 1.1 + seed + i) * s * 0.05;
  ctx.strokeStyle = leaf;
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const r = hash(seed + i * 2.7);
    const bx = x + (i - n / 2) * s * 0.18;
    const h = s * (1.1 + r * 1.1);
    const l = lean(i, r);
    ctx.moveTo(bx, base);
    ctx.quadraticCurveTo(bx, base - h * 0.6, bx + l, base - h);
  }
  ctx.stroke();
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const r = hash(seed + i * 2.7);
    if (r > 0.35) continue;
    const bx = x + (i - n / 2) * s * 0.18;
    const h = s * (1.1 + r * 1.1);
    const l = lean(i, r);
    ctx.moveTo(bx, base);
    ctx.quadraticCurveTo(bx - l, base - h * 0.4, bx - l * 1.6, base - h * 0.55);
  }
  ctx.stroke();
  ctx.strokeStyle = head;
  ctx.lineWidth = s * 0.16;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const r = hash(seed + i * 2.7);
    if (r <= 0.35) continue;
    const bx = x + (i - n / 2) * s * 0.18;
    const h = s * (1.1 + r * 1.1);
    const l = lean(i, r);
    ctx.moveTo(bx + l * 0.93, base - h * 0.88);
    ctx.lineTo(bx + l, base - h * 1.02);
  }
  ctx.stroke();
}

/** one soft firefly glow (core + halo), drawn once and stamped with drawImage */
let glowSprite: HTMLCanvasElement | null = null;
function fireflyGlow(): HTMLCanvasElement {
  if (glowSprite) return glowSprite;
  const S = 64;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, 'rgba(250,255,170,0.8)');
  rg.addColorStop(1, 'rgba(250,255,170,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, S, S);
  // the bright core: 0.6 r of a 5 r halo
  g.fillStyle = 'rgba(255,255,215,0.95)';
  g.beginPath();
  g.arc(S / 2, S / 2, (S / 2) * (0.6 / 5), 0, Math.PI * 2);
  g.fill();
  return (glowSprite = c);
}

/** fireflies: soft yellow motes wandering on slow Lissajous paths, each pulsing on its own beat */
function drawFireflies(ctx: CanvasRenderingContext2D, n: number, w: number, h: number, camX: number, time: number) {
  const span = w + 200;
  const img = fireflyGlow();
  for (let i = 0; i < n; i++) {
    const r1 = hash(i * 4.1 + 9);
    const r2 = hash(i * 7.7 + 3);
    let x = r1 * span - camX * 9 * (0.4 + r2 * 0.3) + Math.sin(time * (0.3 + r2 * 0.4) + i) * 40;
    x = ((x % span) + span) % span - 100;
    const y = h * (0.45 + r2 * 0.35) + Math.sin(time * (0.5 + r1 * 0.5) + i * 2) * 18;
    const a = Math.max(0, Math.sin(time * (1.2 + r1) + i * 3));
    if (a < 0.05) continue;
    const R = (2.4 + r1 * 1.8) * 5;
    ctx.globalAlpha = a;
    ctx.drawImage(img, x - R, y - R, R * 2, R * 2);
  }
  ctx.globalAlpha = 1;
}

/** a factory silhouette: a shed (sawtooth or flat roof) with lit windows, maybe a smoking chimney */
function factory(ctx: CanvasRenderingContext2D, x: number, base: number, s: number, color: string, smoke: string, seed: number, time: number) {
  const bw = s * (3 + hash(seed) * 3);
  const bh = s * (1.6 + hash(seed + 1) * 1.6);
  const top = base - bh;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, top);
  if (hash(seed + 2) < 0.6) {
    // sawtooth roof
    const n = 2 + Math.floor(hash(seed + 3) * 3);
    const tw = bw / n;
    for (let i = 0; i < n; i++) {
      ctx.lineTo(x + tw * i, top - s * 0.7);
      ctx.lineTo(x + tw * (i + 1), top);
    }
  } else ctx.lineTo(x + bw, top);
  ctx.lineTo(x + bw, base);
  ctx.closePath();
  ctx.fill();
  // a row of warm windows
  ctx.fillStyle = 'rgba(255,214,140,0.55)';
  const wy = top + bh * 0.3;
  for (let wx = x + s * 0.4; wx < x + bw - s * 0.5; wx += s * 0.75) {
    if (hash(seed + wx * 0.37) < 0.35) continue;
    ctx.fillRect(wx, wy, s * 0.35, s * 0.3);
  }
  if (hash(seed + 4) < 0.35) return;
  // chimney with smoke rising and drifting right
  const cx = x + bw * (0.6 + hash(seed + 5) * 0.3);
  const cw = s * 0.45;
  const ch = s * (1.6 + hash(seed + 6) * 1.6);
  ctx.fillStyle = color;
  ctx.fillRect(cx, top - ch, cw, ch + 1);
  ctx.fillStyle = smoke;
  for (let i = 0; i < 5; i++) {
    const u = (time * 0.25 + i / 5 + hash(seed + 7)) % 1;
    const r = cw * (0.5 + u * 1.6);
    ctx.globalAlpha = 1 - u;
    ctx.beginPath();
    ctx.arc(cx + cw / 2 + u * s * 1.8, top - ch - u * s * 3.2, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** twinkling stars in the upper sky; they drift very slightly with the camera.
 * Batched: brightness is quantised into a few levels and each level is one path (fill + glint stroke),
 * so 140 stars cost ~16 draw calls instead of ~150. Each star's fixed traits (position seed, size, twinkle
 * rate, base brightness) are hashed once, and stars are bucketed by level in one pass per frame. */
const STAR_LEVELS = 8;
// per-star constants, built once per star count (visual only)
let starN = -1;
let starU = new Float32Array(0); // x seed, 0..1
let starV = new Float32Array(0); // height, as a fraction of the sky band
let starR = new Float32Array(0); // radius, px
let starW = new Float32Array(0); // twinkle rate
let starB = new Float32Array(0); // base brightness
// per-frame scratch, reused
let starX = new Float32Array(0);
let starY = new Float32Array(0);
let starOrder = new Uint16Array(0); // star indices grouped by level
const starStart = new Uint16Array(STAR_LEVELS + 1);
const starFill = new Uint16Array(STAR_LEVELS);
let starLevel = new Int8Array(0);
function buildStars(n: number) {
  starN = n;
  starU = new Float32Array(n);
  starV = new Float32Array(n);
  starR = new Float32Array(n);
  starW = new Float32Array(n);
  starB = new Float32Array(n);
  starX = new Float32Array(n);
  starY = new Float32Array(n);
  starOrder = new Uint16Array(n);
  starLevel = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    starU[i] = hash(i * 1.7);
    starV[i] = hash(i * 3.3 + 1) ** 1.6 * 0.62;
    starR[i] = 1 + hash(i * 7.7) * 1.6;
    starW[i] = 1.2 + hash(i * 5.1) * 2.5;
    starB[i] = 0.55 + 0.45 * hash(i * 9.1);
  }
}
function drawStars(ctx: CanvasRenderingContext2D, n: number, w: number, h: number, camX: number, time: number) {
  if (starN !== n) buildStars(n);
  const span = w * 1.5;
  const drift = camX * 0.6;
  starStart.fill(0);
  for (let i = 0; i < n; i++) {
    starX[i] = ((((starU[i] * span - drift) % span) + span) % span) - w * 0.25;
    starY[i] = starV[i] * h;
    const tw = 0.55 + 0.45 * Math.sin(time * starW[i] + i);
    const lv = Math.min(STAR_LEVELS - 1, Math.floor(starB[i] * tw * STAR_LEVELS));
    starLevel[i] = lv;
    starStart[lv + 1]++;
  }
  // counting sort: starOrder[starStart[lv] .. starStart[lv + 1]) holds the stars at level lv
  for (let lv = 0; lv < STAR_LEVELS; lv++) starStart[lv + 1] += starStart[lv];
  for (let lv = 0; lv < STAR_LEVELS; lv++) starFill[lv] = starStart[lv];
  for (let i = 0; i < n; i++) starOrder[starFill[starLevel[i]]++] = i;
  ctx.lineWidth = 0.8;
  for (let lv = 0; lv < STAR_LEVELS; lv++) {
    const s0 = starStart[lv];
    const s1 = starStart[lv + 1];
    if (s0 === s1) continue;
    const a = (lv + 0.5) / STAR_LEVELS;
    let glints = false;
    ctx.beginPath();
    for (let k = s0; k < s1; k++) {
      const i = starOrder[k];
      const r = starR[i];
      ctx.moveTo(starX[i] + r, starY[i]);
      ctx.arc(starX[i], starY[i], r, 0, Math.PI * 2);
      if (r > 2.2) glints = true;
    }
    ctx.fillStyle = `rgba(255,252,230,${a})`;
    ctx.fill();
    if (!glints) continue;
    // the brightest get a cross glint
    ctx.beginPath();
    for (let k = s0; k < s1; k++) {
      const i = starOrder[k];
      const r = starR[i];
      if (r <= 2.2) continue;
      const x = starX[i];
      const y = starY[i];
      ctx.moveTo(x - r * 3, y);
      ctx.lineTo(x + r * 3, y);
      ctx.moveTo(x, y - r * 3);
      ctx.lineTo(x, y + r * 3);
    }
    ctx.strokeStyle = `rgba(255,252,230,${Math.min(0.64, (0.5 * a) / 0.78)})`;
    ctx.stroke();
  }
}

function drawMoon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 5);
  glow.addColorStop(0, 'rgba(200,210,255,0.45)');
  glow.addColorStop(1, 'rgba(200,210,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(170,170,190,0.35)';
  const craters: [number, number, number][] = [
    [-0.3, -0.25, 0.22],
    [0.35, 0.1, 0.16],
    [-0.05, 0.4, 0.12],
    [0.15, -0.45, 0.09],
  ];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath();
    ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClouds(ctx: CanvasRenderingContext2D, theme: Theme, w: number, h: number, camX: number, ppm: number, time: number, f: number, yMin: number, yMax: number) {
  const unit = Math.max(ppm, h / 36);
  const spacing = 11;
  const ox = camX * f + time * 0.25;
  const u0 = ox - w / 2 / unit - 6;
  const u1 = ox + w / 2 / unit + 6;
  for (let k = Math.floor(u0 / spacing); k <= Math.ceil(u1 / spacing); k++) {
    if (hash(k * 5.3) < 0.3) continue;
    const u = (k + hash(k * 1.3) * 0.7) * spacing;
    const px = w / 2 + (u - ox) * unit;
    const py = h * (yMin + hash(k * 2.9) * (yMax - yMin) * 0.4);
    const s = unit * (0.8 + hash(k * 4.1) * 0.9);
    cloud(ctx, px, py, s, theme.cloud);
  }
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  const puffs: [number, number, number][] = [
    [-1.6, 0.2, 0.9],
    [-0.6, -0.3, 1.25],
    [0.7, -0.15, 1.05],
    [1.7, 0.25, 0.8],
    [0, 0.35, 1],
  ];
  ctx.fillStyle = 'rgba(120,150,190,0.18)';
  ctx.beginPath();
  for (const [px, py, r] of puffs) {
    ctx.moveTo(x + px * s + r * s, y + py * s + s * 0.18);
    ctx.arc(x + px * s, y + py * s + s * 0.18, r * s, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [px, py, r] of puffs) {
    ctx.moveTo(x + px * s + r * s, y + py * s);
    ctx.arc(x + px * s, y + py * s, r * s, 0, Math.PI * 2);
  }
  ctx.fill();
}

function roundTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, leaf: string, trunk: string) {
  ctx.fillStyle = trunk;
  ctx.fillRect(x - s * 0.12, y - s * 1.6, s * 0.24, s * 1.6);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(x, y - s * 2.1, s * 0.9, 0, Math.PI * 2);
  ctx.arc(x - s * 0.6, y - s * 1.6, s * 0.65, 0, Math.PI * 2);
  ctx.arc(x + s * 0.6, y - s * 1.65, s * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(x - s * 0.25, y - s * 2.35, s * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

/** saguaro: a tall rounded trunk with one or two upturned arms, all one path */
function cactus(ctx: CanvasRenderingContext2D, x: number, base: number, s: number, col: string, seed: number) {
  const h = s * (1.8 + hash(seed) * 1.1);
  const tw = s * 0.32;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, base - h, tw, h + 2, tw / 2);
  const arms = hash(seed + 1.7) < 0.35 ? 1 : 2;
  for (let a = 0; a < arms; a++) {
    const side = a === 0 ? (hash(seed + 3.1) < 0.5 ? -1 : 1) : -(hash(seed + 3.1) < 0.5 ? -1 : 1);
    const ay = base - h * (0.38 + hash(seed + a * 5.3) * 0.22);
    const reach = s * (0.42 + hash(seed + a * 2.9) * 0.18);
    const up = h * (0.22 + hash(seed + a * 4.1) * 0.18);
    const aw = tw * 0.8;
    // elbow out from the trunk, then up
    const ex = x + side * reach;
    ctx.rect(Math.min(x, ex), ay - aw / 2, Math.abs(ex - x), aw);
    ctx.roundRect(ex - aw / 2, ay - up, aw, up + aw / 2, aw / 2);
  }
  ctx.fill();
}

function pineTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, leaf: string) {
  ctx.fillStyle = leaf;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const by = y - s * (0.3 + i * 0.8);
    const bw = s * (0.95 - i * 0.22);
    ctx.moveTo(x - bw, by);
    ctx.lineTo(x, by - s * 1.3);
    ctx.lineTo(x + bw, by);
  }
  ctx.fill();
  ctx.fillRect(x - s * 0.1, y - s * 0.4, s * 0.2, s * 0.45);
}

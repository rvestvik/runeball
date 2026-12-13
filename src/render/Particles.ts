export type PKind = 'dust' | 'spark' | 'confetti' | 'drop' | 'leaf' | 'ring' | 'bubble';

export interface Particle {
  kind: PKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  g: number;
}

const CONFETTI = ['#ff5d73', '#ffd23f', '#3bceac', '#5aa9e6', '#b388eb', '#ff9f1c'];

export class Particles {
  list: Particle[] = [];
  /** off for headless games (bot, tests): nothing ever draws or expires them, so spawning is wasted work */
  enabled = true;

  add(p: Partial<Particle> & { kind: PKind; x: number; y: number }) {
    if (!this.enabled) return;
    if (this.list.length > 900) this.list.shift();
    this.list.push({ vx: 0, vy: 0, life: 1, max: 1, size: 0.2, rot: 0, vr: 0, color: '#fff', g: 0, ...p });
  }

  dust(x: number, y: number, n: number, spread = 1, color = '#e9dcc0') {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.1 + 0.8 * Math.random());
      const s = (1 + Math.random() * 3) * spread;
      const life = 0.4 + Math.random() * 0.4;
      this.add({ kind: 'dust', x: x + (Math.random() - 0.5) * 0.6, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, life, max: life, size: 0.12 + Math.random() * 0.2, color, g: -1 });
    }
  }

  /** mushroom launch: a ring of soft puffs bursting sideways from the cap, then pale spores drifting up */
  spores(x: number, y: number, n: number) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const a = Math.PI * (0.02 + 0.22 * Math.random());
      const s = 3 + Math.random() * 4;
      const life = 0.45 + Math.random() * 0.35;
      this.add({ kind: 'dust', x: x + side * (0.3 + Math.random() * 0.4), y: y + Math.random() * 0.2, vx: side * Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: 0.24 + Math.random() * 0.22, color: i % 3 ? '#f6b3c0' : '#fff1de', g: -2 });
    }
    for (let i = 0; i < Math.ceil(n * 0.75); i++) {
      const life = 1 + Math.random() * 0.8;
      this.add({ kind: 'dust', x: x + (Math.random() - 0.5) * 1.6, y: y + 0.2 + Math.random() * 0.4, vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 2.5, life, max: life, size: 0.08 + Math.random() * 0.06, color: i % 2 ? '#ffe27a' : '#ffc2d1', g: 1.2 });
    }
  }

  /** small chips kicked up from the ground that arc and fall: grass flecks, grit, ice shards */
  debris(x: number, y: number, n: number, spread: number, colors: readonly string[]) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.15 + 0.7 * Math.random());
      const s = (2 + Math.random() * 4) * spread;
      const life = 0.35 + Math.random() * 0.35;
      this.add({ kind: 'confetti', x: x + (Math.random() - 0.5) * 0.5, y: y + 0.05, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: 0.06 + Math.random() * 0.07, color: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 24, g: -22 });
    }
  }

  /** leaving a ramp lip at speed: grit flung off the lip, trailing the ball (dir ±1), plus a soft puff */
  takeoff(x: number, y: number, dir: number, n: number, colors: readonly string[], dust: string) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const life = 0.35 + Math.random() * 0.35;
      this.add({ kind: 'confetti', x: x + (Math.random() - 0.5) * 0.4, y: y + 0.05, vx: dir * (0.5 + Math.random() * 4), vy: 1.5 + Math.random() * 4.5, life, max: life, size: 0.06 + Math.random() * 0.07, color: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 24, g: -22 });
    }
    for (let i = 0; i < Math.ceil(n / 2); i++) {
      const life = 0.4 + Math.random() * 0.4;
      this.add({ kind: 'dust', x: x - dir * Math.random() * 0.6, y: y + Math.random() * 0.2, vx: -dir * (0.3 + Math.random() * 1.2), vy: 0.3 + Math.random() * 0.8, life, max: life, size: 0.14 + Math.random() * 0.2, color: dust, g: -1 });
    }
  }

  /** a shattering ball: chunky spinning shards in every direction, biased along (vx, vy) */
  shatter(x: number, y: number, vx: number, vy: number, n: number, colors: readonly string[]) {
    if (!this.enabled) return;
    const bx = Math.max(-8, Math.min(8, vx * 0.35));
    const by = Math.max(-8, Math.min(8, vy * 0.35));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const s = 3 + Math.random() * 5;
      const life = 0.6 + Math.random() * 0.5;
      this.add({ kind: 'confetti', x: x + Math.cos(a) * 0.25, y: y + Math.sin(a) * 0.25, vx: Math.cos(a) * s + bx, vy: Math.sin(a) * s + by + 2, life, max: life, size: 0.1 + Math.random() * 0.1, color: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 30, g: -24 });
    }
  }

  /** low-gravity rim crossing: pale violet rings drifting slowly up */
  bubbles(x: number, y: number, n: number, drift = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.6 + Math.random() * 1.6;
      this.add({
        kind: 'bubble',
        x: x + Math.cos(a) * 0.4,
        y: y + Math.sin(a) * 0.4,
        vx: Math.cos(a) * sp + drift,
        vy: Math.sin(a) * sp + 1.2,
        g: 1.5,
        life: 0.7 + Math.random() * 0.5,
        max: 1.2,
        rot: Math.random() * 6,
        size: 0.1 + Math.random() * 0.14,
        color: Math.random() < 0.5 ? '#e6dcff' : '#cfe6ff',
      });
    }
  }
  sparkle(x: number, y: number, n: number, color = '#fff6a8', speed = 3) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * speed;
      const life = 0.4 + Math.random() * 0.5;
      this.add({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: 0.08 + Math.random() * 0.12, color, rot: Math.random() * 3, vr: 4 });
    }
  }

  confetti(x: number, y: number, n: number) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.15 + 0.7 * Math.random());
      const s = 6 + Math.random() * 10;
      const life = 1.5 + Math.random() * 1.5;
      this.add({ kind: 'confetti', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: 0.12 + Math.random() * 0.1, color: CONFETTI[i % CONFETTI.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, g: -9 });
    }
  }

  splash(x: number, y: number, n: number) {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.2 + 0.6 * Math.random());
      const s = 3 + Math.random() * 6;
      const life = 0.6 + Math.random() * 0.4;
      this.add({ kind: 'drop', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: 0.08 + Math.random() * 0.1, color: '#bfe9ff', g: -22 });
    }
  }

  ring(x: number, y: number, color = '#ffffff') {
    if (!this.enabled) return;
    this.add({ kind: 'ring', x, y, life: 0.45, max: 0.45, size: 0.4, color });
  }

  update(dt: number) {
    const l = this.list;
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i];
      p.life -= dt;
      if (p.life <= 0) {
        l.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      if (p.kind === 'confetti') {
        p.vx *= Math.exp(-dt * 1.5);
        p.vy = Math.max(p.vy, -3);
      } else if (p.kind === 'dust') {
        p.vx *= Math.exp(-dt * 3);
        p.vy *= Math.exp(-dt * 3);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.list.length) return;
    // no save/restore or transforms per particle: everything is drawn as paths in world space
    // one save/restore around the whole pass keeps styles from leaking into later drawing
    ctx.save();
    for (const p of this.list) {
      const t = p.life / p.max;
      switch (p.kind) {
        case 'dust': {
          ctx.globalAlpha = t * 0.8;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'spark': {
          ctx.globalAlpha = Math.min(1, t * 2);
          ctx.fillStyle = p.color;
          const s = p.size * (0.5 + t);
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? s : s * 0.3;
            const a = (i / 8) * Math.PI * 2 + p.rot;
            ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
          }
          ctx.fill();
          break;
        }
        case 'confetti': {
          ctx.globalAlpha = Math.min(1, t * 3);
          // a spinning flake: rect (2s × s) squashed on its local y by the flip, then rotated
          const c = Math.cos(p.rot);
          const sn = Math.sin(p.rot);
          const hx = p.size;
          const hy = p.size * 0.5 * Math.cos(p.rot * 1.7);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x - hx * c + hy * sn, p.y - hx * sn - hy * c);
          ctx.lineTo(p.x + hx * c + hy * sn, p.y + hx * sn - hy * c);
          ctx.lineTo(p.x + hx * c - hy * sn, p.y + hx * sn + hy * c);
          ctx.lineTo(p.x - hx * c - hy * sn, p.y - hx * sn + hy * c);
          ctx.fill();
          break;
        }
        case 'drop': {
          ctx.globalAlpha = t;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'ring': {
          ctx.globalAlpha = t;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 0.05 + 0.15 * t;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + (1 - t) * 1.6, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'bubble': {
          // hollow bubble wobbling as it rises
          ctx.globalAlpha = Math.min(1, t * 1.6);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 0.04;
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(p.rot + t * 9) * 0.06, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'leaf':
          break;
      }
    }
    ctx.restore();
  }
}

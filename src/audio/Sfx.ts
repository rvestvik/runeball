type Wave = OscillatorType;

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = localStorage.getItem('runeball.muted') === '1';

  /** must be called from a user gesture */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    localStorage.setItem('runeball.muted', m ? '1' : '0');
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  private tone(freq: number, to: number, dur: number, type: Wave = 'sine', vol = 0.3, delay = 0) {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol: number, freq = 800) {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start();
  }

  land(strength: number) {
    const v = Math.min(1, strength / 14);
    this.tone(140, 60, 0.12, 'sine', 0.35 * v);
    this.noise(0.08, 0.25 * v, 600);
  }
  boing(pitch = 1) {
    this.tone(180 * pitch, 720 * pitch, 0.3, 'sine', 0.3);
    this.tone(360 * pitch, 900 * pitch, 0.25, 'triangle', 0.08, 0.02);
  }
  whoosh() {
    this.noise(0.35, 0.3, 3000);
    this.tone(220, 880, 0.3, 'sawtooth', 0.06);
  }
  gem() {
    this.tone(1046, 1046, 0.09, 'triangle', 0.18);
    this.tone(1568, 1568, 0.18, 'triangle', 0.18, 0.07);
  }
  checkpoint() {
    [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.15, 'square', 0.06, i * 0.07));
  }
  die() {
    this.tone(500, 90, 0.4, 'sawtooth', 0.12);
    this.noise(0.25, 0.2, 1200);
  }
  splash() {
    this.noise(0.4, 0.35, 2000);
    this.tone(300, 120, 0.25, 'sine', 0.15);
  }
  win() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.16, i * 0.09));
  }
  click() {
    this.tone(700, 500, 0.06, 'triangle', 0.12);
  }
}

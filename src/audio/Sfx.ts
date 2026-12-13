type Wave = OscillatorType;

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = localStorage.getItem('runeball.muted') === '1';
  /** continuous rolling rumble + wind rush, driven by rush() every frame */
  private bed: { rumble: GainNode; wind: GainNode; windF: BiquadFilterNode; gust: GainNode; gustF: BiquadFilterNode; hum: GainNode } | null = null;
  /** audio time of the last grounded frame: rolling hops briefly, so contact is held for a moment */
  private groundAt = -1;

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

  /** looped noise feeding a low rumble (ground contact) and a band-passed wind (speed, airtime) */
  private ensureBed() {
    const c = this.ctx;
    if (this.bed || !c || !this.master) return this.bed;
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const rumbleF = c.createBiquadFilter();
    rumbleF.type = 'lowpass';
    rumbleF.frequency.value = 160;
    const rumble = c.createGain();
    rumble.gain.value = 0;
    const windF = c.createBiquadFilter();
    windF.type = 'bandpass';
    windF.frequency.value = 500;
    windF.Q.value = 0.8;
    const wind = c.createGain();
    wind.gain.value = 0;
    src.connect(rumbleF).connect(rumble).connect(this.master);
    src.connect(windF).connect(wind).connect(this.master);
    // gust howl: a narrow, low band of the same noise, so wind zones are audible before you reach them
    const gustF = c.createBiquadFilter();
    gustF.type = 'bandpass';
    gustF.frequency.value = 320;
    gustF.Q.value = 2.2;
    const gust = c.createGain();
    gust.gain.value = 0;
    src.connect(gustF).connect(gust).connect(this.master);
    src.start();
    // belt hum: a buzzy low motor tone with a mechanical flutter
    const motor = c.createOscillator();
    motor.type = 'sawtooth';
    motor.frequency.value = 58;
    const motorF = c.createBiquadFilter();
    motorF.type = 'lowpass';
    motorF.frequency.value = 260;
    const flutter = c.createGain();
    flutter.gain.value = 0.7;
    const lfo = c.createOscillator();
    lfo.frequency.value = 11;
    const lfoDepth = c.createGain();
    lfoDepth.gain.value = 0.3;
    lfo.connect(lfoDepth).connect(flutter.gain);
    const hum = c.createGain();
    hum.gain.value = 0;
    motor.connect(motorF).connect(flutter).connect(hum).connect(this.master);
    motor.start();
    lfo.start();
    this.bed = { rumble, wind, windF, gust, gustF, hum };
    return this.bed;
  }

  /** per-frame parameter glide, skipped when the target hardly moved: avoids piling an automation event onto every param each frame */
  private glide(p: AudioParam, v: number, t: number, tc: number) {
    const last = this.glides.get(p);
    if (last !== undefined && Math.abs(v - last) <= Math.max(1e-4, Math.abs(last) * 0.01)) return;
    this.glides.set(p, v);
    p.setTargetAtTime(v, t, tc);
  }
  private glides = new Map<AudioParam, number>();

  /**
   * call every frame: `gust` 0..1 is the nearest wind zone's strength scaled by closeness, `belt` 0..1
   * how close a conveyor is (1 = riding it). Both 0 fades the ambience out
   */
  ambience(gust: number, belt: number) {
    const bed = this.ensureBed();
    if (!bed || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.glide(bed.gust.gain, 0.5 * gust * gust, t, 0.12);
    // the howl rises in pitch as the gust fills
    this.glide(bed.gustF.frequency, 260 + 260 * gust, t, 0.2);
    this.glide(bed.hum.gain, 0.11 * belt, t, 0.15);
  }

  /** call every frame: speed in m/s, grounded or not; speed 0 fades everything out */
  rush(speed: number, grounded: boolean) {
    const bed = this.ensureBed();
    if (!bed || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (grounded) this.groundAt = t;
    const onGround = t - this.groundAt < 0.2;
    const s = Math.min(1, speed / 35);
    const roll = onGround ? Math.min(1, speed / 15) : 0;
    // wind only picks up past cruising speed, and louder in the air
    const gust = Math.max(0, (speed - 12) / 28);
    this.glide(bed.rumble.gain, 0.22 * roll * roll, t, 0.08);
    this.glide(bed.wind.gain, Math.min(0.32, gust * gust * (onGround ? 0.18 : 0.4)), t, 0.15);
    this.glide(bed.windF.frequency, 450 + 2200 * s, t, 0.1);
  }

  /** thud on impact, voiced by the surface: soft on grass, a sharp click on stone, a glassy tick on ice */
  land(strength: number, surface: 'grass' | 'stone' | 'ice' | 'mud' | null = null) {
    const v = Math.min(1, strength / 14);
    this.tone(140, 60, 0.12, 'sine', 0.35 * v);
    if (surface === 'stone') {
      this.noise(0.05, 0.28 * v, 2200);
      this.tone(900, 520, 0.05, 'triangle', 0.12 * v);
    } else if (surface === 'mud') {
      // squelch: a dull wet thump with a sucking downward bend
      this.noise(0.14, 0.3 * v, 320);
      this.tone(220, 70, 0.16, 'sine', 0.16 * v, 0.02);
    } else if (surface === 'ice') {
      this.noise(0.06, 0.18 * v, 3200);
      this.tone(1900, 2400, 0.12, 'sine', 0.07 * v, 0.01);
    } else {
      this.noise(0.08, 0.25 * v, surface === 'grass' ? 450 : 600);
    }
  }
  boing(pitch = 1) {
    this.tone(180 * pitch, 720 * pitch, 0.3, 'sine', 0.3);
    this.tone(360 * pitch, 900 * pitch, 0.25, 'triangle', 0.08, 0.02);
  }
  bump() {
    this.tone(520, 260, 0.12, 'square', 0.08);
    this.tone(1040, 1400, 0.1, 'triangle', 0.12, 0.01);
  }
  whoosh() {
    this.noise(0.35, 0.3, 3000);
    this.tone(220, 880, 0.3, 'sawtooth', 0.06);
  }
  /** combo: gems chained in quick succession climb in whole tones (capped at an octave + a bit) */
  gem(combo = 0) {
    const k = 2 ** ((Math.min(combo, 7) * 2) / 12);
    this.tone(1046 * k, 1046 * k, 0.09, 'triangle', 0.18);
    this.tone(1568 * k, 1568 * k, 0.18, 'triangle', 0.18, 0.07);
    if (combo >= 3) this.tone(2093 * k, 2093 * k, 0.12, 'sine', 0.06, 0.12);
  }
  /** win: a bell for the 2nd (k = 1) and 3rd (k = 2) star */
  starChime(k: number) {
    const f = k === 2 ? 1568 : 1318;
    this.tone(f, f, 0.5, 'triangle', 0.2);
    this.tone(f * 2, f * 2, 0.35, 'sine', 0.07, 0.01);
    this.tone(f * 1.5, f * 1.5, 0.4, 'triangle', 0.08, 0.08);
  }
  /** bronze bell struck: inharmonic partials (hum, prime, minor-third tierce, quint, nominal) ringing out long */
  bell(speed: number) {
    const v = 0.35 + 0.65 * Math.min(1, speed / 16);
    const f = 392;
    this.noise(0.03, 0.12 * v, 2800);
    [
      [0.5, 2.2, 0.09],
      [1, 1.6, 0.14],
      [1.2, 1.2, 0.07],
      [1.5, 1.0, 0.05],
      [2, 0.9, 0.08],
      [2.76, 0.5, 0.03],
    ].forEach(([m, dur, vol]) => this.tone(f * m, f * m * 0.998, dur, 'sine', vol * v));
  }
  /** boulder knocked: a dull stony clunk */
  knock(speed: number) {
    const v = 0.4 + 0.6 * Math.min(1, speed / 16);
    this.noise(0.09, 0.28 * v, 700);
    this.tone(150, 70, 0.16, 'sine', 0.2 * v);
  }
  /** seesaw plank hitting its stop: a hollow wooden thunk with a short knock on top */
  thunk(k: number) {
    const v = 0.4 + 0.6 * k;
    this.tone(210, 120, 0.14, 'triangle', 0.16 * v);
    this.tone(95, 70, 0.12, 'sine', 0.2 * v);
    this.noise(0.05, 0.14 * v, 900);
  }
  /** freight lift arriving at a stop: a metallic clank with a latch tick; `up` arrivals ring a touch higher */
  clunk(up: boolean, near: number) {
    const v = 0.35 + 0.65 * near;
    const f = up ? 180 : 140;
    this.tone(f, f * 0.7, 0.18, 'square', 0.07 * v);
    this.tone(f * 3.1, f * 2.9, 0.22, 'triangle', 0.05 * v, 0.01);
    this.noise(0.06, 0.18 * v, 1500);
    this.tone(1900, 1700, 0.04, 'square', 0.03 * v, 0.09);
  }
  /** a near miss over (or under) thorns: an airy swish with a little bright tick, crisper the closer it was */
  whew(k: number) {
    this.noise(0.16, 0.06 + 0.06 * k, 3200 + 1800 * k);
    this.tone(1400 + 500 * k, 2100 + 600 * k, 0.08, 'sine', 0.035 + 0.03 * k, 0.05);
  }
  /** rolling onto a bridge plank: a short hollow wooden clack, k 0..1 with speed */
  plank(k: number) {
    this.tone(260 + 160 * k, 180 + 90 * k, 0.05, 'triangle', 0.025 + 0.04 * k);
    this.noise(0.03, 0.02 + 0.03 * k, 1400 + 900 * k);
  }
  /** stepping onto a rope bridge: a low stretching creak of rope */
  creak(k: number) {
    this.tone(120, 175, 0.22, 'sawtooth', 0.018 + 0.02 * k);
    this.tone(240, 300, 0.18, 'triangle', 0.012 + 0.012 * k, 0.05);
  }
  /** leaving a ramp lip at speed: a quick airy lift with a soft rising tone, k 0..1 with launch speed */
  takeoff(k: number) {
    this.noise(0.22, 0.05 + 0.09 * k, 1600 + 1600 * k);
    this.tone(280 + 80 * k, 620 + 260 * k, 0.18, 'sine', 0.025 + 0.035 * k);
  }
  /** a pendulum sweeping past: a low airy whoosh with a dull swish of rope, k 0..1 (speed and closeness) */
  swing(k: number) {
    this.noise(0.28, 0.04 + 0.12 * k, 500 + 500 * k);
    this.tone(150 + 60 * k, 95, 0.24, 'sine', 0.03 + 0.05 * k);
  }
  /** sailed past the star: a soft two-step falling "aww" */
  aww() {
    this.tone(660, 520, 0.16, 'triangle', 0.07);
    this.tone(520, 330, 0.28, 'triangle', 0.07, 0.15);
  }
  /** made it round a loop: a whoosh sweeping up, capped with a bright two-note chime */
  loopDone() {
    this.noise(0.35, 0.16, 1800);
    this.tone(320, 980, 0.3, 'sine', 0.08);
    this.tone(1046, 1046, 0.14, 'triangle', 0.08, 0.2);
    this.tone(1568, 1568, 0.22, 'triangle', 0.07, 0.29);
  }
  /** crossing a low-gravity bubble's rim: entering swells up and airy, leaving drops with a soft pop */
  bubble(entering: boolean) {
    if (entering) {
      this.tone(260, 620, 0.32, 'sine', 0.12);
      this.tone(520, 1240, 0.26, 'sine', 0.04, 0.03);
      this.noise(0.2, 0.05, 2400);
    } else {
      this.tone(560, 220, 0.22, 'sine', 0.1);
      this.tone(900, 900, 0.05, 'triangle', 0.05, 0.02);
    }
  }
  checkpoint() {
    [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.15, 'square', 0.06, i * 0.07));
  }
  die() {
    // crunch: a sharp crack, a falling buzz and a short glassy tinkle of shards
    this.noise(0.06, 0.32, 3500);
    this.tone(500, 90, 0.4, 'sawtooth', 0.12);
    this.noise(0.25, 0.18, 1200);
    [1500, 2100, 1750].forEach((f, i) => this.tone(f, f * 0.9, 0.08, 'triangle', 0.05, 0.05 + i * 0.05));
  }
  glassTap(k: number) {
    // a clear tink, with a dry crackle that grows as the hit nears breaking strength
    this.tone(2300 + 600 * k, 2200, 0.09, 'sine', 0.07 + 0.06 * k);
    if (k > 0.5) this.noise(0.05 + 0.08 * k, 0.12 * k, 4500);
  }
  glass(speed: number, size = 0) {
    // a bright smash: a high noise burst, then a scatter of falling tinkles.
    // big panes (size → 1) add a lower crash body and a longer, wider cascade of shards landing
    const v = Math.min(1, speed / 20);
    this.noise(0.18 + 0.14 * size, 0.3 + 0.15 * v, 5200 - 1800 * size);
    this.tone(2600, 1800, 0.12, 'triangle', 0.08);
    if (size > 0.3) this.tone(420, 180, 0.22, 'triangle', 0.08 * size);
    const tinkles = [3100, 2400, 3600, 2000, 2800, 3300, 2200, 3800, 2600];
    const n = 5 + Math.round(4 * size);
    for (let i = 0; i < n; i++) {
      const f = tinkles[i];
      this.tone(f, f * 0.85, 0.07, 'sine', 0.05 * (1 - i / (n + 2)), 0.04 + i * (0.045 + 0.02 * size));
    }
  }
  fall() {
    // a cartoon falling whistle sliding down, then a distant thump
    this.tone(1300, 260, 0.6, 'sine', 0.09);
    this.tone(80, 50, 0.18, 'sine', 0.22, 0.55);
  }
  splash() {
    this.noise(0.4, 0.35, 2000);
    this.tone(300, 120, 0.25, 'sine', 0.15);
  }
  newLevel() {
    // a rising three-note chime with a soft sparkle on top
    [784, 988, 1318].forEach((f, i) => this.tone(f, f, 0.18, 'sine', 0.13, i * 0.08));
    this.tone(2637, 2637, 0.25, 'triangle', 0.04, 0.26);
  }
  win() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.16, i * 0.09));
  }
  click() {
    this.tone(700, 500, 0.06, 'triangle', 0.12);
  }
}

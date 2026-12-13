export class Input {
  left = false;
  right = false;
  private keys = new Set<string>();
  private touch = { left: new Set<number>(), right: new Set<number>() };
  /** gamepad state, polled each animation frame */
  private pad = { left: false, right: false };
  private padPrev: boolean[] = [];
  onPause: () => void = () => {};
  onRestart: () => void = () => {};
  /** menu keys from a gamepad (ArrowLeft/Right/Up/Down, Enter, Escape), on press only */
  onPadKey: (key: string) => void = () => {};

  constructor() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      // keep arrows/space from scrolling, but let space press a focused menu button
      const onButton = document.activeElement instanceof HTMLButtonElement;
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) || (k === ' ' && !onButton)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(k);
      if (k === 'escape' || k === 'p') this.onPause();
      if (k === 'r') this.onRestart();
      this.sync();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
      this.sync();
    });
    window.addEventListener('gamepadconnected', () => this.pollPads());
    window.addEventListener('blur', () => {
      this.keys.clear();
      for (const s of Object.values(this.touch)) s.clear();
      this.sync();
    });
  }

  bindTouch(el: HTMLElement, which: 'left' | 'right') {
    const set = this.touch[which];
    const down = (e: PointerEvent) => {
      e.preventDefault();
      set.add(e.pointerId);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* pointer may already be gone */
      }
      el.classList.add('pressed');
      this.sync();
    };
    const up = (e: PointerEvent) => {
      set.delete(e.pointerId);
      if (set.size === 0) el.classList.remove('pressed');
      this.sync();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /**
   * gamepads (standard mapping): d-pad or left stick rolls, Start pauses, Back/Select or Y restarts, and A
   * presses the focused menu button (or acts as Enter: play from the title, next level after a win).
   * Polls once per animation frame while a pad is connected.
   */
  private polling = false;
  private pollPads() {
    if (this.polling) return;
    this.polling = true;
    const tick = () => {
      const pads = navigator.getGamepads?.() ?? [];
      let left = false;
      let right = false;
      let any = false;
      const pressed: boolean[] = [];
      for (const p of pads) {
        if (!p) continue;
        any = true;
        const ax = p.axes[0] ?? 0;
        left ||= ax < -0.35 || !!p.buttons[14]?.pressed;
        right ||= ax > 0.35 || !!p.buttons[15]?.pressed;
        p.buttons.forEach((b, i) => (pressed[i] ||= b.pressed));
      }
      const edge = (i: number) => pressed[i] && !this.padPrev[i];
      if (edge(9)) this.onPause();
      if (edge(8) || edge(3)) this.onRestart();
      if (edge(0)) this.onPadKey('Enter');
      if (edge(1)) this.onPadKey('Escape');
      // menu directions: d-pad (12–15) or the stick past half-tilt, as virtual buttons 100–103
      const ay = pads.reduce((m, p) => (p && Math.abs(p.axes[1] ?? 0) > Math.abs(m) ? p.axes[1] : m), 0);
      const ax0 = pads.reduce((m, p) => (p && Math.abs(p.axes[0] ?? 0) > Math.abs(m) ? p.axes[0] : m), 0);
      pressed[100] = !!pressed[12] || ay < -0.5;
      pressed[101] = !!pressed[13] || ay > 0.5;
      pressed[102] = !!pressed[14] || ax0 < -0.5;
      pressed[103] = !!pressed[15] || ax0 > 0.5;
      if (edge(100)) this.onPadKey('ArrowUp');
      if (edge(101)) this.onPadKey('ArrowDown');
      if (edge(102)) this.onPadKey('ArrowLeft');
      if (edge(103)) this.onPadKey('ArrowRight');
      this.padPrev = pressed;
      if (left !== this.pad.left || right !== this.pad.right) {
        this.pad.left = left;
        this.pad.right = right;
        this.sync();
      }
      if (any) requestAnimationFrame(tick);
      else {
        this.polling = false;
        this.pad.left = this.pad.right = false;
        this.sync();
      }
    };
    requestAnimationFrame(tick);
  }

  private sync() {
    const k = this.keys;
    this.left = k.has('arrowleft') || k.has('a') || this.touch.left.size > 0 || this.pad.left;
    this.right = k.has('arrowright') || k.has('d') || this.touch.right.size > 0 || this.pad.right;
  }


  reset() {
    /* nothing buffered */
  }
}

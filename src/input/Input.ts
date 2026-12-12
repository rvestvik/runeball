export class Input {
  left = false;
  right = false;
  jumpHeld = false;
  private jumpQueued = false;
  private keys = new Set<string>();
  private touch = { left: new Set<number>(), right: new Set<number>(), jump: new Set<number>() };
  onPause: () => void = () => {};
  onRestart: () => void = () => {};

  constructor() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(k);
      if (k === 'arrowup' || k === 'w' || k === ' ') this.jumpQueued = true;
      if (k === 'escape' || k === 'p') this.onPause();
      if (k === 'r') this.onRestart();
      this.sync();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
      this.sync();
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      for (const s of Object.values(this.touch)) s.clear();
      this.sync();
    });
  }

  bindTouch(el: HTMLElement, which: 'left' | 'right' | 'jump') {
    const set = this.touch[which];
    const down = (e: PointerEvent) => {
      e.preventDefault();
      set.add(e.pointerId);
      if (which === 'jump') this.jumpQueued = true;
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

  private sync() {
    const k = this.keys;
    this.left = k.has('arrowleft') || k.has('a') || this.touch.left.size > 0;
    this.right = k.has('arrowright') || k.has('d') || this.touch.right.size > 0;
    this.jumpHeld = k.has('arrowup') || k.has('w') || k.has(' ') || this.touch.jump.size > 0;
  }

  /** consume a queued jump press */
  takeJump(): boolean {
    const j = this.jumpQueued;
    this.jumpQueued = false;
    return j;
  }

  reset() {
    this.jumpQueued = false;
  }
}

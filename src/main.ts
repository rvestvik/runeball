import './ui/style.css';
import { Game, starsFor } from './game/Game';
import { Input } from './input/Input';
import { Sfx } from './audio/Sfx';
import { LEVELS } from './levels';

// ---------- progress ----------
interface Progress {
  unlocked: number;
  best: Record<number, { stars: number; time: number; gems: number }>;
}
const SAVE_KEY = 'runeball.progress.v1';
function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE_KEY) || '');
    if (p && typeof p.unlocked === 'number') return p;
  } catch {
    /* fresh save */
  }
  return { unlocked: 0, best: {} };
}
const progress = loadProgress();
const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
// `unlocked` used to be capped at the last level, so a save that had beaten every level kept
// newly added levels locked: unlock past any level that already has a best result
if (progress.best[progress.unlocked]) {
  while (progress.best[progress.unlocked]) progress.unlocked++;
  save();
}
/** next level to play: the furthest unlocked one, clamped to the levels that exist */
const nextLevel = () => Math.min(progress.unlocked, LEVELS.length - 1);

// ---------- helpers ----------
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (t: number) => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};

const screens = ['title', 'levels', 'pause', 'win'] as const;
type Screen = (typeof screens)[number] | null;
function show(s: Screen) {
  for (const id of screens) $(id).classList.toggle('hidden', id !== s);
  const playing = s === null || s === 'pause' || s === 'win';
  $('hud').classList.toggle('hidden', !playing);
  $('touch').classList.toggle('hidden', !(s === null && isTouch));
  document.body.classList.toggle('playing', playing);
  if (s === 'title' || s === 'pause' || s === 'win') {
    if (keyboardUser) focusPrimary(s);
  } else if (s === null) (document.activeElement as HTMLElement | null)?.blur?.();
}

/** whether the last input was a key (menus then focus their main button; mouse/touch users get no ring) */
let keyboardUser = false;
window.addEventListener('keydown', () => (keyboardUser = true), true);
window.addEventListener('pointerdown', () => (keyboardUser = false), true);
const PRIMARY = { title: 'btn-play', pause: 'btn-resume', win: 'btn-next' } as const;
function focusPrimary(s: keyof typeof PRIMARY) {
  $(PRIMARY[s]).focus();
}

// ---------- setup ----------
const input = new Input();
const sfx = new Sfx();
let isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
window.addEventListener(
  'touchstart',
  () => {
    if (!isTouch) {
      isTouch = true;
      document.body.classList.add('touch');
      if (game.mode === 'play') $('touch').classList.remove('hidden');
    }
  },
  { passive: true },
);

let lastGems = 0;
let winTimer = 0;
// HUD text is rewritten only when it changes (onHud runs every frame; the timer only ticks each 0.1 s)
let hudTime = '';
let hudGems = '';
let hudOver = false;
const game = new Game($<HTMLCanvasElement>('game'), input, sfx, {
  onHud(time, gems, total) {
    const tt = fmt(time);
    if (tt !== hudTime) $('hud-time-v').textContent = hudTime = tt;
    // past your best time on this level: the timer turns warm so you know this run won't beat it
    const best = progress.best[game.levelIndex];
    const over = !!best && time > best.time;
    if (over !== hudOver) $('hud-time').classList.toggle('over', (hudOver = over));
    const gt = `${gems}/${total}`;
    if (gt !== hudGems) $('hud-gems').textContent = hudGems = gt;
    if (gems !== lastGems) {
      const pill = $('hud-gems').parentElement!;
      pill.classList.remove('bump');
      void pill.offsetWidth;
      pill.classList.add('bump');
      lastGems = gems;
    }
  },
  onWin(time, gems, total) {
    const i = game.levelIndex;
    const stars = starsFor(gems, total);
    const prev = progress.best[i];
    // dev replays (watch/bot) show the win screen but leave the player's progress alone
    const record = !game.noSave && !game.autopilot;
    const isBest = record && (!prev || stars > prev.stars || (stars === prev.stars && time < prev.time));
    if (isBest) progress.best[i] = { stars, time, gems };
    // first time this opens up the next level (only when there is one to open)
    const opened = record && progress.unlocked < i + 1 && i + 1 < LEVELS.length;
    if (record) {
      // not capped at the last level, so levels added later open up for players who beat everything
      progress.unlocked = Math.max(progress.unlocked, i + 1);
      save();
    }
    clearTimeout(winTimer);
    winTimer = window.setTimeout(() => {
      if (game.mode !== 'won') return;
      $('win-time').textContent = fmt(time);
      $('win-gems').textContent = `${gems}/${total}`;
      const starEls = $('win-stars').querySelectorAll('i');
      starEls.forEach((el, k) => el.classList.toggle('on', k < stars));
      $('win-best').textContent = !record
        ? 'Replay: not saved'
        : isBest && prev ? 'New best!' : prev ? `Best: ${fmt(prev.time)}` : '';
      const last = i === LEVELS.length - 1;
      $('btn-next-label').textContent = last ? 'All done! 🎉' : 'Next level';
      $('win').querySelector('h2')!.textContent = last ? 'You beat Runeball!' : 'Level complete!';
      const unlock = $('win-unlock');
      unlock.classList.remove('show');
      unlock.textContent = '';
      $('btn-next').classList.toggle('fresh', opened);
      if (opened) {
        const nx = LEVELS[i + 1];
        unlock.innerHTML = `<span class="lock">🔓</span> New level: <b>${i + 2} · ${nx.name}</b>`;
        // after the stars have popped in
        window.setTimeout(() => {
          if (game.mode !== 'won') return;
          unlock.classList.add('show');
          sfx.newLevel();
        }, 650 + stars * 160);
      }
      const panel = $('win').querySelector('.panel')!;
      panel.classList.remove('pop');
      void (panel as HTMLElement).offsetWidth;
      panel.classList.add('pop');
      show('win');
    }, 1100);
  },
});

function startLevel(i: number) {
  clearTimeout(winTimer);
  sfx.unlock();
  lastGems = 0;
  game.load(LEVELS[i], i, 'play');
  $('hud-level').textContent = `${i + 1} · ${LEVELS[i].name}`;
  const best = progress.best[i];
  $('hud-best').textContent = best ? `best ${fmt(best.time)}` : '';
  $('hud-time').classList.remove('over');
  show(null);
  // title card, only when arriving at a different level (not on replays of the same one)
  if (i !== introShown) {
    introShown = i;
    $('intro-name').textContent = `${i + 1} · ${LEVELS[i].name}`;
    $('intro-sub').textContent = LEVELS[i].subtitle ?? '';
    const intro = $('intro');
    intro.classList.remove('show');
    void intro.offsetWidth;
    intro.classList.add('show');
  }
}
let introShown = -1;

function buildLevelGrid() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  // overall progress: stars earned of all available, and levels cleared
  let stars = 0;
  let cleared = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    const b = progress.best[i];
    if (b) {
      cleared++;
      stars += b.stars;
    }
  }
  const tally = $('level-tally');
  tally.textContent = `★ ${stars} / ${LEVELS.length * 3}  ·  ${cleared} of ${LEVELS.length} levels cleared`;
  tally.classList.toggle('complete', cleared === LEVELS.length);
  tally.classList.toggle('perfect', stars === LEVELS.length * 3);
  // the card to play next glows (only while something is left to clear)
  const next = cleared < LEVELS.length && !progress.best[nextLevel()] ? nextLevel() : -1;
  LEVELS.forEach((lv, i) => {
    const b = document.createElement('button');
    const locked = i > progress.unlocked;
    const best = progress.best[i];
    const stars = best?.stars ?? 0;
    b.className =
      `lvl t-${lv.theme}${locked ? ' locked' : ''}${stars === 3 ? ' perfect' : ''}` +
      `${i === next ? ' next' : ''}${i === LEVELS.length - 1 ? ' finale' : ''}`;
    b.innerHTML = `<span class="num">${i + 1}</span><span class="name">${lv.name}</span><span class="mini-stars">${[0, 1, 2]
      .map((k) => (k < stars ? '<b>★</b>' : '★'))
      .join('')}</span><span class="best-time">${best ? fmt(best.time) : locked ? '' : 'new!'}</span>`;
    b.title = lv.subtitle;
    b.dataset.index = String(i);
    b.setAttribute('aria-label', `Level ${i + 1}: ${lv.name}${locked ? ' (locked)' : best ? `, ${best.stars} of 3 stars, best ${fmt(best.time)}` : ''}`);
    if (locked) b.setAttribute('aria-disabled', 'true');
    b.addEventListener('click', () => {
      if (locked) return;
      sfx.unlock();
      sfx.click();
      startLevel(i);
    });
    grid.appendChild(b);
  });
}

function toTitle() {
  game.load(LEVELS[nextLevel()], 0, 'demo');
  show('title');
}

function openLevels() {
  sfx.unlock();
  sfx.click();
  buildLevelGrid();
  if (game.mode !== 'demo') game.load(LEVELS[nextLevel()], 0, 'demo');
  show('levels');
  // keyboard: start on the next level to play
  ($('level-grid').children[nextLevel()] as HTMLElement | undefined)?.focus();
}

// ---------- buttons ----------
$('btn-play').addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  startLevel(Object.keys(progress.best).length === 0 ? 0 : nextLevel());
});
$('btn-levels').addEventListener('click', openLevels);
$('btn-levels-back').addEventListener('click', () => {
  sfx.click();
  show('title');
});
$('btn-pause').addEventListener('click', () => togglePause());
$('btn-resume').addEventListener('click', () => togglePause());
$('btn-restart').addEventListener('click', () => {
  sfx.click();
  startLevel(game.levelIndex);
});
$('btn-pause-levels').addEventListener('click', openLevels);
$('btn-win-levels').addEventListener('click', openLevels);
$('btn-replay').addEventListener('click', () => {
  sfx.click();
  startLevel(game.levelIndex);
});
$('btn-next').addEventListener('click', () => {
  sfx.click();
  if (game.levelIndex < LEVELS.length - 1) startLevel(game.levelIndex + 1);
  else openLevels();
});
const muteBtn = $('btn-mute');
muteBtn.classList.toggle('muted', sfx.muted);
muteBtn.addEventListener('click', () => {
  sfx.unlock();
  sfx.setMuted(!sfx.muted);
  muteBtn.classList.toggle('muted', sfx.muted);
  muteBtn.blur();
});

function togglePause() {
  if (game.mode === 'play') {
    game.pause(true);
    show('pause');
  } else if (game.mode === 'paused') {
    game.pause(false);
    show(null);
  }
}
input.onPause = togglePause;
input.onRestart = () => {
  if (game.mode === 'play' || game.mode === 'paused' || game.mode === 'won') startLevel(game.levelIndex);
};

// arrow keys move focus to the nearest control in that direction (by screen position, so it
// follows the level grid's column count at any width)
const DIRS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function moveFocus(items: HTMLElement[], d: [number, number], wrap: boolean): boolean {
  const cur = items.indexOf(document.activeElement as HTMLElement);
  if (cur < 0) return false;
  const c = items[cur].getBoundingClientRect();
  const cx = c.left + c.width / 2;
  const cy = c.top + c.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of items) {
    if (el === items[cur]) continue;
    const r = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - cx;
    const dy = r.top + r.height / 2 - cy;
    // must lie in the pressed direction; prefer the nearest, strongly penalising sideways drift
    const along = dx * d[0] + dy * d[1];
    if (along <= 1) continue;
    const across = Math.abs(dx * d[1]) + Math.abs(dy * d[0]);
    const score = along + across * 3;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  // left/right wrap through the list order at row ends
  if (!best && wrap && d[1] === 0) best = items[(cur + d[0] + items.length) % items.length];
  if (!best) return false;
  best.focus();
  sfx.click();
  return true;
}

// level select: arrows move between cards, Enter / Space start the focused level, Escape goes back
/** a key press for the menus, from the keyboard or synthesised from a gamepad */
type MenuKey = Pick<KeyboardEvent, 'key' | 'repeat' | 'preventDefault'>;

function levelGridKeys(e: MenuKey) {
  const cards = [...$('level-grid').children] as HTMLElement[];
  if (e.key === 'Escape') {
    sfx.click();
    show('title');
    $('btn-levels').focus();
    return;
  }
  const d = DIRS[e.key];
  if (!d) return;
  e.preventDefault();
  if (!cards.includes(document.activeElement as HTMLElement)) cards[nextLevel()]?.focus();
  else moveFocus(cards, d, true);
}

// title / pause / win panels: arrows move between their buttons (held keys from play are ignored)
function panelKeys(e: MenuKey, id: 'title' | 'pause' | 'win') {
  const d = DIRS[e.key];
  if (!d || e.repeat) return;
  const buttons = [...$(id).querySelectorAll<HTMLElement>('button')];
  if (!buttons.includes(document.activeElement as HTMLElement)) {
    keyboardUser = true;
    focusPrimary(id);
    return;
  }
  moveFocus(buttons, d, false);
}

// keyboard shortcut from menus
function menuKeys(e: MenuKey) {
  if (!$('levels').classList.contains('hidden')) {
    levelGridKeys(e);
    return;
  }
  for (const id of ['title', 'pause', 'win'] as const) {
    if ($(id).classList.contains('hidden')) continue;
    if (id === 'win' && e.key === 'Escape') {
      openLevels();
      return;
    }
    panelKeys(e, id);
  }
  if (e.key !== 'Enter') return;
  // a focused button handles Enter itself; the shortcut is only for when nothing is focused
  if (document.activeElement instanceof HTMLButtonElement) return;
  if (!$('title').classList.contains('hidden')) $('btn-play').click();
  else if (!$('win').classList.contains('hidden')) $('btn-next').click();
}
window.addEventListener('keydown', menuKeys);
// gamepad: d-pad/stick move focus in menus, A confirms, B backs out (or resumes from pause)
input.onPadKey = (key) => {
  if (game.mode === 'play') return; // in play the pad only rolls (and Start / Back / Y)
  if (key === 'Enter' && document.activeElement instanceof HTMLButtonElement) {
    document.activeElement.click();
    return;
  }
  if (key === 'Escape' && !$('pause').classList.contains('hidden')) {
    togglePause();
    return;
  }
  menuKeys({ key, repeat: false, preventDefault() {} });
};
// unlock audio on first interaction
window.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
window.addEventListener('keydown', () => sfx.unlock(), { once: true });
// auto-pause when the tab is hidden, or when the window loses focus (switching to another app with the
// game still in view): held keys are dropped on blur anyway, so the ball would roll on unattended.
// Bot replays (watch) run on autopilot and keep going.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'play') togglePause();
});
window.addEventListener('blur', () => {
  if (game.mode === 'play' && !game.autopilot) togglePause();
});

input.bindTouch($('t-left'), 'left');
input.bindTouch($('t-right'), 'right');

toTitle();

if (import.meta.env.DEV) {
  Object.assign(window, { __game: game, __input: input, __start: startLevel });
  void import('./dev/bot').then((m) => m.installBot(game, startLevel));
}

import type { Act } from '../game/Game';

/** fixed steps per plan action: 6 × 1/60 s = 0.1 s of holding a direction */
export const CHUNK = 6;
export const STEP = 1 / 60;

const CH: Record<string, Act> = { R: 1, N: 0, L: -1 };
const NAME: Record<string, string> = { '1': 'R', '0': 'N', '-1': 'L' };

/** run-length text form, e.g. "R12 N3 L2"; after the plan ends the ball holds right */
export function encodePlan(plan: Act[]): string {
  const out: string[] = [];
  for (let i = 0; i < plan.length; ) {
    let j = i;
    while (j < plan.length && plan[j] === plan[i]) j++;
    out.push(NAME[String(plan[i])] + (j - i));
    i = j;
  }
  return out.join(' ');
}

export function decodePlan(text: string): Act[] {
  const plan: Act[] = [];
  for (const tok of text.trim().split(/\s+/)) {
    if (!tok) continue;
    const a = CH[tok[0]];
    const n = parseInt(tok.slice(1), 10);
    if (a === undefined || !(n > 0)) throw new Error(`bad plan token "${tok}"`);
    for (let i = 0; i < n; i++) plan.push(a);
  }
  return plan;
}

/** autopilot function for Game: plan action per CHUNK steps, then hold right */
export function pilotFor(plan: Act[]): (step: number) => Act {
  return (s) => {
    const i = Math.floor(s / CHUNK);
    return i < plan.length ? plan[i] : 1;
  };
}

/** stable fingerprint of a level definition (detects edited levels with stale solutions) */
export function levelHash(level: unknown): string {
  const s = JSON.stringify(level);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

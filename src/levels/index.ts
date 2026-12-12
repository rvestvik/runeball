import { surf, island, block } from './helpers';
import type { LevelDef } from './types';

export type { LevelDef } from './types';

// Physics reference: jump ≈ 2.4 m high, ~10 m long at full speed. Ball radius 0.5.

const level1: LevelDef = {
  name: 'Green Meadow',
  subtitle: 'Roll, jump, reach the star',
  theme: 'day',
  start: [2, 1],
  star: [100, 1.6],
  bounds: { x0: -6, x1: 108 },
  killY: -8,
  terrain: [
    surf(-12, 0).to(18, 0).curve(26, 1.2).to(32, 1.2).curve(40, 0).to(48, 0).solid(),
    surf(51, 0).to(60, 0).to(60, 1.5).to(72, 1.5).curve(80, 0).to(115, 0).solid(),
  ],
  objects: [
    { type: 'sign', x: 5, y: 0, text: '← → roll' },
    { type: 'sign', x: 44, y: 0, text: '↑ jump!' },
    { type: 'sign', x: 92, y: 0, text: 'grab the ★' },
    { type: 'gem', x: 12, y: 1 },
    { type: 'gem', x: 29, y: 2.6 },
    { type: 'gem', x: 49.5, y: 2.6 },
    { type: 'gem', x: 66, y: 3 },
    { type: 'gem', x: 86, y: 1 },
    { type: 'checkpoint', x: 55, y: 0 },
  ],
};

const level2: LevelDef = {
  name: 'Rolling Hills',
  subtitle: 'Use the slopes for speed',
  theme: 'day',
  start: [2, 1],
  star: [120, 1.6],
  bounds: { x0: -6, x1: 128 },
  killY: -8,
  terrain: [
    surf(-12, 0).to(10, 0).hill(22, 3).hill(32, 2).to(36, 0).curve(44, -1).to(46, -1).curve(52, 2.5).to(54, 2.5).solid(),
    surf(60, 1).to(66, 1).curve(72, -0.5).to(76, -0.5).solid(),
    island(78.5, 81.5, 0.8),
    surf(84, 0).to(90, 0).hill(104, 4).to(135, 0).solid(),
  ],
  objects: [
    { type: 'gem', x: 16, y: 4.1 },
    { type: 'gem', x: 27, y: 3 },
    { type: 'gem', x: 57, y: 4.2 },
    { type: 'gem', x: 80, y: 2.2 },
    { type: 'gem', x: 97, y: 5.4 },
    { type: 'checkpoint', x: 63, y: 1 },
    { type: 'checkpoint', x: 87, y: 0 },
  ],
};

const level3: LevelDef = {
  name: 'Timber Woods',
  subtitle: 'Push, cross and tip',
  theme: 'forest',
  start: [2, 1],
  star: [112, 1.6],
  bounds: { x0: -6, x1: 120 },
  killY: -8,
  terrain: [
    surf(-12, 0).to(22, 0).to(22, 3).to(32, 3).curve(38, 0).to(44, 0).solid(),
    surf(56, 0).to(66, 0).solid(),
    block(72.6, 73.4, -20, 0),
    surf(79, -1).to(84, -1).curve(90, 0).to(125, 0).solid(),
  ],
  objects: [
    { type: 'sign', x: 6, y: 0, text: 'push a crate →' },
    { type: 'crate', x: 13, y: 0.65, size: 1.3 },
    { type: 'bridge', x0: 44, x1: 56, y: 0, planks: 12 },
    { type: 'seesaw', x: 73, y: 0.4, length: 10, limit: 0.35 },
    { type: 'crate', x: 98, y: 0.5, size: 1 },
    { type: 'crate', x: 99.05, y: 0.5, size: 1 },
    { type: 'crate', x: 100.1, y: 0.5, size: 1 },
    { type: 'crate', x: 98.5, y: 1.5, size: 1 },
    { type: 'crate', x: 99.6, y: 1.5, size: 1 },
    { type: 'gem', x: 27, y: 4.2 },
    { type: 'gem', x: 40, y: 1 },
    { type: 'gem', x: 50, y: 1.6 },
    { type: 'gem', x: 73, y: 3 },
    { type: 'gem', x: 99, y: 3.4 },
    { type: 'checkpoint', x: 60, y: 0 },
    { type: 'checkpoint', x: 86, y: -0.6 },
  ],
};

const level4: LevelDef = {
  name: 'Sky Lifts',
  subtitle: 'Ride the platforms, dodge the boulders',
  theme: 'sky',
  start: [2, 1],
  star: [110, 1.6],
  bounds: { x0: -6, x1: 118 },
  killY: -8,
  terrain: [
    surf(-12, 0).to(12, 0).solid(),
    island(27, 31, 0.5),
    island(39, 44, 3.5),
    surf(60, 2).to(70, 2).curve(76, 0).to(125, 0).solid(),
  ],
  objects: [
    { type: 'mover', from: [15, 0], to: [24, 0], width: 3, period: 6 },
    { type: 'mover', from: [35, -1], to: [35, 3.3], width: 3, period: 6 },
    { type: 'mover', from: [48, 3.5], to: [57, 2], width: 3, period: 7 },
    { type: 'pendulum', x: 88, y: 7.5, length: 5, radius: 0.9, angle: 1.1 },
    { type: 'pendulum', x: 97, y: 7.5, length: 5, radius: 0.9, angle: -1.1 },
    { type: 'gem', x: 19.5, y: 1.6 },
    { type: 'gem', x: 29, y: 1.6 },
    { type: 'gem', x: 35, y: 5.2 },
    { type: 'gem', x: 52.5, y: 5.4 },
    { type: 'gem', x: 92.5, y: 1 },
    { type: 'checkpoint', x: 29, y: 0.5 },
    { type: 'checkpoint', x: 41.5, y: 3.5 },
    { type: 'checkpoint', x: 64, y: 2 },
  ],
};

const level5: LevelDef = {
  name: 'Mushroom Cliffs',
  subtitle: 'Boing! Mind the thorns',
  theme: 'forest',
  start: [2, 1],
  star: [97, 6.6],
  bounds: { x0: -6, x1: 104 },
  killY: -8,
  terrain: [
    surf(-12, 0)
      .to(18, 0)
      .to(18, 6)
      .to(30, 6)
      .curve(36, 0)
      .to(56, 0)
      .to(56, -3)
      .to(64, -3)
      .to(64, 0)
      .to(84, 0)
      .to(84, 5)
      .to(110, 5)
      .solid(),
    block(59.3, 60.7, -3, -1.2),
  ],
  objects: [
    { type: 'sign', x: 9, y: 0, text: 'bounce up ↑' },
    { type: 'mushroom', x: 14, y: 0, power: 18 },
    { type: 'spikes', x: 22, y: 6, width: 2.2 },
    { type: 'mushroom', x: 37.5, y: 0, power: 15 },
    { type: 'spikes', x: 42, y: 0, width: 5.5 },
    { type: 'water', x0: 56, x1: 64, y0: -3, y1: -0.5 },
    { type: 'mushroom', x: 60, y: -1.2, power: 13 },
    { type: 'spikes', x: 68, y: 0, width: 1.6 },
    { type: 'spikes', x: 74, y: 0, width: 1.6 },
    { type: 'mushroom', x: 80.5, y: 0, power: 17 },
    { type: 'gem', x: 14, y: 5 },
    { type: 'gem', x: 23.1, y: 8 },
    { type: 'gem', x: 43, y: 4.5 },
    { type: 'gem', x: 60, y: 3 },
    { type: 'gem', x: 82, y: 6.6 },
    { type: 'checkpoint', x: 28, y: 6 },
    { type: 'checkpoint', x: 51, y: 0 },
    { type: 'checkpoint', x: 66, y: 0 },
  ],
};

const level6: LevelDef = {
  name: 'Sunset Ridge',
  subtitle: 'Everything at once',
  theme: 'sunset',
  start: [2, 1],
  star: [128, 2.6],
  bounds: { x0: -6, x1: 136 },
  killY: -8,
  terrain: [
    surf(-12, 0).to(10, 0).hill(20, 2).to(24, 0).solid(),
    surf(34, 0).to(44, 0).to(44, 5).to(52, 5).solid(),
    surf(70, 5).to(76, 5).curve(84, 0).to(88, 0).solid(),
    block(93.6, 94.4, -20, 0),
    surf(100, -1).to(112, -1).curve(120, 1).to(140, 1).solid(),
  ],
  objects: [
    { type: 'bridge', x0: 24, x1: 34, y: 0, planks: 10 },
    { type: 'mushroom', x: 41, y: 0, power: 17 },
    { type: 'mover', from: [55, 5], to: [67, 5], width: 3, period: 7 },
    { type: 'pendulum', x: 61, y: 12, length: 4.3, radius: 0.8, angle: 1.0 },
    { type: 'seesaw', x: 94, y: 0.4, length: 10, limit: 0.35 },
    { type: 'spikes', x: 105, y: -1, width: 1.6 },
    { type: 'crate', x: 110, y: -0.4, size: 1.2 },
    { type: 'gem', x: 15, y: 3.5 },
    { type: 'gem', x: 29, y: 1.4 },
    { type: 'gem', x: 48, y: 6.2 },
    { type: 'gem', x: 61, y: 8.8 },
    { type: 'gem', x: 94, y: 3 },
    { type: 'gem', x: 116, y: 2.4 },
    { type: 'checkpoint', x: 37, y: 0 },
    { type: 'checkpoint', x: 73, y: 5 },
    { type: 'checkpoint', x: 102, y: -1 },
  ],
};

export const LEVELS: LevelDef[] = [level1, level2, level3, level4, level5, level6];

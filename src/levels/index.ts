import { surf, block, beam } from './helpers';
import type { LevelDef } from './types';

export type { LevelDef } from './types';

// Momentum-only design notes (ball radius 0.5, gravity 26, no jump):
//  - self-driven top speed on flat ≈ 15 m/s; rolling downhill adds speed (v² += 34.7·drop), ice ≈ 52·drop
//  - a lip at 25–30° and 25 m/s flies ≈ 25–30 m; landings work best on a downward easeOut slope
//  - boost pads set speed to `power` (default 26) along the ground; overall speed is capped at 45
//  - loops (r 4) need ≈ 15+ m/s; a slow ball falls out and rolls back out of the entry
//  - trampolines return 1.12× the fall speed (min `power`, max 36 ≈ 25 m rise) and cap |vx| at 12;
//    put them flush in a notch() so rolling onto one also launches, and funnel pits toward them
//  - mushrooms launch the ball on any contact at a fixed power
//  - wind zones push sideways while the ball is inside; a gusting headwind (period/on) over a jump is a
//    timing gate, but keep it strong (≈ −20) or a faster run-in just powers through

const level1: LevelDef = {
  name: 'Green Meadow',
  subtitle: 'Speed is air',
  tutorial: true,
  theme: 'day',
  start: [2, 31],
  star: [250, -0.4],
  bounds: { x0: -6, x1: 262 },
  killY: -14,
  terrain: [
    surf(-12, 30).to(8, 30).curve(48, 0).to(52, 0).easeIn(60, 2.5).solid(-30),
    surf(76, 3).easeOut(100, -4).to(106, -4).hill(120, 3).to(126, -4).curve(150, 6).to(156, 6).curve(176, -2).to(184, -2).easeIn(194, 0.5).solid(-30),
    surf(212, 2).easeOut(236, -3).to(240, -3).curve(246, -2).to(265, -2).solid(-30),
  ],
  objects: [
    { type: 'sign', x: 3, y: 30, text: 'hold → and let go!' },
    { type: 'sign', x: 168, y: -2, text: '⚡ boost' },
    { type: 'water', x0: 60, x1: 76, y0: -14, y1: -8 },
    { type: 'water', x0: 194, x1: 212, y0: -14, y1: -8 },
    { type: 'boost', x: 181, y: -2, power: 30 },
    { type: 'gem', x: 26, y: 17 },
    { type: 'gem', x: 68, y: 6.3 },
    { type: 'gem', x: 113, y: 0.2 },
    { type: 'gem', x: 153, y: 6.8 },
    { type: 'gem', x: 202, y: 4 },
    { type: 'checkpoint', x: 104, y: -4 },
    { type: 'checkpoint', x: 160, y: 6 },
  ],
};

const level2: LevelDef = {
  name: 'Bounce Valley',
  subtitle: 'Trampolines give back what you drop',
  tutorial: true,
  theme: 'day',
  start: [2, 25],
  star: [238, -2.4],
  bounds: { x0: -6, x1: 250 },
  killY: -16,
  terrain: [
    surf(-12, 24)
      .to(10, 24).to(10.5, 22).to(12, 0)
      .to(40, 0).to(42, 18).to(42.5, 20)
      .to(70, 20).to(70.5, 18).to(72, -6)
      .to(100, -6).to(102, 12).to(102.5, 14)
      .to(124, 14).curve(160, -4).to(166, -4).easeIn(174, -1.5)
      .solid(-30),
    surf(186, -2.5).easeOut(212, -4).to(250, -4).solid(-30),
  ],
  objects: [
    { type: 'sign', x: 5, y: 24, text: 'drop in ↓' },
    { type: 'trampoline', x: 27, y: 0, width: 6 },
    { type: 'trampoline', x: 88, y: -6, width: 6 },
    { type: 'water', x0: 174, x1: 186, y0: -16, y1: -10 },
    { type: 'gem', x: 19, y: 17 },
    { type: 'gem', x: 40, y: 24.5 },
    { type: 'gem', x: 80, y: 12 },
    { type: 'gem', x: 104, y: 19.5 },
    { type: 'gem', x: 150, y: 0.8 },
    { type: 'gem', x: 182, y: 1.6 },
    { type: 'checkpoint', x: 50, y: 20 },
    { type: 'checkpoint', x: 110, y: 14 },
  ],
};

const level3: LevelDef = {
  name: 'Timber Woods',
  subtitle: 'Cross, loop, then time the swings',
  theme: 'forest',
  start: [2, 1],
  star: [194, -10.4],
  bounds: { x0: -6, x1: 204 },
  killY: -24,
  terrain: [
    surf(-12, 0).to(16, 0).solid(-40),
    surf(28, 0).to(38, 0).solid(-40),
    block(43.6, 44.4, -40, 0),
    surf(50, -1.6).to(58, -1.6).curve(80, -14).to(124, -14).easeIn(134, -10.5).solid(-40),
    surf(148, -9.5).easeOut(172, -12).to(210, -12).solid(-40),
  ],
  objects: [
    { type: 'bridge', x0: 16, x1: 28, y: 0, planks: 12 },
    { type: 'seesaw', x: 44, y: 0.4, length: 10, limit: 0.35 },
    { type: 'sign', x: 82, y: -14, text: 'loop →' },
    { type: 'boost', x: 88, y: -14 },
    { type: 'loop', x: 102, y: -14, r: 4 },
    { type: 'sign', x: 114, y: -14, text: 'time the swings…' },
    { type: 'boost', x: 119, y: -14, power: 28 },
    { type: 'water', x0: 134, x1: 148, y0: -24, y1: -18 },
    { type: 'pendulum', x: 137, y: 2, length: 9, radius: 1.3, angle: 0.9 },
    { type: 'pendulum', x: 145, y: 0, length: 7, radius: 1.3, angle: -0.9 },
    { type: 'crate', x: 182, y: -11.5, size: 1 },
    { type: 'crate', x: 182, y: -10.5, size: 1 },
    { type: 'crate', x: 182, y: -9.5, size: 1 },
    { type: 'crate', x: 185, y: -11.5, size: 1 },
    { type: 'crate', x: 185, y: -10.5, size: 1 },
    { type: 'gem', x: 22, y: 0 },
    { type: 'gem', x: 44, y: 1.8 },
    { type: 'gem', x: 70, y: -5 },
    { type: 'gem', x: 102, y: -6.5 },
    { type: 'gem', x: 141, y: -5.8 },
    { type: 'gem', x: 178, y: -11 },
    { type: 'checkpoint', x: 32, y: 0 },
    { type: 'checkpoint', x: 54, y: -1.6 },
    { type: 'checkpoint', x: 112, y: -14 },
  ],
};

const level4: LevelDef = {
  name: 'Frozen Peaks',
  subtitle: 'Ice has no brakes',
  theme: 'snow',
  start: [2, 11],
  star: [222, -16.4],
  bounds: { x0: -6, x1: 232 },
  killY: -26,
  terrain: [
    surf(-12, 10).to(8, 10).solid(-40, 'stone'),
    surf(8, 10).curve(40, -6).to(48, -6).easeIn(56, -3.5).solid(-40, 'ice'),
    surf(72, -4).easeOut(92, -10).to(100, -10).notch(104, 5).to(110, -10).solid(-40, 'ice'),
    surf(113, -3).to(126, -3).solid(-40, 'stone'),
    surf(126, -3).curve(156, -18).to(166, -18).easeIn(174, -15.5).solid(-40, 'ice'),
    surf(190, -15.5).easeOut(206, -18).to(235, -18).solid(-40, 'stone'),
  ],
  objects: [
    { type: 'sign', x: 4, y: 10, text: 'ice: no brakes!' },
    { type: 'sign', x: 122, y: -3, text: 'wait for a lull ≋' },
    { type: 'water', x0: 56, x1: 72, y0: -26, y1: -20 },
    { type: 'wind', x0: 54, x1: 76, y0: -20, y1: 6, force: -20, period: 7, on: 0.84, phase: 0.1 },
    { type: 'trampoline', x: 104, y: -10.6, width: 5, power: 22 },
    { type: 'water', x0: 174, x1: 190, y0: -26, y1: -20 },
    { type: 'wind', x0: 171, x1: 194, y0: -20, y1: -3, force: -20, period: 5.5, on: 0.84, phase: 0.2 },
    { type: 'gem', x: 29.5, y: -0.7 },
    { type: 'gem', x: 64, y: 0 },
    { type: 'gem', x: 96, y: -9 },
    { type: 'gem', x: 110, y: -0.8 },
    { type: 'gem', x: 149.5, y: -15 },
    { type: 'gem', x: 182, y: -12 },
    { type: 'checkpoint', x: 80, y: -4 },
    { type: 'checkpoint', x: 118, y: -3 },
  ],
};

const level5: LevelDef = {
  name: 'Sky Lifts',
  subtitle: 'Climb high, then let it rip',
  theme: 'sky',
  start: [2, 1],
  star: [240, 0.6],
  bounds: { x0: -6, x1: 256 },
  killY: -12,
  terrain: [
    surf(-12, 0).to(16, 0).solid(-30),
    surf(16, 6).to(24, 6).notch(27, 4).to(31, 6).solid(-30),
    surf(34, 12).to(48, 12).solid(-30),
    surf(52, 19).to(60, 19).curve(62, 18.55).curve(64, 19).solid(-30),
    surf(74, 19).to(84, 19).notch(87, 4).to(90, 19).solid(-30),
    surf(94, 27).to(99, 27).curve(101, 26.55).curve(103, 27).solid(-30),
    surf(113, 27).curve(150, 0).to(158, 0).easeIn(168, 3).solid(-30),
    surf(196, 2.5).easeOut(220, -1).to(260, -1).solid(-30),
  ],
  objects: [
    { type: 'sign', x: 5, y: 0, text: 'up we go ↑' },
    { type: 'mushroom', x: 11, y: 0, power: 20 },
    { type: 'trampoline', x: 27, y: 5.4, width: 4, power: 20 },
    { type: 'mushroom', x: 45.5, y: 12, power: 21 },
    { type: 'sign', x: 57, y: 19, text: 'wait for it…' },
    { type: 'mover', from: [66.05, 18.75], to: [71.95, 18.75], width: 4, period: 5, phase: 1.2, dwell: 0.04 },
    { type: 'trampoline', x: 87, y: 18.4, width: 4, power: 22 },
    { type: 'mover', from: [105.05, 26.75], to: [110.95, 26.75], width: 4, period: 4.3, phase: 1.5, dwell: 0.04 },
    { type: 'boost', x: 154, y: 0, power: 34 },
    { type: 'water', x0: 168, x1: 196, y0: -12, y1: -6 },
    { type: 'gem', x: 13, y: 7 },
    { type: 'gem', x: 30, y: 13 },
    { type: 'gem', x: 48, y: 20 },
    { type: 'gem', x: 69, y: 20.2 },
    { type: 'gem', x: 92.5, y: 28 },
    { type: 'gem', x: 181, y: 7.3 },
    { type: 'checkpoint', x: 40, y: 12 },
    { type: 'checkpoint', x: 55, y: 19 },
    { type: 'checkpoint', x: 79, y: 19 },
    { type: 'checkpoint', x: 100, y: 27 },
  ],
};

const level6: LevelDef = {
  name: 'Sunset Ridge',
  subtitle: 'Everything at once',
  theme: 'sunset',
  start: [2, 13],
  star: [332, -30.4],
  bounds: { x0: -6, x1: 340 },
  killY: -42,
  terrain: [
    surf(-12, 12).to(6, 12).curve(30, 0).to(76, 0).curve(80, -0.3).solid(-50),
    surf(80, -0.3).curve(104, -12).to(108, -12).easeIn(116, -9.5).solid(-50, 'ice'),
    surf(132, -11).easeOut(150, -16).to(158, -16).to(158.5, -18).to(160, -30).solid(-50, 'ice'),
    surf(160, -25).easeOut(179, -30).notch(183, 6).to(187, -30).easeIn(194, -26).to(194.5, -16).to(195, -14).to(206, -14).solid(-50, 'stone'),
    block(211.6, 212.4, -50, -14),
    surf(218, -15.6).to(226, -15.6).curve(254, -30).to(262, -30).easeIn(272, -27.5).solid(-50),
    surf(293, -29).easeOut(314, -32).to(345, -32).solid(-50),
  ],
  objects: [
    { type: 'boost', x: 32, y: 0 },
    { type: 'loop', x: 46, y: 0, r: 4 },
    { type: 'loop', x: 62, y: 0, r: 4.5 },
    { type: 'water', x0: 116, x1: 132, y0: -42, y1: -36 },
    { type: 'trampoline', x: 183, y: -30.6, width: 6 },
    { type: 'seesaw', x: 212, y: -13.6, length: 10, limit: 0.35 },
    { type: 'boost', x: 259, y: -30, power: 32 },
    { type: 'water', x0: 272, x1: 293, y0: -42, y1: -36 },
    { type: 'wind', x0: 270, x1: 296, y0: -36, y1: -12, force: -24, period: 6, on: 0.8, phase: 0.15 },
    { type: 'gem', x: 46, y: 7.5 },
    { type: 'gem', x: 62, y: 8.5 },
    { type: 'gem', x: 124, y: -5.5 },
    { type: 'gem', x: 170, y: -18.5 },
    { type: 'gem', x: 194, y: -13.2 },
    { type: 'gem', x: 212, y: -12.5 },
    { type: 'gem', x: 284, y: -23.6 },
    { type: 'checkpoint', x: 72, y: 0 },
    { type: 'checkpoint', x: 154, y: -16 },
    { type: 'checkpoint', x: 200, y: -14 },
  ],
};

const level7: LevelDef = {
  name: 'Thorn Gorge',
  subtitle: 'Rock, brake, wait',
  theme: 'forest',
  start: [14, 1],
  star: [176, 5.6],
  bounds: { x0: -2, x1: 184 },
  killY: -12,
  terrain: [
    // rocking valley: the right wall is too tall to climb from a standing start
    surf(-8, 12).to(0, 12).curve(12, 0).to(16, 0).curve(28, 12).to(46, 12).curve(64, 0).to(68, 0).easeIn(74, 1.5).solid(-30),
    block(86, 94, -30, 0, 'grass'),
    surf(101, 4).to(118, 4).curve(120, 3.55).curve(122, 4).solid(-30),
    surf(134, 4).to(190, 4).solid(-30),
  ],
  objects: [
    { type: 'sign', x: 20, y: 0, text: '← rock back →' },
    { type: 'sign', x: 42, y: 12, text: 'easy now…' },
    { type: 'water', x0: 74, x1: 86, y0: -12, y1: -6 },
    { type: 'mushroom', x: 92.6, y: 0, power: 17 },
    { type: 'spikes', x: 110, y: 4, width: 3 },
    { type: 'water', x0: 94, x1: 101, y0: -12, y1: -6 },
    { type: 'mover', from: [124.05, 3.75], to: [129.95, 3.75], width: 4, period: 5 },
    { type: 'gem', x: 4, y: 9.7 },
    { type: 'gem', x: 30, y: 13.6 },
    { type: 'gem', x: 80, y: 3 },
    { type: 'gem', x: 97, y: 7 },
    { type: 'gem', x: 127, y: 5.3 },
    { type: 'gem', x: 160, y: 5.1 },
    { type: 'checkpoint', x: 40, y: 12 },
    { type: 'checkpoint', x: 88, y: 0 },
    { type: 'checkpoint', x: 115, y: 4 },
  ],
};

const level8: LevelDef = {
  name: 'Gale Cliffs',
  subtitle: 'Ride the gust',
  theme: 'sky',
  start: [2, 21],
  star: [222, -20.4],
  bounds: { x0: -6, x1: 232 },
  killY: -32,
  terrain: [
    surf(-12, 20).to(8, 20).curve(46, 0).to(52, 0).easeIn(62, 3).solid(-50),
    surf(92, -4).easeOut(114, -6).to(126, -6).curve(152, -18).to(156, -18).easeIn(164, -15.5).solid(-50),
    surf(186, -18).easeOut(206, -21).to(236, -21).solid(-50),
  ],
  objects: [
    { type: 'sign', x: 4, y: 20, text: 'wait for the gust →' },
    { type: 'water', x0: 62, x1: 92, y0: -32, y1: -26 },
    { type: 'wind', x0: 60, x1: 94, y0: -26, y1: 26, force: 16, period: 7, on: 0.25, phase: 0 },
    { type: 'checkpoint', x: 120, y: -6 },
    { type: 'water', x0: 164, x1: 186, y0: -32, y1: -26 },
    { type: 'wind', x0: 162, x1: 188, y0: -26, y1: 6, force: 16, period: 5, on: 0.3, phase: 0.5 },
    { type: 'gem', x: 30, y: 9 },
    { type: 'gem', x: 73, y: 6.1 },
    { type: 'gem', x: 104, y: -3.2 },
    { type: 'gem', x: 140, y: -9 },
    { type: 'gem', x: 178, y: -11.2 },
    { type: 'gem', x: 214, y: -20.3 },
  ],
};

const level9: LevelDef = {
  name: 'Glacier Ferry',
  subtitle: 'No brakes, so time the ferry',
  theme: 'snow',
  start: [2, 11],
  star: [196, -9],
  bounds: { x0: -6, x1: 206 },
  killY: -20,
  terrain: [
    surf(-12, 10).to(6, 10).solid(-40, 'stone'),
    // ice bowl: you can't stop in it, so rock up to the rim and leave just as the ferry docks
    surf(6, 10).curve(20, 0).to(24, 0).curve(38, 10).to(40, 10).solid(-40, 'ice'),
    surf(52, 10).to(64, 10).solid(-40, 'stone'),
    surf(64, 10).curve(100, -6).to(104, -6).easeIn(112, -3.5).solid(-40, 'ice'),
    surf(128, -4.5).easeOut(146, -8).to(160, -8).solid(-40, 'stone'),
    block(167.6, 168.4, -40, -8),
    surf(174, -9.6).to(210, -9.6).solid(-40, 'stone'),
  ],
  objects: [
    { type: 'sign', x: 3, y: 10, text: 'ice: no brakes!' },
    { type: 'sign', x: 30, y: 4, text: '← rock →' },
    { type: 'water', x0: 40, x1: 52, y0: -20, y1: -14 },
    { type: 'mover', from: [42.05, 9.75], to: [49.95, 9.75], width: 4, period: 5, phase: 0 },
    { type: 'checkpoint', x: 58, y: 10 },
    { type: 'water', x0: 112, x1: 128, y0: -20, y1: -14 },
    { type: 'checkpoint', x: 154, y: -8 },
    { type: 'seesaw', x: 168, y: -7.6, length: 10, limit: 0.25 },
    { type: 'gem', x: 22, y: 1 },
    { type: 'gem', x: 38.5, y: 11.3 },
    { type: 'gem', x: 46, y: 11.2 },
    { type: 'gem', x: 84, y: 1.6 },
    { type: 'gem', x: 120, y: 1.2 },
    { type: 'gem', x: 168, y: -6.4 },
    { type: 'gem', x: 186, y: -8.6 },
  ],
};

const level10: LevelDef = {
  name: 'Bumper Bay',
  subtitle: 'Bounce, steer, land',
  theme: 'night',
  start: [2, 9],
  star: [140, 2.6],
  bounds: { x0: -6, x1: 150 },
  killY: -16,
  terrain: [
    surf(-12, 8).to(6, 8).curve(16, 0).to(22, 0).solid(-30),
    surf(22, -8).to(66, -8).solid(-30, 'stone'),
    surf(66, 0).to(88, 0).solid(-30),
    surf(88, -8).to(98, -8).solid(-30, 'stone'),
    surf(98, 2).to(155, 2).solid(-30),
  ],
  objects: [
    { type: 'sign', x: 18, y: 0, text: 'steer in the air ↔' },
    // stepping stones: land on top of each bumper, not its side (r 1.15: at 0.9 the hops were chaotic, margin 30%)
    { type: 'spikes', x: 44, y: -8, width: 44 },
    { type: 'bumper', x: 30, y: -3, r: 1.15 },
    { type: 'bumper', x: 39, y: -2, r: 1.15 },
    { type: 'bumper', x: 48, y: -3, r: 1.15 },
    { type: 'bumper', x: 57, y: -1.5, r: 1.15 },
    { type: 'checkpoint', x: 72, y: 0 },
    // drop onto the pit bumper and ride the kick up onto the ledge
    { type: 'spikes', x: 93, y: -8, width: 10 },
    { type: 'bumper', x: 92, y: -4, power: 18 },
    { type: 'gem', x: 31.2, y: 1.2 },
    { type: 'gem', x: 44, y: 3.5 },
    { type: 'gem', x: 58, y: 1.8 },
    { type: 'gem', x: 80, y: 0.6 },
    { type: 'gem', x: 95.4, y: 2.2 },
    { type: 'gem', x: 120, y: 2.6 },
  ],
};

const level11: LevelDef = {
  name: 'Midnight Drift',
  subtitle: 'Climb the ice in the lull',
  theme: 'night',
  start: [2, 15],
  star: [160, 10.6],
  bounds: { x0: -6, x1: 170 },
  killY: -14,
  terrain: [
    surf(-12, 14).to(6, 14).solid(-30, 'stone'),
    // ice run: down 14 m, then a long climb back up 10 m into a gusting headwind; miss the lull and
    // you slide back into the valley, where only rocking rebuilds the speed
    surf(6, 14).curve(30, 0).to(36, 0).curve(70, 10).solid(-30, 'ice'),
    surf(70, 10).to(86, 10).solid(-30, 'stone'),
    surf(86, 2).to(122, 2).solid(-30, 'stone'),
    surf(122, 10).to(175, 10).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'sign', x: 3, y: 14, text: 'watch the sock…' },
    { type: 'wind', x0: 38, x1: 72, y0: -2, y1: 18, force: -20, period: 6, on: 0.5, phase: 0 },
    { type: 'checkpoint', x: 76, y: 10 },
    // bumper hop: three big bumpers (four in a breeze was a knife-edge: margin 0%)
    { type: 'spikes', x: 104, y: 2, width: 36 },
    { type: 'bumper', x: 92, y: 7.5, r: 1.1, power: 17 },
    { type: 'bumper', x: 103, y: 8, r: 1.1, power: 17 },
    { type: 'bumper', x: 114, y: 8.5, r: 1.1, power: 17 },
    { type: 'gem', x: 30, y: 1 },
    { type: 'gem', x: 53.5, y: 6.4 },
    { type: 'gem', x: 18, y: 8.1 },
    { type: 'gem', x: 98.7, y: 11.6 },
    { type: 'gem', x: 111.1, y: 13 },
    { type: 'gem', x: 145, y: 10.6 },
    { type: 'gem', x: -3.5, y: 14.6 },
  ],
};

// 12: bumpers + pendulum, a combination no other level uses. Bumpers alone are a one-try hop
// (the learner solves it on its first replay without the swing); the log makes it a timing gate.
const level12: LevelDef = {
  name: 'Clockwork Grove',
  subtitle: 'Bounce between the swings',
  theme: 'forest',
  start: [2, 9],
  star: [120, -3.4],
  bounds: { x0: -6, x1: 130 },
  killY: -16,
  terrain: [
    surf(-12, 8).to(6, 8).curve(16, 0).to(22, 0).solid(-30),
    surf(22, -8).to(58, -8).solid(-30, 'stone'),
    surf(58, -4).to(135, -4).solid(-30),
  ],
  objects: [
    { type: 'spikes', x: 40, y: -8, width: 36 },
    { type: 'bumper', x: 30, y: -3 },
    { type: 'bumper', x: 39, y: -2 },
    { type: 'bumper', x: 48, y: -3 },
    // the log swings right through the bounce arcs: wait for it to pass before dropping in
    { type: 'pendulum', x: 39, y: 13, length: 10, radius: 1.3, angle: 1 },
    { type: 'sign', x: 3, y: 8, text: 'mind the swing…' },
    { type: 'gem', x: 21.8, y: 0.6 },
    { type: 'gem', x: 33.8, y: 0.9 },
    { type: 'gem', x: 43, y: 3 },
    { type: 'gem', x: 64, y: -2.6 },
    { type: 'gem', x: 30, y: 4.3 },
    { type: 'gem', x: -3.5, y: 8.6 },
  ],
};

// 13: conveyor belts. The backward belt can't be climbed from a standing start (the belt wins at
// ~0 m/s), so the trick is rolling back up the hill behind the start for speed; the forward belt
// then pushes the ball past its own top speed so the ramp can clear the spike gap.
const level13: LevelDef = {
  name: 'Conveyor Works',
  subtitle: 'Back up before the belt',
  theme: 'factory',
  start: [3, 1],
  star: [150, -1.4],
  bounds: { x0: -30, x1: 160 },
  killY: -14,
  terrain: [
    // a hill behind the start: the run-up the first belt demands
    surf(-36, 12).to(-26, 12).curve(-4, 0).to(10, 0).solid(-30, 'stone'),
    surf(10, -0.6).to(34, -0.6).solid(-30, 'stone'),
    surf(34, 0).to(54, 0).solid(-30, 'stone'),
    surf(54, -0.6).to(76, -0.6).solid(-30, 'stone'),
    surf(76, 0).to(80, 2.4).solid(-30, 'stone'),
    surf(87, -2).to(165, -2).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'conveyor', x: 22, y: 0, width: 24, speed: -12 },
    { type: 'conveyor', x: 65, y: 0, width: 22, speed: 18 },
    { type: 'spikes', x: 83.5, y: -12, width: 7 },
    { type: 'sign', x: 6, y: 0, text: '← back up first' },
    { type: 'gem', x: -12.5, y: 4.6 },
    { type: 'gem', x: 21.8, y: 0.6 },
    { type: 'gem', x: 81, y: 3.5 },
    { type: 'gem', x: 115, y: -1.4 },
    // the hilltop gem needs a rocked, bigger run-up
    { type: 'gem', x: -28, y: 12.6 },
  ],
};

// 14: belts + gusts. You can't stand still on a forward belt, but holding ← against it only creeps:
// that hover is how you wait for the lull before each ramp (jump into a gust and you drop short).
// Two gates on different cycles keep random play from slipping through.
const level14: LevelDef = {
  name: 'Smelter Run',
  subtitle: 'Hover on the belt, jump in the lull',
  theme: 'factory',
  start: [2, 1],
  star: [140, -5.4],
  bounds: { x0: -8, x1: 150 },
  killY: -18,
  terrain: [
    surf(-14, 0).to(8, 0).solid(-30, 'stone'),
    surf(8, -0.6).to(36, -0.6).solid(-30, 'stone'),
    surf(36, 0).to(40, 0).to(44, 2.4).solid(-30, 'stone'),
    surf(52, -3).to(60, -3).solid(-30, 'stone'),
    surf(60, -3.6).to(84, -3.6).solid(-30, 'stone'),
    surf(84, -3).to(88, -3).to(92, -0.6).solid(-30, 'stone'),
    surf(100, -6).to(150, -6).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'conveyor', x: 22, y: 0, width: 28, speed: 12 },
    { type: 'spikes', x: 48, y: -16, width: 8 },
    { type: 'conveyor', x: 72, y: -3, width: 24, speed: 12 },
    { type: 'spikes', x: 96, y: -16, width: 8 },
    { type: 'wind', x0: 90, x1: 102, y0: -16, y1: 10, force: -30, period: 4.3, on: 0.76, phase: 0.6 },
    { type: 'wind', x0: 42, x1: 54, y0: -12, y1: 14, force: -30, period: 5, on: 0.74, phase: 0.3 },
    { type: 'sign', x: 5, y: 0, text: 'hold ← to wait' },
    { type: 'gem', x: 16, y: 1 },
    { type: 'gem', x: 45.5, y: 3.8 },
    { type: 'gem', x: 70, y: -2 },
    { type: 'gem', x: 95.3, y: -0.2 },
    { type: 'gem', x: 130, y: -5.4 },
    { type: 'gem', x: -5, y: 0.6 },
  ],
};

// 15: belts + ice. A 20 m/s belt feeds an ice run (no brakes) to a kicker; the gap needs speed but a
// full-speed arc clips the icicle overhang. The only place to set your speed is on the belt, braking
// against it with ←. Two such gates, so one lucky jump isn't enough.
const level15: LevelDef = {
  name: 'Cold Storage',
  subtitle: 'Set your speed on the belt',
  theme: 'snow',
  start: [2, 1],
  star: [145, -3.4],
  bounds: { x0: -8, x1: 155 },
  killY: -18,
  terrain: [
    surf(-14, 0).to(8, 0).solid(-30, 'stone'),
    surf(8, -0.6).to(32, -0.6).solid(-30, 'stone'),
    // ice run to a kicker: no brakes here, so the speed you leave the belt with is the speed you jump at
    surf(32, 0).to(45, 0).solid(-30, 'ice'),
    surf(45, 0).easeIn(52, 2.4).solid(-30, 'stone'),
    // overhang above the gap: too fast arcs into it and drops; too slow falls short
    // icicle overhang: a full-speed arc clips it and drops into the pit
    block(54.5, 57, 4.4, 6),
    surf(61.1, -2).to(68, -2).solid(-30, 'stone'),
    // the same gate again, 60 m on and 2 m down: a lucky first jump isn't enough
    surf(68, -2.6).to(92, -2.6).solid(-30, 'stone'),
    surf(92, -2).to(105, -2).solid(-30, 'ice'),
    surf(105, -2).easeIn(112, 0.4).solid(-30, 'stone'),
    block(114.5, 117, 2.4, 4),
    surf(121.7, -4).to(160, -4).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'conveyor', x: 20, y: 0, width: 24, speed: 20 },
    { type: 'spikes', x: 56, y: -14, width: 8 },
    { type: 'conveyor', x: 80, y: -2, width: 24, speed: 20 },
    { type: 'spikes', x: 116, y: -16, width: 8 },
    { type: 'sign', x: 5, y: 0, text: '← brake on the belt' },
    { type: 'sign', x: 36, y: 0, text: 'ice: no brakes!' },
    { type: 'gem', x: 20, y: 1 },
    { type: 'gem', x: 55.8, y: 3.5 },
    { type: 'gem', x: 80, y: -1 },
    { type: 'gem', x: 116.4, y: 1.7 },
    { type: 'gem', x: 135, y: -3.4 },
    { type: 'gem', x: -5, y: 0.6 },
  ],
};

// 16: trampoline pumping. Each bounce returns 1.12× the fall speed, so bouncing in place builds height;
// the trick is to stop on the mat (rolling in fast just throws you into the spikes), pump, and steer
// over the wall from the top of a bounce. The second wall is one bounce taller.
const level16: LevelDef = {
  name: 'Spring Yard',
  subtitle: 'Bounce in place, then go',
  theme: 'day',
  start: [2, 1],
  star: [75, 13.6],
  bounds: { x0: -8, x1: 85 },
  killY: -14,
  terrain: [
    surf(-14, 0).to(5, 0).notch(9, 6).to(13.5, 0).solid(-30),
    surf(13.5, 6).to(28, 6).notch(32, 6).to(36.5, 6).solid(-30, 'stone'),
    // the second wall is a bounce taller
    surf(36.5, 13).to(90, 13).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'trampoline', x: 9, y: -0.6, width: 6 },
    { type: 'spikes', x: 13, y: 0, width: 1 },
    { type: 'trampoline', x: 32, y: 5.4, width: 6 },
    { type: 'spikes', x: 36, y: 6, width: 1 },
    { type: 'sign', x: 1, y: 0, text: 'bounce in place ↕' },
    { type: 'gem', x: 9.1, y: 5.8 },
    { type: 'gem', x: 13.4, y: 7 },
    { type: 'gem', x: 22, y: 7 },
    { type: 'gem', x: 34.9, y: 12.4 },
    { type: 'gem', x: 52, y: 14.1 },
    // pump one bounce more for this one
    { type: 'gem', x: 10.8, y: 8.8 },
    { type: 'gem', x: -5, y: 0.6 },
  ],
};

// 17: sticky mud. A mud pool drags a rolling ball to a crawl, and its far side is a wall you cannot
// crawl up, so the pool has to be flown over. Holding → from the start is too slow to clear it:
// rock up the hill behind you first for a run-up.
const level17: LevelDef = {
  name: 'Bog Run',
  subtitle: 'Fly the mud',
  theme: 'swamp',
  start: [9, 0.6],
  star: [100, 5.6],
  bounds: { x0: -24, x1: 106 },
  killY: -14,
  terrain: [
    surf(-30, 8).to(-22, 8).curve(-4, 0).to(14, 0).easeIn(19, 1.8).to(19.6, 0).to(27, 0).to(27.2, 1).to(44, 1).to(44.2, -2).notch(50.1, 4).to(56, -2).to(56.2, 5).to(110, 5).solid(-30),
  ],
  objects: [
    { type: 'sign', x: 6, y: 0, text: 'too slow? swing back ←' },
    { type: 'mud', x: 23.3, y: 0, width: 7.4 },
    { type: 'mud', x: 32.2, y: 1, width: 10 },
    { type: 'mud', x: 46.15, y: -2, width: 3.9 },
    { type: 'mud', x: 54.05, y: -2, width: 3.9 },
    { type: 'trampoline', x: 50.1, y: -2.6, width: 4 },
    { type: 'gem', x: -8, y: 2.2 },
    { type: 'gem', x: 22.5, y: 4 },
    { type: 'gem', x: 40.5, y: 2.1 },
    { type: 'gem', x: 50.6, y: 4.3 },
    { type: 'gem', x: 60, y: 6.2 },
    // off the line: the top of the back hill, and a slow crawl into the pit's far mud corner
    { type: 'gem', x: -17, y: 6.6 },
    { type: 'gem', x: 45, y: -1.1 },
  ],
};

// 18: throttle control. Peat islands over a spike bog, each with a short mud landing pad and a thorn
// plank hung 1.5 m over its run-up: a rolling ball passes under it, an over-thrown landing arcs into it.
// Holding → always over-throws, so each hop wants its own amount of run-up (the islands step up and down).
const level18: LevelDef = {
  name: 'Peat Hop',
  subtitle: 'Land short of the thorns',
  theme: 'swamp',
  start: [1, 0.6],
  star: [117, 1.1],
  bounds: { x0: -6, x1: 123 },
  killY: -14,
  terrain: [
    surf(-12, 0).to(12, 0).easeIn(14.5, 0.8).to(15, -3).solid(-30),
    surf(16.5, 0).to(30, 0).easeIn(32.5, 0.8).to(33, -3).solid(-30),
    block(19, 24, 1.5, 1.62, 'stone'),
    surf(35, 2).to(48.5, 2).easeIn(51, 2.8).to(51.5, -1).solid(-30),
    block(37.5, 42.5, 3.5, 3.62, 'stone'),
    surf(53.5, -1.5).to(67, -1.5).easeIn(69.5, -0.7).to(70, -4.5).solid(-30),
    block(56, 61, 0, 0.12, 'stone'),
    surf(72, 0.5).to(85.5, 0.5).easeIn(88, 1.3).to(88.5, -2.5).solid(-30),
    block(74.5, 79.5, 2, 2.12, 'stone'),
    surf(93, 0.5).to(123, 0.5).solid(-30),
  ],
  objects: [
    { type: 'mud', x: 17.75, y: 0, width: 2.5 },
    { type: 'spikes', x: 21.4, y: 1.62, width: 5.8 },
    { type: 'mud', x: 36.25, y: 2, width: 2.5 },
    { type: 'spikes', x: 39.9, y: 3.62, width: 5.8 },
    { type: 'mud', x: 54.75, y: -1.5, width: 2.5 },
    { type: 'spikes', x: 58.4, y: 0.12, width: 5.8 },
    { type: 'mud', x: 73.25, y: 0.5, width: 2.5 },
    { type: 'spikes', x: 76.9, y: 2.12, width: 5.8 },
    { type: 'sign', x: 3, y: 0, text: 'land short of the thorns' },
    { type: 'gem', x: 16.6, y: 2.6 },
    { type: 'gem', x: 35, y: 5.5 },
    { type: 'gem', x: 45, y: 3.1 },
    { type: 'gem', x: 62, y: -0.4 },
    { type: 'gem', x: 80.5, y: 1.6 },
    { type: 'gem', x: 90.7, y: 3.6 },
    // off the line: behind the start
    { type: 'gem', x: -4, y: 0.6 },
  ],
};

// 19: trampoline + wind. The spike pit is wider than any trampoline arc (launches cap at |vx| 12), but a
// tailwind band blows from 7 m up over the pit: pump in the still air over the mat until the bounces
// reach it, then drift off the top of a bounce and let the wind carry you across.
const level19: LevelDef = {
  name: 'Kite Yard',
  subtitle: 'Pump into the wind',
  theme: 'sky',
  start: [1, 0.6],
  star: [70, 0.6],
  bounds: { x0: -8, x1: 78 },
  killY: -14,
  terrain: [
    surf(-14, 0).to(5, 0).notch(9, 6).to(13, 0).to(13.2, -6).to(40, -6).to(40.2, 0).to(85, 0).solid(-30),
  ],
  objects: [
    { type: 'trampoline', x: 9, y: -0.6, width: 6 },
    { type: 'spikes', x: 26.6, y: -6, width: 26.8 },
    { type: 'wind', x0: 13, x1: 40, y0: 7, y1: 19, force: 20 },
    { type: 'sign', x: -2.5, y: 0, text: 'pump high, ride the wind →' },
    { type: 'gem', x: 8.5, y: 8.9 },
    { type: 'gem', x: 23.2, y: 10.3 },
    { type: 'gem', x: 35.7, y: 5.8 },
    { type: 'gem', x: 54.2, y: 4.2 },
    // off the line: behind the start, and up in the jet stream
    { type: 'gem', x: -5, y: 0.6 },
    { type: 'gem', x: 25, y: 11.4 },
  ],
};

// 20: breakable glass. A pane shatters only at 14.5 m/s, which a short run from the start can't reach:
// swing up the hill behind you first. Past it, a sharp ledge drops to a glass floor over spikes that
// breaks at 11 m/s: fly off the edge fast and you land through it, so brake and roll down the ramp.
const level20: LevelDef = {
  name: 'Glasshouse',
  subtitle: 'Smash in, tiptoe out',
  theme: 'day',
  start: [10, 0.6],
  star: [85, -3.4],
  bounds: { x0: -24, x1: 92 },
  killY: -16,
  terrain: [
    surf(-30, 8).to(-22, 8).curve(-4, 0).to(30, 0).to(36, -4).to(36.2, -12).to(48, -12).to(48.2, -4).to(95, -4).solid(-30),
  ],
  objects: [
    { type: 'glass', x: 17, y: 0, width: 0.7, height: 3.5, strength: 14.5 },
    { type: 'spikes', x: 42.1, y: -12, width: 11.6 },
    { type: 'glass', x: 42.1, y: -4.3, width: 12, height: 0.3, strength: 11 },
    { type: 'sign', x: 6, y: 0, text: 'too slow to smash? swing back ←' },
    { type: 'sign', x: 26, y: 0, text: 'glass floor: ease off!' },
    { type: 'gem', x: -8, y: 2.4 },
    { type: 'gem', x: 21.8, y: 1.1 },
    { type: 'gem', x: 33.5, y: 0.2 },
    { type: 'gem', x: 45.6, y: -2.9 },
    { type: 'gem', x: 66, y: -2.9 },
    // off the line: high on the hill behind the start
    { type: 'gem', x: -17, y: 6.6 },
  ],
};

// 21: trampoline + glass. A glass bridge 5.5 m up spans the spike pit beside the mat. A plain bounce
// can't reach it, a few pumps land on it softly, and a few too many come down hard enough (10 m/s)
// to smash through. The pump-in-place skill of Spring Yard, with a ceiling on how hard you go.
const level21: LevelDef = {
  name: 'Crystal Spring',
  subtitle: 'Pump just enough',
  theme: 'sky',
  start: [1, 0.6],
  star: [60, 6.1],
  bounds: { x0: -8, x1: 68 },
  killY: -14,
  terrain: [
    surf(-14, 0).to(5, 0).notch(9, 6).to(13, 0).to(13.2, -8).to(30, -8).to(30.2, 5.5).to(75, 5.5).solid(-30),
  ],
  objects: [
    { type: 'trampoline', x: 9, y: -0.6, width: 6 },
    { type: 'spikes', x: 21.6, y: -8, width: 16.8 },
    { type: 'glass', x: 22.1, y: 5.2, width: 16, height: 0.3, strength: 10 },
    { type: 'sign', x: 2.5, y: 0, text: 'pump just enough ↕' },
    { type: 'gem', x: 9.1, y: 4.6 },
    { type: 'gem', x: 8.3, y: 6.3 },
    { type: 'gem', x: 17.1, y: 7.4 },
    { type: 'gem', x: 40, y: 6.6 },
    // off the line: behind the start, and high over the mat's right side: pump hard (long, full rocks)
    { type: 'gem', x: -5, y: 0.6 },
    { type: 'gem', x: 10.4, y: 8.6 },
  ],
};

// 22: wind + glass. A thick pane blocks the valley floor, tougher than you can hit on your own. A
// gusting tailwind blows down the run: arrive with the gust at your back and you smash through;
// arrive in a lull and you bounce off. Even a gust isn't enough from a standing start: back up the
// hill behind you, then roll down into the next gust. Watch the windsock, wait, then go.
const level22: LevelDef = {
  name: 'Gust Breaker',
  subtitle: 'Let the wind hit for you',
  theme: 'sunset',
  start: [2, 0.6],
  star: [70, -2.4],
  bounds: { x0: -16, x1: 78 },
  killY: -16,
  terrain: [
    surf(-22, 6).curve(-6, 0).to(44, 0).to(44.2, -10).to(52, -10).to(52.2, -3).to(80, -3).solid(-30),
  ],
  objects: [
    { type: 'wind', x0: 8, x1: 40, y0: -1, y1: 7, force: 14, period: 6, on: 0.3, phase: 0.3 },
    { type: 'glass', x: 38, y: 0, width: 0.8, height: 3.5, strength: 24 },
    { type: 'spikes', x: 48.1, y: -10, width: 7.6 },
    { type: 'sign', x: -0.5, y: 0, text: 'wait for the tailwind →' },
    { type: 'gem', x: 20, y: 0.6 },
    { type: 'gem', x: 33, y: 0.6 },
    { type: 'gem', x: 47, y: 0.2 },
    { type: 'gem', x: 60, y: -2.4 },
    // off the line: up the hill behind the start
    { type: 'gem', x: -15, y: 5.2 },
  ],
};

// 23: mushroom + gusting wind. The mushroom only throws you straight up (|vx| ≤ 7), nowhere near far
// enough to clear the thorn field. A gusting tailwind blows above it: bounce in a lull and you drop
// onto the thorns; bounce as a gust starts and it carries you across. Watch the windsock, then go.
const level23: LevelDef = {
  name: 'Spore Drift',
  subtitle: 'Bounce into the gust',
  theme: 'forest',
  start: [2, 0.6],
  star: [63, 0.6],
  bounds: { x0: -14, x1: 71 },
  killY: -14,
  terrain: [
    surf(-20, 4).curve(-6, 0).to(79, 0).solid(-30),
  ],
  objects: [
    { type: 'mushroom', x: 11, y: 0, power: 20 },
    { type: 'spikes', x: 25.5, y: 0, width: 23 },
    { type: 'wind', x0: 12, x1: 37, y0: 3, y1: 13, force: 19, period: 6, on: 0.23, phase: 0.85 },
    { type: 'sign', x: 2.5, y: 0, text: 'bounce into the gust ↑→' },
    { type: 'gem', x: 11, y: 5 },
    { type: 'gem', x: 25.5, y: 7.5 },
    { type: 'gem', x: 46.5, y: 3 },
    // off the line: up the slope behind the start, and high in the gust
    { type: 'gem', x: -12, y: 2.4 },
    { type: 'gem', x: 21, y: 9 },
  ],
};

// 24: pendulum + jump. A kicker throws you over a thorn pit and a heavy bell swings right through the
// flight. Leave the lip as it swings away and you sail under it; leave as it swings back and it
// swats you into the thorns. Hold back, watch the swing, then go.
const level24: LevelDef = {
  name: 'Bell Gap',
  subtitle: 'Jump behind the swing',
  theme: 'night',
  start: [2, 0.6],
  star: [89, 0.6],
  bounds: { x0: -12, x1: 97 },
  killY: -16,
  terrain: [
    surf(-18, 4).curve(-6, 0).to(28, 0).easeIn(32, 2).to(32.2, -10).to(41, -10).to(41.2, 0).to(60, 0).easeIn(64, 2).to(64.2, -10).to(73, -10).to(73.2, 0).to(111, 0).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'spikes', x: 36.6, y: -10, width: 8.4 },
    { type: 'pendulum', x: 37, y: 12, length: 9, radius: 2, angle: 1.4, look: 'bell' },
    { type: 'spikes', x: 68.6, y: -10, width: 8.4 },
    { type: 'pendulum', x: 69, y: 11, length: 7.5, radius: 2, angle: -1.3, look: 'bell' },
    { type: 'sign', x: 5, y: 0, text: 'watch the bell…' },
    { type: 'gem', x: 20, y: 0.6 },
    { type: 'gem', x: 37, y: 4.5 },
    { type: 'gem', x: 47, y: 0.6 },
    // off the line: up the slope behind the start, and over the bell's pivot
    { type: 'gem', x: -10, y: 2.8 },
    { type: 'gem', x: 81, y: 0.6 },
  ],
};

// 25: seesaw chain over a thorn pit. Each plank rests with its far end up: rush it and it's a ramp that
// flings you over the next pillar into the thorns; roll on gently and it tips under you and sets you down.
const level25: LevelDef = {
  name: 'Teeter Steps',
  subtitle: 'Ease on, let it tip',
  theme: 'forest',
  start: [2, 0.6],
  star: [72.2, -0.43],
  bounds: { x0: -14, x1: 80.2 },
  killY: -16,
  terrain: [
    surf(-16, 6).curve(4, 0).to(16, 0).to(19.6, -1.03).to(19.8, -10).to(23.72, -10).to(23.82, -0.30).to(24.42, -0.30).to(24.52, -10).to(28.24, -10).to(28.34, -1.03).to(30.74, -1.03).to(30.84, -10).to(34.46, -10).to(34.56, -0.30).to(35.16, -0.30).to(35.26, -10).to(38.99, -10).to(39.09, -1.03).to(41.49, -1.03).to(41.59, -10).to(45.21, -10).to(45.31, -0.30).to(45.91, -0.30).to(46.01, -10).to(49.73, -10).to(49.83, -1.03).to(52.23, -1.03).to(82.23, -1.03).solid(-30, 'stone'),
    beam(28.04, 31.34, 0.3, 0.9),
    beam(38.79, 42.09, 0.3, 0.9),
    beam(49.53, 52.83, 0.3, 0.9),
  ],
  objects: [
    { type: 'spikes', x: 36.01, y: -10, width: 32.03 },
    { type: 'seesaw', x: 24.12, y: 0.3, length: 8, limit: 0.3 }, { type: 'seesaw', x: 34.86, y: 0.3, length: 8, limit: 0.3 }, { type: 'seesaw', x: 45.61, y: 0.3, length: 8, limit: 0.3 },
    { type: 'spikes', x: 29.69, y: 0.9, width: 3.30 },
    { type: 'spikes', x: 40.44, y: 0.9, width: 3.30 },
    { type: 'spikes', x: 51.18, y: 0.9, width: 3.30 },
    { type: 'sign', x: 8, y: 0, text: 'easy does it…' },
    { type: 'gem', x: 12, y: 0.6 },
    { type: 'gem', x: 29.49, y: -0.43 },
    { type: 'gem', x: 50.98, y: -0.43 },
    { type: 'gem', x: 40.24, y: -0.43 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -12, y: 6 },
  ],
};

// 26: freight lift in a thorn pit. Arrive fast and you roll straight across the lift and off its far
// edge; brake to a stop on it, ride it up, and roll off onto the hanging ledge, then drop to the star.
const level26: LevelDef = {
  name: 'Freight Lift',
  subtitle: 'Stop on the lift',
  theme: 'factory',
  start: [2, 0.6],
  star: [62, 0.6],
  bounds: { x0: -14, x1: 70 },
  killY: -16,
  terrain: [
    surf(-16, 5).curve(2, 0).to(20, 0).to(20.2, -10).to(38, -10).to(38.2, 0).to(78, 0).solid(-30, 'stone'),
    beam(23.3, 38, 9.2, 10),
  ],
  objects: [
    { type: 'spikes', x: 29.1, y: -10, width: 17.4 },
    { type: 'mover', from: [21.7, -0.25], to: [21.7, 9.75], width: 2.4, period: 6, phase: 0, dwell: 0.3 },
    { type: 'sign', x: 12, y: 0, text: 'stop on the lift' },
    { type: 'gem', x: 10, y: 0.6 },
    { type: 'gem', x: 21.7, y: 5 },
    { type: 'gem', x: 30.45, y: 10.6 },
    { type: 'gem', x: 44, y: 0.6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -12, y: 5.2 },
  ],
};

// 27: rope bridge + kicker under a thorn beam. The hill hands you too much speed: race across the bridge
// and the kicker flings you up into the hanging thorns; brake on the bridge to a speed that clears the
// gap but stays under the beam.
const level27: LevelDef = {
  name: 'Rope Run',
  subtitle: 'Brake on the bridge',
  theme: 'forest',
  start: [-10, 7.6],
  star: [98, -5],
  bounds: { x0: -16, x1: 106 },
  killY: -16,
  terrain: [
    surf(-14, 8).to(-6, 6).curve(16, 0).to(24, 0).to(24.2, -12).to(35.8, -12).to(36, 0).curve(48, -5).easeIn(53, -3.4).to(53.2, -12).to(58, -12).to(58.2, -5).easeOut(64, -5.6).to(73, -5.6).easeIn(78, -4).to(78.2, -12).to(82, -12).to(82.2, -5.6).to(122, -5.6).solid(-30, 'grass'),
    beam(55, 60, -1.38, -0.78),
    beam(80, 85, -2.28, -1.68),
  ],
  objects: [
    { type: 'bridge', x0: 24, x1: 36, y: 0, planks: 12 },
    { type: 'spikes', x: 30, y: -12, width: 11.2 },
    { type: 'spikes', x: 55.5, y: -12, width: 4.4 },
    { type: 'spikes', x: 57.5, y: -1.38, width: 5, down: true },
    { type: 'spikes', x: 80, y: -12, width: 3.4 },
    { type: 'spikes', x: 82.5, y: -2.28, width: 5, down: true },
    { type: 'sign', x: 18, y: 0, text: 'push across, then brake' },
    { type: 'gem', x: 30, y: 0.2 },
    { type: 'gem', x: 55.5, y: -3.2 },
    { type: 'gem', x: 68, y: -5 },
    { type: 'gem', x: 88, y: -5 },
    // off the line: up the hill behind the start (roll left)
    { type: 'gem', x: -13, y: 8.6 },
    { type: 'gem', x: 6, y: 3.2 },
  ],
};

// 28: low-gravity bubble. The thorn pit is far too wide to jump, but inside the violet bubble gravity
// is a third, so a kicker floats you across. Thorns hang from the bubble's ceiling: launch at full speed
// and the floaty arc rises into them. Brake for an arc that crosses but stays low.
const level28: LevelDef = {
  name: 'Float Gap',
  subtitle: 'Float low, not high',
  theme: 'night',
  start: [2, 0.6],
  star: [95.5, 0],
  bounds: { x0: -12, x1: 103.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.5).to(24.2, -12).to(45.5, -12).to(45.7, 0).easeOut(51.5, -0.6).to(58.5, -0.6).easeIn(63.5, 0.9).to(63.7, -12).to(79.5, -12).to(79.7, -0.6).to(119.5, -0.6).solid(-30, 'stone'),
    beam(28, 38, 5.77, 6.37),
    beam(66.5, 75.5, 4.67, 5.27),
  ],
  objects: [
    { type: 'lowgrav', x0: 23, x1: 44.5, y0: -11, y1: 6.9, scale: 0.3 },
    { type: 'spikes', x: 34.75, y: -12, width: 20.9 },
    { type: 'lowgrav', x0: 62.5, x1: 78.5, y0: -11, y1: 5.8, scale: 0.3 },
    { type: 'spikes', x: 71.5, y: -12, width: 15.4 },
    { type: 'spikes', x: 71, y: 4.67, width: 9, down: true },
    { type: 'spikes', x: 33, y: 5.77, width: 10, down: true },
    { type: 'sign', x: 10, y: 0, text: 'float low…' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 34.75, y: 4.2 },
    { type: 'gem', x: 53.5, y: 0 },
    { type: 'gem', x: 85.5, y: 0 },
    // off the line: low on the first descent (a shorter float), and up the slope behind the start
    { type: 'gem', x: 40.1, y: 3 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 29: low gravity + gusting headwind. One long bubble jump over thorns: the ceiling thorns punish a
// full-speed launch, and inside the bubble a gust shoves a floating ball back like a leaf. Brake for a
// low arc and launch as the gust dies.
const level29: LevelDef = {
  name: 'Moon Drift',
  subtitle: 'Float low, between gusts',
  theme: 'sunset',
  start: [2, 0.6],
  star: [68, 0],
  bounds: { x0: -12, x1: 76 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.5).to(24.2, -12).to(46, -12).to(46.2, 0).easeOut(52, -0.6).to(86, -0.6).solid(-30, 'stone'),
    beam(28, 39, 5.77, 6.37),
  ],
  objects: [
    { type: 'lowgrav', x0: 23, x1: 45, y0: -11, y1: 6.9, scale: 0.3 },
    { type: 'wind', x0: 26, x1: 44, y0: -11, y1: 5.3, force: -22, period: 5, on: 0.45, phase: 0.2 },
    { type: 'spikes', x: 35, y: -12, width: 21.4 },
    { type: 'spikes', x: 33.5, y: 5.77, width: 11, down: true },
    { type: 'sign', x: 10, y: 0, text: 'low, and between gusts' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 33.9, y: 4.1 },
    { type: 'gem', x: 54, y: 0 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 30: glass + low gravity. A bubble floats you across a thorn pit to a glass pane standing on the far
// ledge. Too slow and you bounce off the pane into the thorns; too fast and the floaty arc rises into
// the thorns hanging from the bubble's ceiling. Find the speed that smashes the pane but stays low.
const level30: LevelDef = {
  name: 'Glass Lantern',
  subtitle: 'Hard enough, low enough',
  theme: 'night',
  start: [2, 0.6],
  star: [92, 0.6],
  bounds: { x0: -12, x1: 100 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.5).to(24.2, -12).to(42, -12).to(42.2, 0).to(55, 0).easeIn(60, 1.5).to(60.2, -12).to(76, -12).to(76.2, 0).to(116, 0).solid(-30, 'stone'),
    beam(28, 37, 5.67, 6.27),
    beam(63, 71, 5.07, 5.67),
  ],
  objects: [
    { type: 'lowgrav', x0: 23, x1: 41.5, y0: -11, y1: 6.8, scale: 0.3 },
    { type: 'spikes', x: 33, y: -12, width: 17.4 },
    { type: 'spikes', x: 32.5, y: 5.67, width: 9, down: true },
    { type: 'glass', x: 42.6, y: 0, width: 0.4, height: 8, strength: 10 },
    { type: 'lowgrav', x0: 59, x1: 75.5, y0: -11, y1: 6.2, scale: 0.3 },
    { type: 'spikes', x: 68, y: -12, width: 15.4 },
    { type: 'spikes', x: 67, y: 5.07, width: 8, down: true },
    { type: 'glass', x: 76.6, y: 0, width: 0.4, height: 8, strength: 9.5 },
    { type: 'sign', x: 10, y: 0, text: 'smash it, but stay low' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 32.1, y: 4 },
    { type: 'gem', x: 48, y: 0.6 },
    { type: 'gem', x: 82, y: 0.6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 31: rope bridge + loop + kicker under a thorn beam. The bridge eats your speed and the loop needs it
// back: run down the hill flat out and through the loop, then brake before the kicker so the jump stays
// under the hanging thorns.
const level31: LevelDef = {
  name: 'Loop Ferry',
  subtitle: 'All in, then ease off',
  theme: 'swamp',
  start: [2, 0.6],
  star: [104, -6],
  bounds: { x0: -12, x1: 112 },
  killY: -20,
  terrain: [
    surf(-14, 4).curve(0, 0).to(10, 0).to(10.2, -12).to(21.8, -12).to(22, 0).curve(36, -6).to(55, -6).easeIn(60, -4.6).to(60.2, -16).to(66, -16).to(66.2, -6).to(75, -6).easeIn(80, -4.6).to(80.2, -16).to(88, -16).to(88.2, -6).to(128, -6).solid(-30, 'grass'),
    beam(60.5, 65.5, -2.2, -1.6),
    beam(81, 87, -1.6, -1),
  ],
  objects: [
    { type: 'bridge', x0: 10, x1: 22, y: 0, planks: 12 },
    { type: 'spikes', x: 16, y: -12, width: 11.2 },
    { type: 'loop', x: 44, y: -6, r: 3.5 },
    { type: 'spikes', x: 63, y: -16, width: 5.4 },
    { type: 'spikes', x: 63, y: -2.2, width: 5, down: true },
    { type: 'spikes', x: 84, y: -16, width: 7.4 },
    { type: 'spikes', x: 84, y: -1.6, width: 6, down: true },
    { type: 'sign', x: 26, y: -0.5, text: 'all in for the loop…' },
    { type: 'sign', x: 54, y: -6, text: '…then ease off' },
    { type: 'gem', x: 16, y: -0.9 },
    { type: 'gem', x: 44, y: 0.4 },
    { type: 'gem', x: 72, y: -6 },
    { type: 'gem', x: 94, y: -6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 32: mushroom distance jumps. A mushroom's launch height is fixed, but it keeps your run speed
// (2.5 to 7 m/s) sideways, so how hard you arrive sets how far you fly. Short drops into the thorn pit;
// long lands on the thorn-topped beam past the pad. Two mushrooms, two different run-up speeds.
const level32: LevelDef = {
  name: 'Toadstool Toss',
  subtitle: 'Arrive just so',
  theme: 'forest',
  start: [2, 0.6],
  star: [85.5, 0.6],
  bounds: { x0: -12, x1: 93.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(23.1, 0).to(24.9, 0).to(25.1, -10).to(28.5, -10).to(28.7, 0).to(59.1, 0).to(60.9, 0).to(61.1, -10).to(63.5, -10).to(63.7, 0).to(120, 0).solid(-30, 'grass'),
    beam(31, 34.5, 1.7, 2.2),
    beam(65.5, 69, 1.7, 2.2),
  ],
  objects: [
    { type: 'mushroom', x: 24, y: 0, power: 16 },
    { type: 'spikes', x: 26.8, y: -10, width: 3.2 },
    { type: 'spikes', x: 32.75, y: 2.2, width: 3.5 },
    { type: 'mushroom', x: 60, y: 0, power: 13 },
    { type: 'spikes', x: 62.3, y: -10, width: 2.2 },
    { type: 'spikes', x: 67.25, y: 2.2, width: 3.5 },
    { type: 'sign', x: 14, y: 0, text: 'not too hard…' },
    { type: 'gem', x: 12, y: 0.6 },
    { type: 'gem', x: 29.75, y: 0.6 },
    { type: 'gem', x: 26.75, y: 4.43077 },
    { type: 'gem', x: 64.5, y: 0.6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 33: conveyor + mushrooms. A mushroom's launch height is fixed, but it keeps your run speed
// (2.5 to 7 m/s) sideways, so how hard you arrive sets how far you fly. Short drops into the thorn pit;
// long lands on the thorn-topped beam past the pad. Two mushrooms, two different run-up speeds.
const level33: LevelDef = {
  name: 'Belt Toss',
  subtitle: 'Hold back on the belt',
  theme: 'factory',
  start: [2, 0.6],
  star: [85.5, 0.6],
  bounds: { x0: -12, x1: 93.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(23.1, 0).to(24.9, 0).to(25.1, -10).to(28.5, -10).to(28.7, 0).to(59.1, 0).to(60.9, 0).to(61.1, -10).to(63.5, -10).to(63.7, 0).to(120, 0).solid(-30, 'stone'),
    beam(31, 34.5, 1.7, 2.2),
    beam(65.5, 69, 1.7, 2.2),
  ],
  objects: [
    { type: 'conveyor', x: 17.6, y: 0, width: 10, speed: -8 },
    { type: 'mushroom', x: 24, y: 0, power: 16 },
    { type: 'spikes', x: 26.8, y: -10, width: 3.2 },
    { type: 'spikes', x: 32.75, y: 2.2, width: 3.5 },
    { type: 'conveyor', x: 53.6, y: 0, width: 10, speed: 10 },
    { type: 'mushroom', x: 60, y: 0, power: 13 },
    { type: 'spikes', x: 62.3, y: -10, width: 2.2 },
    { type: 'spikes', x: 67.25, y: 2.2, width: 3.5 },
    { type: 'sign', x: 6, y: 0, text: 'belt against you: push' },
    { type: 'gem', x: 12, y: 0.6 },
    { type: 'gem', x: 29.75, y: 0.6 },
    { type: 'gem', x: 26.75, y: 4.43077 },
    { type: 'gem', x: 64.5, y: 0.6 },
    { type: 'sign', x: 46, y: 0, text: 'belt runs fast: hold back' },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 34: rocking for exactly enough. You start at the bottom of a valley whose right wall is too tall to
// climb from a standstill: rock back and forth to build energy. But leave with too much and the lip
// flings you up into the hanging thorns over the gap. Rock up to just enough, then go.
const level34: LevelDef = {
  name: 'Swing Valley',
  subtitle: 'Rock, but not too much',
  theme: 'day',
  start: [14, 0.6],
  star: [54, 8.6],
  bounds: { x0: -6, x1: 62 },
  killY: -16,
  terrain: [
    surf(-8, 12).to(0, 12).curve(12, 0).to(16, 0).curve(26, 8).easeIn(28, 9).to(28.2, -10).to(34, -10).to(34.2, 8).to(74, 8).solid(-30, 'grass'),
    beam(28.5, 33.5, 11.4, 12),
  ],
  objects: [
    { type: 'spikes', x: 31, y: -10, width: 5.4 },
    { type: 'spikes', x: 31, y: 11.4, width: 5, down: true },
    { type: 'sign', x: 10, y: 1.1, text: '← rock →' },
    { type: 'gem', x: 21, y: 4.75 },
    { type: 'gem', x: 3, y: 10.85 },
    { type: 'gem', x: 40, y: 8.6 },
    // off the line: high on the back wall, for a big rock
    { type: 'gem', x: -4, y: 12.6 },
  ],
};

// 35: brake, then floor it. A kicker under a thorn beam wants you slow; right after it, a mud strip
// bleeds your speed just before a glass pane that wants you fast. The runway between is short: ease
// off for the jump, then push the moment you land.
const level35: LevelDef = {
  name: 'Mire Pane',
  subtitle: 'Brake, then floor it',
  theme: 'sunset',
  start: [2, 0.6],
  star: [61.1, 0.6],
  bounds: { x0: -12, x1: 69.1 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.4).to(24.2, -12).to(29.5, -12).to(29.7, 0).to(87.1, 0).solid(-30, 'grass'),
    beam(24.5, 29.5, 3.4, 4),
  ],
  objects: [
    { type: 'spikes', x: 26.75, y: -12, width: 4.9 },
    { type: 'spikes', x: 27, y: 3.4, width: 5, down: true },
    { type: 'mud', x: 45, y: 0, width: 3 },
    { type: 'glass', x: 47.1, y: 0, width: 0.7, height: 3.5, strength: 6.8 },
    { type: 'sign', x: 14, y: 0, text: 'ease off…' },
    { type: 'sign', x: 32.5, y: 0, text: '…then push!' },
    { type: 'gem', x: 12, y: 0.6 },
    { type: 'gem', x: 36.5, y: 0.6 },
    { type: 'gem', x: 53.1, y: 0.6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 36: a long ferry over thorns, then a thorn-capped kicker. Board the platform and brake: it carries you
// 16 m across the pit (roll on and you drop off its far end). Step off at the far side and build just
// enough speed from a standstill to clear the kicker's gap without rising into the hanging thorns.
const level36: LevelDef = {
  name: 'Long Ferry',
  subtitle: 'Ride still, then go',
  theme: 'snow',
  start: [2, 0.6],
  star: [71.7, 0.6],
  bounds: { x0: -12, x1: 79.7 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(20, 0).to(20.2, -10).to(40.2, -10).to(40.4, 0).to(45.2, 0).easeIn(50.2, 1.4).to(50.4, -12).to(55.7, -12).to(55.9, 0).to(95.7, 0).solid(-30, 'stone'),
    beam(50.7, 55.7, 3.6, 4.2),
  ],
  objects: [
    { type: 'mover', from: [22.2, -0.25], to: [38.2, -0.25], width: 4, period: 8, phase: 0, dwell: 0.8 },
    { type: 'spikes', x: 30.2, y: -10, width: 19.6 },
    { type: 'spikes', x: 52.95, y: -12, width: 4.9 },
    { type: 'spikes', x: 53.2, y: 3.6, width: 5, down: true },
    { type: 'sign', x: 14, y: 0, text: 'ride it still' },
    { type: 'gem', x: 10, y: 0.6 },
    { type: 'gem', x: 30.1, y: 1.4 },
    { type: 'gem', x: 61.7, y: 0.6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 37: a trampoline inside a low-gravity bubble. Each bounce returns a little more than it took, and in
// thin air the heights balloon: pump until the bounces clear the 8 m wall, then drift right onto it,
// before they grow into the thorns hanging from the bubble's ceiling. Hold → and you hit the wall.
const level37: LevelDef = {
  name: 'Bubble Bounce',
  subtitle: 'High enough, not too high',
  theme: 'sky',
  start: [2, 0.6],
  star: [43, 8.6],
  bounds: { x0: -12, x1: 53 },
  killY: -10,
  terrain: [
    surf(-14, 4).curve(0, 0).to(11.8, 0).notch(14, 4.2).to(19, 0).to(19.2, 8).to(49, 8).solid(-8, 'stone'),
    beam(11, 19.2, 11.5, 12.1),
  ],
  objects: [
    { type: 'trampoline', x: 14, y: -0.6, width: 4, power: 10 },
    { type: 'lowgrav', x0: 11, x1: 19.2, y0: -0.6, y1: 11.5, scale: 0.5 },
    { type: 'spikes', x: 15.1, y: 11.5, width: 8.2, down: true },
    { type: 'sign', x: 7, y: 0, text: 'pump, then hop' },
    { type: 'gem', x: 9, y: 0.6 },
    { type: 'gem', x: 14, y: 7 },
    { type: 'gem', x: 25, y: 8.6 },
    // off the line: up the slope behind the start
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 38: a swinging log over a kicker's gap, then a belt running back from a ramp. Hold → and the log swats you
// into the thorn pit: wait at the top and go as it swings away. Past it, a belt runs against you toward a steep
// ramp: land with speed and keep pushing, or it carries you back.
const level38: LevelDef = {
  name: 'Log Swing',
  subtitle: 'Go when it swings away',
  theme: 'forest',
  start: [2, 0.6],
  star: [63, 5.2],
  bounds: { x0: -12, x1: 71 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(31, -12).to(31.2, 0).to(41, 0).to(45, 4.6).to(75, 4.6).solid(-30, 'stone'),
  ],
  objects: [
    { type: 'pendulum', x: 27.5, y: 10.2, length: 8, radius: 1.2, angle: -0.6 },
    { type: 'spikes', x: 27.6, y: -12, width: 6.4 },
    { type: 'conveyor', x: 36.25, y: 0, width: 8.5, speed: -10 },
    { type: 'sign', x: 12, y: 0, text: 'wait for it' },
    { type: 'gem', x: 9, y: 0.6 },
    { type: 'gem', x: 27.5, y: 2.0 },
    { type: 'gem', x: 57, y: 5.2 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 39: a boost pad, a capped kicker and a glass pane, pulling against each other. The pad flings you far
// faster than the kicker allows (its thorn beam catches you), so brake on the run-in, but the pane
// 8 m past the landing needs real speed to break: brake just enough, then push hard off the landing.
const level39: LevelDef = {
  name: 'Brake and Break',
  subtitle: 'Slow for the jump, fast for the glass',
  theme: 'factory',
  start: [2, 0.6],
  star: [60, 0.6],
  bounds: { x0: -12, x1: 68 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(25, 0).easeIn(30, 1.2).to(30.2, -12).to(36, -12).to(36.2, 0).to(74, 0).solid(-30, 'stone'),
    beam(30.5, 35.5, 3.4, 4),
  ],
  objects: [
    { type: 'boost', x: 10, y: 0, power: 24 },
    { type: 'spikes', x: 33, y: -12, width: 5.4 },
    { type: 'spikes', x: 33, y: 3.4, width: 5, down: true },
    { type: 'glass', x: 44, y: 0, width: 0.7, height: 3.5, strength: 13.8 },
    { type: 'sign', x: 6, y: 0, text: 'brake, then smash' },
    { type: 'gem', x: 18, y: 0.6 },
    { type: 'gem', x: 33, y: 2.6 },
    { type: 'gem', x: 50, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 40: a capped kicker over a pit too wide to clear at the speed the cap allows, unless a tailwind gust is
// blowing across it. The gust comes and goes: leave the lip below full speed (or the hanging thorns get
// you) and just as the gust rises, and it carries you over.
const level40: LevelDef = {
  name: 'Gust Leap',
  subtitle: 'Jump with the wind',
  theme: 'sky',
  start: [2, 0.6],
  star: [51.5, 0.6],
  bounds: { x0: -12, x1: 59.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(21, 0).easeIn(26, 1.2).to(26.2, -12).to(35.5, -12).to(35.7, 0).to(65.5, 0).solid(-30, 'stone'),
    beam(26.5, 31.5, 3.25, 3.85),
  ],
  objects: [
    { type: 'wind', x0: 26.3, x1: 35.5, y0: -12, y1: 9, force: 18, period: 6, on: 0.25, phase: 0 },
    { type: 'spikes', x: 30.75, y: -12, width: 8.9 },
    { type: 'spikes', x: 29, y: 3.25, width: 5, down: true },
    { type: 'sign', x: 14, y: 0, text: 'jump with the wind' },
    { type: 'gem', x: 9, y: 0.6 },
    { type: 'gem', x: 32.75, y: 2.2 },
    { type: 'gem', x: 47.5, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 41: a mushroom distance jump in gusting wind. The launch height is fixed and your run speed (2.5 to
// 7 m/s) sets how far you fly: full speed overshoots onto the thorn-topped beam past the pad, and a
// headwind gust over the jump cuts you short into the pit. Arrive at a middling speed, in a lull. The
// second mushroom is calm but weaker: a slower run-up again.
const level41: LevelDef = {
  name: 'Gale Toss',
  subtitle: 'Toss it in a lull',
  theme: 'swamp',
  start: [2, 0.6],
  star: [83.5, 0.6],
  bounds: { x0: -12, x1: 91.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(23.1, 0).to(24.9, 0).to(25.1, -10).to(28.5, -10).to(28.7, 0).to(59.4, 0).to(59.6, -10).to(62, -10).to(62.2, 0).to(107.5, 0).solid(-30, 'grass'),
    beam(31, 34.5, 1.7, 2.2),
    beam(64, 67.5, 1.7, 2.2),
  ],
  objects: [
    { type: 'mushroom', x: 24, y: 0, power: 16 },
    { type: 'wind', x0: 24.5, x1: 34.5, y0: -10, y1: 14, force: -12, period: 5, on: 0.4, phase: 0.5 },
    { type: 'spikes', x: 26.8, y: -10, width: 3.2 },
    { type: 'spikes', x: 32.75, y: 2.2, width: 3.5 },
    { type: 'mushroom', x: 58.5, y: 0, power: 13 },
    { type: 'spikes', x: 60.8, y: -10, width: 2.2 },
    { type: 'spikes', x: 65.75, y: 2.2, width: 3.5 },
    { type: 'sign', x: 14, y: 0, text: 'wait for a lull' },
    { type: 'gem', x: 12, y: 0.6 },
    { type: 'gem', x: 29.75, y: 0.6 },
    { type: 'gem', x: 63, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 42: a glass ceiling over a trampoline, beside a 8 m wall. Under the pane the bounces can't get
// high enough to clear the wall, and soft hits just knock you back down: pump until a bounce strikes the
// glass hard enough to shatter it, then sail up and drift right onto the wall.
const level42: LevelDef = {
  name: 'Glass Ceiling',
  subtitle: 'Bounce through it',
  theme: 'desert',
  start: [2, 0.6],
  star: [42.5, 8.6],
  bounds: { x0: -12, x1: 52.5 },
  killY: -10,
  terrain: [
    surf(-14, 4).curve(0, 0).to(11.8, 0).notch(14, 4.2).to(18.5, 0).to(18.7, 8).to(48.5, 8).solid(-8, 'stone'),
  ],
  objects: [
    { type: 'trampoline', x: 14, y: -0.6, width: 4, power: 14 },
    { type: 'glass', x: 14.75, y: 7, width: 7.5, height: 0.4, strength: 10 },
    { type: 'sign', x: 7, y: 0, text: 'bounce through it' },
    { type: 'gem', x: 9, y: 0.6 },
    { type: 'gem', x: 14, y: 5.5 },
    { type: 'gem', x: 24.5, y: 8.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 43: a loop, a glass pane and a capped kicker. The loop eats speed and the pane just past its exit
// needs plenty: hit the loop flat out. Then the kicker's thorn beam wants you slower: smash through, then
// ease off before the lip.
const level43: LevelDef = {
  name: 'Loop and Pane',
  subtitle: 'Flat out, then ease off',
  theme: 'night',
  start: [2, 4.6],
  star: [70, -3.4],
  bounds: { x0: -12, x1: 78 },
  killY: -20,
  terrain: [
    surf(-14, 6).curve(0, 4).curve(18, -4).to(45, -4).easeIn(50, -2.8).to(50.2, -16).to(56, -16).to(56.2, -4).to(86, -4).solid(-30, 'stone'),
    beam(50.5, 55.5, -0.85, -0.25),
  ],
  objects: [
    { type: 'loop', x: 34, y: -4, r: 3.5 },
    { type: 'glass', x: 40, y: -4, width: 0.7, height: 3.5, strength: 17.8 },
    { type: 'spikes', x: 53, y: -16, width: 5.4 },
    { type: 'spikes', x: 53, y: -0.85, width: 5, down: true },
    { type: 'sign', x: 10, y: 1.8, text: 'flat out…' },
    { type: 'gem', x: 8.7, y: 0.9 },
    { type: 'gem', x: 34, y: 1.8 },
    { type: 'gem', x: 62, y: -3.4 },
    { type: 'gem', x: -10, y: 6.6 },
  ],
};

// 44: two capped kickers with sand between. The first thorn beam wants a modest jump; the sand pool
// after it bleeds speed, and the second, higher beam over a wider gap wants more. Ease off for the
// first, then land running and push hard through the sand.
const level44: LevelDef = {
  name: 'Sand Trap',
  subtitle: 'Easy jump, hard sand',
  theme: 'desert',
  start: [2, 0.6],
  star: [65, 0.6],
  bounds: { x0: -12, x1: 73 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(30, -12).to(30.2, 0).to(42, 0).easeIn(47, 1.2).to(47.2, -12).to(53, -12).to(53.2, 0).to(85, 0).solid(-30, 'stone'),
    beam(24.5, 29.5, 3.2, 3.8),
    beam(47.5, 52.5, 3.6, 4.2),
  ],
  objects: [
    { type: 'spikes', x: 27, y: -12, width: 5.4 },
    { type: 'spikes', x: 27, y: 3.2, width: 5, down: true },
    { type: 'mud', x: 36.5, y: 0, width: 5 },
    { type: 'spikes', x: 50, y: -12, width: 5.4 },
    { type: 'spikes', x: 50, y: 3.6, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'ease off…' },
    { type: 'sign', x: 33.2, y: 0, text: '…push through' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 36.5, y: 0.6 },
    { type: 'gem', x: 58, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 45: two capped kickers with ice between. You can't push or brake on the ice, and the icy dip adds the
// same speed whatever you bring: so the speed you jump the first gap with must stay under its thorn beam
// and still, after the dip, carry you over the wider second gap.
const level45: LevelDef = {
  name: 'Ice Relay',
  subtitle: 'One speed for two jumps',
  theme: 'snow',
  start: [2, 0.6],
  star: [67.5, -2.4],
  bounds: { x0: -12, x1: 75.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).solid(-30, 'grass'),
    surf(30, -12).to(30.2, 0).to(36, 0).curve(44, -3).to(43, -3).easeIn(48, -1.8).to(48.2, -12).solid(-30, 'ice'),
    surf(55.5, -12).to(55.7, -3).to(87.5, -3).solid(-30, 'stone'),
    beam(24.5, 29.5, 3.2, 3.8),
    beam(48.5, 53.5, 0.8, 1.4),
  ],
  objects: [
    { type: 'spikes', x: 27, y: -12, width: 5.4 },
    { type: 'spikes', x: 27, y: 3.2, width: 5, down: true },
    { type: 'spikes', x: 51.75, y: -12, width: 6.9 },
    { type: 'spikes', x: 51, y: 0.8, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'one speed, two jumps' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 40, y: -0.9 },
    { type: 'gem', x: 60.5, y: -2.4 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 46: a capped kicker onto a ferry. The thorn beam over the kicker keeps the jump short, and the only
// thing to land on is a platform shuttling across the pit: leave the lip at an easy speed just as the
// platform swings back toward you, then ride it to the far side.
const level46: LevelDef = {
  name: 'Catch the Ferry',
  subtitle: 'Easy jump, good timing',
  theme: 'swamp',
  start: [2, 0.6],
  star: [55, 0.6],
  bounds: { x0: -12, x1: 63 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(41, -12).to(41.2, 0).to(75, 0).solid(-30, 'grass'),
    beam(24.5, 29.5, 3.3, 3.9),
  ],
  objects: [
    { type: 'mover', from: [31, 0], to: [39, 0], width: 4, period: 4, phase: 0, dwell: 0.3 },
    { type: 'spikes', x: 32.5, y: -12, width: 16.4 },
    { type: 'spikes', x: 27, y: 3.3, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'wait for the ferry' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 35, y: 1.2 },
    { type: 'gem', x: 46, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 47: two capped kickers with a glass pane between. Ease off for the first beam, then build speed to
// smash the pane; the glass bleeds speed, so the second capped jump takes what's left. Too timid and the
// pane holds; too wild and the first beam gets you.
const level47: LevelDef = {
  name: 'Pane Relay',
  subtitle: 'Soft, hard, soft',
  theme: 'factory',
  start: [2, 0.6],
  star: [64, 0.6],
  bounds: { x0: -12, x1: 72 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(30, -12).to(30.2, 0).to(41, 0).easeIn(46, 1.2).to(46.2, -12).to(52, -12).to(52.2, 0).to(84, 0).solid(-30, 'stone'),
    beam(24.5, 29.5, 3.2, 3.8),
    beam(46.5, 51.5, 3.4, 4),
  ],
  objects: [
    { type: 'spikes', x: 27, y: -12, width: 5.4 },
    { type: 'spikes', x: 27, y: 3.2, width: 5, down: true },
    { type: 'glass', x: 40, y: 0, width: 0.7, height: 3.5, strength: 13 },
    { type: 'spikes', x: 49, y: -12, width: 5.4 },
    { type: 'spikes', x: 49, y: 3.4, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'soft, hard, soft' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 36, y: 0.6 },
    { type: 'gem', x: 57, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 48: two capped kickers with a headwind between. The first beam wants a modest jump; a steady sandstorm
// between them pushes back, and the second, higher beam over a wider gap wants more. Ease off for the
// first, then drive hard into the wind.
const level48: LevelDef = {
  name: 'Sandstorm',
  subtitle: 'Easy jump, then lean into it',
  theme: 'desert',
  start: [2, 0.6],
  star: [66.3, 0.6],
  bounds: { x0: -12, x1: 74.3 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(30, -12).to(30.2, 0).to(43, 0).easeIn(48, 1.2).to(48.2, -12).to(54.3, -12).to(54.5, 0).to(86.3, 0).solid(-30, 'stone'),
    beam(24.5, 29.5, 3.2, 3.8),
    beam(48.5, 53.5, 3.6, 4.2),
  ],
  objects: [
    { type: 'spikes', x: 27, y: -12, width: 5.4 },
    { type: 'spikes', x: 27, y: 3.2, width: 5, down: true },
    { type: 'wind', x0: 34, x1: 47, y0: -1, y1: 6, force: -8 },
    { type: 'spikes', x: 51.15, y: -12, width: 5.7 },
    { type: 'spikes', x: 51, y: 3.6, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'ease off, then lean in' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 38, y: 0.6 },
    { type: 'gem', x: 59.3, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 49: two capped kickers with a rope bridge between. Ease off for the first beam; the bridge after it
// sags and soaks up speed, and the second, higher beam over the last gap wants a hard push once you're
// across. Soft jump, a careful crossing, then everything you've got.
const level49: LevelDef = {
  name: 'Rope Relay',
  subtitle: 'Soft, sway, shove',
  theme: 'forest',
  start: [2, 0.6],
  star: [73.5, 0.6],
  bounds: { x0: -12, x1: 81.5 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(30, -12).to(30.2, 0).to(33, 0).to(33.2, -12).to(44.8, -12).to(45, 0).to(50, 0).easeIn(55, 1.2).to(55.2, -12).to(61.5, -12).to(61.7, 0).to(93.5, 0).solid(-30, 'grass'),
    beam(24.5, 29.5, 3.25, 3.85),
    beam(55.5, 60.5, 3.6, 4.2),
  ],
  objects: [
    { type: 'bridge', x0: 33, x1: 45, y: 0, planks: 12 },
    { type: 'spikes', x: 27, y: -12, width: 5.4 },
    { type: 'spikes', x: 27, y: 3.25, width: 5, down: true },
    { type: 'spikes', x: 39, y: -12, width: 11.2 },
    { type: 'spikes', x: 58.25, y: -12, width: 5.9 },
    { type: 'spikes', x: 58, y: 3.6, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'soft, sway, shove' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 39, y: 0.2 },
    { type: 'gem', x: 66.5, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

// 50: the finale. Drive hard enough to clear the first capped kicker's pit, then brake right down: the
// second beam hangs low over a short gap and only a gentle kick slips under it. Then build speed all
// over again to smash the glass wall in front of the star. (The glass comes last on purpose: broken
// panes stay broken after a respawn, so a pane before a gate could be smashed once and then skipped.)
const level50: LevelDef = {
  name: 'Last Light',
  subtitle: 'Shove, ease off, smash',
  theme: 'night',
  start: [2, 0.6],
  star: [67, 0.6],
  bounds: { x0: -12, x1: 75 },
  killY: -16,
  terrain: [
    surf(-14, 4).curve(0, 0).to(19, 0).easeIn(24, 1.2).to(24.2, -12).to(30, -12).to(30.2, 0).to(35, 0).easeIn(40, 1.2).to(40.2, -12).to(45, -12).to(45.2, 0).to(87, 0).solid(-30, 'grass'),
    beam(24.5, 29.5, 3.4, 4),
    beam(40.5, 45.5, 3.05, 3.65),
  ],
  objects: [
    { type: 'spikes', x: 27, y: -12, width: 5.4 },
    { type: 'spikes', x: 27, y: 3.4, width: 5, down: true },
    { type: 'glass', x: 59, y: 0, width: 0.4, height: 3, strength: 14 },
    { type: 'spikes', x: 42.5, y: -12, width: 4.4 },
    { type: 'spikes', x: 43, y: 3.05, width: 5, down: true },
    { type: 'sign', x: 10, y: 0, text: 'shove, ease off, smash' },
    { type: 'gem', x: 14, y: 0.6 },
    { type: 'gem', x: 34, y: 0.6 },
    { type: 'gem', x: 62, y: 0.6 },
    { type: 'gem', x: -10, y: 3.4 },
  ],
};

export const LEVELS: LevelDef[] = [level1, level2, level3, level4, level5, level6, level7, level8, level9, level10, level11, level12, level13, level14, level15, level16, level17, level18, level19, level20, level21, level22, level23, level24, level25, level26, level27, level28, level29, level30, level31, level32, level33, level34, level35, level36, level37, level38, level39, level40, level41, level42, level43, level44, level45, level46, level47, level48, level49, level50];

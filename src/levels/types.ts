export type P = [number, number];

/** A solid piece of terrain: a closed polygon. `top` marks which edge indices are walkable surface (for grass). */
export interface TerrainDef {
  poly: P[];
  /** number of leading vertices that form the top surface polyline */
  topCount: number;
  style?: 'grass' | 'stone' | 'ice';
  /** art only: a floating piece hung on two chains running up out of view */
  hang?: boolean;
}

export type ObjDef =
  | { type: 'crate'; x: number; y: number; size?: number }
  | { type: 'seesaw'; x: number; y: number; length: number; limit?: number }
  /** platform shuttling from → to; `dwell` is the share of each half-cycle it rests at an end (default 0.18) */
  | { type: 'mover'; from: P; to: P; width: number; period: number; phase?: number; dwell?: number }
  | { type: 'mushroom'; x: number; y: number; power?: number }
  /** `down`: hangs from y with the teeth pointing down (under a beam) */
  | { type: 'spikes'; x: number; y: number; width: number; down?: boolean }
  | { type: 'water'; x0: number; x1: number; y0: number; y1: number }
  | { type: 'gem'; x: number; y: number }
  | { type: 'checkpoint'; x: number; y: number }
  | { type: 'bridge'; x0: number; x1: number; y: number; planks: number }
  /** `look` is art only (a boulder by default, or a bronze bell); the collider is always the circle */
  | { type: 'pendulum'; x: number; y: number; length: number; radius?: number; angle?: number; look?: 'rock' | 'bell' }
  | { type: 'sign'; x: number; y: number; text: string }
  /** keeps and amplifies the incoming fall (unlike a mushroom's fixed launch) */
  | { type: 'trampoline'; x: number; y: number; width?: number; power?: number }
  /** speed strip on the ground: sets speed to at least `power` m/s in `dir` */
  | { type: 'boost'; x: number; y: number; dir?: 1 | -1; power?: number; width?: number }
  /**
   * wind zone: pushes the ball sideways with `force` m/s² (+ = right) while inside the box.
   * With `period`, it gusts: blows for the `on` share of each cycle (smooth 0.3 s ramps), offset by `phase` (0..1).
   */
  | { type: 'wind'; x0: number; x1: number; y0: number; y1: number; force: number; period?: number; on?: number; phase?: number }
  /** low-gravity bubble: inside the box the ball feels only `scale` of normal gravity (default 0.3) */
  | { type: 'lowgrav'; x0: number; x1: number; y0: number; y1: number; scale?: number }
  /** round pinball bumper: any touch kicks the ball straight away from its centre at `power` m/s */
  | { type: 'bumper'; x: number; y: number; r?: number; power?: number }
  /**
   * conveyor belt: a flat strip whose top (at `y`, centred on `x`) runs at `speed` m/s
   * (positive = rightward). A ball rolling on it is dragged toward the belt speed
   */
  | { type: 'conveyor'; x: number; y: number; width: number; speed: number }
  /**
   * sticky mud: a pool lying on flat ground whose surface is at `y`, centred on `x`. A ball rolling
   * through it is dragged hard toward a stop (and its spin damped): you cannot build speed in it,
   * and whatever speed you carry in bleeds away over a few metres
   */
  | { type: 'mud'; x: number; y: number; width: number }
  /**
   * glass: a solid pane, centred on `x` with its bottom at `y`, that shatters when the ball hits it at
   * `strength` m/s or more along the contact normal (default 13). Upright panes need a fast run;
   * glass floors break under a hard landing
   */
  | { type: 'glass'; x: number; y: number; width: number; height: number; strength?: number }
  /** loop-the-loop whose bottom touches the floor at (x, y) */
  | { type: 'loop'; x: number; y: number; r: number };

export interface LevelDef {
  name: string;
  subtitle: string;
  start: P;
  star: P;
  bounds: { x0: number; x1: number };
  killY: number;
  terrain: TerrainDef[];
  objects: ObjDef[];
  /** intro level: allowed to be beaten by just holding → (the bot's difficulty check skips "too easy") */
  tutorial?: boolean;
  /** background palette tint */
  theme: 'day' | 'forest' | 'sky' | 'sunset' | 'snow' | 'night' | 'factory' | 'swamp' | 'desert';
}

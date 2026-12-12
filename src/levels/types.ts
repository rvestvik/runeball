export type P = [number, number];

/** A solid piece of terrain: a closed polygon. `top` marks which edge indices are walkable surface (for grass). */
export interface TerrainDef {
  poly: P[];
  /** number of leading vertices that form the top surface polyline */
  topCount: number;
  style?: 'grass' | 'stone';
}

export type ObjDef =
  | { type: 'crate'; x: number; y: number; size?: number }
  | { type: 'seesaw'; x: number; y: number; length: number; limit?: number }
  | { type: 'mover'; from: P; to: P; width: number; period: number; phase?: number }
  | { type: 'mushroom'; x: number; y: number; power?: number }
  | { type: 'spikes'; x: number; y: number; width: number }
  | { type: 'water'; x0: number; x1: number; y0: number; y1: number }
  | { type: 'gem'; x: number; y: number }
  | { type: 'checkpoint'; x: number; y: number }
  | { type: 'bridge'; x0: number; x1: number; y: number; planks: number }
  | { type: 'pendulum'; x: number; y: number; length: number; radius?: number; angle?: number }
  | { type: 'sign'; x: number; y: number; text: string };

export interface LevelDef {
  name: string;
  subtitle: string;
  start: P;
  star: P;
  bounds: { x0: number; x1: number };
  killY: number;
  terrain: TerrainDef[];
  objects: ObjDef[];
  /** background palette tint */
  theme: 'day' | 'forest' | 'sky' | 'sunset';
}

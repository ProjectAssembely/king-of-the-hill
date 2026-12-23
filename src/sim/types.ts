// Shared shapes for the simulation. Nothing in src/sim touches the DOM or three.js, so
// whole matches can be played headless in the tests.

/** A solid axis-aligned box: centre and half extents. */
export interface Box {
  x: number; y: number; z: number;
  hx: number; hy: number; hz: number;
  ring: number;
  /** Upward speed given to anyone who lands on top (jelly, trampolines). */
  bounce?: number;
}

/** What a part is made of. Only the renderer cares. */
export type Surface = 'plain' | 'brick' | 'wood' | 'concrete' | 'stone' | 'metal' | 'glass' | 'leaf' | 'tile' | 'ground';

export type Shape = 'box' | 'cyl' | 'cap' | 'ball' | 'wedge' | 'torus' | 'text';

/** One coloured primitive. The renderer merges these; the simulation ignores them. */
export interface Part {
  g: Shape;
  x: number; y: number; z: number;
  sx: number; sy: number; sz: number;
  rx: number; ry: number; rz: number;
  c: number;
  ring: number;
  /** Top radius as a fraction of the bottom radius, for cylinders. */
  top?: number;
  seg?: number;
  glow?: boolean;
  /** Small trim: skipped when guessing what it is made of. */
  noLine?: boolean;
  m?: Surface;
  text?: string;
}

/** Flat paint on the island top. */
export type Paint =
  | { k: 'rect'; x: number; z: number; w: number; d: number; c: string; r?: number }
  | { k: 'circle'; x: number; z: number; r: number; c: string }
  | { k: 'dash'; x: number; z: number; w: number; d: number; c: string }
  | { k: 'speckle'; c: string; n: number; r: number };

export interface MapDef {
  id: string;
  name: string;
  blurb: string;
  swatch: [string, string];
  R: number;
  /** How far the layout below is spread out from its original size. */
  spread: number;
  /** Extra pieces strewn about, the same way on every computer. `road` keeps the cross streets clear. */
  extra: { n: number; of: import('./kit').Piece[]; road?: number };
  gravity: number;
  /** Ground grip: 1 is normal, lower is ice. */
  grip: number;
  sky: { top: number; bottom: number; cloud: number; sun: number; sunI: number; amb: number; ambI: number; stars?: boolean };
  ground: string;
  lip: number;
  rock: number;
  paint: Paint[];
  build: (b: import('./kit').Builder) => void;
}

export interface World {
  def: MapDef;
  boxes: Box[];
  active: Box[];
  parts: Part[];
  ringsLeft: number;
}

export interface Input {
  /** Wanted movement in world space, length 0 to 1. */
  mx: number; mz: number;
  yaw: number; pitch: number;
  jump: boolean; dash: boolean; fire: boolean; grab: boolean;
}

export interface Player {
  id: number;
  name: string;
  color: number;
  hat: number;
  bot: boolean;
  /** Moved by another computer; this one only follows its reports. */
  remote: boolean;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  px: number; py: number; pz: number;
  rx: number; ry: number; rz: number;
  yaw: number; pitch: number;
  input: Input;
  grounded: boolean;
  jumps: number;
  jumpHeld: boolean;
  dashCd: number;
  stun: number;
  frozen: number;
  bubble: number;
  inv: number;
  weapon: number;
  ammo: number;
  cd: number;
  lives: number;
  alive: boolean;
  /** Counts spawns, so late position reports from before a respawn are dropped. */
  epoch: number;
  respawn: number;
  lastBy: number;
  lastByT: number;
  lastW: number;
  kos: number;
}

export interface Proj {
  id: number;
  w: number;
  owner: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number;
  bounces: number;
  stuck: boolean;
  hit: number[];
}

export interface Pickup {
  id: number;
  w: number;
  x: number; y: number; z: number;
  floor: number;
  landed: boolean;
  life: number;
}

/** A push sent to whichever computer moves that player. */
export interface Impulse {
  id: number;
  x: number; y: number; z: number;
  stun: number;
  frozen?: number;
  bubble?: number;
}

export type Ev =
  | { k: 'shot'; id: number; w: number }
  | { k: 'boom'; w: number; x: number; y: number; z: number; r: number }
  | { k: 'hit'; id: number; by: number; w: number; f: number }
  | { k: 'imp'; i: Impulse }
  | { k: 'out'; id: number; by: number; w: number; left: number }
  | { k: 'spawn'; id: number; x: number; y: number; z: number; e: number }
  | { k: 'drop'; w: number }
  | { k: 'pick'; id: number; w: number }
  | { k: 'warn'; ring: number }
  | { k: 'fall'; ring: number }
  | { k: 'go' }
  | { k: 'over'; id: number };

export interface Options {
  map: string;
  fighters: number;
  difficulty: 0 | 1 | 2 | 3;
  lives: number;
  wins: number;
  knock: number;
  drops: number;
  /** 1: exactly one falls each round. 0: none. */
  slipper: 0 | 1;
  time: number;
}

export const DEFAULT_OPTIONS: Options = {
  map: 'random', fighters: 8, difficulty: 1, lives: 1, wins: 3, knock: 1, drops: 1, slipper: 1, time: 75,
};

export type Phase = 'count' | 'play' | 'over';

/** What the renderer and HUD need; both the host's game and a guest's mirror provide it. */
export interface View {
  world: World;
  players: Player[];
  projs: Proj[];
  picks: Pickup[];
  phase: Phase;
  time: number;
  /** Seconds until the next part of the island falls. */
  crumble: number;
  warn: number;
}

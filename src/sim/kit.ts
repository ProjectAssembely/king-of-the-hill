// The building set the maps are made from. Each piece adds coloured primitives for the renderer
// and, where it is solid, collision boxes for the simulation, so the two can never disagree.

import type { Box, Part, Shape, Surface } from './types';

interface Opt {
  rx?: number; ry?: number; rz?: number;
  top?: number; seg?: number;
  glow?: boolean; noLine?: boolean;
  solid?: boolean; bounce?: number; m?: Surface;
}

export type Piece = (b: Builder) => void;

export class Builder {
  boxes: Box[] = [];
  parts: Part[] = [];
  private ox = 0;
  private oz = 0;
  private q = 0;

  constructor(private ringOf: (x: number, z: number) => number, private spread = 1) {}

  /** Places pieces at a spot, turned by quarter turns. All of it falls with the same ring. */
  at(x: number, z: number, q: number, ...pieces: Piece[]): this {
    x *= this.spread; z *= this.spread;
    this.ox = x; this.oz = z; this.q = ((q % 4) + 4) % 4;
    const p0 = this.parts.length, b0 = this.boxes.length;
    for (const f of pieces) f(this);
    const mine = this.boxes.slice(b0);
    let ring = this.ringOf(x, z);
    for (const m of mine)
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        ring = Math.max(ring, this.ringOf(m.x + sx * m.hx, m.z + sz * m.hz));
    for (const m of mine) m.ring = ring;
    for (const p of this.parts.slice(p0)) p.ring = ring;
    return this;
  }

  private spin(x: number, z: number): [number, number] {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][this.q];
    return [this.ox + x * c + z * s, this.oz - x * s + z * c];
  }

  private part(g: Shape, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: number, o: Opt, text?: string) {
    const [wx, wz] = this.spin(x, z);
    this.parts.push({
      g, x: wx, y, z: wz, sx, sy, sz, c, ring: 0, text,
      rx: o.rx ?? 0, ry: (o.ry ?? 0) + (this.q * Math.PI) / 2, rz: o.rz ?? 0,
      top: o.top, seg: o.seg, glow: o.glow, noLine: o.noLine, m: o.m,
    });
  }

  /** Invisible solid. Here and below, y is the bottom of the piece. */
  hit(x: number, y: number, z: number, w: number, h: number, d: number, bounce?: number): void {
    const [wx, wz] = this.spin(x, z);
    const [sw, sd] = this.q % 2 ? [d, w] : [w, d];
    this.boxes.push({ x: wx, y: y + h / 2, z: wz, hx: sw / 2, hy: h / 2, hz: sd / 2, ring: 0, bounce });
  }

  /** Solid box. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, o: Opt = {}): void {
    this.part('box', x, y + h / 2, z, w, h, d, c, o);
    this.hit(x, y, z, w, h, d, o.bounce);
  }

  /** Box you can walk through: trim, windows, signs. */
  deco(x: number, y: number, z: number, w: number, h: number, d: number, c: number, o: Opt = {}): void {
    this.part('box', x, y + h / 2, z, w, h, d, c, o);
  }

  cyl(x: number, y: number, z: number, r: number, h: number, c: number, o: Opt = {}): void {
    this.part('cyl', x, y + h / 2, z, r, h, r, c, o);
    if (o.solid) this.hit(x, y, z, r * 1.75, h, r * 1.75, o.bounce);
  }

  /** Ellipsoid, given by its centre. */
  ball(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: number, o: Opt = {}): void {
    this.part('ball', x, y, z, sx, sy, sz, c, o);
  }

  /** Pitched roof with its ridge along x. */
  wedge(x: number, y: number, z: number, w: number, h: number, d: number, c: number, o: Opt = {}): void {
    this.part('wedge', x, y + h / 2, z, w, h, d, c, o);
  }

  /** Upright capsule; sy is its whole height. */
  cap(x: number, y: number, z: number, r: number, h: number, depth: number, c: number, o: Opt = {}): void {
    this.part('cap', x, y + h / 2, z, r, h, depth, c, o);
  }

  torus(x: number, y: number, z: number, r: number, tube: number, c: number, o: Opt = {}): void {
    this.part('torus', x, y, z, r, tube, r, c, o);
  }

  text(x: number, y: number, z: number, w: number, h: number, s: string, c: number, o: Opt = {}): void {
    this.part('text', x, y, z, w, h, 1, c, o, s);
  }
}

// ---- Pieces shared by several maps -------------------------------------------------------

/** The hill itself: a stepped mound in the middle worth fighting over. */
export const hill = (cols: number[], base = 10, stepH = 0.5): Piece => (b) => {
  cols.forEach((c, i) => {
    const w = base * (1 - (i * 0.62) / cols.length);
    b.box(0, i * stepH, 0, w, stepH, w, c, { m: 'stone' });
  });
};

export const crate = (s = 1.3, c = 0xc98b4a): Piece => (b) => {
  b.box(0, 0, 0, s, s, s, c);
  const t = s * 0.14, e = s * 1.04, dark = 0x8a5a2b;
  for (const y of [0, s - t]) b.deco(0, y - 0.02, 0, e, t + 0.03, e, dark, { noLine: true });
};

export const crates = (c?: number): Piece => (b) => {
  crate(1.3, c)(b);
  b.box(1.5, 0, 0.2, 1.3, 1.3, 1.3, c ?? 0xb87b3e);
  b.box(0.6, 1.3, 0.1, 1.2, 1.2, 1.2, c ?? 0xd89a55);
};

export const barrel = (c = 0xa8622f): Piece => (b) => {
  b.cyl(0, 0, 0, 0.5, 1.15, c, { solid: true });
  for (const y of [0.2, 0.8]) b.cyl(0, y, 0, 0.54, 0.12, 0x59504a, { noLine: true });
};

export const lamp = (c = 0x3a4252, light = 0xfff0a8): Piece => (b) => {
  b.cyl(0, 0, 0, 0.09, 3.4, c);
  b.hit(0, 0, 0, 0.3, 3.4, 0.3);
  b.ball(0, 3.55, 0, 0.32, 0.32, 0.32, light, { glow: true });
};

export const bush = (c = 0x4fae52): Piece => (b) => {
  b.ball(0, 0.4, 0, 0.8, 0.65, 0.8, c);
  b.ball(0.6, 0.3, 0.2, 0.55, 0.5, 0.55, c);
};

export const tree = (leaf = 0x57b84f, s = 1, trunk = 0x8a5a35): Piece => (b) => {
  b.cyl(0, 0, 0, 0.28 * s, 2 * s, trunk, { top: 0.75 });
  b.hit(0, 0, 0, 0.6 * s, 3 * s, 0.6 * s);
  b.ball(0, 3 * s, 0, 1.4 * s, 1.15 * s, 1.4 * s, leaf);
  b.ball(0.8 * s, 2.5 * s, 0.3 * s, 0.85 * s, 0.75 * s, 0.85 * s, leaf);
  b.ball(-0.75 * s, 2.6 * s, -0.3 * s, 0.9 * s, 0.75 * s, 0.9 * s, leaf);
};

export const pine = (leaf = 0x3f8f63, s = 1, snow = true): Piece => (b) => {
  b.cyl(0, 0, 0, 0.26 * s, 1 * s, 0x7a5030);
  b.hit(0, 0, 0, 0.7 * s, 3.5 * s, 0.7 * s);
  for (let i = 0; i < 3; i++) {
    const r = (1.5 - i * 0.38) * s, y = (0.8 + i * 1.05) * s;
    b.cyl(0, y, 0, r, 1.5 * s, leaf, { top: 0.05, seg: 9 });
    if (snow) b.cyl(0, y + 0.72 * s, 0, r * 0.56, 0.82 * s, 0xffffff, { top: 0.05, seg: 9, noLine: true });
  }
};

export const palm = (lean = 0.12): Piece => (b) => {
  for (let i = 0; i < 6; i++) b.cyl(i * lean, i * 0.7, 0, 0.27 - i * 0.02, 0.74, i % 2 ? 0xa9743f : 0xbd8850, { noLine: true });
  b.hit(0, 0, 0, 0.6, 4, 0.6);
  const x = 6 * lean;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    b.ball(x + Math.cos(a) * 1.1, 4.1, -Math.sin(a) * 1.1, 1.35, 0.14, 0.42, 0x3fae55, { ry: a, rz: -0.35 });
  }
  for (const s of [-0.2, 0.2]) b.ball(x + s, 3.95, s, 0.2, 0.2, 0.2, 0x6b4226);
};

export const rock = (c = 0x9a9aa5, s = 1): Piece => (b) => {
  b.ball(0, 0.5 * s, 0, 1.1 * s, 0.85 * s, 0.95 * s, c, { seg: 6 });
  b.hit(0, 0, 0, 1.6 * s, 1.15 * s, 1.4 * s);
};

export const fence = (len = 4, c = 0xffffff): Piece => (b) => {
  for (let i = 0; i <= len; i++) b.deco(i - len / 2, 0, 0, 0.16, 1, 0.16, c);
  for (const y of [0.35, 0.75]) b.deco(0, y, 0, len, 0.12, 0.08, c, { noLine: true });
  b.hit(0, 0, 0, len, 1, 0.2);
};

/** Rows of windows on all four sides of a block. */
function windows(b: Builder, w: number, d: number, y0: number, y1: number, c: number, glow = false, gap = 1.7) {
  const rows = Math.floor((y1 - y0) / 1.8);
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * 1.8;
    const side = (span: number, put: (t: number) => void) => {
      const n = Math.max(1, Math.floor(span / gap));
      for (let i = 0; i < n; i++) put((i - (n - 1) / 2) * gap);
    };
    side(w, (t) => { for (const s of [-1, 1]) b.deco(t, y, (s * d) / 2, 0.9, 1.05, 0.08, c, { glow, noLine: true }); });
    side(d, (t) => { for (const s of [-1, 1]) b.deco((s * w) / 2, y, t, 0.08, 1.05, 0.9, c, { glow, noLine: true }); });
  }
}

export const tower = (w: number, h: number, d: number, c: number, win = 0xbfe9ff, glow = false): Piece => (b) => {
  b.box(0, 0, 0, w, h, d, c, { m: 'concrete' });
  b.deco(0, 0, 0, w + 0.3, 0.5, d + 0.3, 0x5a6070, { noLine: true });
  b.deco(0, h, 0, w + 0.4, 0.35, d + 0.4, 0xf3f1e8);
  b.deco(w * 0.2, h + 0.3, 0, w * 0.3, 1, d * 0.3, 0x8a93a5);
  windows(b, w, d, 1.3, h - 0.4, win, glow);
};

export const shop = (w: number, d: number, c: number, awning: number, name: string): Piece => (b) => {
  const h = 3.2;
  b.box(0, 0, 0, w, h, d, c, { m: 'brick' });
  b.deco(0, h, 0, w + 0.3, 0.3, d + 0.3, 0xffffff);
  b.deco(0, 0, d / 2, 1.2, 2.1, 0.1, 0x6b4a35);
  for (const s of [-1, 1]) b.deco(s * w * 0.3, 0.7, d / 2, w * 0.24, 1.3, 0.1, 0xbfe9ff);
  const n = Math.round(w / 0.8);
  for (let i = 0; i < n; i++)
    b.deco((i - (n - 1) / 2) * (w / n), 2.2, d / 2 + 0.5, w / n, 0.12, 1.1, i % 2 ? 0xffffff : awning, { rx: 0.35, noLine: true });
  b.deco(0, h + 0.25, d / 2 - 0.1, w * 0.75, 1.1, 0.2, awning);
  b.text(0, h + 0.8, d / 2 + 0.03, w * 0.7, 0.9, name, 0xffffff);
};

export const house = (w: number, h: number, d: number, wall: number, roof: number, win = 0xbfe9ff, glow = false): Piece => (b) => {
  b.box(0, 0, 0, w, h, d, wall);
  b.wedge(0, h, 0, w + 0.8, h * 0.55, d + 1, roof);
  b.hit(0, h, 0, w, h * 0.3, d * 0.5);
  b.deco(0, 0, d / 2, 1.1, 2, 0.1, 0x7a4a2c);
  for (const s of [-1, 1]) b.deco(s * w * 0.32, 1, d / 2, 0.9, 0.9, 0.1, win, { glow });
};

export const car = (c: number, taxi = false): Piece => (b) => {
  b.deco(0, 0.35, 0, 1.9, 0.7, 4, c, { m: 'metal' });
  b.deco(0, 1.05, -0.2, 1.65, 0.65, 2.1, taxi ? c : 0xf4f6fb, { m: 'metal' });
  b.deco(0, 1.12, -0.2, 1.7, 0.45, 1.8, 0x6fb7d8, { noLine: true });
  b.hit(0, 0, 0, 1.9, 1.05, 4);
  b.hit(0, 1.05, -0.2, 1.65, 0.65, 2.1);
  for (const x of [-0.9, 0.9]) for (const z of [-1.25, 1.25]) b.cyl(x, 0.2, z, 0.42, 0.3, 0x2b2d36, { rz: Math.PI / 2 });
  for (const x of [-0.6, 0.6]) b.ball(x, 0.75, 2, 0.18, 0.18, 0.1, 0xfff3b0, { glow: true });
  if (taxi) { b.deco(0, 1.7, -0.2, 0.9, 0.35, 0.4, 0xffffff); }
};

/** A slab hanging in the air beside the island, with a bit of rock under it. */
export const islet = (w: number, d: number, y: number, grass: number, stone: number): Piece => (b) => {
  b.box(0, y - 0.6, 0, w, 0.6, d, grass);
  b.cyl(0, y - 3.2, 0, Math.min(w, d) * 0.12, 2.6, stone, { top: 3.8, seg: 7 });
};

/** A springy pad. */
export const trampoline = (c = 0xff6fb1, power = 18): Piece => (b) => {
  b.cyl(0, 0, 0, 1.3, 0.45, 0xffffff);
  b.cyl(0, 0.42, 0, 1.1, 0.12, c, { noLine: true });
  b.hit(0, 0, 0, 2.2, 0.5, 2.2, power);
};

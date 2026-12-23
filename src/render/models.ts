// Fighters with jointed arms and legs, their hats, and every weapon and projectile, all from the
// same primitives as the maps. Weapons point along +z with the grip at the origin.

import * as THREE from 'three';
import type { Builder, Piece } from '../sim/kit';
import type { Player } from '../sim/types';
import bulletPng from '../assets/bullet.png?inline';
import gunPng from '../assets/gun.png?inline';
import { SLIPPER, WEAPONS } from '../sim/weapons';
import { buildPiece } from './build';

/** A cylinder lying along z, from z0 forward. */
const tube = (b: Builder, z0: number, r: number, len: number, y: number, c: number, top = 1, x = 0, noLine = false) =>
  b.cyl(x, y - len / 2, z0 + len / 2, r, len, c, { rx: Math.PI / 2, top, noLine });
const eyes = (b: Builder, y: number, z: number, s: number, gap: number) => {
  for (const k of [-1, 1]) { b.ball(k * gap, y, z, s, s * 1.15, s * 0.7, 0xffffff, { noLine: true }); b.ball(k * gap, y, z + s * 0.6, s * 0.5, s * 0.6, s * 0.3, 0x17131f, { noLine: true }); }
};

const chicken: Piece = (b) => {
  b.ball(0, 0, 0, 0.2, 0.22, 0.34, 0xffd23f); b.ball(0, 0.2, 0.3, 0.13, 0.17, 0.13, 0xffd23f);
  b.cyl(0, 0.1, 0.46, 0.07, 0.18, 0xff8a2e, { rx: Math.PI / 2, top: 0.1, noLine: true }); b.ball(0, 0.38, 0.28, 0.04, 0.09, 0.1, 0xe8342e, { noLine: true });
  eyes(b, 0.25, 0.38, 0.06, 0.07); for (const x of [-0.1, 0.1]) tube(b, -0.65, 0.035, 0.4, -0.05, 0xff8a2e, 1, x);
};
const bananaP: Piece = (b) => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; b.ball(0, -Math.cos(a) * 0.3 + 0.3, Math.sin(a) * 0.36, 0.085 - Math.abs(i - 2) * 0.015, 0.09, 0.13, i === 0 || i === 4 ? 0x7a5a2a : 0xffe14d, { noLine: i % 2 === 1 }); } };
const popcornP: Piece = (b) => { b.ball(0, 0, 0, 0.14, 0.14, 0.14, 0xfffbe8); b.ball(0.1, 0.06, 0, 0.1, 0.1, 0.1, 0xffeeb8, { noLine: true }); b.ball(-0.08, 0.05, 0.07, 0.1, 0.1, 0.1, 0xfffbe8, { noLine: true }); };
const melonP: Piece = (b) => { b.ball(0, 0, 0, 0.45, 0.45, 0.55, 0x3fae55); for (let i = 0; i < 4; i++) b.torus(0, 0, 0, 0.455, 0.03, 0x1f7a3a, { rz: 0, ry: (i * Math.PI) / 4, noLine: true }); };
const pieP: Piece = (b) => { b.cyl(0, -0.12, 0, 0.3, 0.16, 0xd99a55, { top: 1.25 }); b.ball(0, 0.06, 0, 0.35, 0.16, 0.35, 0xfff6ea); b.ball(0, 0.25, 0, 0.08, 0.08, 0.08, 0xe8283f); };
const duckP: Piece = (b) => { b.ball(0, 0, 0, 0.32, 0.25, 0.42, 0xffcf1f); b.ball(0, 0.3, 0.2, 0.22, 0.22, 0.22, 0xffcf1f); b.ball(0, 0.26, 0.45, 0.13, 0.05, 0.12, 0xff7a1f); eyes(b, 0.36, 0.36, 0.06, 0.1); b.ball(0, 0.1, -0.42, 0.1, 0.14, 0.12, 0xffcf1f, { noLine: true }); };
const bowlP: Piece = (b) => { b.ball(0, 0, 0, 0.5, 0.5, 0.5, 0x5b4bd6); for (const [x, y] of [[-0.1, 0.1], [0.1, 0.1], [0, -0.08]]) b.ball(x, y, 0.47, 0.06, 0.06, 0.04, 0x17131f, { noLine: true }); };
const plungeP: Piece = (b) => { tube(b, -0.7, 0.045, 0.8, 0, 0xe8c48a); tube(b, 0.05, 0.12, 0.14, 0, 0xc8402e); tube(b, 0.17, 0.2, 0.16, 0, 0xd84a36, 1.35); };
const iceP: Piece = (b) => { b.box(0, -0.15, 0, 0.22, 0.32, 0.5, 0x7fd0ff); b.deco(0, -0.02, 0.05, 0.24, 0.1, 0.42, 0xff7fb0, { noLine: true }); tube(b, -0.5, 0.035, 0.28, 0, 0xe8c48a); };
const holeP: Piece = (b) => { b.ball(0, 0, 0, 0.24, 0.28, 0.24, 0x1a0b38); b.ball(0, 0, 0, 0.3, 0.05, 0.3, 0xb45cff, { glow: true }); b.cyl(0, 0.24, 0, 0.17, 0.12, 0xc98b4a); };
const pianoP: Piece = (b) => { b.box(0, -0.5, 0, 2, 1.3, 0.9, 0x2f2a3a); b.deco(0, 0.8, 0, 2.15, 0.12, 1, 0x453d58); b.deco(0, -0.05, 0.62, 1.9, 0.14, 0.42, 0xffffff); for (let i = 0; i < 7; i++) b.deco(-0.75 + i * 0.25, 0.08, 0.56, 0.1, 0.07, 0.26, 0x17131f, { noLine: true }); b.deco(0, 0.25, 0.46, 1.3, 0.4, 0.05, 0xffd23f, { noLine: true }); };

/** The Slipper: a fluffy house shoe, heel open, toe covered, trimmed in fur and gold. */
export const slipperShoe: Piece = (b) => {
  b.ball(0, -0.13, -0.38, 0.25, 0.09, 0.34, 0xc2356f); b.ball(0, -0.13, 0.28, 0.32, 0.09, 0.5, 0xc2356f); b.deco(0, -0.21, -0.05, 0.46, 0.15, 0.6, 0xc2356f, { noLine: true });
  b.ball(0, -0.06, -0.36, 0.2, 0.05, 0.28, 0xffe3ee, { noLine: true }); b.deco(0, -0.09, -0.05, 0.38, 0.07, 0.5, 0xffe3ee, { noLine: true });
  b.ball(0, -0.05, 0.34, 0.33, 0.3, 0.44, 0xff5fa2);
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; b.ball(Math.cos(a) * 0.33, -0.07 + Math.sin(a) * 0.33, 0.06, 0.1, 0.1, 0.1, 0xffffff, { noLine: i % 2 === 0 }); }
  b.ball(0, 0.27, 0.42, 0.13, 0.13, 0.13, 0xffd23f); b.ball(0, 0.27, 0.42, 0.15, 0.04, 0.15, 0xfff3a0, { glow: true });
};

const fishP: Piece = (b) => { b.ball(0, 0, 0, 0.2, 0.28, 0.62, 0x5f8fb8); b.ball(0, -0.07, 0.03, 0.18, 0.2, 0.54, 0xdfeaf2); b.wedge(0, 0.2, -0.05, 0.05, 0.22, 0.4, 0x3f6f98); b.ball(0, 0, -0.68, 0.05, 0.32, 0.16, 0x3f6f98); eyes(b, 0.07, 0.42, 0.06, 0.14); };
const waveP: Piece = (b) => { for (const [z, r] of [[0, 1], [-0.45, 0.78], [-0.9, 0.55]]) b.torus(0, 0, z, r, 0.045, 0xff7fd0, { glow: true }); };
const gustP: Piece = (b) => { [0x7fae4a, 0xc98a3a, 0xb5562e, 0xd9b04a].forEach((c, i) => b.ball(Math.cos(i * 1.6) * 0.32, Math.sin(i * 1.6) * 0.3, i * 0.18 - 0.3, 0.11, 0.02, 0.07, c, { rx: i, rz: i * 2 })); };
const fistP: Piece = (b) => { gloveFist(b); for (let i = 0; i < 9; i++) b.torus(0, 0, -0.3 - i * 0.12, 0.09, 0.02, 0xb8bcc8, { m: 'metal' }); };
const gloveFist: Piece = (b) => { b.ball(0, 0, 0.12, 0.24, 0.22, 0.26, 0xe8483f); b.ball(0.15, 0.08, 0.02, 0.09, 0.09, 0.14, 0xe8483f); tube(b, -0.24, 0.15, 0.16, 0, 0xffffff); };

const HELD: Record<string, Piece> = {
  glove: gloveFist,
  chicken: (b) => { tube(b, -0.4, 0.17, 0.75, 0.05, 0x4aa3e0); tube(b, 0.3, 0.17, 0.2, 0.05, 0xffd23f, 1.35); b.deco(0, -0.3, -0.1, 0.12, 0.28, 0.16, 0x33384a); b.ball(0, 0.32, 0.05, 0.13, 0.13, 0.18, 0xffd23f); b.ball(0, 0.42, 0.2, 0.09, 0.1, 0.09, 0xffd23f); b.ball(0, 0.41, 0.32, 0.04, 0.03, 0.07, 0xff8a2e, { noLine: true }); },
  banana: (b) => { for (const [x, y] of [[-0.09, 0], [0.09, 0], [0, 0.13]]) tube(b, 0.1, 0.07, 0.65, y, 0xffe14d, 0.8, x); b.deco(0, -0.12, -0.15, 0.3, 0.32, 0.45, 0x7a5a2a); b.deco(0, -0.38, -0.18, 0.12, 0.3, 0.16, 0x4a3520); b.ball(0, -0.2, 0.12, 0.13, 0.18, 0.1, 0xffd000); },
  popcorn: (b) => { b.cyl(0, -0.12, 0, 0.17, 0.42, 0xffffff, { top: 1.4, seg: 8 }); for (let i = 0; i < 4; i++) b.deco(Math.cos(i * 1.57 + 0.4) * 0.2, -0.1, Math.sin(i * 1.57 + 0.4) * 0.2, 0.08, 0.36, 0.08, 0xe8342e, { noLine: true }); for (let i = 0; i < 6; i++) b.ball(Math.cos(i) * 0.13, 0.34, Math.sin(i) * 0.13, 0.1, 0.1, 0.1, i % 2 ? 0xfffbe8 : 0xffe9a0, { noLine: true }); for (const x of [-0.08, 0.08]) tube(b, 0.15, 0.08, 0.55, 0, 0x59607a, 1, x); },
  melon: (b) => { tube(b, -0.4, 0.26, 0.8, 0.05, 0x3f8f4f); tube(b, 0.35, 0.27, 0.12, 0.05, 0xff6f7f); tube(b, 0.44, 0.22, 0.05, 0.05, 0x17131f); b.deco(0, -0.38, -0.1, 0.13, 0.25, 0.17, 0x33384a); },
  pie: (b) => { tube(b, -0.35, 0.2, 0.6, 0, 0xf6c9a0); tube(b, 0.22, 0.2, 0.18, 0, 0xffffff, 1.5); b.ball(0, 0.02, 0.4, 0.24, 0.24, 0.08, 0xfff6ea); b.deco(0, -0.35, -0.1, 0.12, 0.25, 0.16, 0xb5714a); },
  duck: (b) => { tube(b, -0.4, 0.16, 0.85, 0, 0x3f7fd8); b.deco(0, -0.35, -0.1, 0.12, 0.25, 0.16, 0x33384a); b.ball(0, 0.3, 0.05, 0.16, 0.13, 0.22, 0xffcf1f); b.ball(0, 0.45, 0.16, 0.11, 0.11, 0.11, 0xffcf1f); b.ball(0, 0.43, 0.28, 0.06, 0.03, 0.06, 0xff7a1f, { noLine: true }); },
  bowling: (b) => { tube(b, -0.4, 0.3, 0.8, 0.05, 0x453d8f); tube(b, 0.36, 0.33, 0.1, 0.05, 0xffd23f); b.ball(0, 0.05, 0.42, 0.24, 0.24, 0.2, 0x7a6cf0); b.deco(0, -0.42, -0.1, 0.13, 0.25, 0.17, 0x33384a); },
  plunger: (b) => { tube(b, -0.4, 0.1, 0.5, 0, 0x8a93a5); b.deco(0, -0.3, -0.2, 0.12, 0.28, 0.16, 0x33384a); tube(b, 0.1, 0.045, 0.4, 0, 0xe8c48a); tube(b, 0.45, 0.17, 0.16, 0, 0xd84a36, 1.4); },
  bubble: (b) => { b.ball(0, 0, -0.1, 0.18, 0.2, 0.3, 0x8f6fe8); tube(b, 0.1, 0.08, 0.25, 0, 0x5fd0e8); b.torus(0, 0, 0.5, 0.2, 0.045, 0xff7fc0); b.cyl(0, 0.15, -0.15, 0.12, 0.28, 0x8fe3ff); b.deco(0, -0.35, -0.15, 0.12, 0.25, 0.16, 0x5b4bb0); },
  freeze: (b) => { tube(b, -0.35, 0.15, 0.4, 0, 0xffffff); tube(b, 0.05, 0.09, 0.4, 0, 0x5fb8ff); for (const z of [0.12, 0.26, 0.4]) b.torus(0, 0, z, 0.14, 0.03, 0xbfeaff, { glow: true }); b.ball(0, 0.22, -0.15, 0.12, 0.14, 0.12, 0x7fd0ff); b.deco(0, -0.35, -0.2, 0.12, 0.25, 0.16, 0x3f6fa8); },
  blower: (b) => { b.box(0, -0.18, -0.2, 0.36, 0.4, 0.5, 0xff8a3d); tube(b, 0.05, 0.14, 0.7, 0, 0x33384a, 0.75); b.torus(0, 0.28, -0.2, 0.14, 0.04, 0x33384a, { ry: Math.PI / 2 }); },
  boombox: (b) => { b.box(0, -0.25, 0.1, 0.9, 0.5, 0.28, 0xe84fa8); for (const x of [-0.24, 0.24]) { tube(b, 0.22, 0.17, 0.06, 0, 0x33284a, 1, x); tube(b, 0.27, 0.08, 0.03, 0, 0xffd23f, 1, x, true); } b.torus(0, 0.25, 0.1, 0.25, 0.04, 0xd9d9e8); },
  tuna: (b) => { tube(b, -0.45, 0.2, 0.85, 0, 0x4f6f86); tube(b, 0.36, 0.22, 0.08, 0, 0xd9d9e8); b.deco(0, -0.35, -0.1, 0.12, 0.25, 0.16, 0x33384a); b.ball(0, 0, 0.5, 0.13, 0.16, 0.2, 0x5f8fb8); eyes(b, 0.06, 0.6, 0.04, 0.1); },
  hole: (b) => { b.ball(0, 0.12, 0.2, 0.26, 0.3, 0.26, 0x1a0b38); b.ball(0, 0.12, 0.2, 0.34, 0.05, 0.34, 0xb45cff, { glow: true }); b.cyl(0, 0.38, 0.2, 0.18, 0.12, 0xc98b4a); },
  piano: (b) => { tube(b, -0.45, 0.24, 0.9, 0.02, 0x2f2a3a); tube(b, 0.4, 0.28, 0.1, 0.02, 0xd9a83f); b.deco(0, 0.25, -0.05, 0.42, 0.07, 0.3, 0xffffff); for (let i = 0; i < 4; i++) b.deco(-0.15 + i * 0.1, 0.31, -0.09, 0.045, 0.03, 0.18, 0x17131f); b.deco(0, -0.38, -0.1, 0.13, 0.25, 0.17, 0x33384a); },
  slipper: (b) => { b.at(0, 0, 0, slipperShoe); for (const p of b.parts) { p.z += 0.45; p.y += 0.1; } },
};
const SHOT: Record<string, Piece> = {
  chicken, banana: bananaP, popcorn: popcornP, melon: melonP, pie: pieP, duck: duckP, bowling: bowlP, plunger: plungeP, freeze: iceP, hole: holeP, piano: pianoP,
  glove: fistP, tuna: fishP, boombox: waveP, blower: gustP,
  slipper: slipperShoe, bubble: (b) => b.ball(0, 0, 0, 0.1, 0.1, 0.1, 0xffffff, { glow: true }),
};

// gun.png is exactly that: a flat, unlit picture, white background and all.
const picture = (url: string) => {
  const map = new THREE.TextureLoader().load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, toneMapped: false, fog: false };
};
function gunPicture(): THREE.Group {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshBasicMaterial({ ...picture(gunPng), side: THREE.DoubleSide }));
  // Turned a little, or its owner would only ever see the edge of the paper.
  m.rotation.y = -Math.PI / 2 + 0.75;
  m.position.set(-0.06, 0.03, 0.2);
  m.castShadow = true;
  g.add(m);
  return g;
}
function bulletPicture(): THREE.Group {
  const s = new THREE.Sprite(new THREE.SpriteMaterial(picture(bulletPng)));
  s.scale.set(0.6, 0.3, 1);
  return new THREE.Group().add(s);
}

const cache = new Map<string, THREE.Group>();
function cached(key: string, make: () => THREE.Group): THREE.Group {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g.clone();
}
const glass = (c: number, o: number) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, roughness: 0.05, metalness: 0.1, envMapIntensity: 2.2 });
const ball = new THREE.SphereGeometry(1, 20, 14), cube = new THREE.BoxGeometry(1, 1, 1);
const bubbleMat = glass(0xa8ecff, 0.35), iceMat = glass(0x8fdcff, 0.55), holeMat = new THREE.MeshBasicMaterial({ color: 0x0c0420 });

export const heldModel = (w: number) => cached(`h${w}`, () => (WEAPONS[w].id === 'png' ? gunPicture() : buildPiece(HELD[WEAPONS[w].id])));
export function shotModel(w: number): THREE.Group {
  const id = WEAPONS[w].id, g = cached(`s${w}`, () => (id === 'png' ? bulletPicture() : buildPiece(SHOT[id] ?? popcornP)));
  if (id === 'bubble') { const m = new THREE.Mesh(ball, bubbleMat); m.scale.setScalar(0.55); g.add(m); }
  if (id === 'slipper') g.scale.setScalar(1.8);
  if (id === 'hole') { const m = new THREE.Mesh(ball, holeMat); m.name = 'void'; m.visible = false; g.add(m); }
  return g;
}

export const HATS: { name: string; make: Piece | null }[] = [
  { name: 'None', make: null },
  { name: 'Cowboy', make: (b) => { b.cyl(0, 0, 0, 0.62, 0.07, 0x9a5c30); b.cyl(0, 0.05, 0, 0.32, 0.34, 0xa8683a, { top: 0.8 }); b.cyl(0, 0.07, 0, 0.335, 0.08, 0x5a3018, { noLine: true }); } },
  { name: 'Party', make: (b) => { b.cyl(0, 0, 0, 0.27, 0.62, 0xff5fa2, { top: 0.05 }); b.ball(0, 0.64, 0, 0.1, 0.1, 0.1, 0xffd23f); for (const [y, r] of [[0.12, 0.235], [0.32, 0.15]]) b.torus(0, y, 0, r, 0.03, 0xffffff, { rx: Math.PI / 2, noLine: true }); } },
  { name: 'Viking', make: (b) => { b.ball(0, 0, 0, 0.4, 0.34, 0.4, 0x9aa3b5); b.cyl(0, -0.02, 0, 0.42, 0.1, 0xd9a83f); for (const k of [-1, 1]) { b.cyl(k * 0.48, 0, 0, 0.11, 0.32, 0xfff3dc, { rz: -k * 0.8, top: 0.7 }); b.cyl(k * 0.62, 0.22, 0, 0.075, 0.3, 0xfff3dc, { rz: k * 0.15, top: 0.1 }); } } },
  { name: 'Propeller', make: (b) => { b.ball(0, 0, 0, 0.36, 0.26, 0.36, 0x3f7fd8); b.ball(0, -0.01, 0.28, 0.24, 0.05, 0.24, 0xe8483f); b.cyl(0, 0.24, 0, 0.03, 0.16, 0x33384a); b.deco(0, 0.4, 0, 0.8, 0.04, 0.12, 0xffd23f); } },
  { name: 'Chef', make: (b) => { b.cyl(0, 0, 0, 0.3, 0.32, 0xffffff); for (let i = 0; i < 5; i++) b.ball(Math.cos(i * 1.257) * 0.2, 0.42, Math.sin(i * 1.257) * 0.2, 0.22, 0.2, 0.22, 0xffffff, { noLine: i > 2 }); } },
  { name: 'Top hat', make: (b) => { b.cyl(0, 0, 0, 0.5, 0.06, 0x2b2638); b.cyl(0, 0.04, 0, 0.31, 0.52, 0x2b2638, { top: 1.08 }); b.cyl(0, 0.07, 0, 0.325, 0.11, 0xe8483f, { noLine: true }); } },
  { name: 'Cone', make: (b) => { b.box(0, 0, 0, 0.7, 0.07, 0.7, 0xff7a2e); b.cyl(0, 0.05, 0, 0.27, 0.66, 0xff7a2e, { top: 0.15 }); b.cyl(0, 0.24, 0, 0.215, 0.14, 0xffffff, { top: 0.82, noLine: true }); } },
  { name: 'Mushroom', make: (b) => { b.ball(0, 0.08, 0, 0.56, 0.36, 0.56, 0xe8342e); for (const [x, y, z] of [[0, 0.42, 0.1], [0.35, 0.27, 0.2], [-0.32, 0.29, 0.22], [0.1, 0.24, -0.45], [-0.05, 0.22, 0.5]]) b.ball(x, y, z, 0.12, 0.08, 0.12, 0xffffff, { noLine: true }); } },
];
const crownPiece: Piece = (b) => { b.cyl(0, 0, 0, 0.33, 0.2, 0xffc83d, { top: 1.08 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.cyl(Math.cos(a) * 0.31, 0.17, Math.sin(a) * 0.31, 0.1, 0.22, 0xffc83d, { top: 0.1, seg: 5 }); b.ball(Math.cos(a) * 0.32, 0.42, Math.sin(a) * 0.32, 0.05, 0.05, 0.05, i % 2 ? 0xe8283f : 0x3fb8ff, { noLine: true }); } };

export const COLORS = [0xff5a4f, 0x3fa7ff, 0xffc52e, 0x4fcf6b, 0xb06cff, 0xff8a2e, 0xff7fc0, 0x2fd0c0, 0xf4f0ff, 0x8a6b52];

function nameTag(name: string, color: number): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 72;
  const g = c.getContext('2d')!;
  g.font = '44px "Lilita One"';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 11; g.lineJoin = 'round'; g.strokeStyle = '#1d1830';
  g.strokeText(name, 192, 38, 360);
  g.fillStyle = `#${new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35).getHexString()}`;
  g.fillText(name, 192, 38, 360);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(2.4, 0.45, 1);
  s.position.y = 2.3;
  return s;
}

const SKIN = [0xe8b48c, 0x8a5a3c, 0xf0c8a4, 0xb87a50, 0x5f3d2a, 0xd9a074];
const HAIR = [0x2b1d14, 0x5a3820, 0x15120f, 0xa8743a, 0x7a2e1a, 0x3a2a20];
const PANTS = [0x33425c, 0x4a4238, 0x2e3238, 0x5a5f4a];
const ARM = 0.31, LEG = 0.42, UP = new THREE.Vector3(0, 1, 0);

/** Upper and lower half of an arm or leg, bent at the joint to reach from one end to the other. */
class Limb {
  a: THREE.Group; b: THREE.Group;
  private mid = new THREE.Vector3(); private d = new THREE.Vector3(); private hint = new THREE.Vector3();
  constructor(parent: THREE.Object3D, private len: number, r: number, upper: number, lower: number) {
    const part = (c: number, k: number) => cached(`limb${len}${c}${k}`, () => buildPiece((b) => b.cap(0, -r * k, 0, r * k, len + 2 * r * k, r * k, c)));
    this.a = part(upper, 1); this.b = part(lower, 0.86);
    parent.add(this.a, this.b);
  }
  /** Poses the limb, pulling `to` closer if it is out of reach. */
  reach(from: THREE.Vector3, to: THREE.Vector3, bx: number, by: number, bz: number): void {
    const d = this.d.copy(to).sub(from), max = this.len * 1.97;
    if (d.length() > max) to.copy(from).add(d.setLength(max));
    const half = d.length() / 2, out = Math.sqrt(Math.max(0, this.len * this.len - half * half)), n = d.normalize();
    this.hint.set(bx, by, bz).addScaledVector(n, -(bx * n.x + by * n.y + bz * n.z)).normalize();
    this.mid.copy(from).add(to).multiplyScalar(0.5).addScaledVector(this.hint, out);
    this.a.position.copy(from);
    this.a.quaternion.setFromUnitVectors(UP, this.hint.copy(this.mid).sub(from).normalize());
    this.b.position.copy(this.mid);
    this.b.quaternion.setFromUnitVectors(UP, this.hint.copy(to).sub(this.mid).normalize());
  }
}

export class Fighter3D {
  root = new THREE.Group();
  private tilt = new THREE.Group();
  private body: THREE.Group;
  private hands: THREE.Group[] = [];
  private feet: THREE.Group[] = [];
  private arms: Limb[] = [];
  private legs: Limb[] = [];
  private grip = new THREE.Group();
  private held: THREE.Group | null = null;
  private heldId = -1;
  private crown: THREE.Group;
  private tag: THREE.Sprite;
  private shell = new THREE.Mesh(ball, bubbleMat);
  private ice = new THREE.Mesh(cube, iceMat);
  private phase = 0;
  private tumble = 0;
  private squash = 0;
  private wasAir = false;
  private kick = 0;
  private yaw = 0;
  private at = new THREE.Vector3();

  constructor(p: Player) {
    const n = Math.abs(p.id * 7 + p.hat), skin = SKIN[n % SKIN.length], hair = HAIR[(n * 5) % HAIR.length], pants = PANTS[n % PANTS.length];
    const c = p.color, dark = new THREE.Color(c).multiplyScalar(0.5).getHex();
    this.body = cached(`body${c}${skin}${hair}${pants}`, () => buildPiece((b) => {
      b.cap(0, 0.7, 0, 0.2, 0.4, 0.15, pants);
      b.cap(0, 0.8, 0, 0.245, 0.62, 0.165, c); b.ball(0, 1.27, 0, 0.29, 0.12, 0.15, c);
      b.cyl(0, 0.83, 0, 0.222, 0.06, 0x2a211b, { top: 1 }); b.deco(0, 0.84, 0.215, 0.07, 0.05, 0.02, 0xc9a85a, { m: 'metal' });
      b.deco(0, 0.92, 0.163, 0.018, 0.4, 0.012, 0xd8dbe0, { m: 'metal' });
      for (const k of [-1, 1]) { b.deco(k * 0.12, 0.96, 0.155, 0.1, 0.018, 0.02, dark); b.ball(k * 0.075, 1.36, 0.06, 0.07, 0.05, 0.08, dark); }
      b.cyl(0, 1.3, 0, 0.075, 0.16, skin);
      // Head: skull, jaw, ears, nose, brow, lids, lips.
      b.ball(0, 1.62, -0.01, 0.205, 0.215, 0.215, skin); b.ball(0, 1.525, 0.04, 0.155, 0.13, 0.155, skin);
      b.ball(0, 1.58, 0.215, 0.032, 0.045, 0.042, skin); b.ball(0, 1.56, 0.235, 0.036, 0.024, 0.026, skin);
      for (const k of [-1, 1]) {
        b.ball(k * 0.205, 1.6, 0, 0.026, 0.055, 0.04, skin);
        b.ball(k * 0.078, 1.635, 0.165, 0.042, 0.034, 0.034, 0xf4f1ea); b.ball(k * 0.076, 1.634, 0.19, 0.02, 0.022, 0.014, 0x3a5468); b.ball(k * 0.075, 1.634, 0.2, 0.01, 0.011, 0.007, 0x0c0a0c);
        b.ball(k * 0.078, 1.66, 0.168, 0.046, 0.018, 0.036, skin); b.deco(k * 0.08, 1.683, 0.183, 0.078, 0.017, 0.026, hair, { rz: -k * 0.12, ry: k * 0.25 });
      }
      b.ball(0, 1.487, 0.178, 0.052, 0.011, 0.018, 0x8a4038); b.ball(0, 1.473, 0.176, 0.044, 0.012, 0.018, 0xb0605a);
      b.ball(0, 1.68, -0.05, 0.217, 0.185, 0.205, hair); b.ball(0, 1.585, -0.1, 0.2, 0.17, 0.135, hair);
    }));
    this.tilt.add(this.body);
    const hat = HATS[p.hat % HATS.length];
    if (hat.make) { const h = cached(`hat${p.hat}`, () => buildPiece(hat.make!)); h.position.set(0, 1.74, -0.02); h.scale.setScalar(0.66); h.rotation.x = -0.08; this.body.add(h); }
    this.crown = cached('crown', () => buildPiece(crownPiece));
    this.crown.scale.setScalar(0.66);
    this.crown.position.y = hat.make ? 2.12 : 1.8;
    this.crown.visible = false;
    this.body.add(this.crown);
    for (const k of [-1, 1]) {
      const h = cached(`hand${skin}`, () => buildPiece((b) => { b.ball(0, 0, 0, 0.062, 0.075, 0.07, skin); b.ball(0, 0, 0.055, 0.052, 0.05, 0.045, skin); }));
      const f = cached('foot', () => buildPiece((b) => { b.cap(0, 0.02, -0.02, 0.085, 0.2, 0.09, 0x3a2c22); b.ball(0, 0.07, 0.09, 0.088, 0.07, 0.15, 0x3a2c22); b.deco(0, 0, 0.05, 0.17, 0.035, 0.33, 0xd8d2c6); }));
      h.userData.k = f.userData.k = k;
      this.hands.push(h); this.feet.push(f);
      this.arms.push(new Limb(this.tilt, ARM, 0.075, c, c)); this.legs.push(new Limb(this.tilt, LEG, 0.1, pants, pants));
      this.tilt.add(h, f);
    }
    this.tilt.add(this.grip);
    this.tag = nameTag(p.name, p.color);
    this.shell.scale.setScalar(1.25); this.shell.position.y = 0.95;
    this.ice.scale.set(1.2, 2.05, 1.1); this.ice.position.y = 0.95;
    this.tilt.rotation.order = 'YXZ';
    this.root.add(this.tilt, this.tag, this.shell, this.ice);
  }

  shot(): void { this.kick = 1; }
  setCrown(on: boolean): void { this.crown.visible = on; }

  update(p: Player, dt: number, isMe: boolean, time: number): void {
    this.root.visible = p.alive;
    if (!p.alive) return;
    this.root.position.set(p.rx, p.ry, p.rz);
    this.tag.visible = !isMe;
    let d = p.yaw - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += d * Math.min(1, 22 * dt);
    this.tilt.rotation.y = this.yaw;
    // Blink while the landing shield is up.
    this.tilt.visible = p.inv <= 0 || Math.sin(time * 26) > -0.5;

    const sp = Math.hypot(p.vx, p.vz), air = !p.grounded, flung = p.stun > 0.05 && sp > 6, dash = p.stun <= 0 && sp > 14;
    this.phase += dt * (2 + sp * 1.35);
    if (this.wasAir && !air) this.squash = 1;
    this.wasAir = air;
    this.squash = Math.max(0, this.squash - dt * 4);
    this.kick = Math.max(0, this.kick - dt * (p.weapon === 0 ? 3 : 6));
    if (flung && air) this.tumble += dt * 11;
    else { this.tumble = Math.atan2(Math.sin(this.tumble), Math.cos(this.tumble)); this.tumble *= Math.exp(-10 * dt); }
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), fwd = (p.vx * sin + p.vz * cos) / 9, side = (p.vx * cos - p.vz * sin) / 9;
    this.tilt.rotation.x = -this.tumble + (flung ? 0 : Math.max(-0.5, Math.min(0.5, fwd * (dash ? 0.28 : 0.16))));
    this.tilt.rotation.z = flung ? 0 : -Math.max(-0.35, Math.min(0.35, side * 0.12));
    // Tumble around the belly, not the feet.
    const h = 0.9 * Math.min(1, Math.abs(this.tumble)), rx = this.tilt.rotation.x;
    this.tilt.position.set(-Math.sin(rx) * h * sin, h - h * Math.cos(rx), -Math.sin(rx) * h * cos);
    const run = p.grounded ? Math.min(1, sp / 6) : 0, s = Math.sin(this.phase), breathe = Math.sin(time * 2.2 + p.id) * 0.006;
    // Knees bend on landing and a little in every stride; the hips drop with them.
    const dip = Math.sin(Math.min(1, this.squash) * Math.PI) * 0.2 + 0.03 + run * (0.05 + 0.035 * Math.cos(this.phase * 2));
    this.body.position.y = breathe - (air ? 0 : dip);
    this.body.rotation.set(run * 0.05, s * 0.09 * run, 0);

    if (this.heldId !== p.weapon) {
      if (this.held) this.grip.remove(this.held);
      this.held = heldModel(p.weapon);
      this.heldId = p.weapon;
      this.grip.add(this.held);
    }
    const glove = p.weapon === 0, by = this.body.position.y;
    this.grip.position.set(-0.27, 1.1 + by + s * 0.012 * run + p.pitch * 0.12, 0.4 - (glove ? 0 : this.kick * 0.13));
    this.grip.rotation.set(-p.pitch - (glove ? 0 : this.kick * 0.16), 0, 0);
    this.grip.scale.setScalar(p.weapon === SLIPPER ? 0.8 : 0.86);
    // The fist itself is what flies, so the hand is bare until it springs back.
    this.held!.visible = !(glove && this.kick > 0.45);
    const wild = flung || (air && p.vy < -12), two = !glove && p.weapon !== SLIPPER;
    this.hands.forEach((m, i) => {
      const k = m.userData.k as number, sh = this.at.set(k * 0.27, 1.27 + by, 0), to = m.position;
      if (k < 0) to.copy(this.grip.position).add(m.userData.off ?? (m.userData.off = new THREE.Vector3(0, -0.09, -0.08)));
      else if (wild) to.set(0.62, 1.5 + by + Math.sin(time * 19) * 0.2, Math.cos(time * 17) * 0.25);
      else if (two) to.set(-0.1, 1.04 + by + p.pitch * 0.2, 0.5);
      else to.set(0.33, 0.8 + by + Math.abs(s) * 0.08 * run, -s * 0.3 * run + 0.08);
      this.arms[i].reach(sh, to, k * 0.6, -0.7, -0.5);
    });
    this.feet.forEach((f, i) => {
      const k = f.userData.k as number, a = this.phase + (k > 0 ? Math.PI : 0);
      const dir = sp > 0.5 ? 1 / sp : 0, lz = (p.vx * sin + p.vz * cos) * dir, lx = (p.vx * cos - p.vz * sin) * dir, stride = Math.sin(a) * 0.36 * run;
      if (air) f.position.set(k * 0.13, wild ? 0.14 + Math.sin(time * 15 + k) * 0.12 : 0.16 + k * 0.08, wild ? Math.cos(time * 15 + k * 2) * 0.35 : -0.1 + k * 0.2);
      else f.position.set(k * 0.12 + stride * lx, Math.max(0, Math.cos(a)) * 0.2 * run, stride * lz + (run ? 0 : k * 0.05));
      f.rotation.x = air ? 0.4 : Math.max(0, -Math.sin(a)) * 0.55 * run;
      const hip = this.at.set(k * 0.11, 0.86 + by, 0), ankle = f.position;
      ankle.y += 0.12;
      this.legs[i].reach(hip, ankle, 0, 0, 1);
      ankle.y -= 0.12;
    });
    this.shell.visible = p.bubble > 0;
    this.shell.scale.setScalar(1.25 + Math.sin(time * 5) * 0.05);
    this.ice.visible = p.frozen > 0;
  }

  dispose(): void {
    this.root.removeFromParent();
    this.tag.material.map?.dispose();
    this.tag.material.dispose();
  }
}

// The maps. Every one is a floating island with a hill in the middle, open edges to be knocked
// off, and its own theme, layout and (sometimes) its own physics.

import {
  barrel, bush, car, crate, crates, fence, hill, house, islet, lamp, palm, pine, rock, shop,
  tower, trampoline, tree, type Builder, type Piece,
} from './kit';
import type { MapDef } from './types';

const DAY = { top: 0x3f9df2, bottom: 0xcdefff, cloud: 0xffffff, sun: 0xfff2d6, sunI: 2.6, amb: 0xbfdcff, ambI: 1.5 };

const downtown: MapDef = {
  id: 'downtown', name: 'Downtown', blurb: 'Taxis, towers and a very exposed crossroads.', swatch: ['#5b8def', '#ffd23f'],
  R: 31, spread: 1, extra: { n: 26, road: 7, of: [tower(6, 10, 6, 0x9fb4c8), tree(), car(0x4f7fd0), shop(6, 5, 0xe8d8c0, 0x3f7fd8, 'CAFE'), bush(), crates(), tree(0x6cc45c, 1.2), lamp(), house(6, 3.4, 5, 0xd8a080, 0x6a4a40)] }, gravity: 26, grip: 1, sky: DAY, ground: '#8fc96b', lip: 0x7bbb58, rock: 0x8d7b6d,
  paint: [
    { k: 'rect', x: 0, z: 0, w: 70, d: 11, c: '#d9d4c7' }, { k: 'rect', x: 0, z: 0, w: 11, d: 70, c: '#d9d4c7' },
    { k: 'rect', x: 0, z: 0, w: 70, d: 7.5, c: '#5d6372' }, { k: 'rect', x: 0, z: 0, w: 7.5, d: 70, c: '#5d6372' },
    { k: 'dash', x: 0, z: 0, w: 70, d: 0.3, c: '#ffe07a' }, { k: 'dash', x: 0, z: 0, w: 0.3, d: 70, c: '#ffe07a' },
    { k: 'circle', x: 0, z: 0, r: 8.5, c: '#e8e2d2' },
    { k: 'rect', x: 13, z: 13, w: 13, d: 13, c: '#c9c4b8' }, { k: 'rect', x: -13, z: -13, w: 13, d: 13, c: '#c9c4b8' },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0xd8d2c4, 0xc7c0b2, 0xb5dff0, 0xe8e2d4]));
    b.at(12, -12, 0, tower(7, 15, 7, 0x6f9fe8)).at(-12.5, 12, 0, tower(6.5, 11, 6.5, 0xf08a6a));
    b.at(-12, -11, 0, tower(6, 18, 6, 0xf2c45a)).at(-19, -10, 0, tower(4.5, 8, 5, 0x9a7be0));
    b.at(12.5, 12.5, 2, shop(8, 5.5, 0xf6e0c0, 0xe8483f, 'PIZZA'));
    b.at(20, -11, 1, shop(6, 5, 0xc7ecd8, 0x2fae8f, 'BOBA'));
    b.at(7.8, 14, 0, crates()).at(-7.6, -18, 0, crate());
    b.at(2, 17, 0, car(0xffc72e, true)).at(-2, -20, 2, car(0xe8483f)).at(18, 2, 1, car(0x46b97c)).at(-19, -2, 3, car(0xffc72e, true));
    for (const [x, z] of [[6, 7.5], [-6, 7.5], [6, -7.5], [-6, -7.5], [6.3, 21], [-6.3, -23]]) b.at(x, z, 0, lamp());
    b.at(20, 9, 0, tree()).at(-20, 8, 0, tree(0x6cc45c, 0.9)).at(-8, 21, 0, tree()).at(9, -21, 0, bush());
    b.at(-24, 1, 0, trampoline());
    b.at(0, 36.5, 0, islet(7, 5, 1.2, 0x7bbb58, 0x8d7b6d));
  },
};

const saloon: Piece = (b) => {
  b.box(0, 0, 0, 9, 4.4, 6, 0xc27b42);
  b.deco(0, 4.4, 2.9, 9.4, 2.2, 0.35, 0xe0a060);
  b.deco(0, 6.5, 2.9, 5, 0.7, 0.35, 0xe0a060);
  b.text(0, 5.5, 3.12, 6.5, 1.5, 'SALOON', 0x7a2b1c);
  b.box(0, 0, 4.2, 9, 0.35, 2.4, 0x9a6234);
  b.box(0, 3, 4.2, 9.2, 0.25, 2.6, 0x8a4f2a);
  for (const x of [-4.2, -1.5, 1.5, 4.2]) { b.deco(x, 0.35, 5.2, 0.2, 2.7, 0.2, 0x6f4220); }
  b.deco(0, 0.4, 3.02, 1.5, 1.7, 0.1, 0x7a3c20);
  for (const x of [-3, 3]) b.deco(x, 1.2, 3.02, 1.3, 1.1, 0.1, 0xffe6a0, { glow: true });
};
const waterTower: Piece = (b) => {
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) { b.deco(x, 0, z, 0.25, 4, 0.25, 0x7a4a28); b.hit(x, 0, z, 0.3, 4, 0.3); }
  b.cyl(0, 4, 0, 1.9, 2.6, 0xb87440, { solid: true });
  b.cyl(0, 6.6, 0, 2.2, 1.3, 0x8a4326, { top: 0.05 });
  b.cyl(0, 4.6, 0, 1.95, 0.15, 0x59504a, { noLine: true });
};
const cactus = (s = 1): Piece => (b) => {
  const c = 0x4f9d4a;
  b.cyl(0, 0, 0, 0.38 * s, 2.6 * s, c); b.ball(0, 2.6 * s, 0, 0.38 * s, 0.38 * s, 0.38 * s, c);
  b.hit(0, 0, 0, 0.7 * s, 2.8 * s, 0.7 * s);
  for (const k of [-1, 1]) {
    const y = (k > 0 ? 1.1 : 1.5) * s;
    b.cyl(k * 0.55 * s, y - 0.2 * s, 0, 0.22 * s, 0.7 * s, c, { rz: Math.PI / 2 });
    b.cyl(k * 0.9 * s, y, 0, 0.22 * s, 0.9 * s, c); b.ball(k * 0.9 * s, y + 0.9 * s, 0, 0.22 * s, 0.22 * s, 0.22 * s, c);
  }
  b.ball(0, 3 * s, 0, 0.2 * s, 0.15 * s, 0.2 * s, 0xff6fa5);
};
const wagon: Piece = (b) => {
  b.box(0, 0.6, 0, 2, 0.8, 3.6, 0xa5673a);
  b.cyl(0, 0.7, 0, 1.15, 3.3, 0xfaf0dc, { rx: Math.PI / 2 });
  b.hit(0, 1.4, 0, 2, 0.6, 3.3);
  for (const x of [-1.1, 1.1]) for (const z of [-1.2, 1.2]) b.torus(x, 0.6, z, 0.55, 0.1, 0x6f4220, { ry: Math.PI / 2 });
};

const gulch: MapDef = {
  id: 'gulch', name: 'Dusty Gulch', blurb: 'High noon. This island is not big enough for all of you.', swatch: ['#e0a060', '#c2502e'],
  R: 30, spread: 1, extra: { n: 28, of: [house(6, 3.4, 5, 0xc79a62, 0x7a3c26), cactus(1.1), barrel(), rock(0xb5623a, 1.5), wagon, crates(), cactus(0.8), fence(5, 0x9a6234), shop(6, 5, 0xcfa070, 0x5f7a4a, 'JAIL')] }, gravity: 26, grip: 1,
  sky: { top: 0xf08a4a, bottom: 0xffe6b0, cloud: 0xfff0dc, sun: 0xffd9a0, sunI: 2.8, amb: 0xffd8b0, ambI: 1.4 },
  ground: '#e6b873', lip: 0xd9a55c, rock: 0xb5623a,
  paint: [
    { k: 'speckle', c: '#d6a35e', n: 160, r: 0.6 }, { k: 'rect', x: 0, z: 0, w: 60, d: 8, c: '#f0cc90', r: 4 },
    { k: 'rect', x: 0, z: 0, w: 1, d: 60, c: '#8a5a35' }, { k: 'dash', x: 0.8, z: 0, w: 0.2, d: 60, c: '#9aa0a8' },
    { k: 'circle', x: 0, z: 0, r: 7.5, c: '#dba765' },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0xd08a4e, 0xc2703c, 0xb55f34, 0xd89a5a]));
    b.at(-13, -9.5, 0, saloon).at(12.5, 10, 2, house(6.5, 3.4, 5, 0xe3c08a, 0x9a4a2c, 0xffe6a0, true));
    b.at(13, -11, 0, shop(7, 5, 0xd9b27c, 0x8f3b26, 'BANK')).at(-12, 12, 0, waterTower);
    b.at(-6, 16, 1, wagon).at(20, -1, 0, wagon).at(5.5, -15, 0, crates()).at(-19, 3, 0, crates());
    b.at(6.5, 7, 0, barrel()).at(7.7, 7.4, 0, barrel(0xc2703c)).at(-7, -6, 0, barrel()).at(8, -7.4, 0, barrel());
    b.at(-22, -9, 0, cactus(1.2)).at(21, 12, 0, cactus()).at(4, 22, 0, cactus(1.1)).at(-3, -22, 0, cactus()).at(22, -9, 0, cactus(0.8));
    b.at(-21, 11, 0, rock(0xc2703c, 1.6)).at(14, 19, 0, rock(0xb5623a, 1.3)).at(12, -20, 1, fence(5, 0x9a6234)).at(-14, 20, 0, fence(5, 0x9a6234));
    b.at(35.5, 4, 0, islet(6, 6, 1.4, 0xd9a55c, 0xb5623a));
  },
};

const pagoda = (tiers: number, s = 6): Piece => (b) => {
  let w = s, y = 0;
  for (let i = 0; i < tiers; i++) {
    b.box(0, y, 0, w, 2.6, w, 0xfaf2e4);
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.deco((x * w) / 2, y, (z * w) / 2, 0.3, 2.6, 0.3, 0xc8372e, { noLine: true });
    for (const z of [-1, 1]) { b.deco(0, y + 0.3, (z * w) / 2, w * 0.4, 1.7, 0.1, 0xffe9a8, { glow: true }); b.deco((z * w) / 2, y + 0.3, 0, 0.1, 1.7, w * 0.4, 0xffe9a8, { glow: true }); }
    b.cyl(0, y + 2.6, 0, w * 0.98, 0.95, 0x35506b, { top: 0.5, seg: 4, ry: Math.PI / 4 });
    y += 3.3; w *= 0.76;
  }
  b.cyl(0, y - 0.1, 0, 0.15, 1.6, 0xffc83d, { top: 0.2 });
};
const torii: Piece = (b) => {
  for (const x of [-2.4, 2.4]) { b.cyl(x, 0, 0, 0.28, 4.4, 0xe0402f); b.hit(x, 0, 0, 0.55, 4.4, 0.55); }
  b.deco(0, 3.4, 0, 5.4, 0.32, 0.3, 0xe0402f); b.box(0, 4.4, 0, 6.8, 0.45, 0.6, 0xe0402f); b.deco(0, 4.82, 0, 7.2, 0.2, 0.75, 0x2c3a4a);
};
const lantern: Piece = (b) => {
  b.box(0, 0, 0, 0.9, 0.3, 0.9, 0x9aa3a8); b.cyl(0, 0.3, 0, 0.2, 0.9, 0x9aa3a8); b.deco(0, 1.2, 0, 0.6, 0.5, 0.6, 0xffd98a, { glow: true });
  b.cyl(0, 1.7, 0, 0.75, 0.45, 0x7d868c, { top: 0.2, seg: 4, ry: Math.PI / 4 }); b.hit(0, 0.3, 0, 0.6, 1.8, 0.6);
};

const sakura: MapDef = {
  id: 'sakura', name: 'Sakura Town', blurb: 'Peaceful gardens. Not for long.', swatch: ['#ff9ec4', '#c8372e'],
  R: 30, spread: 1, extra: { n: 28, of: [house(6, 3, 5, 0xfaf2e4, 0x35506b, 0xffe9a8, true), tree(0xff9ec4, 1.1, 0x6f4a3c), lantern, bush(0x6db85a), tree(0x7fbf5a, 1), rock(0x8f97a0, 1.1), crates()] }, gravity: 26, grip: 1,
  sky: { top: 0x7fb8f5, bottom: 0xffe3ee, cloud: 0xfff5fa, sun: 0xfff0e0, sunI: 2.5, amb: 0xffdcec, ambI: 1.5 },
  ground: '#9ed47a', lip: 0x86c263, rock: 0x8c8796,
  paint: [
    { k: 'speckle', c: '#ffc3da', n: 260, r: 0.35 }, { k: 'rect', x: 0, z: 0, w: 5, d: 62, c: '#e6dcc8' }, { k: 'rect', x: 0, z: 0, w: 62, d: 4, c: '#e6dcc8' },
    { k: 'circle', x: 0, z: 0, r: 8, c: '#efe6d3' }, { k: 'circle', x: 13, z: 12, r: 6, c: '#6cc5e6' }, { k: 'circle', x: 13, z: 12, r: 5.2, c: '#8ad6f0' },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0xd8cfbc, 0xc9bfaa, 0xc8372e, 0xf2e8d4]));
    b.at(-13, -12, 0, pagoda(4)).at(14, -13, 0, pagoda(2, 7)).at(-15, 11, 1, house(7, 3, 5, 0xfaf2e4, 0x35506b, 0xffe9a8, true));
    b.at(0, 14, 0, torii).at(0, 20, 0, torii).at(0, -17, 0, torii).at(20, 0, 1, torii);
    b.at(13, 12, 0, (k) => { k.box(0, 0.7, 0, 2.4, 0.3, 6, 0xd84a3a); for (const s of [-1, 1]) { k.box(0, 0.35, s * 3.6, 2.4, 0.3, 1.4, 0xc8372e); k.deco(s * 1.15, 1, 0, 0.14, 0.7, 6, 0xc8372e); } });
    for (const [x, z, s] of [[-7, 9, 1.1], [8, -6, 1], [-20, 2, 1.2], [21, 6, 1], [6, 21, 1.1], [-7, -21, 1], [-8, 20, 0.9]]) b.at(x, z, 0, tree(0xff9ec4, s, 0x6f4a3c));
    for (const [x, z] of [[4, 8.6], [-4, 8.6], [4, -9], [-4, -9], [-9, 3.4], [9.5, 3.4]]) b.at(x, z, 0, lantern);
    b.at(20, -5, 0, rock(0x8f97a0, 1.2)).at(-21, -5, 0, rock(0x8f97a0)).at(10, -21, 0, bush(0x6db85a));
    b.at(-36, 0, 0, islet(6, 7, 1, 0x86c263, 0x8c8796));
  },
};

const igloo: Piece = (b) => {
  b.ball(0, 0, 0, 2.8, 2.5, 2.8, 0xf2fbff); b.cyl(0, 0, 2.7, 1, 1.2, 0xdff3fd, { rx: Math.PI / 2 }); b.ball(0, 0.5, 3.32, 0.65, 0.75, 0.1, 0x3d5a78, { noLine: true });
  b.hit(0, 0, 0, 5, 1.1, 5); b.hit(0, 1.1, 0, 3.6, 0.9, 3.6); b.hit(0, 0, 2.9, 1.6, 1.1, 1);
};
const snowman: Piece = (b) => {
  b.ball(0, 0.65, 0, 0.85, 0.8, 0.85, 0xffffff); b.ball(0, 1.7, 0, 0.6, 0.58, 0.6, 0xffffff); b.ball(0, 2.5, 0, 0.43, 0.42, 0.43, 0xffffff);
  b.cyl(0, 2.45, 0.6, 0.09, 0.5, 0xff8a2e, { rx: Math.PI / 2, top: 0.1 }); b.cyl(0, 2.8, 0, 0.55, 0.08, 0x2c3140); b.cyl(0, 2.85, 0, 0.34, 0.55, 0x2c3140);
  for (const x of [-0.15, 0.15]) b.ball(x, 2.6, 0.38, 0.06, 0.06, 0.06, 0x20242e); b.torus(0, 2.12, 0, 0.42, 0.12, 0xe8483f, { rx: Math.PI / 2 });
  b.hit(0, 0, 0, 1.2, 2.6, 1.2);
};
const cocoa: Piece = (b) => { b.cyl(0, 0, 0, 1.5, 2, 0xe8483f, { solid: true }); b.cyl(0, 1.95, 0, 1.3, 0.12, 0x6b3a22, { noLine: true }); b.torus(1.6, 1, 0, 0.55, 0.18, 0xe8483f); for (const [x, z] of [[0.4, 0.2], [-0.4, 0.4], [0, -0.5]]) b.deco(x, 2, z, 0.5, 0.3, 0.5, 0xffffff); };

const frost: MapDef = {
  id: 'frost', name: 'Frostbite Village', blurb: 'The ground is ice. So are your chances.', swatch: ['#9fdcff', '#e8483f'],
  R: 30, spread: 1, extra: { n: 28, of: [house(6, 3, 5, 0xa86a48, 0xffffff, 0xffe08a, true), pine(0x3f8f7a, 1.2), crate(1.4, 0x9ed9f5), pine(0x3f8f7a, 0.9), rock(0xa9c8de, 1.3), snowman, pine(0x357a6a, 1.4)] }, gravity: 26, grip: 0.24,
  sky: { top: 0x5aa0e0, bottom: 0xeaf8ff, cloud: 0xffffff, sun: 0xfff4e6, sunI: 1.75, amb: 0xbcdcff, ambI: 1.25 },
  ground: '#eef8ff', lip: 0xffffff, rock: 0x7fa6c9,
  paint: [
    { k: 'circle', x: 0, z: 0, r: 15, c: '#c4e8fb' }, { k: 'circle', x: 0, z: 0, r: 13.5, c: '#aee0fa' }, { k: 'speckle', c: '#ffffff', n: 140, r: 0.7 },
    { k: 'rect', x: 20, z: 0, w: 14, d: 4, c: '#d5eefa', r: 2 }, { k: 'rect', x: -20, z: 0, w: 14, d: 4, c: '#d5eefa', r: 2 },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0xd5f1ff, 0xbfe6fb, 0xa9dbf7, 0xffffff], 9));
    b.at(-14, -11, 1, house(7, 3.2, 5.5, 0xb5714a, 0xffffff, 0xffe08a, true)).at(14, 12, 3, house(6, 3, 5, 0xc27b52, 0xffffff, 0xffe08a, true));
    b.at(-14, 13, 1, igloo).at(15, -12, 3, igloo).at(9, 2, 0, snowman).at(-10, -1, 0, snowman).at(2, -21, 0, cocoa);
    for (const [x, z, s] of [[-21, 5, 1.2], [21, -4, 1.1], [7, 20, 1.2], [-6, 21, 1], [-20, -4, 1], [9, -19, 1.1], [-7, -20, 1.2], [21, 6, 0.9]]) b.at(x, z, 0, pine(0x3f8f7a, s));
    b.at(-6, 10, 0, crate(1.4, 0x9ed9f5)).at(7, -9, 0, crate(1.4, 0x9ed9f5)).at(8.5, 9.5, 0, crates(0xa9dff7)).at(4, 16, 1, fence(4, 0xb5714a));
    b.at(0, 36, 0, islet(8, 5, 0.9, 0xffffff, 0x7fa6c9));
  },
};

const cane = (c = 0xe8483f): Piece => (b) => {
  for (let i = 0; i < 6; i++) b.cyl(0, i * 0.6, 0, 0.28, 0.6, i % 2 ? 0xffffff : c, { noLine: true });
  for (let i = 0; i < 5; i++) { const a = (i / 4) * Math.PI; b.ball(0.7 - Math.cos(a) * 0.7, 3.6 + Math.sin(a) * 0.7, 0, 0.32, 0.32, 0.32, i % 2 ? 0xffffff : c, { noLine: true }); }
  b.hit(0, 0, 0, 0.55, 3.6, 0.55);
};
const lolly = (c: number): Piece => (b) => { b.cyl(0, 0, 0, 0.12, 2.4, 0xffffff); b.cyl(0, 2.5, 0, 1.2, 0.4, c, { rx: Math.PI / 2 }); b.torus(0, 2.7, 0.2, 0.75, 0.1, 0xffffff, { noLine: true }); b.torus(0, 2.7, 0.2, 0.35, 0.1, 0xffffff, { noLine: true }); b.hit(0, 0, 0, 0.4, 3, 0.4); };
const gumdrop = (c: number, s = 1): Piece => (b) => { b.ball(0, 0.4 * s, 0, 1.2 * s, 1.2 * s, 1.2 * s, c, { m: 'plain' }); b.hit(0, 0, 0, 1.8 * s, 1.4 * s, 1.8 * s, 15); };
const gingerbread: Piece = (b) => {
  b.box(0, 0, 0, 7, 3.4, 5.5, 0xb8713a); b.wedge(0, 3.4, 0, 8, 2.4, 6.8, 0xfff4f8); b.hit(0, 3.4, 0, 7, 1, 2.8);
  b.deco(0, 0, 2.76, 1.3, 2.1, 0.1, 0xff6fa5); for (const x of [-2.2, 2.2]) { b.deco(x, 1.1, 2.76, 1.1, 1.1, 0.1, 0xfff2a8, { glow: true }); }
  for (let i = 0; i < 8; i++) b.ball(-3.5 + i, 3.4, 3.2, 0.25, 0.25, 0.25, [0xe8483f, 0x46c98a, 0xffd23f, 0x7a6cf0][i % 4]);
};
const cupcake: Piece = (b) => { b.cyl(0, 0, 0, 1.6, 1.8, 0xffb27a, { top: 1.25, solid: true }); b.ball(0, 2.1, 0, 2, 0.9, 2, 0xff9ec4); b.ball(0, 2.9, 0, 1.3, 0.75, 1.3, 0xffb8d4); b.ball(0, 3.75, 0, 0.35, 0.35, 0.35, 0xe8283f); b.hit(0, 1.8, 0, 2.6, 1, 2.6, 15); };

const candy: MapDef = {
  id: 'candy', name: 'Candy Kingdom', blurb: 'Gumdrops are bouncy. Use them.', swatch: ['#ff8fc0', '#8ef0d0'],
  R: 29, spread: 1, extra: { n: 26, of: [cupcake, cane(), gumdrop(0x46c98a), lolly(0xff6fa5), crates(0xffa8cc), cane(0x46c98a), gumdrop(0xffb02e, 1.3), lolly(0x7a9cf0)] }, gravity: 25, grip: 1,
  sky: { top: 0xb58cf5, bottom: 0xffe0f2, cloud: 0xffd6ec, sun: 0xfff0f5, sunI: 2.0, amb: 0xffd0ee, ambI: 1.35 },
  ground: '#a8efcf', lip: 0xfff0f8, rock: 0xc77f52,
  paint: [
    { k: 'circle', x: 0, z: 0, r: 22, c: '#ffd0e6' }, { k: 'circle', x: 0, z: 0, r: 18, c: '#fff3f9' }, { k: 'circle', x: 0, z: 0, r: 13, c: '#ffd0e6' }, { k: 'circle', x: 0, z: 0, r: 8.5, c: '#fff3f9' },
    { k: 'speckle', c: '#ff8fc0', n: 60, r: 0.3 }, { k: 'speckle', c: '#ffd23f', n: 60, r: 0.3 }, { k: 'speckle', c: '#7a9cf0', n: 60, r: 0.3 },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0x8a5232, 0xff9ec4, 0xfff3f9, 0xff7fb4], 9.5));
    b.at(-13, -11, 0, gingerbread).at(13, 11, 2, gingerbread).at(13, -12, 0, cupcake).at(-13, 12, 0, cupcake);
    b.at(9, 1, 0, gumdrop(0x46c98a)).at(-9, -1, 0, gumdrop(0xffb02e)).at(1, 11, 0, gumdrop(0x7a6cf0, 1.2)).at(-1, -12, 0, gumdrop(0xe8483f, 1.2));
    for (const [x, z, q] of [[7, 7, 0], [-7, 7, 1], [7, -7, 3], [-7, -7, 2], [20, 3, 0], [-20, -3, 2]]) b.at(x, z, q, cane(q % 2 ? 0x46c98a : 0xe8483f));
    b.at(19, -5, 0, lolly(0xff6fa5)).at(-19, 5, 1, lolly(0x7a9cf0)).at(5, 20, 0, lolly(0xffd23f)).at(-6, -20, 0, lolly(0x46c98a)).at(-6, 19, 0, lolly(0xff8a3d));
    b.at(8, -19, 0, crates(0xffa8cc));
    b.at(35, 0, 0, islet(6, 7, 1.5, 0xff9ec4, 0xc77f52)).at(-35, 0, 0, islet(6, 7, 1.5, 0x8ef0d0, 0xc77f52));
  },
};

const ship: Piece = (b) => {
  b.box(0, 0, 0, 5, 2, 12, 0x9a5c30); b.deco(0, 1.7, 0, 5.5, 0.35, 12.5, 0x6f3f20);
  b.box(0, 2, -4.6, 5, 1.5, 2.8, 0xa5673a); b.cyl(0, 0, 6.2, 2.5, 2, 0x9a5c30, { seg: 3, ry: Math.PI }); b.hit(0, 0, 6.8, 2.6, 2, 1.8);
  b.cyl(0, 2, 0.5, 0.2, 8.5, 0x6f4220); b.hit(0, 2, 0.5, 0.4, 8.5, 0.4);
  b.deco(0, 5, 0.75, 5.5, 4, 0.15, 0xfaf0dc, { rx: 0.08 }); b.deco(0, 9.8, 0.5, 0.05, 1, 1.6, 0x20242e);
  b.box(0, 0, -7, 2.2, 0.5, 2, 0x8a5a35); b.box(3.2, 0, 2, 1.4, 0.55, 2, 0x8a5a35); b.box(3, 0, 0, 1, 1.05, 2, 0x8a5a35); b.box(2.9, 0, -2, 0.8, 1.55, 2, 0x8a5a35);
};
const cannon: Piece = (b) => { b.box(0, 0, 0, 1.2, 0.7, 1.5, 0x7a4a28); b.cyl(0, 0.2, 0.4, 0.4, 2.2, 0x33384a, { rx: Math.PI / 2 - 0.2 }); b.hit(0, 0.7, 0.3, 0.7, 0.6, 1.8); };
const chest: Piece = (b) => { b.box(0, 0, 0, 1.8, 0.9, 1.2, 0x9a5c30); b.cyl(0, 0, 0, 0.6, 1.8, 0xb8713a, { rz: Math.PI / 2, top: 1 }); b.ball(0, 1, 0, 0.7, 0.35, 0.4, 0xffd23f, { glow: true }); };
const fort: Piece = (b) => { b.box(0, 0, 0, 6, 4.5, 6, 0xcbb994); for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || z) b.deco(x * 2.5, 4.5, z * 2.5, 1, 0.9, 1, 0xb8a682); b.deco(0, 0, 3, 1.6, 2.6, 0.12, 0x6f4220); b.cyl(0, 4.5, 0, 0.1, 4, 0x6f4220); b.deco(0.9, 7.2, 0, 1.8, 1.1, 0.06, 0x20242e); };

const cove: MapDef = {
  id: 'cove', name: 'Pirate Cove', blurb: 'Walk the plank, or be made to.', swatch: ['#2fb8c9', '#f0d28a'],
  R: 31, spread: 1, extra: { n: 28, of: [house(5.5, 3, 5, 0xe8d3a0, 0x5fa04a), palm(), barrel(), crates(), palm(0.2), rock(0xb5a184, 1.2), cannon, chest] }, gravity: 26, grip: 1, sky: { ...DAY, top: 0x2f9be0, bottom: 0xc9f7f2 }, ground: '#f3dc9c', lip: 0xe8c87c, rock: 0xa8825a,
  paint: [
    { k: 'speckle', c: '#e6c882', n: 200, r: 0.5 }, { k: 'circle', x: 15, z: 11, r: 8.5, c: '#fff4cf' }, { k: 'circle', x: 15, z: 11, r: 7.6, c: '#4fd0dc' },
    { k: 'circle', x: -10, z: -9, r: 8, c: '#a5d873' }, { k: 'circle', x: -16, z: 8, r: 6, c: '#a5d873' }, { k: 'rect', x: 0, z: -14, w: 3, d: 34, c: '#dcbf85', r: 1 },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0xe8c87c, 0xa5d873, 0x8fc95f, 0xc9ad72]));
    b.at(15, 11, 1, ship).at(-13, -12, 0, fort).at(13, -13, 0, house(6, 3, 5, 0xe8d3a0, 0x5fa04a));
    b.at(-16, 9, 0, crates()).at(6, -9, 0, crates()).at(-7, 8, 0, barrel()).at(-8.2, 8.5, 0, barrel(0xc2703c)).at(20, -4, 0, barrel());
    b.at(-5, -19, 2, cannon).at(5, -21, 2, cannon).at(-22, -2, 3, cannon).at(2, 9, 0, chest).at(-19, -7, 1, chest);
    for (const [x, z, q] of [[-9, 18, 0], [-21, 5, 1], [21, -9, 2], [9, -5, 3], [1, 21, 0], [-7, -5, 1], [-20, 13, 0]]) b.at(x, z, q, palm());
    // The plank: narrow, long and a terrible place to stand.
    b.at(0, 34, 0, (k) => { k.box(0, -0.3, 0, 1.8, 0.3, 14, 0xb87b3e); }).at(-12, 21, 0, rock(0xb5a184, 1.3)).at(20, -15, 0, rock(0xb5a184));
    b.at(0, 41.5, 0, islet(6, 6, 0, 0xe8c87c, 0xa8825a));
  },
};

const NEON = [0xff3fa4, 0x3fe0ff, 0xb45cff, 0xffe14d, 0x4dff9a];
const neonTower = (w: number, h: number, d: number, i: number, sign?: string): Piece => (b) => {
  b.box(0, 0, 0, w, h, d, 0x34305c); const c = NEON[i % 5], e = NEON[(i + 1) % 5];
  windows2(b, w, d, h, e);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.deco((x * w) / 2, 0, (z * d) / 2, 0.16, h, 0.16, c, { glow: true });
  b.deco(0, h, 0, w + 0.25, 0.22, d + 0.25, c, { glow: true });
  if (sign) { b.deco(0, h * 0.5, d / 2 + 0.12, w * 0.8, 1.6, 0.2, 0x1a1730); b.text(0, h * 0.5 + 0.8, d / 2 + 0.25, w * 0.75, 1.3, sign, c, { glow: true }); }
};
function windows2(b: Builder, w: number, d: number, h: number, c: number) {
  for (let y = 1.2; y < h - 0.8; y += 1.5) for (const s of [-1, 1]) { b.deco(0, y, (s * d) / 2, w * 0.8, 0.28, 0.08, c, { glow: true }); b.deco((s * w) / 2, y + 0.5, 0, 0.08, 0.28, d * 0.8, c, { glow: true }); }
}
const hover = (i: number): Piece => (b) => { b.deco(0, 0.5, 0, 2, 0.6, 4, 0x4a4580); b.ball(0, 1.15, 0, 0.9, 0.5, 1.4, NEON[(i + 2) % 5], { m: 'metal' }); b.deco(0, 0.35, 0, 1.8, 0.12, 3.8, NEON[i], { glow: true }); b.hit(0, 0, 0, 2, 1.2, 4); };

const neon: MapDef = {
  id: 'neon', name: 'Neon Nights', blurb: 'A city that never sleeps, mostly because it is falling.', swatch: ['#ff3fa4', '#3fe0ff'],
  R: 31, spread: 1, extra: { n: 24, road: 7, of: [neonTower(5, 9, 5, 1, 'HOTEL'), crates(0x6a5cc0), lamp(0x5a4fa0, 0x3fe0ff), neonTower(4.5, 6, 4.5, 3), hover(2), trampoline(0xb45cff), lamp(0x5a4fa0, 0xff3fa4)] }, gravity: 26, grip: 1,
  sky: { top: 0x120a3a, bottom: 0x8a2f9a, cloud: 0x5a3a9a, sun: 0xb8a8ff, sunI: 2.0, amb: 0x9a7cff, ambI: 1.9, stars: true },
  ground: '#3b3768', lip: 0x5a4fa0, rock: 0x3a3060,
  paint: [
    { k: 'rect', x: 0, z: 0, w: 70, d: 8, c: '#2a2750' }, { k: 'rect', x: 0, z: 0, w: 8, d: 70, c: '#2a2750' },
    { k: 'rect', x: 0, z: 4, w: 70, d: 0.25, c: '#3fe0ff' }, { k: 'rect', x: 0, z: -4, w: 70, d: 0.25, c: '#ff3fa4' },
    { k: 'rect', x: 4, z: 0, w: 0.25, d: 70, c: '#ff3fa4' }, { k: 'rect', x: -4, z: 0, w: 0.25, d: 70, c: '#3fe0ff' },
    { k: 'circle', x: 0, z: 0, r: 8.6, c: '#ffe14d' }, { k: 'circle', x: 0, z: 0, r: 8.3, c: '#2a2750' },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0x4a4580, 0x6a5cc0, 0x4a4580, 0xff3fa4]));
    b.at(-12, -12, 0, neonTower(7, 17, 7, 0, 'NOODLES')).at(12.5, -11, 0, neonTower(6, 12, 6, 1, 'ARCADE')).at(12, 12, 2, neonTower(7, 9, 6, 2, 'KARAOKE')).at(-12, 13, 2, neonTower(6, 14, 6, 4, 'ROBOTS'));
    b.at(-20, -8, 0, neonTower(4, 6, 4, 3)).at(20, 9, 0, neonTower(4, 7, 4, 1));
    b.at(1.8, 17, 0, hover(0)).at(-17, 1.8, 1, hover(1)).at(17, -1.8, 3, hover(4)).at(-1.8, -20, 2, hover(3));
    b.at(6.5, 7.8, 0, crates(0x6a5cc0)).at(-7, -7.6, 0, crate(1.4, 0x6a5cc0)).at(6, -20, 0, crates(0x6a5cc0));
    for (const [x, z, i] of [[6, -6.5, 0], [-6, 6.5, 1], [6, 21, 2], [-6, -19, 3], [-20, 7, 4], [20, -6.5, 0]]) b.at(x, z, 0, lamp(0x5a4fa0, NEON[i]));
    b.at(-24, 1.5, 0, trampoline(0x3fe0ff)).at(24, 0, 0, trampoline(0xff3fa4));
    b.at(0, -36.5, 0, islet(6, 5, 2, 0x5a4fa0, 0x3a3060));
  },
};

const grave = (i: number): Piece => (b) => { b.box(0, 0, 0, 1.2, 1.3, 0.4, 0x9a9fb5); b.cyl(0, 1.1, 0, 0.6, 0.4, 0x9a9fb5, { rx: Math.PI / 2 }); b.text(0, 1, 0.22, 0.9, 0.5, ['RIP', 'OOPS', 'BONK'][i % 3], 0x3d4058); };
const pumpkin = (s = 1): Piece => (b) => {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.ball(Math.cos(a) * 0.35 * s, 0.6 * s, Math.sin(a) * 0.35 * s, 0.6 * s, 0.62 * s, 0.6 * s, 0xff8a2e, { noLine: i > 0 }); }
  b.cyl(0, 1.1 * s, 0, 0.12 * s, 0.4 * s, 0x5a8a3a); for (const x of [-0.3, 0.3]) b.ball(x * s, 0.75 * s, 0.9 * s, 0.13 * s, 0.17 * s, 0.08 * s, 0xfff07a, { glow: true });
  b.deco(0, 0.35 * s, 0.9 * s, 0.7 * s, 0.13 * s, 0.1 * s, 0xfff07a, { glow: true }); b.hit(0, 0, 0, 1.6 * s, 1.15 * s, 1.6 * s);
};
const manor: Piece = (b) => {
  b.box(0, 0, 0, 8, 5, 6, 0x5b4a78); b.wedge(0, 5, 0, 9, 3, 7, 0x322a48); b.box(3.2, 0, 1.8, 3, 8, 3, 0x66548a); b.cyl(3.2, 8, 1.8, 2.5, 3.6, 0x322a48, { top: 0.02, seg: 4, ry: Math.PI / 4 });
  b.deco(-0.8, 0, 3, 1.4, 2.4, 0.12, 0x2a1f38); for (const [x, y] of [[-2.8, 1.2], [-2.8, 3.3], [-0.8, 3.3]]) b.deco(x, y, 3, 1, 1.1, 0.12, 0xffd23f, { glow: true }); b.deco(3.2, 5.6, 3.3, 0.9, 1.3, 0.12, 0xffd23f, { glow: true });
};
const deadTree: Piece = (b) => { b.cyl(0, 0, 0, 0.35, 3.2, 0x4a3a4a, { top: 0.5 }); for (const [x, r] of [[0.55, -0.8], [-0.5, 0.7]]) b.cyl(x, 2.2, 0, 0.14, 1.7, 0x4a3a4a, { rz: r, top: 0.4 }); b.hit(0, 0, 0, 0.6, 3.2, 0.6); };

const hollow: MapDef = {
  id: 'hollow', name: 'Haunted Hollow', blurb: 'The graves are empty. There is room for you.', swatch: ['#7a5cc0', '#ff8a2e'],
  R: 29, spread: 1, extra: { n: 30, of: [deadTree, grave(0), pumpkin(1.1), house(5, 3, 4.5, 0x6a5a80, 0x322a48, 0xffd23f, true), grave(1), rock(0x7d7890, 1.2), deadTree, grave(2), crates(0x7a6a8a)] }, gravity: 25, grip: 1,
  sky: { top: 0x1a1440, bottom: 0x7a5aa0, cloud: 0x6a5a90, sun: 0xc8d4ff, sunI: 2.1, amb: 0xa090d8, ambI: 1.8, stars: true },
  ground: '#6d8f6a', lip: 0x5a7d5c, rock: 0x57506e,
  paint: [
    { k: 'speckle', c: '#5d7d5c', n: 180, r: 0.7 }, { k: 'rect', x: 0, z: 4, w: 4, d: 52, c: '#8d8478', r: 1 }, { k: 'rect', x: 0, z: 0, w: 50, d: 3.4, c: '#8d8478', r: 1 }, { k: 'circle', x: 0, z: 0, r: 7.6, c: '#8d8478' },
    { k: 'circle', x: 14, z: 12, r: 5, c: '#8ee05a' },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0x7d7890, 0x6b667f, 0x8a849e, 0x5a5570], 9.5));
    b.at(-11.5, -12.5, 0, manor).at(13, -11, 3, house(5.5, 3, 5, 0x6a5a80, 0x322a48, 0xffd23f, true));
    let i = 0; for (const [x, z] of [[-9, 9], [-12, 9], [-15, 9], [-9, 13], [-12, 13], [-15, 13], [-12, 17]]) b.at(x, z, 0, grave(i++));
    b.at(7, 7.5, 0, pumpkin(1.2)).at(6, -8, 1, pumpkin()).at(-7.5, 5, 3, pumpkin()).at(20, 4, 3, pumpkin(1.6)).at(-19, -3, 1, pumpkin(1.5)).at(-2, 21, 0, pumpkin());
    b.at(9, 18, 0, deadTree).at(-20, 5, 1, deadTree).at(19, -5, 0, deadTree).at(5, -20, 1, deadTree).at(19, 14, 0, deadTree);
    b.at(12, 5, 0, crates(0x7a6a8a)).at(-8, -21, 0, fence(5, 0x3a3450)).at(8, -19, 0, fence(4, 0x3a3450)); for (const [x, z] of [[3, 9], [-3, 9], [10, 2.6], [-10, 2.6]]) b.at(x, z, 0, lamp(0x3a3450, 0x9affa0));
    b.at(0, 34.5, 0, islet(6, 5, 0.8, 0x5a7d5c, 0x57506e));
  },
};

const rocket: Piece = (b) => {
  b.cyl(0, 1.2, 0, 1.4, 6, 0xf4f6fb, { solid: true }); b.cyl(0, 7.2, 0, 1.4, 2.4, 0xe8483f, { top: 0.05 }); b.cyl(0, 0.3, 0, 1, 0.9, 0x59607a, { top: 1.3 }); b.hit(0, 0, 0, 2, 1.2, 2);
  b.ball(0, 5, 1.3, 0.55, 0.55, 0.2, 0x7fd8ff); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.deco(Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7, 1.1, 2.4, 0.25, 0xe8483f, { ry: -a }); }
};
const dome = (c: number): Piece => (b) => { b.cyl(0, 0, 0, 3, 1, 0xd5dbe8); b.ball(0, 1, 0, 2.8, 2.3, 2.8, c, { m: 'metal' }); b.deco(0, 0, 2.9, 1.5, 2, 0.6, 0xe8ecf5); b.hit(0, 0, 0, 5.2, 1, 5.2); b.hit(0, 1, 0, 4.2, 1.5, 4.2); };
const crater = (r: number): Piece => (b) => { b.torus(0, 0.05, 0, r, 0.35, 0xb5b8c9, { rx: Math.PI / 2 }); };
const rover: Piece = (b) => { b.box(0, 0.5, 0, 1.8, 0.5, 3, 0xf0b83f); b.deco(0, 1, 0.7, 0.2, 1.1, 0.2, 0x8a93a5); b.ball(0, 2.2, 0.7, 0.6, 0.25, 0.6, 0xffffff); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(x, 0.12, z, 0.45, 0.35, 0x3a4052, { rz: Math.PI / 2 }); };

const moon: MapDef = {
  id: 'moon', name: 'Moon Base', blurb: 'Low gravity. Every hit goes a lot further than you think.', swatch: ['#c9cde0', '#5b4bd6'],
  R: 32, spread: 1, extra: { n: 26, of: [rock(0xa5a9bf, 1.5), dome(0xffd9a0), crates(0x8a93b5), rock(0xb5b8c9, 1), rover, rock(0x9da2bb, 2)] }, gravity: 13, grip: 0.8,
  sky: { top: 0x05061a, bottom: 0x2a2f6a, cloud: 0x3d447f, sun: 0xffffff, sunI: 2.6, amb: 0x9aa8e8, ambI: 1.4, stars: true },
  ground: '#c3c6d6', lip: 0xd8dbe8, rock: 0x82869f,
  paint: [
    { k: 'speckle', c: '#b0b4c8', n: 170, r: 0.8 }, { k: 'circle', x: 11, z: -4, r: 2.6, c: '#a5a9bf' }, { k: 'circle', x: -10, z: 7, r: 3.2, c: '#a5a9bf' }, { k: 'circle', x: 5, z: 17, r: 2.4, c: '#a5a9bf' }, { k: 'circle', x: -5, z: -18, r: 3, c: '#a5a9bf' },
    { k: 'circle', x: 15, z: 14, r: 5, c: '#8a90ac' }, { k: 'circle', x: 15, z: 14, r: 4.4, c: '#ffd23f' }, { k: 'circle', x: 15, z: 14, r: 3.9, c: '#8a90ac' },
  ],
  build(b) {
    b.at(0, 0, 0, hill([0xaeb2c8, 0x9da2bb, 0xc3c6d6, 0x7f86ff]));
    b.at(15, 14, 0, rocket).at(-14, -10, 0, dome(0x7fd8ff)).at(14, -14, 3, dome(0xff9ec4)).at(-15, 14, 1, dome(0x9af0b8));
    b.at(11, -4, 0, crater(2.6)).at(-10, 7, 0, crater(3.2)).at(5, 17, 0, crater(2.4)).at(-5, -18, 0, crater(3));
    b.at(-4, 13, 1, rover).at(6, -9, 0, rover).at(21, 2, 0, rock(0xa5a9bf, 1.6)).at(-21, 1, 0, rock(0xa5a9bf, 1.4)).at(4, -22, 0, rock(0xa5a9bf)).at(-8, 21, 0, rock(0xa5a9bf, 1.5));
    b.at(-7, -8, 0, crates(0x8a93b5)).at(8, 8, 0, crates(0x8a93b5));
    b.at(3.5, 6.8, 0, (k) => { k.cyl(0, 0, 0, 0.07, 3.6, 0xffffff); k.deco(0.95, 2.4, 0, 1.9, 1.2, 0.06, 0xffd23f); k.text(0.95, 3, 0.06, 1.6, 0.8, 'KOTH', 0x5b4bd6); });
    b.at(38, 0, 0, islet(6, 6, 2.5, 0xd8dbe8, 0x82869f)).at(-38, 0, 0, islet(6, 6, 2.5, 0xd8dbe8, 0x82869f)).at(0, -38, 0, islet(6, 6, 2.5, 0xd8dbe8, 0x82869f));
  },
};

/** Maps are laid out on a 60 metre island, then spread out by this much. */
const SPREAD = 1.5;

function enlarge(m: MapDef): MapDef {
  // Pieces keep their size and streets their width; positions and lengths grow.
  const at = (n: number) => (Math.abs(n) < 5 ? n : n * SPREAD), long = (n: number) => (n < 14 ? n : n * SPREAD);
  return {
    ...m, R: m.R * SPREAD, spread: SPREAD,
    paint: m.paint.map((p) => p.k === 'speckle' ? { ...p, n: Math.round(p.n * SPREAD * SPREAD) }
      : p.k === 'circle' ? { ...p, x: at(p.x), z: at(p.z), r: p.r > 10 ? p.r * SPREAD : p.r }
      : { ...p, x: at(p.x), z: at(p.z), w: long(p.w), d: long(p.d) }),
  };
}

export const MAPS: MapDef[] = [downtown, gulch, sakura, frost, candy, cove, neon, hollow, moon].map(enlarge);

export function mapById(id: string): MapDef {
  return MAPS.find((m) => m.id === id) ?? MAPS[Math.floor(Math.random() * MAPS.length)];
}

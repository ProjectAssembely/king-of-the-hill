import { describe, expect, it } from 'vitest';
import { Game, noInput } from '../src/sim/game';
import { MAPS } from '../src/sim/maps';
import { createWorld, floorAt, hasGround, isFree, ringAt, setRings, stepPlayer, trace } from '../src/sim/physics';
import { DEFAULT_OPTIONS, type Ev } from '../src/sim/types';
import { rollWeapon, SLIPPER, WEAPONS } from '../src/sim/weapons';

const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const bots = (n: number) => Array.from({ length: n }, (_, id) => ({ id, name: `B${id}`, color: 1, hat: 0, bot: true, remote: false }));
const DT = 1 / 60;

/** Two still players on open ground, `gap` apart, with the first aiming at the second. */
function duel(weapon: number, gap: number, knock = 1) {
  const g = new Game(MAPS[1], bots(2).map((f) => ({ ...f, bot: false })), { ...DEFAULT_OPTIONS, drops: 0.001, knock }, rng(7));
  g.phase = 'play';
  g.time = 5;
  g.world.boxes = g.world.active = [];
  const [a, b] = g.players;
  Object.assign(a, { x: 0, y: 0, z: 0, inv: 0, weapon, ammo: 5, grounded: true });
  Object.assign(b, { x: 0, y: 0, z: gap, inv: 0, grounded: true });
  a.input = { ...noInput(), fire: true };
  return { g, a, b };
}

describe('physics', () => {
  it('stands on the island and falls off its edge', () => {
    const { g, b } = duel(0, 3);
    for (let i = 0; i < 30; i++) stepPlayer(g.world, b, noInput(), DT, []);
    expect(b.y).toBe(0);
    b.x = 60;
    for (let i = 0; i < 120; i++) stepPlayer(g.world, b, noInput(), DT, []);
    expect(b.y).toBeLessThan(-10);
  });

  it('climbs the hill steps without jumping and is stopped by walls', () => {
    const g = new Game(MAPS[0], bots(2), DEFAULT_OPTIONS, rng(1)), p = g.players[0];
    Object.assign(p, { x: 0, y: 0, z: 7, grounded: true });
    for (let i = 0; i < 46; i++) stepPlayer(g.world, p, { ...noInput(), mz: -1 }, DT, []);
    expect(p.y).toBeCloseTo(2, 1);
    Object.assign(p, { x: 18, y: 0, z: -11, vx: 0, vy: 0, vz: 0 });
    for (let i = 0; i < 90; i++) stepPlayer(g.world, p, { ...noInput(), mz: -1 }, DT, []);
    expect(p.z).toBeGreaterThan(-14.5);
  });

  it('drops the outer ring and everything on it', () => {
    const w = createWorld(MAPS[0]);
    expect(hasGround(w, 40, 0)).toBe(true);
    setRings(w, 4);
    expect(hasGround(w, 40, 0)).toBe(false);
    expect(w.active.every((b) => b.ring < 4)).toBe(true);
    expect(trace(w, 0, 5, 0, 0, 5, 0)).toBe(1);
  });
});

describe('weapons', () => {
  it.each(WEAPONS.map((w, i) => [w.name, i] as const))('%s moves its target', (_n, i) => {
    const w = WEAPONS[i], { g, a, b } = duel(i, Math.min(w.range * 0.6, 6));
    if (w.hole) a.input.pitch = -0.17;
    let hit = false;
    for (let n = 0; n < 300 && !hit; n++) {
      a.input.fire = n === 0 || w.cd <= 0.12;
      g.step(DT);
      hit = g.takeEvents().some((e: Ev) => e.k === 'hit' && e.id === 1);
    }
    expect(hit).toBe(true);
    expect(Math.hypot(b.vx, b.vz)).toBeGreaterThan(1.5);
  });

  it('the slipper sends people much further than anything else', () => {
    const fly = (i: number) => {
      const { g, a, b } = duel(i, 2.2);
      a.input.pitch = WEAPONS[i].splash ? -0.2 : 0;
      let far = 0;
      for (let n = 0; n < 150; n++) { a.input.fire = n === 0; g.step(DT); if (b.y >= 0) far = Math.max(far, Math.hypot(b.x, b.z - 2.2)); }
      return far;
    };
    const rest = WEAPONS.map((w, i) => (i === SLIPPER || w.hole ? 0 : fly(i)));
    expect(fly(SLIPPER)).toBeGreaterThan(Math.max(...rest) * 1.8);
  });

  it('every weapon launches something', () => {
    WEAPONS.forEach((w, i) => {
      const { g } = duel(i, 25);
      g.step(DT);
      expect(g.projs.length, w.name).toBe(w.count ?? 1);
    });
  });

  it('the slipper falls exactly once a round, or never when off', () => {
    for (const slipper of [1, 0] as const) for (let s = 1; s <= 6; s++) {
      const g = new Game(MAPS[s], bots(4), { ...DEFAULT_OPTIONS, slipper, lives: 5, time: 60 }, rng(s));
      let n = 0;
      while (g.phase !== 'over' && g.time < 60) { g.step(DT); n += g.takeEvents().filter((e) => e.k === 'drop').length; }
      if (g.time > 25) expect(n).toBe(slipper);
      else expect(n).toBeLessThanOrEqual(slipper);
    }
    const r = rng(3);
    for (let i = 0; i < 5000; i++) expect(rollWeapon(r)).not.toBe(SLIPPER);
  });
});

describe('maps', () => {
  it.each(MAPS.map((m) => [m.name, m] as const))('%s has room to fight and spawn', (_n, m) => {
    const w = createWorld(m);
    let free = 0, all = 0;
    for (let x = -m.R; x <= m.R; x += 1.5) for (let z = -m.R; z <= m.R; z += 1.5) {
      if (ringAt(m, x, z) >= 6) continue;
      all++;
      const f = floorAt(w, x, z, 50);
      if (f !== null && f < 2.5 && isFree(w, x, f + 0.05, z)) free++;
    }
    expect(free / all).toBeGreaterThan(0.6);
    expect(w.parts.every((p) => [p.x, p.y, p.z, p.sx, p.sy, p.sz].every(Number.isFinite))).toBe(true);
    const g = new Game(m, bots(10), DEFAULT_OPTIONS, rng(5));
    for (const p of g.players) expect(floorAt(g.world, p.x, p.z, 50)).toBeLessThan(2.5);
  });

  it.each(MAPS.map((m) => [m.name, m] as const))('%s: NPC rounds always end with one winner', (_n, m) => {
    for (const lives of [1, 3]) {
      const g = new Game(m, bots(8), { ...DEFAULT_OPTIONS, lives }, rng(lives * 11));
      let t = 0;
      while (g.phase !== 'over' && t < 200) { g.step(DT); g.takeEvents(); t += DT; }
      expect(g.phase).toBe('over');
      expect(g.players.filter((p) => p.lives > 0).length).toBeLessThanOrEqual(1);
      expect(g.players.some((p) => p.id === g.winner)).toBe(true);
    }
  });
});

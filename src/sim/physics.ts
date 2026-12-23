// Movement and collision. The same step runs on the host (own player and bots) and on every
// guest (own player), so walking and jumping never wait for the network.

import type { Box, Impulse, Input, MapDef, Player, World } from './types';
import { Builder } from './kit';

export const RINGS = 6;
export const RADIUS = 0.42;
export const HEIGHT = 1.7;
export const KILL_Y = -24;
const SPEED = 9;
export const DASH_CD = 2;
const STEP_UP = 0.56;

/** The wobbly coastline: a radius multiplier for each direction. */
export function coast(a: number): number {
  return 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2.4) + 0.02 * Math.sin(a * 9);
}

export function ringAt(def: MapDef, x: number, z: number): number {
  return Math.floor((Math.hypot(x, z) / (def.R * coast(Math.atan2(z, x)))) * RINGS);
}

export function hasGround(w: World, x: number, z: number): boolean {
  return ringAt(w.def, x, z) < w.ringsLeft;
}

export function createWorld(def: MapDef): World {
  const b = new Builder((x, z) => Math.min(RINGS - 1, ringAt(def, x, z)), def.spread);
  def.build(b);
  strew(def, b);
  return { def, boxes: b.boxes, active: b.boxes.slice(), parts: b.parts, ringsLeft: RINGS };
}

/** Fills the gaps with extra scenery. Seeded by the map, so everyone gets the same island. */
function strew(def: MapDef, b: Builder): void {
  let s = 7;
  for (const c of def.id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const { n, of, road = 0 } = def.extra;
  for (let i = 0, tries = 0; i < n && tries < n * 40; tries++) {
    const a = rand() * Math.PI * 2, r = def.R * (0.3 + 0.62 * Math.sqrt(rand())), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const q = Math.floor(rand() * 4), probe = new Builder(() => 0);
    probe.at(x, z, q, of[i % of.length]);
    const bad = probe.boxes.some((m) =>
      (road && (Math.abs(m.x) - m.hx < road || Math.abs(m.z) - m.hz < road)) ||
      [-1, 1].some((k) => [-1, 1].some((l) => ringAt(def, m.x + k * (m.hx + 1), m.z + l * (m.hz + 1)) >= RINGS)) ||
      b.boxes.some((o) => Math.abs(o.x - m.x) < o.hx + m.hx + 1.7 && Math.abs(o.z - m.z) < o.hz + m.hz + 1.7));
    if (bad) continue;
    b.at(x / def.spread, z / def.spread, q, of[i % of.length]);
    i++;
  }
}

export function setRings(w: World, n: number): void {
  if (n === w.ringsLeft) return;
  w.ringsLeft = n;
  w.active = w.boxes.filter((b) => b.ring < n);
}

function hitBox(w: World, x: number, y: number, z: number, r: number, h: number): Box | null {
  for (const b of w.active) {
    if (
      x + r > b.x - b.hx && x - r < b.x + b.hx &&
      z + r > b.z - b.hz && z - r < b.z + b.hz &&
      y + h > b.y - b.hy && y < b.y + b.hy - 1e-4
    ) return b;
  }
  return null;
}

export const isFree = (w: World, x: number, y: number, z: number, r = RADIUS) =>
  !hitBox(w, x, y, z, r, HEIGHT);

/** Highest standing surface at or below `from`, or null over the void. */
export function floorAt(w: World, x: number, z: number, from: number, r = 0): number | null {
  let best: number | null = hasGround(w, x, z) && from >= -0.5 ? 0 : null;
  for (const b of w.active) {
    const top = b.y + b.hy;
    if (top <= from + 0.01 && (best === null || top > best) &&
      Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r) best = top;
  }
  return best;
}

/** First solid thing along a segment, as a fraction 0..1 of its length (1 = clear). */
export function trace(
  w: World, ax: number, ay: number, az: number, bx: number, by: number, bz: number, pad = 0,
): number {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  let best = 1;
  if (dy < 0 && ay > 0 && by < 0) {
    const t = -ay / dy;
    if (hasGround(w, ax + dx * t, az + dz * t)) best = t;
  }
  for (const b of w.active) {
    let t0 = 0, t1 = best;
    const slab = (o: number, d: number, c: number, h: number) => {
      if (Math.abs(d) < 1e-9) return Math.abs(o - c) <= h;
      let a = (c - h - o) / d, e = (c + h - o) / d;
      if (a > e) [a, e] = [e, a];
      if (a > t0) t0 = a;
      if (e < t1) t1 = e;
      return t0 <= t1;
    };
    if (slab(ax, dx, b.x, b.hx + pad) && slab(ay, dy, b.y, b.hy + pad) && slab(az, dz, b.z, b.hz + pad) && t0 < best)
      best = t0;
  }
  return best;
}

export function applyImpulse(p: Player, i: Impulse): void {
  p.vx += i.x;
  p.vz += i.z;
  if (i.y > 0) {
    p.vy = Math.min(24, Math.max(p.vy, 0) + i.y);
    if (i.y > 1) p.grounded = false;
  } else p.vy += i.y;
  p.stun = Math.max(p.stun, i.stun);
  if (i.frozen) p.frozen = Math.max(p.frozen, i.frozen);
  if (i.bubble) { p.bubble = Math.max(p.bubble, i.bubble); p.grounded = false; }
}

/** Moves a velocity toward a target by at most `max`. */
function toward(p: Player, tx: number, tz: number, max: number): void {
  const dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz);
  const k = d <= max ? 1 : max / d;
  p.vx += dx * k;
  p.vz += dz * k;
}

export function stepPlayer(w: World, p: Player, inp: Input, dt: number, others: Player[]): void {
  p.px = p.x; p.py = p.y; p.pz = p.z;
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.stun = Math.max(0, p.stun - dt);
  p.frozen = Math.max(0, p.frozen - dt);
  p.bubble = Math.max(0, p.bubble - dt);
  p.inv = Math.max(0, p.inv - dt);
  p.yaw = inp.yaw;
  p.pitch = inp.pitch;

  const held = p.frozen > 0 || p.bubble > 0;
  let mx = held ? 0 : inp.mx, mz = held ? 0 : inp.mz;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  const moving = len > 0.05 && !held;

  if (p.grounded) {
    p.jumps = 2;
    const grip = (p.frozen > 0 ? 0.04 : p.stun > 0 ? 0.16 : 1) * w.def.grip;
    toward(p, mx * SPEED, mz * SPEED, 75 * grip * dt);
  } else if (moving) {
    toward(p, mx * SPEED, mz * SPEED, (p.stun > 0 ? 7 : 24) * dt);
  } else if (p.bubble > 0) toward(p, 0, 0, 5 * dt);

  if (inp.jump && !p.jumpHeld && !held && p.jumps > 0) {
    p.vy = p.grounded ? 10.4 : 9.6;
    p.jumps = p.grounded ? 1 : 0;
    p.grounded = false;
  }
  p.jumpHeld = inp.jump;

  if (inp.dash && p.dashCd === 0 && !held) {
    const dx = moving ? mx / len : Math.sin(p.yaw), dz = moving ? mz / len : Math.cos(p.yaw);
    p.vx = p.vx * 0.2 + dx * 21;
    p.vz = p.vz * 0.2 + dz * 21;
    p.vy = Math.max(p.vy, 3.5);
    p.grounded = false;
    p.dashCd = DASH_CD;
  }

  if (p.bubble > 0) p.vy += (2.4 - p.vy) * Math.min(1, 5 * dt);
  else p.vy = Math.max(-42, p.vy - w.def.gravity * dt);

  // Gentle shove so two bodies never share a spot.
  for (const o of others) {
    if (o === p || !o.alive) continue;
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
    if (d < RADIUS * 2 && Math.abs(p.y - o.y) < HEIGHT) {
      const push = (RADIUS * 2 - d) * 30 * dt * 2;
      p.vx += (d > 0.01 ? dx / d : p.id > o.id ? 1 : -1) * push;
      p.vz += (d > 0.01 ? dz / d : 0) * push;
    }
  }

  const dist = Math.max(Math.abs(p.vx), Math.abs(p.vy), Math.abs(p.vz)) * dt;
  const n = Math.max(1, Math.ceil(dist / 0.3));
  for (let i = 0; i < n; i++) subStep(w, p, dt / n);
}

function subStep(w: World, p: Player, dt: number): void {
  for (const ax of ['x', 'z'] as const) {
    const v = ax === 'x' ? 'vx' : 'vz', h = ax === 'x' ? 'hx' : 'hz';
    if (!p[v]) continue;
    const old = p[ax];
    p[ax] += p[v] * dt;
    const b = hitBox(w, p.x, p.y, p.z, RADIUS, HEIGHT);
    if (!b) continue;
    const top = b.y + b.hy;
    if (p.vy <= 0.5 && top - p.y <= STEP_UP && isFree(w, p.x, top, p.z)) {
      p.y = top;
      continue;
    }
    p[ax] = old < b[ax] ? b[ax] - b[h] - RADIUS - 1e-3 : b[ax] + b[h] + RADIUS + 1e-3;
    if (Math.abs(p[ax] - old) > 0.6) p[ax] = old;
    p[v] = Math.abs(p[v]) > 10 ? -p[v] * 0.4 : 0;
  }

  const oldY = p.y;
  p.y += p.vy * dt;
  p.grounded = false;
  const b = hitBox(w, p.x, p.y, p.z, RADIUS, HEIGHT);
  if (b) {
    if (p.vy <= 0 && oldY >= b.y + b.hy - 0.35) {
      p.y = b.y + b.hy;
      land(p, b.bounce);
    } else if (p.vy > 0) {
      p.y = oldY;
      p.vy = 0;
    }
  }
  if (p.y <= 0 && oldY >= -0.45 && p.vy <= 0 && hasGround(w, p.x, p.z)) {
    p.y = 0;
    land(p);
  }
}

function land(p: Player, bounce?: number): void {
  if (bounce) {
    p.vy = bounce;
    p.jumps = 1;
  } else {
    p.vy = 0;
    p.grounded = true;
  }
}

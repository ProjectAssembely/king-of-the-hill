// The NPCs. They use exactly the same inputs a person does: a wanted direction, an aim and
// buttons. Difficulty changes aim error, reaction time and how hard they fight to get back on.
// Easy ones also mostly bother each other, fire in short bursts and do not race for The Slipper.

import type { Game } from './game';
import { floorAt, trace } from './physics';
import type { Pickup, Player } from './types';
import { GLOVE, SLIPPER, WEAPONS } from './weapons';

interface Mind {
  target: number;
  retarget: number;
  think: number;
  strafe: number;
  wobble: number;
  err: number;
  errP: number;
  stuck: number;
  trigger: number;
  dirX: number;
  dirZ: number;
}

const minds = new WeakMap<Player, Mind>();
/** Easy, medium, hard, insane. */
const SKILL: { err: number; react: number; turn: number; grab: number; lead: number; gentle?: boolean }[] = [
  { err: 0.3, react: 1.3, turn: 3, grab: 5, lead: 0, gentle: true },
  { err: 0.085, react: 0.24, turn: 8, grab: 14, lead: 0.6 },
  { err: 0.04, react: 0.1, turn: 12, grab: 20, lead: 0.85 },
  { err: 0.008, react: 0.02, turn: 22, grab: 34, lead: 1 },
];

const solid = (g: Game, x: number, z: number, y: number) => {
  const f = floorAt(g.world, x, z, y + 1.2);
  return f !== null && f > y - 6;
};

function clear(g: Game, p: Player, dx: number, dz: number, far: number): boolean {
  return trace(g.world, p.x, p.y + 0.75, p.z, p.x + dx * far, p.y + 0.75, p.z + dz * far, 0.4) >= 1;
}

/** Nearest direction to the wanted one that neither hits a wall nor leaves the island. */
function steer(g: Game, p: Player, wx: number, wz: number): [number, number] {
  for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const c = Math.cos(a), s = Math.sin(a), dx = wx * c - wz * s, dz = wx * s + wz * c;
    if (solid(g, p.x + dx * 1.2, p.z + dz * 1.2, p.y) && solid(g, p.x + dx * 2.6, p.z + dz * 2.6, p.y) && clear(g, p, dx, dz, 1.6)) return [dx, dz];
  }
  const d = Math.hypot(p.x, p.z) || 1;
  return [-p.x / d, -p.z / d];
}

export function think(g: Game, p: Player, dt: number, level: number = g.opts.difficulty): void {
  const r = g.rand, sk = SKILL[level], i = p.input;
  let m = minds.get(p);
  if (!m) minds.set(p, (m = { target: -1, retarget: 0, think: 0, strafe: 1, wobble: 0, err: 0, errP: 0, stuck: 0, trigger: 0, dirX: 0, dirZ: 0 }));
  i.jump = i.dash = i.grab = false;
  const w = WEAPONS[p.weapon];

  // Knocked off: fight back to land with everything available.
  const under = floorAt(g.world, p.x, p.z, p.y + 0.5);
  if (!p.grounded && under === null) {
    const d = Math.hypot(p.x, p.z) || 1;
    i.mx = -p.x / d; i.mz = -p.z / d; i.fire = false;
    if (p.vy < -1 && p.jumps > 0 && p.stun < 0.3) i.jump = !p.jumpHeld;
    else if (!sk.gentle && p.vy < -2 && p.dashCd === 0 && p.y < 1.5) i.dash = true;
    return;
  }

  m.retarget -= dt;
  let t = g.players.find((q) => q.id === m!.target && q.alive);
  if (!t || m.retarget <= 0) {
    let best = Infinity;
    t = undefined;
    for (const q of g.players) {
      if (q === p || !q.alive) continue;
      const s = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 2 + r() * 9 - Math.hypot(q.x, q.z) * 0.15 + (sk.gentle && !q.bot ? 14 : 0);
      if (s < best) { best = s; t = q; }
    }
    m.target = t?.id ?? -1;
    m.retarget = 1.2 + r() * 1.6;
    m.strafe = r() < 0.5 ? -1 : 1;
    m.err = (r() - 0.5) * 2 * sk.err;
    m.errP = (r() - 0.5) * sk.err;
  }

  m.think -= dt;
  if (m.think <= 0) {
    m.think = 0.1 + r() * 0.06;
    let gx = -p.x, gz = -p.z, hold = false;
    let pick: Pickup | undefined, pd = p.weapon === GLOVE ? sk.grab + 6 : 0;
    for (const k of g.picks) {
      if (k.y - k.floor > 9 || Math.abs(k.floor - p.y) > 2.5) continue;
      const d = Math.hypot(k.x - p.x, k.z - p.z) - (k.w === SLIPPER && !sk.gentle ? 25 : 0);
      if ((p.weapon === GLOVE || (k.w === SLIPPER && !sk.gentle)) && d < pd) { pd = d; pick = k; }
    }
    if (pick) { gx = pick.x - p.x; gz = pick.z - p.z; hold = Math.hypot(gx, gz) < 0.3; }
    else if (t) {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1;
      const want = Math.min(w.range * 0.6, 11), k = w.range < 6 ? 1 : d > want + 2 ? 1 : d < want - 2 ? -0.8 : 0;
      const s = w.range < 6 ? 0.15 : 0.75;
      gx = (dx / d) * k - (dz / d) * s * m.strafe;
      gz = (dz / d) * k + (dx / d) * s * m.strafe;
    }
    // The nearer the rim (and the closer to a collapse), the stronger the pull to the middle.
    const rim = Math.hypot(p.x, p.z) / (g.world.def.R * ((g.world.ringsLeft - (g.warn >= 0 ? 1 : 0)) / 6) || 1);
    if (rim > 0.78) { const d = Math.hypot(p.x, p.z) || 1, n = Math.hypot(gx, gz) || 1; gx = gx / n - (p.x / d) * 1.8 * rim; gz = gz / n - (p.z / d) * 1.8 * rim; }
    const n = Math.hypot(gx, gz) || 1;
    [m.dirX, m.dirZ] = steer(g, p, gx / n, gz / n);
    if (hold) m.dirX = m.dirZ = 0;
    if ((m.dirX || m.dirZ) && Math.hypot(p.vx, p.vz) < 2 && p.stun <= 0) { if (++m.stuck > 4) { i.jump = true; m.strafe *= -1; m.stuck = 0; } } else m.stuck = 0;
    if (t && t.y > p.y + 1.2 && r() < 0.12) i.jump = true;
    if (r() < 0.012) i.jump = true;
  }
  i.mx = m.dirX; i.mz = m.dirZ;

  m.trigger -= dt;
  i.fire = false;
  if (!t) return;
  const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), lead = d / w.speed;
  const ax = dx + t.vx * lead * sk.lead, az = dz + t.vz * lead * sk.lead;
  m.wobble += dt;
  const yaw = Math.atan2(ax, az) + m.err + Math.sin(m.wobble * 2.3) * sk.err * 0.4;
  let turn = yaw - i.yaw;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  i.yaw += turn * Math.min(1, sk.turn * dt);
  const drop = 0.5 * w.grav * lead * lead;
  const aimY = w.splash ? -0.5 : 0;
  i.pitch = Math.atan2(t.y - p.y + aimY + drop, Math.max(0.5, d)) + m.errP;
  if (Math.abs(turn) < 0.3 && d < w.range * 0.95 && t.inv <= 0 && p.cd <= 0) {
    if (m.trigger < -0.05) m.trigger = sk.react * (0.5 + r());
    else if (m.trigger <= 0.02) i.fire = trace(g.world, p.x, p.y + 1.05, p.z, t.x, t.y + 1, t.z) >= 1;
  }
  if (w.cd <= 0.12 && !(sk.gentle && m.wobble % 2 > 0.5) && Math.abs(turn) < 0.25 && d < w.range * 0.95 && t.inv <= 0) i.fire = trace(g.world, p.x, p.y + 1.05, p.z, t.x, t.y + 1, t.z) >= 1;
}

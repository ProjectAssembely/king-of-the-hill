// A guest's copy of the round. Its own player moves here and now; everyone else follows the
// host's snapshots, carried forward between them so they do not stutter.

import { coast as drift, Game, makePlayer } from './sim/game';
import { mapById } from './sim/maps';
import { applyImpulse, createWorld, setRings, stepPlayer } from './sim/physics';
import type { Ev, Input, Phase, Pickup, Player, Proj, View, World } from './sim/types';
import { WEAPONS } from './sim/weapons';
import type { RoundMsg, Snap } from './net';

const r2 = (n: number) => Math.round(n * 100) / 100;
const FLAG = { ground: 1, alive: 2, frozen: 4, bubble: 8, inv: 16, stun: 32 };

export function encode(g: Game, e: Ev[]): Snap {
  return {
    t: 's', T: r2(g.time), ph: g.phase, rl: g.world.ringsLeft, w: g.warn, c: Number.isFinite(g.crumble) ? r2(g.crumble) : -1,
    p: g.players.map((p) => [
      p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), r2(p.yaw), r2(p.pitch), p.weapon, p.ammo === Infinity ? -1 : p.ammo, p.lives, p.kos,
      (p.grounded ? 1 : 0) | (p.alive ? 2 : 0) | (p.frozen > 0 ? 4 : 0) | (p.bubble > 0 ? 8 : 0) | (p.inv > 0 ? 16 : 0) | (p.stun > 0.05 ? 32 : 0),
    ]),
    j: g.projs.map((s) => [s.id, s.w, r2(s.x), r2(s.y), r2(s.z), r2(s.vx), r2(s.vy), r2(s.vz), s.stuck ? 1 : 0]),
    k: g.picks.map((k) => [k.id, k.w, r2(k.x), r2(k.y), r2(k.z), r2(k.floor), k.landed ? 1 : 0, r2(k.life)]),
    e,
  };
}

/** Puts a guest's own report onto the host's copy of them. */
export function applyReport(p: Player, epoch: number, s: number[]): void {
  if (epoch !== p.epoch || !p.alive) return;
  const lim = (n: number, m: number) => Math.max(-m, Math.min(m, n));
  p.x = lim(s[0], 150); p.y = lim(s[1], 150); p.z = lim(s[2], 150);
  p.vx = lim(s[3], 120); p.vy = lim(s[4], 60); p.vz = lim(s[5], 120);
  p.yaw = p.input.yaw = s[6]; p.pitch = p.input.pitch = lim(s[7], 1.6);
  p.grounded = (s[8] & 1) > 0;
  p.input.fire = (s[8] & 2) > 0;
  p.input.grab = (s[8] & 4) > 0;
}

/** Eases what is drawn toward where the player really is. */
export function smooth(p: Player, dt: number): void {
  if (Math.abs(p.x - p.rx) + Math.abs(p.y - p.ry) + Math.abs(p.z - p.rz) > 7) { p.rx = p.x; p.ry = p.y; p.rz = p.z; return; }
  const k = 1 - Math.exp(-20 * dt);
  p.rx += (p.x - p.rx) * k; p.ry += (p.y - p.ry) * k; p.rz += (p.z - p.rz) * k;
}

/** Draw position of a player simulated here, between the last two fixed steps. */
export function between(p: Player, a: number, dt: number): void {
  p.rx = p.px + (p.x - p.px) * a;
  p.rz = p.pz + (p.z - p.pz) * a;
  const y = p.py + (p.y - p.py) * a, d = y - p.ry;
  // Stairs lift you half a metre at once; let the eye climb them smoothly.
  p.ry = p.grounded && d > 0.05 && d < 1.2 ? p.ry + d * Math.min(1, 16 * dt) : y;
}

export class Mirror implements View {
  world: World;
  players: Player[];
  projs: Proj[] = [];
  picks: Pickup[] = [];
  phase: Phase = 'count';
  time = 0;
  crumble = 60;
  warn = -1;
  private events: Ev[] = [];

  constructor(m: RoundMsg, private meId: number) {
    this.world = createWorld(mapById(m.map));
    this.players = m.players.map((f) => makePlayer(f, 1));
    for (const p of this.players) p.y = p.ry = 60;
  }

  get me(): Player | undefined { return this.players.find((p) => p.id === this.meId); }

  apply(s: Snap): void {
    this.time = s.T; this.phase = s.ph; this.warn = s.w; this.crumble = s.c < 0 ? Infinity : s.c;
    setRings(this.world, s.rl);
    for (const a of s.p) {
      const p = this.players.find((q) => q.id === a[0]);
      if (!p) continue;
      const f = a[13];
      p.weapon = a[9]; p.ammo = a[10] < 0 ? Infinity : a[10]; p.lives = a[11]; p.kos = a[12];
      p.alive = (f & FLAG.alive) > 0;
      p.inv = f & FLAG.inv ? Math.max(p.inv, 0.2) : 0;
      if (p.id === this.meId) continue;
      [, p.x, p.y, p.z, p.vx, p.vy, p.vz, p.yaw, p.pitch] = a;
      p.grounded = (f & FLAG.ground) > 0;
      p.frozen = f & FLAG.frozen ? 0.2 : 0; p.bubble = f & FLAG.bubble ? 0.2 : 0; p.stun = f & FLAG.stun ? 0.2 : 0;
    }
    const old = new Map(this.projs.map((q) => [q.id, q]));
    this.projs = s.j.map(([id, w, x, y, z, vx, vy, vz, stuck]) => {
      const o = old.get(id), k = o ? 0.5 : 1;
      return { id, w, owner: -1, x: o ? o.x + (x - o.x) * k : x, y: o ? o.y + (y - o.y) * k : y, z: o ? o.z + (z - o.z) * k : z, vx, vy, vz, life: 1, bounces: 0, stuck: !!stuck, hit: [] };
    });
    this.picks = s.k.map(([id, w, x, y, z, floor, landed, life]) => ({ id, w, x, y, z, floor, landed: !!landed, life }));
    for (const e of s.e) {
      const me = this.me;
      if (e.k === 'imp') { if (me && e.i.id === me.id) applyImpulse(me, e.i); continue; }
      if (e.k === 'spawn') {
        const p = this.players.find((q) => q.id === e.id);
        if (p) Object.assign(p, { x: e.x, y: e.y, z: e.z, px: e.x, py: e.y, pz: e.z, rx: e.x, ry: e.y, rz: e.z, vx: 0, vy: 0, vz: 0, stun: 0, frozen: 0, bubble: 0, inv: 2.5, dashCd: 0, epoch: e.e, alive: true });
      }
      this.events.push(e);
    }
  }

  step(dt: number, input: Input): void {
    for (const p of this.players) {
      if (!p.alive) continue;
      if (p.id === this.meId) stepPlayer(this.world, p, input, dt, this.players);
      else drift(p, dt);
    }
    for (const s of this.projs) if (!s.stuck) { s.vy -= (WEAPONS[s.w].grav ?? 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; }
    for (const k of this.picks) if (!k.landed) k.y = Math.max(k.floor, k.y - (k.y - k.floor > 5 ? 13 : 7) * dt);
    if (this.crumble > 0) this.crumble -= dt;
  }

  report(fire: boolean, grab: boolean): { e: number; s: number[] } | null {
    const p = this.me;
    if (!p || !p.alive || !p.epoch) return null;
    return { e: p.epoch, s: [r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), Math.round(p.yaw * 1e3) / 1e3, Math.round(p.pitch * 1e3) / 1e3, (p.grounded ? 1 : 0) | (fire ? 2 : 0) | (grab ? 4 : 0)] };
  }

  takeEvents(): Ev[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}

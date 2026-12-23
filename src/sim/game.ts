// One round, run on the host. It owns weapons, projectiles, drops, the crumbling island and who
// is still standing. Guests move their own player and are told about every push.

import { think } from './bots';
import {
  applyImpulse, createWorld, floorAt, HEIGHT, isFree, KILL_Y, RINGS, setRings, stepPlayer,
} from './physics';
import type { Ev, Input, MapDef, Options, Phase, Pickup, Player, Proj, View, World } from './types';
import { GLOVE, rollWeapon, SLIPPER, WEAPONS, type Weapon } from './weapons';

export interface Fighter {
  id: number;
  name: string;
  color: number;
  hat: number;
  bot: boolean;
  remote: boolean;
}

/** Where shots leave from, relative to the feet. */
export const GUN_SIDE = 0.27;
export const GUN_UP = 1.1;
export const COUNTDOWN = 3.2;
const CRUMBLE_EVERY = 9;
const WARN = 3;
const MAX_PROJ = 120;

export const noInput = (): Input => ({
  mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, dash: false, fire: false, grab: false,
});

export function makePlayer(f: Fighter, lives: number): Player {
  return {
    ...f, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, yaw: 0, pitch: 0,
    input: noInput(), grounded: false, jumps: 0, jumpHeld: false, dashCd: 0, stun: 0, frozen: 0, bubble: 0, inv: 0,
    weapon: GLOVE, ammo: Infinity, cd: 0, lives, alive: true, epoch: 0, respawn: 0, lastBy: -1, lastByT: -99, lastW: 0, kos: 0,
  };
}

export class Game implements View {
  world: World;
  players: Player[];
  projs: Proj[] = [];
  picks: Pickup[] = [];
  phase: Phase = 'count';
  time = 0;
  crumble: number;
  warn = -1;
  winner = -1;
  overFor = 0;
  events: Ev[] = [];
  /** Set when no person is left in the round, so nobody waits long for the NPCs. */
  hurry = false;
  private nextId = 1;
  private dropIn = 0.6;
  private escalate = 0;
  private slipperAt: number;
  private slipperDone: boolean;

  constructor(map: MapDef, fighters: Fighter[], public opts: Options, public rand: () => number = Math.random) {
    this.world = createWorld(map);
    this.crumble = opts.time;
    this.slipperDone = !opts.slipper;
    this.slipperAt = COUNTDOWN + 6 + rand() * 14;
    this.players = fighters.map((f) => makePlayer(f, opts.lives));
    this.players.forEach((p, i) => {
      const a = (i / fighters.length) * Math.PI * 2 + 0.4;
      this.spawn(p, a);
    });
  }

  get knockMul(): number {
    return 1.12 * this.opts.knock * (1 + this.escalate * 0.18);
  }

  private spawn(p: Player, angle: number): void {
    const w = this.world, reach = (w.ringsLeft / RINGS) * w.def.R;
    let x = 0, z = 0, y = 0;
    for (let i = 0; i < 60; i++) {
      const a = angle + (i ? (this.rand() - 0.5) * (0.4 + i * 0.1) : 0), r = reach * (i ? 0.25 + this.rand() * 0.5 : 0.6);
      x = Math.cos(a) * r; z = Math.sin(a) * r;
      const f = floorAt(w, x, z, 40);
      y = f ?? 0;
      if (f !== null && f < 2.2 && isFree(w, x, f + 0.05, z, 0.7)) break;
    }
    y += 9;
    Object.assign(p, {
      x, y, z, px: x, py: y, pz: z, rx: x, ry: y, rz: z, vx: 0, vy: 0, vz: 0, stun: 0, frozen: 0, bubble: 0, inv: 2.5,
      weapon: GLOVE, ammo: Infinity, cd: 0, alive: true, epoch: p.epoch + 1, lastBy: -1, dashCd: 0, grounded: false,
    });
    p.yaw = p.input.yaw = Math.atan2(-x, -z);
    this.events.push({ k: 'spawn', id: p.id, x, y, z, e: p.epoch });
  }

  /** Pushes a player and, if someone else's computer moves them, tells it. */
  push(p: Player, x: number, y: number, z: number, stun: number, by: number, extra: { frozen?: number; bubble?: number } = {}): void {
    if (p.inv > 0 || !p.alive) return;
    const i = { id: p.id, x, y, z, stun, ...extra };
    applyImpulse(p, i);
    if (p.remote) this.events.push({ k: 'imp', i });
    if (by >= 0 && by !== p.id) { p.lastBy = by; p.lastByT = this.time; }
  }

  private strike(p: Player, dx: number, dz: number, w: Weapon, wi: number, by: number, scale = 1): void {
    if (p.inv > 0 || !p.alive) return;
    const d = Math.hypot(dx, dz) || 1;
    const f = w.knock * scale * this.knockMul * (p.bubble > 0 ? 1.35 : 1) * (p.frozen > 0 ? 1.25 : 1);
    const sign = w.pull ? -1 : 1;
    this.push(p, (dx / d) * f * sign, w.lift * scale * Math.sqrt(this.knockMul), (dz / d) * f * sign, w.stun ?? Math.min(1.1, 0.2 + f * 0.03), by, { frozen: w.frozen, bubble: w.bubble });
    if (by >= 0 && by !== p.id) p.lastW = wi;
    this.events.push({ k: 'hit', id: p.id, by, w: wi, f });
  }

  private explode(pr: Proj, w: Weapon): void {
    const R = w.splash!;
    this.events.push({ k: 'boom', w: pr.w, x: pr.x, y: pr.y, z: pr.z, r: R });
    for (const p of this.players) {
      if (!p.alive) continue;
      const dx = p.x - pr.x, dy = p.y + HEIGHT / 2 - pr.y, dz = p.z - pr.z, d = Math.hypot(dx, dy, dz);
      if (d > R + 0.4) continue;
      // Blasting yourself is a gentle way to jump, not a way to lose.
      const scale = (1 - 0.5 * Math.min(1, d / R)) * (p.id === pr.owner ? 0.4 : 1);
      const h = Math.hypot(dx, dz), o = this.players.find((q) => q.id === pr.owner);
      // Dead centre has no "away", so use away from whoever fired.
      if (h < 0.2) this.strike(p, o && o !== p ? p.x - o.x : pr.vx, o && o !== p ? p.z - o.z : pr.vz, w, pr.w, pr.owner, scale);
      else this.strike(p, dx, dz, w, pr.w, pr.owner, scale);
    }
  }

  private fire(p: Player): void {
    const w = WEAPONS[p.weapon];
    p.cd = w.cd;
    this.events.push({ k: 'shot', id: p.id, w: p.weapon });
    const wi = p.weapon;
    // From the gun in the right hand, unless that is inside a wall.
    const oy = p.y + GUN_UP;
    let ox = p.x - Math.cos(p.yaw) * GUN_SIDE, oz = p.z + Math.sin(p.yaw) * GUN_SIDE;
    if (this.touches(ox, oy, oz, 0.2)) { ox = p.x; oz = p.z; }
    for (let i = 0; i < (w.count ?? 1); i++) {
      const s = w.spread ?? 0, a = p.yaw + (this.rand() - 0.5) * 2 * s, e = p.pitch + (this.rand() - 0.5) * 2 * s;
      const c = Math.cos(e), vx = Math.sin(a) * c, vy = Math.sin(e), vz = Math.cos(a) * c;
      this.launch(wi, p.id, ox + vx * 0.4, oy + vy * 0.4, oz + vz * 0.4, vx * w.speed, vy * w.speed, vz * w.speed);
    }
    if (--p.ammo <= 0) { p.weapon = GLOVE; p.ammo = Infinity; }
  }

  private launch(w: number, owner: number, x: number, y: number, z: number, vx: number, vy: number, vz: number): void {
    if (this.projs.length >= MAX_PROJ) this.projs.shift();
    this.projs.push({ id: this.nextId++, w, owner, x, y, z, vx, vy, vz, life: WEAPONS[w].life ?? 2, bounces: WEAPONS[w].bounces ?? 0, stuck: false, hit: [] });
  }

  /** Returns false when the projectile is finished. */
  private stepProj(pr: Proj, dt: number): boolean {
    const w = WEAPONS[pr.w], r = w.r, reach = w.reach ?? r;
    pr.life -= dt;
    if (pr.stuck) {
      if (pr.life <= 0) { this.explode(pr, w); return false; }
      if (Math.floor(pr.life * 15) !== Math.floor((pr.life + dt) * 15))
        for (const p of this.players) {
          if (!p.alive) continue;
          const dx = pr.x - p.x, dy = pr.y + 1.2 - p.y, dz = pr.z - p.z, d = Math.hypot(dx, dz);
          if (d > 9.5 || Math.abs(dy) > 6) continue;
          const f = 2.9 * (1 - (d / 9.5) * 0.45);
          this.push(p, (dx / (d || 1)) * f, 0.35, (dz / (d || 1)) * f, 0.15, pr.owner);
          if (p.id !== pr.owner) p.lastW = pr.w;
        }
      return true;
    }
    if (pr.life <= 0 || pr.y < KILL_Y) {
      if (w.splash && pr.y > -4) this.explode(pr, w);
      return false;
    }
    if (w.homing) this.steer(pr, w, dt);
    pr.vy -= w.grav * dt;
    const n = Math.max(1, Math.ceil((Math.hypot(pr.vx, pr.vy, pr.vz) * dt) / 0.45)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const ox = pr.x, oy = pr.y, oz = pr.z;
      pr.x += pr.vx * h; pr.y += pr.vy * h; pr.z += pr.vz * h;
      for (const p of this.players) {
        if (!p.alive || p.id === pr.owner || pr.hit.includes(p.id) || p.inv > 0) continue;
        const dx = p.x - pr.x, dz = p.z - pr.z, near = 0.5 + reach;
        if (dx * dx + dz * dz > near * near || pr.y < p.y - reach || pr.y > p.y + HEIGHT + reach) continue;
        if (w.hole) continue;
        if (w.splash) { this.explode(pr, w); return false; }
        this.strike(p, pr.vx || dx, pr.vz || dz, w, pr.w, pr.owner);
        if (!w.pierce) return false;
        pr.hit.push(p.id);
      }
      if (!this.touches(pr.x, pr.y, pr.z, r)) continue;
      // Work out which way it bounced by trying each axis alone.
      const bx = this.touches(pr.x, oy, oz, r), by = this.touches(ox, pr.y, oz, r), bz = this.touches(ox, oy, pr.z, r);
      pr.x = ox; pr.y = oy; pr.z = oz;
      if (w.hole) { pr.stuck = true; pr.life = 2.6; pr.y += 0.8; pr.vx = pr.vy = pr.vz = 0; return true; }
      if (pr.bounces-- <= 0) {
        if (w.splash) this.explode(pr, w);
        else if (w.cd > 0.2) this.events.push({ k: 'boom', w: pr.w, x: pr.x, y: pr.y, z: pr.z, r: 0 });
        return false;
      }
      const rolls = w.pierce;
      if (bx) pr.vx *= rolls ? -0.8 : -0.7;
      if (bz) pr.vz *= rolls ? -0.8 : -0.7;
      if (by || (!bx && !bz)) pr.vy *= rolls ? -0.25 : -0.72;
      if (bx || bz) pr.hit.length = 0;
    }
    return true;
  }

  private touches(x: number, y: number, z: number, r: number): boolean {
    if (y - r < 0 && y > -0.8 && floorAt(this.world, x, z, 0.02) !== null) return true;
    for (const b of this.world.active)
      if (Math.abs(x - b.x) < b.hx + r * 0.8 && Math.abs(y - b.y) < b.hy + r * 0.8 && Math.abs(z - b.z) < b.hz + r * 0.8) return true;
    return false;
  }

  private steer(pr: Proj, w: Weapon, dt: number): void {
    let best: Player | null = null, bd = 28;
    for (const p of this.players) {
      if (!p.alive || p.id === pr.owner || p.inv > 0) continue;
      const d = Math.hypot(p.x - pr.x, p.y - pr.y, p.z - pr.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) return;
    const s = w.speed, k = Math.min(1, 3.2 * dt);
    pr.vx += (((best.x - pr.x) / bd) * s - pr.vx) * k;
    pr.vy += (((best.y + 0.9 - pr.y) / bd) * s - pr.vy) * k;
    pr.vz += (((best.z - pr.z) / bd) * s - pr.vz) * k;
  }

  /** Drops a weapon somewhere standable. Returns false if no spot turned up this time. */
  private dropWeapon(wi: number, within = 0.88): boolean {
    const w = this.world, reach = (w.ringsLeft / RINGS) * w.def.R * within;
    for (let i = 0; i < 25; i++) {
      const a = this.rand() * Math.PI * 2, r = Math.sqrt(this.rand()) * reach, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const f = floorAt(w, x, z, 60, 0.3);
      if (f === null || f > 3.6 || !isFree(w, x, f + 0.05, z, 0.5)) continue;
      this.picks.push({ id: this.nextId++, w: wi, x, y: f + 26, z, floor: f, landed: false, life: wi === SLIPPER ? 9999 : 30 });
      if (wi === SLIPPER) this.events.push({ k: 'drop', w: wi });
      return true;
    }
    return false;
  }

  private stepPickups(dt: number): void {
    this.dropIn -= dt;
    // Once a round, near the middle, and it stays until somebody takes it.
    if (!this.slipperDone && this.phase === 'play' && this.time >= this.slipperAt) this.slipperDone = this.dropWeapon(SLIPPER, 0.5);
    const cap = Math.max(5, Math.round(this.players.length * 1.7 * this.opts.drops));
    if (this.dropIn <= 0 && this.picks.length < cap) {
      this.dropWeapon(rollWeapon(this.rand));
      this.dropIn = (this.time < 6 ? 0.45 : 1.7 + this.rand() * 1.6) / this.opts.drops;
    }
    this.picks = this.picks.filter((k) => {
      if (!k.landed) {
        k.y = Math.max(k.floor, k.y - (k.y - k.floor > 5 ? 13 : 7) * dt);
        k.landed = k.y <= k.floor;
      } else if (floorAt(this.world, k.x, k.z, k.floor + 0.05) === null) return false;
      k.life -= dt;
      if (k.life <= 0) return false;
      if (this.phase !== 'play') return true;
      for (const p of this.players) {
        if (!p.alive || Math.abs(p.x - k.x) > 1.25 || Math.abs(p.z - k.z) > 1.25 || k.y - p.y > 2.2 || p.y - k.y > 1.6) continue;
        const want = p.weapon === GLOVE || k.w === SLIPPER || p.input.grab;
        if (!want || p.weapon === SLIPPER) continue;
        p.weapon = k.w;
        p.ammo = WEAPONS[k.w].ammo;
        p.cd = Math.max(p.cd, 0.25);
        this.events.push({ k: 'pick', id: p.id, w: k.w });
        return false;
      }
      return true;
    });
  }

  private stepIsland(dt: number): void {
    this.crumble -= dt * (this.hurry && this.crumble > WARN ? 6 : 1);
    if (this.crumble < WARN && this.warn < 0) {
      this.warn = this.world.ringsLeft - 1;
      this.events.push({ k: 'warn', ring: this.warn });
    }
    if (this.crumble > 0) return;
    const ring = this.world.ringsLeft - 1;
    setRings(this.world, ring);
    this.events.push({ k: 'fall', ring });
    if (ring === 0) {
      // Nowhere left to come back to: anyone waiting to respawn is out.
      const keep = this.players.find((p) => p.alive) ?? this.players.find((p) => p.lives > 0);
      for (const p of this.players) if (!p.alive && p !== keep) p.lives = 0;
    }
    this.warn = -1;
    this.escalate++;
    this.crumble = ring === 0 ? Infinity : ring === 1 ? 16 : CRUMBLE_EVERY;
  }

  private eliminate(p: Player): void {
    const by = this.time - p.lastByT < 9 ? p.lastBy : -1;
    const killer = this.players.find((q) => q.id === by);
    if (killer) killer.kos++;
    p.alive = false;
    p.lives = this.world.ringsLeft > 0 ? p.lives - 1 : 0;
    p.respawn = 2;
    p.weapon = GLOVE;
    p.ammo = Infinity;
    this.events.push({ k: 'out', id: p.id, by, w: p.lastW, left: p.lives });
  }

  step(dt: number): void {
    this.time += dt;
    if (this.phase === 'count' && this.time >= COUNTDOWN) { this.phase = 'play'; this.events.push({ k: 'go' }); }

    for (const p of this.players) {
      p.cd = Math.max(0, p.cd - dt);
      if (!p.alive) {
        if (p.lives > 0 && this.phase === 'play' && this.world.ringsLeft > 0 && (p.respawn -= dt) <= 0) this.spawn(p, this.rand() * 6.3);
        continue;
      }
      if (p.bot) think(this, p, dt);
      if (p.remote) coast(p, dt);
      else stepPlayer(this.world, p, p.input, dt, this.players);
      if (this.phase === 'play' && p.input.fire && p.cd <= 0 && p.frozen <= 0 && p.bubble <= 0) {
        p.inv = 0;
        this.fire(p);
      }
    }
    this.stepPickups(dt);
    this.projs = this.projs.filter((pr) => this.stepProj(pr, dt));
    if (this.phase === 'play') this.stepIsland(dt);

    const falling = this.players.filter((p) => p.alive && p.y < KILL_Y);
    if (this.phase === 'over') {
      this.overFor += dt;
      for (const p of falling) { p.alive = false; }
      return;
    }
    const before = this.players.filter((p) => p.lives > 0);
    for (const p of falling) this.eliminate(p);
    const left = this.players.filter((p) => p.lives > 0);
    if (left.length <= 1 && this.players.length > 1) {
      // If the last few fall in the same instant, whoever was highest takes it.
      const w = left[0] ?? before.sort((a, b) => b.y - a.y)[0];
      this.winner = w.id;
      this.phase = 'over';
      this.events.push({ k: 'over', id: w.id });
    }
  }

  takeEvents(): Ev[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}

/** Between reports, a player moved elsewhere keeps going the way they were going. */
export function coast(p: Player, dt: number): void {
  p.px = p.x; p.py = p.y; p.pz = p.z;
  p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  p.stun = Math.max(0, p.stun - dt); p.frozen = Math.max(0, p.frozen - dt); p.bubble = Math.max(0, p.bubble - dt); p.inv = Math.max(0, p.inv - dt);
}

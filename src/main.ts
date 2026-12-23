// Ties it together: input, the fixed-step loop, and who is running the round (this browser as
// host, or someone else's with this one following along).

import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import * as THREE from 'three';
import './style.css';
import { sfx, wake } from './audio';
import { applyReport, between, encode, Mirror, smooth } from './mirror';
import { cleanCode, cleanName, CODE_LENGTH, GuestNet, HostNet, type HostMsg, type Profile } from './net';
import { COLORS, HATS } from './render/models';
import { Stage } from './render/scene';
import { Game, noInput, type Fighter } from './sim/game';
import { MAPS, mapById } from './sim/maps';
import { DEFAULT_OPTIONS, type Ev, type Options, type Player } from './sim/types';
import { PIE, SLIPPER, WEAPONS } from './sim/weapons';
import { Ui, type Match } from './ui';

const STEP = 1 / 60, SEND = 1 / 30, MAX_PLAYERS = 10;
const NPC_NAMES = ['Biscuit', 'Wobbles', 'Sir Bonk', 'Noodle', 'Pickles', 'Tater', 'Gizmo', 'Mochi', 'Waffles', 'Bandit', 'Crumpet', 'Dingus'];
const WORDS = ['BONK!', 'WHAP!', 'POW!', 'SPLAT!', 'BOING!', 'YEET!'];

function load<T extends object>(key: string, base: T): T {
  try { return { ...base, ...JSON.parse(localStorage.getItem(key) ?? '{}') }; } catch { return base; }
}
const me: Profile = load('koth.me', { name: `Player${Math.floor(Math.random() * 90 + 10)}`, color: COLORS[Math.floor(Math.random() * 8)], hat: 1 + Math.floor(Math.random() * (HATS.length - 1)) });
if (!COLORS.includes(me.color)) me.color = COLORS[0];
if (!HATS[me.hat]) me.hat = 0;
let opts: Options = load('koth.options', DEFAULT_OPTIONS);
// Settings saved by an older version may no longer exist.
if (opts.slipper as number) opts.slipper = 1;
if (![0, 1, 2, 3].includes(opts.difficulty)) opts.difficulty = 1;
let sens = Number(localStorage.getItem('koth.sens') ?? 1) || 1;

const canvas = document.getElementById('view') as HTMLCanvasElement;
const stage = new Stage(canvas);

type Mode = 'menu' | 'lobby' | 'match';
let mode: Mode = 'menu';
let humans: Fighter[] = [];
let npcs: Fighter[] = [];
let host: HostNet | null = null;
let guest: GuestNet | null = null;
let joining = false;
let meId = 0;
let game: Game | null = null;
let mirror: Mirror | null = null;
let demo: Game = makeDemo();
let match: Match = { round: 0, wins: 3, scores: {} };
let lastMap = '';
let after = 0;
let finished = false;

const ui = new Ui({
  solo() { meId = 0; humans = [self()]; toLobby(); },
  host: () => void openHost(),
  join: (c) => void joinGame(c),
  options(o) { const map = o.map !== opts.map; opts = o; localStorage.setItem('koth.options', JSON.stringify(o)); if (map) demo = makeDemo(); toLobby(); },
  start() { match = { round: 0, wins: opts.wins, scores: {} }; lastMap = ''; pickNpcs(); engage(); nextRound(); },
  leave,
  dash() { dashLatch = true; },
  resume: () => engage(),
  profile(p) { p.name = cleanName(p.name); localStorage.setItem('koth.me', JSON.stringify(p)); },
  sens(n) { sens = n; localStorage.setItem('koth.sens', String(n)); },
});

const self = (): Fighter => ({ id: 0, name: cleanName(me.name), color: me.color, hat: me.hat, bot: false, remote: false });

function makeDemo(): Game {
  const cols = [...COLORS].sort(() => Math.random() - 0.5);
  return new Game(mapById(opts.map), NPC_NAMES.slice(0, 7).map((name, id) => ({ id, name, color: cols[id], hat: 1 + (id % (HATS.length - 1)), bot: true, remote: false })), { ...DEFAULT_OPTIONS, lives: 5, drops: 1.6 });
}

// ---- Lobby and match flow --------------------------------------------------------------

function toLobby(): void {
  mode = 'lobby';
  game = null; mirror = null;
  release();
  stage.setCrown(-1);
  ui.lobby(opts, humans, !guest, host?.code ?? (guest ? guestCode : ''), meId);
  host?.send({ t: 'lobby', players: humans, opts });
}

let guestCode = '';
let attempt = 0;

function leave(error = ''): void {
  attempt++;
  host?.close(); guest?.close();
  host = guest = null;
  joining = false;
  game = null; mirror = null;
  mode = 'menu';
  release();
  stage.setCrown(-1);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  ui.menu(me, '', error);
}

/** Gives everyone their own colour, keeping the one they asked for when it is free. */
function freeColor(want: number): number {
  const used = new Set(humans.map((p) => p.color));
  return COLORS.includes(want) && !used.has(want) ? want : COLORS.find((c) => !used.has(c)) ?? COLORS[0];
}

async function openHost(): Promise<void> {
  const mine = ++attempt, net = new HostNet();
  meId = 0;
  humans = [self()];
  ui.menu(me, '', '', 'Opening your game');
  net.onHello = (id, p) => {
    if (humans.length >= MAX_PLAYERS) return false;
    humans.push({ id, name: p.name, color: freeColor(p.color), hat: HATS[p.hat] ? p.hat : 0, bot: false, remote: true });
    if (mode === 'lobby') toLobby();
    else if (game) {
      net.send({ t: 'lobby', players: humans, opts }, id);
      net.send(roundMsg(), id);
      ui.say(`${p.name} joins next round`);
    }
    return true;
  };
  net.onLeave = (id) => {
    const gone = humans.find((p) => p.id === id);
    humans = humans.filter((p) => p.id !== id);
    // An NPC takes over the empty seat, so the round stays fair for everyone else.
    const p = game?.players.find((q) => q.id === id);
    if (p) { p.remote = false; p.bot = true; p.input = noInput(); }
    if (gone && mode === 'match') ui.say(`${gone.name} left`);
    if (mode === 'lobby') toLobby();
  };
  net.onState = (id, epoch, s) => { const p = game?.players.find((q) => q.id === id && q.remote); if (p) applyReport(p, epoch, s); };
  try {
    await net.open();
    if (mine !== attempt) return net.close();
    host = net;
    toLobby();
  } catch (e) { if (mine === attempt) ui.menu(me, '', (e as Error).message); }
}

async function joinGame(code: string): Promise<void> {
  const mine = ++attempt, net = new GuestNet();
  me.name = cleanName(me.name);
  localStorage.setItem('koth.me', JSON.stringify(me));
  joining = true;
  ui.menu(me, code, '', 'Joining');
  net.onMsg = (m) => { if (mine === attempt) fromHost(m, net, code); };
  net.onLost = (why) => { if (mine === attempt) leave(why); };
  try { await net.join(code, me); if (mine !== attempt) net.close(); } catch (e) { if (mine === attempt) { joining = false; ui.menu(me, code, (e as Error).message); } }
}

function fromHost(m: HostMsg, net: GuestNet, code: string): void {
  if (m.t === 'welcome') { meId = m.id; guest = net; guestCode = code; joining = false; }
  else if (m.t === 'lobby') {
    humans = m.players;
    const map = m.opts.map !== opts.map;
    opts = m.opts;
    if (map) demo = makeDemo();
    toLobby();
  } else if (m.t === 'round') {
    mirror = new Mirror(m, meId);
    match = { round: m.round, wins: m.wins, scores: m.scores };
    beginRound(m.map);
    if (!mirror.me) ui.banner('Round in progress', 'You join the next one');
  } else if (m.t === 's') mirror?.apply(m);
  else if (m.t === 'score') { match.scores = m.scores; showScore(m.winner, m.final); }
}

function pickNpcs(): void {
  const names = [...NPC_NAMES].sort(() => Math.random() - 0.5);
  npcs = names.slice(0, MAX_PLAYERS).map((name, i) => ({ id: 100 + i, name, color: 0, hat: Math.floor(Math.random() * HATS.length), bot: true, remote: false }));
}

const roundMsg = () => ({ t: 'round' as const, map: game!.world.def.id, players: game!.players.map(({ id, name, color, hat, bot, remote }) => ({ id, name, color, hat, bot, remote })), round: match.round, wins: match.wins, scores: match.scores });

function nextRound(): void {
  const pool = MAPS.filter((m) => m.id !== lastMap);
  const map = opts.map === 'random' ? pool[Math.floor(Math.random() * pool.length)] : mapById(opts.map);
  lastMap = map.id;
  match.round++;
  const free = COLORS.filter((c) => !humans.some((p) => p.color === c));
  const fill = npcs.slice(0, Math.max(humans.length < 2 ? 1 : 0, opts.fighters - humans.length)).map((n, i) => ({ ...n, color: free[i % free.length] }));
  game = new Game(map, [...humans, ...fill], opts);
  host?.send(roundMsg());
  beginRound(map.id);
}

function beginRound(map: string): void {
  mode = 'match';
  after = 0; finished = false; lastTick = 4; watch = -1;
  ui.playing(true);
  ui.banner(mapById(map).name, `Round ${match.round}. First to ${match.wins} wins.`, false, 1500);
  const p = view().players.find((q) => q.id === meId);
  if (p) { yaw = Math.atan2(-p.x, -p.z); pitch = -0.12; }
  if (!engaged) ui.pause(true, sens, false);
}

function showScore(winner: number, final: boolean): void {
  const p = view().players.find((q) => q.id === winner);
  finished = final;
  after = final ? 9 : 5;
  if (!p) return;
  stage.setCrown(winner);
  const mine = winner === meId;
  if (mine || final) sfx.win();
  ui.banner(final ? `${p.name} is King of the Hill!` : mine ? 'You win the round!' : `${p.name} wins the round`, '', true, final ? 8500 : 2200);
  setTimeout(() => { if (mode === 'match' && view().phase === 'over') ui.scores(final ? 'Final scores' : `After round ${match.round}`, view().players, match); }, 1700);
}

const view = () => game ?? mirror ?? demo;

// ---- Input -----------------------------------------------------------------------------

const keys = new Set<string>();
let yaw = 0, pitch = -0.1, mouse = false, engaged = false, fireLatch = false, grabLatch = false, dashLatch = false, watch = -1;

function engage(): void {
  wake();
  engaged = true;
  ui.pause(false, sens, true);
  // Some browsers refuse the lock; aiming still works, just without hiding the cursor.
  try { (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* same */ }
}
function release(): void {
  engaged = false; mouse = false; keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
}
function pauseGame(): void {
  if (mode !== 'match' || !engaged) return;
  release();
  ui.pause(true, sens, true);
}
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pauseGame(); });
// Closing the tab hangs up at once, so nobody waits for a timeout.
window.addEventListener('pagehide', () => { host?.close(); guest?.close(); });
window.addEventListener('blur', () => { keys.clear(); mouse = false; });
window.addEventListener('keydown', (e) => {
  if (mode !== 'match' || !engaged) return;
  if (e.code === 'Escape') return pauseGame();
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (!e.repeat) { if (e.code === 'Space') sfx.jump(); if (e.code === 'KeyE') grabLatch = true; }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('mousemove', (e) => {
  if (!engaged || mode !== 'match') return;
  yaw -= Math.max(-250, Math.min(250, e.movementX)) * 0.0023 * sens;
  pitch = Math.max(-1.25, Math.min(1.1, pitch - Math.max(-250, Math.min(250, e.movementY)) * 0.0021 * sens));
});
canvas.addEventListener('mousedown', (e) => {
  if (mode === 'match' && engaged && e.button === 2) { dashLatch = true; return; }
  if (mode !== 'match' || e.button !== 0) return;
  if (!engaged) return engage();
  mouse = fireLatch = true;
  const v = view(), p = v.players.find((q) => q.id === meId);
  if (!p || p.lives <= 0) { const live = v.players.filter((q) => q.alive), i = live.findIndex((q) => q.id === watch); watch = live[(i + 1) % Math.max(1, live.length)]?.id ?? -1; }
});
window.addEventListener('mouseup', () => { mouse = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const input = noInput();
let aim = { yaw: 0, pitch: 0 };
function readInput(): void {
  const on = (...c: string[]) => c.some((k) => keys.has(k)) ? 1 : 0;
  const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), r = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), n = Math.hypot(f, r) || 1;
  input.mx = (Math.sin(yaw) * f - Math.cos(yaw) * r) / n;
  input.mz = (Math.cos(yaw) * f + Math.sin(yaw) * r) / n;
  input.yaw = aim.yaw; input.pitch = aim.pitch;
  input.jump = !!on('Space');
  input.dash = !!on('ShiftLeft', 'ShiftRight', 'KeyQ') || dashLatch;
  input.fire = mouse || fireLatch;
  input.grab = !!on('KeyE') || grabLatch;
}

// ---- Loop ------------------------------------------------------------------------------

let acc = 0, sendIn = 0, lastTick = 4, last = performance.now(), dashWas = 0;
let outbox: Ev[] = [];

function tick(dt: number): void {
  acc = Math.min(acc + dt, 0.25);
  sendIn -= dt;
  readInput();
  const g = game ?? (mirror ? null : demo);
  while (acc >= STEP) {
    acc -= STEP;
    if (g) {
      if (game) {
        const p = game.players.find((q) => q.id === meId);
        if (p && !p.bot) Object.assign(p.input, input);
        game.hurry = !game.players.some((q) => !q.bot && q.lives > 0);
        fireLatch = grabLatch = dashLatch = input.dash = false;
        input.dash = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyQ');
        input.fire = mouse; input.grab = keys.has('KeyE');
      }
      g.step(STEP);
    } else { mirror!.step(STEP, input); dashLatch = false; }
  }
  if (g) for (const p of g.players) p.remote ? smooth(p, dt) : between(p, acc / STEP, dt);
  else for (const p of mirror!.players) p.id === meId ? between(p, acc / STEP, dt) : smooth(p, dt);

  const evs = view().takeEvents();
  if (g === demo) {
    if (!document.hidden) stage.events(evs, demo, -1);
    if (demo.phase === 'over' && demo.overFor > 3) demo = makeDemo();
    return;
  }
  react(evs);
  if (game && host) {
    outbox.push(...evs);
    if (sendIn <= 0) { host.snap(encode(game, outbox)); outbox = []; sendIn = SEND; }
  } else if (mirror && guest && sendIn <= 0) {
    const r = mirror.report(mouse || fireLatch, keys.has('KeyE') || grabLatch);
    if (r) guest.send({ t: 'i', ...r });
    fireLatch = grabLatch = false;
    sendIn = SEND;
  }

  if (after > 0 && (after -= dt) <= 0 && game) finished ? toLobby() : nextRound();
  const v = view();
  if (mode === 'match' && v.phase === 'count') {
    const n = Math.ceil(3.2 - v.time);
    if (n < lastTick && n > 0 && n <= 3 && v.time > 1.2 - (n === 3 ? 0 : 1)) { lastTick = n; if (n < 3) { ui.banner(String(n), '', false, 900); sfx.tick(); } }
  }
}

/** Sound, words and announcements for what just happened. */
function react(evs: Ev[]): void {
  const v = view(), by = (id: number) => v.players.find((p) => p.id === id);
  const near = (p?: { x: number; y: number; z: number }) => p ? 1 / (1 + stage.camera.position.distanceToSquared(new THREE.Vector3(p.x, p.y, p.z)) / 260) : 0.5;
  stage.events(evs, v, meId);
  for (const e of evs) {
    if (e.k === 'shot') sfx.shot(e.w, e.id === meId ? 0.9 : near(by(e.id)) * 0.7);
    else if (e.k === 'hit') {
      const p = by(e.id);
      sfx.hit(e.f, e.id === meId || e.by === meId ? 1 : near(p) * 0.7);
      if (e.id === meId && e.w === PIE) ui.splat();
      if (e.by === meId && e.id !== meId && p && e.f > 9) {
        const at = new THREE.Vector3(p.rx, p.ry + 2, p.rz).project(stage.camera);
        if (at.z < 1) ui.word(e.w === SLIPPER ? 'SLIPPERED!' : WORDS[Math.floor(Math.random() * WORDS.length)], (at.x + 1) * innerWidth / 2, (1 - at.y) * innerHeight / 2);
      }
    } else if (e.k === 'boom' && e.r) sfx.boom(e.w, near(e));
    else if (e.k === 'pick') { if (e.id === meId) sfx.pick(); if (e.w === SLIPPER) { sfx.slipper(); ui.banner(e.id === meId ? 'You have The Slipper!' : `${by(e.id)?.name} has The Slipper!`, e.id === meId ? 'Three throws. Make them count.' : 'Run.', true); } }
    else if (e.k === 'drop') { sfx.slipper(); ui.banner('The Slipper is falling!', 'Follow the golden light', true, 2400); }
    else if (e.k === 'warn') { sfx.warn(); }
    else if (e.k === 'fall') sfx.fall();
    else if (e.k === 'go') { ui.banner('Go!', '', false, 800); sfx.go(); }
    else if (e.k === 'out') {
      const p = by(e.id), k = by(e.by);
      sfx.out(e.id === meId ? 1 : 0.5);
      if (p) ui.say(k ? `${k.name} knocked off ${p.name} (${WEAPONS[e.w].name})` : `${p.name} fell off`);
      if (e.id === meId) ui.banner(e.left > 0 ? 'Knocked off!' : 'You are out', e.left > 0 ? `${e.left} ${e.left > 1 ? 'lives' : 'life'} left` : '', false, 1800);
    } else if (e.k === 'over' && game) {
      match.scores = { ...match.scores, [e.id]: (match.scores[e.id] ?? 0) + 1 };
      const final = match.scores[e.id] >= match.wins;
      host?.send({ t: 'score', scores: match.scores, winner: e.id, final });
      showScore(e.id, final);
    }
  }
}

function camera(dt: number): void {
  const v = view(), t = performance.now() / 1000;
  stage.showcase(mode === 'menu' ? me.color : null, me.hat);
  stage.shift(mode === 'menu' && innerWidth > 860 ? 0.15 : 0);
  if (mode !== 'match') return stage.orbit(t * 0.08, 62, 27, 0, 0, 0, 1);
  const p = v.players.find((q) => q.id === meId);
  if (v.phase === 'over') {
    const w = v.players.filter((q) => q.alive)[0];
    if (w) return stage.orbit(t * 0.6, 6.5, 2.6, w.rx, w.ry + 1.2, w.rz, Math.min(1, 4 * dt));
    return stage.orbit(t * 0.1, 62, 27, 0, 0, 0, Math.min(1, 2 * dt));
  }
  if (p?.alive) {
    aim = stage.follow(v, p, yaw, pitch, dt);
    if (p.dashCd > dashWas) sfx.dash();
    dashWas = p.dashCd;
    return;
  }
  let w = v.players.find((q) => q.id === watch && q.alive);
  if (!w) { w = v.players.find((q) => q.alive); watch = w?.id ?? -1; }
  if (w && (!p || p.lives <= 0)) stage.orbit(yaw + Math.PI, 9, 5, w.rx, w.ry + 1, w.rz, Math.min(1, 5 * dt));
  else stage.orbit(yaw + Math.PI, 26, 20, 0, 0, 0, Math.min(1, 2 * dt));
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (dt <= 0) return;
  tick(dt);
  camera(dt);
  const v = view();
  stage.draw(v, mode === 'match' ? meId : -1, dt);
  if (mode === 'match') ui.update(v, v.players.find((p) => p.id === meId), match, v.players.find((p) => p.id === watch));
}

// Browsers stop drawing hidden tabs. A worker's clock keeps ticking, so a host who switches
// tabs does not freeze the game for everyone else.
const clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' })));
clock.onmessage = () => {
  if (!document.hidden) return;
  const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (mode === 'match') tick(dt);
};

void Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('500 16px "Baloo 2"')]).catch(() => {}).then(() => {
  const code = cleanCode(location.hash);
  if (code.length === CODE_LENGTH) void joinGame(code); else ui.menu(me);
  requestAnimationFrame(frame);
});

if (import.meta.env.DEV) Object.assign(window, { koth: { view, stage, get me(): Player | undefined { return view().players.find((p) => p.id === meId); }, get state() { return { mode, meId, joining, humans, match }; }, look(y: number, p: number) { yaw = y; pitch = p; } } });

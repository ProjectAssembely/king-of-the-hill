// Menus and the in-game overlay. Plain DOM; names from other players only ever go in as text.

import { cleanCode, CODE_LENGTH, type Profile } from './net';
import { COLORS, HATS } from './render/models';
import type { Fighter } from './sim/game';
import { MAPS } from './sim/maps';
import { DASH_CD } from './sim/physics';
import type { Options, Player, View } from './sim/types';
import { GLOVE, SLIPPER, WEAPONS } from './sim/weapons';
import { setVolume, sfx, volume, wake } from './audio';

type Kid = Node | string | null | false;
type Props = Record<string, unknown>;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && k !== 'style') (el as unknown as Props)[k] = v;
    else el.setAttribute(k, String(v));
  }
  el.append(...kids.filter((x): x is Node | string => !!x));
  return el;
}
export const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const dot = (c: number) => h('span', { className: 'dot', style: `background:${css(c)}` });
const click = (f: () => void) => () => { wake(); sfx.click(); f(); };

export interface Match { round: number; wins: number; scores: Record<number, number> }

const CHOICES: { key: Exclude<keyof Options, 'map'>; label: string; of: [number, string][] }[] = [
  { key: 'fighters', label: 'Fighters (NPCs fill in)', of: [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, String(n)]) },
  { key: 'lives', label: 'Lives', of: [[1, '1 life'], [3, '3 lives'], [5, '5 lives']] },
  { key: 'wins', label: 'Rounds to win', of: [[1, '1'], [2, '2'], [3, '3'], [5, '5']] },
  { key: 'knock', label: 'Knockback', of: [[0.75, 'Gentle'], [1, 'Normal'], [1.4, 'Wild'], [2, 'Ridiculous']] },
  { key: 'drops', label: 'Weapon drops', of: [[0.6, 'Few'], [1, 'Normal'], [2.2, 'Raining']] },
  { key: 'slipper', label: 'The Slipper', of: [[1, 'One each round'], [0, 'Off']] },
  { key: 'time', label: 'Island crumbles after', of: [[45, '45 seconds'], [75, '75 seconds'], [120, '2 minutes'], [180, '3 minutes']] },
];

const LEVELS = [['Easy', 'Slow to react and a poor shot.'], ['Medium', 'A fair fight.'], ['Hard', 'Quick, and leads its shots.'], ['Insane', 'Almost never misses.']] as const;

export interface Actions {
  solo(): void; host(): void; join(code: string): void;
  options(o: Options): void; start(): void; leave(): void; resume(): void; dash(): void; profile(p: Profile): void; sens(n: number): void;
}

export class Ui {
  private root = document.getElementById('ui')!;
  private screen = h('div', { hidden: true });
  private hud = h('div', { className: 'hud', hidden: true });
  private players = h('div', { className: 'players' });
  private clock = h('div', { className: 'clock' });
  private feed = h('div', { className: 'feed' });
  private gun = h('div', { className: 'gun' });
  private gunName = h('div', { className: 'big' });
  private ammo = h('div', { className: 'ammo' });
  private dash = h('i');
  private dashBtn = h('button', { className: 'dashbtn', tabIndex: -1, onclick: () => this.act.dash() }, this.dash, h('b', {}, 'DASH'), h('small', {}, 'Shift, Q or right-click'));
  private hint = h('div', { className: 'hint' });
  private cross = h('div', { className: 'cross' });
  private banners = h('div');
  private board = h('div', { className: 'board', hidden: true });
  private pauseBox = h('div', { hidden: true });
  private bannerTimer = 0;
  private rosterKey = '';

  constructor(private act: Actions) {
    this.gun.append(this.gunName, this.ammo);
    this.hud.append(this.players, this.clock, this.feed, this.gun, this.hint, this.cross, this.dashBtn);
    this.root.append(this.hud, this.banners, this.board, this.screen, this.pauseBox);
  }

  menu(me: Profile, code = '', error = '', busy = ''): void {
    this.playing(false);
    const name = h('input', { type: 'text', value: me.name, maxLength: 14, placeholder: 'Your name', 'aria-label': 'Your name', onchange: () => { me.name = name.value.trim() || me.name; this.act.profile(me); } });
    const hat = h('span', { className: 'grow', style: 'text-align:center;font-weight:700' }, `Hat: ${HATS[me.hat].name}`);
    const turn = (d: number) => click(() => { me.hat = (me.hat + d + HATS.length) % HATS.length; hat.textContent = `Hat: ${HATS[me.hat].name}`; this.act.profile(me); });
    const swatches = h('div', { className: 'swatches', role: 'group', 'aria-label': 'Your colour' });
    COLORS.forEach((c, i) => swatches.append(h('button', { style: `background:${css(c)}`, 'aria-label': `Colour ${i + 1}`, 'aria-pressed': c === me.color, onclick: click(() => {
      me.color = c; this.act.profile(me);
      [...swatches.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    }) })));
    const input = h('input', { type: 'text', className: 'codein', value: code, placeholder: 'Enter a code', 'aria-label': 'Game code', maxLength: 8, autocomplete: 'off', spellcheck: false, oninput: () => { input.value = cleanCode(input.value); } });
    const err = h('div', { className: 'err', role: 'status' }, error || busy);
    if (busy) err.style.color = 'inherit';
    const go = () => { const c = cleanCode(input.value); if (c.length < CODE_LENGTH) err.textContent = `Codes are ${CODE_LENGTH} letters and numbers.`; else { me.name = name.value.trim() || me.name; this.act.join(c); } };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    this.show(h('div', { className: 'screen' }, h('div', { className: 'menu' },
      h('h1', { className: 'logo' }, 'King', h('span', {}, 'of the'), 'Hill'),
      h('div', { className: 'panel stack' }, name, swatches, h('div', { className: 'row' }, h('button', { onclick: turn(-1), 'aria-label': 'Previous hat' }, '◀'), hat, h('button', { onclick: turn(1), 'aria-label': 'Next hat' }, '▶'))),
      h('button', { className: 'go', disabled: !!busy, onclick: click(() => this.act.solo()) }, 'Play against NPCs'),
      h('button', { className: 'go blue', disabled: !!busy, onclick: click(() => this.act.host()) }, 'Host an online game'),
      h('div', { className: 'panel stack' }, h('div', { className: 'row' }, h('div', { className: 'grow' }, input), h('button', { disabled: !!busy, onclick: click(go) }, 'Join')), err),
    ),
      h('div', { className: 'panel keys' }, ...([['WASD', 'Move'], ['Mouse', 'Aim and fire'], ['Space', 'Jump, and again in the air'], ['Shift', 'Dash (or Q, or right-click)'], ['E', 'Swap for the weapon at your feet']] as const).flatMap(([k, v]) => [h('b', {}, k), h('span', {}, v)])),
    ));
  }

  lobby(o: Options, players: Fighter[], host: boolean, code: string, meId: number): void {
    this.playing(false);
    const set = (p: Partial<Options>) => click(() => this.act.options({ ...o, ...p }))();
    const maps = h('div', { className: 'maps', role: 'group', 'aria-label': 'Map' });
    for (const m of [{ id: 'random', name: 'Surprise me', swatch: ['#ffc83d', '#e8483f'], blurb: 'A different island every round.' }, ...MAPS])
      maps.append(h('button', { disabled: !host && o.map !== m.id, 'aria-pressed': o.map === m.id, title: m.blurb, onclick: () => { if (host) set({ map: m.id }); } }, h('i', { style: `background:linear-gradient(115deg, ${m.swatch[0]} 50%, ${m.swatch[1]} 50%)` }), h('span', {}, m.name)));
    const opts = h('div', { className: 'opts' });
    for (const c of CHOICES) {
      const s = h('select', { disabled: !host, onchange: () => set({ [c.key]: Number(s.value) }) }, ...c.of.map(([v, t]) => h('option', { value: String(v), selected: o[c.key] === v }, t)));
      opts.append(h('label', {}, c.label, s));
    }
    const level = h('div', { className: 'levels', role: 'group', 'aria-label': 'NPC difficulty' }, ...LEVELS.map(([n, tip], i) => h('button', { className: `lv${i}`, title: tip, disabled: !host && o.difficulty !== i, 'aria-pressed': o.difficulty === i, onclick: () => { if (host) set({ difficulty: i as Options['difficulty'] }); } }, n)));
    const npcs = Math.max(0, o.fighters - players.length);
    const roster = h('ul', { className: 'roster' }, ...players.map((p) => h('li', {}, dot(p.color), h('b', {}, p.name + (p.id === meId ? ' (you)' : p.id === 0 ? ' (host)' : '')))), npcs > 0 && h('li', {}, dot(0xc9c4d8), `${npcs} NPC${npcs > 1 ? 's' : ''}`));
    const local = location.protocol === 'file:';
    const copy = h('button', { onclick: click(() => {
      // Opened as a file there is no address to share, only the code.
      const link = local ? code : `${location.origin}${location.pathname}#${code}`;
      navigator.clipboard.writeText(link).then(() => { copy.textContent = local ? 'Code copied' : 'Link copied'; }, () => { copy.textContent = 'Copy failed: share the code'; });
    }) }, local ? 'Copy code' : 'Copy invite link');
    this.show(h('div', { className: 'screen' }, h('div', { className: 'lobby' },
      h('div', { className: 'panel stack' }, h('h2', {}, code ? 'Online game' : 'Against NPCs'), code && h('div', { className: 'code', 'aria-label': 'Game code' }, code), code && copy, h('b', {}, 'Fighters'), roster),
      h('div', { className: 'panel stack' }, h('h2', {}, 'Pick an island'), maps, h('div', { style: 'min-height:1.4em' }, o.map === 'random' ? 'A different island every round.' : MAPS.find((m) => m.id === o.map)?.blurb ?? ''),
        h('div', { className: 'row lvrow' }, h('h2', {}, 'NPC difficulty'), level), opts,
        h('div', { className: 'row' }, h('button', { onclick: click(() => this.act.leave()) }, 'Back to menu'), h('span', { className: 'grow' }), host ? h('button', { className: 'go', onclick: click(() => this.act.start()) }, 'Start the brawl') : h('b', {}, 'Waiting for the host to start'))),
    )));
  }

  private show(el: HTMLElement): void {
    const old = this.screen.querySelector('.screen')?.scrollTop ?? 0;
    this.screen.replaceChildren(el);
    this.screen.hidden = false;
    el.style.position = 'absolute'; el.style.inset = '0';
    el.scrollTop = old;
  }

  playing(on: boolean): void {
    this.hud.hidden = !on;
    this.screen.hidden = on;
    this.board.hidden = true;
    this.pauseBox.hidden = true;
    this.banners.replaceChildren();
    if (!on) this.feed.replaceChildren();
    this.rosterKey = '';
  }

  pause(on: boolean, sens: number, started: boolean): void {
    this.pauseBox.hidden = !on;
    if (!on) return;
    const s = h('input', { type: 'range', min: '0.3', max: '2.5', step: '0.1', value: String(sens), oninput: () => this.act.sens(Number(s.value)) });
    const v = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(volume()), oninput: () => setVolume(Number(v.value)) });
    this.pauseBox.replaceChildren(h('div', { className: 'pause', style: 'position:absolute;inset:0;pointer-events:auto' }, h('div', { className: 'panel' },
      h('h2', {}, started ? 'Paused' : 'Ready?'), started && h('span', {}, 'The round carries on without you.'),
      h('button', { className: 'go', onclick: click(() => this.act.resume()) }, started ? 'Keep fighting' : 'Click to play'),
      h('label', {}, 'Mouse speed', s), h('label', {}, 'Volume', v), h('button', { onclick: click(() => this.act.leave()) }, 'Leave the game'))));
  }

  banner(text: string, small = '', gold = false, ms = 1600): void {
    clearTimeout(this.bannerTimer);
    this.banners.querySelector('.banner')?.remove();
    this.banners.append(h('div', { className: `banner${gold ? ' gold' : ''}` }, text, small && h('small', {}, small)));
    this.bannerTimer = window.setTimeout(() => this.banners.querySelector('.banner')?.remove(), ms);
  }

  word(text: string, x: number, y: number): void {
    const w = h('div', { className: 'word', style: `left:${x}px;top:${y}px` }, text);
    this.banners.append(w);
    setTimeout(() => w.remove(), 750);
  }

  splat(): void {
    const s = h('div', { className: 'splat', style: 'position:absolute;inset:0' });
    this.banners.append(s);
    setTimeout(() => s.remove(), 1700);
  }

  say(text: string): void {
    const d = h('div', {}, text);
    this.feed.prepend(d);
    while (this.feed.children.length > 6) this.feed.lastChild!.remove();
    setTimeout(() => d.remove(), 6500);
  }

  scores(title: string, players: Player[], m: Match, on = true): void {
    this.board.hidden = !on;
    if (!on) return;
    const rows = [...players].sort((a, b) => (m.scores[b.id] ?? 0) - (m.scores[a.id] ?? 0) || b.kos - a.kos);
    this.board.replaceChildren(h('div', { className: 'panel' }, h('h2', {}, title), h('div', { className: 'score' }, ...rows.flatMap((p) => {
      const n = m.scores[p.id] ?? 0;
      return [dot(p.color), h('span', {}, p.name), h('span', { className: 'pips', 'aria-label': `${n} of ${m.wins} rounds` }, '★'.repeat(n) + '☆'.repeat(Math.max(0, m.wins - n)))];
    }))));
  }

  update(v: View, me: Player | undefined, m: Match, watching: Player | undefined): void {
    const key = v.players.map((p) => `${p.id},${p.lives},${m.scores[p.id] ?? 0}`).join('|');
    if (key !== this.rosterKey) {
      this.rosterKey = key;
      this.players.replaceChildren(...v.players.map((p) => h('div', { className: p.lives > 0 ? '' : 'gone' }, dot(p.color), h('span', {}, p.name), p.lives > 1 && h('span', {}, `×${p.lives}`), (m.scores[p.id] ?? 0) > 0 && h('em', {}, '★'.repeat(m.scores[p.id])))));
    }
    const hot = v.warn >= 0;
    this.clock.className = `clock${hot ? ' hot' : ''}`;
    this.clock.textContent = v.phase !== 'play' ? '' : hot ? 'Get to the middle!' : Number.isFinite(v.crumble) ? `Island crumbles in ${Math.max(0, Math.ceil(v.crumble))}` : 'Sudden death';
    const live = !!me?.alive;
    this.gun.hidden = this.cross.hidden = this.dashBtn.hidden = !live;
    this.hint.textContent = '';
    if (live) {
      const w = WEAPONS[me.weapon];
      this.gunName.textContent = w.name;
      this.gunName.style.color = me.weapon === SLIPPER ? '#ffc83d' : '#fff';
      this.ammo.textContent = me.weapon === GLOVE ? 'Punch, or grab a drop' : `${me.ammo} left`;
      this.dash.style.height = `${100 - (me.dashCd / DASH_CD) * 100}%`;
      this.dashBtn.classList.toggle('ready', me.dashCd === 0);
      const near = v.picks.find((k) => k.landed && Math.hypot(k.x - me.x, k.z - me.z) < 1.8 && Math.abs(k.y - me.y) < 2);
      if (near && me.weapon !== GLOVE && me.weapon !== SLIPPER) this.hint.textContent = `E: swap for ${WEAPONS[near.w].name}`;
    } else if (me && me.lives > 0 && v.phase === 'play') this.hint.textContent = 'Dropping back in';
    else if (watching && v.phase !== 'over') this.hint.textContent = `Watching ${watching.name}. Click to switch.`;
  }
}

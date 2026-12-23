// Online play without a server of our own: one player's browser is the host and the others
// connect straight to it (WebRTC). The free PeerJS service only introduces them by code.

import Peer, { type DataConnection } from 'peerjs';
import type { Fighter } from './sim/game';
import type { Ev, Options, Phase } from './sim/types';

const PREFIX = 'koth-knockout-v2-';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SILENCE = 8000;
export const CODE_LENGTH = 5;

export interface Profile { name: string; color: number; hat: number }
export interface Snap {
  t: 's'; T: number; ph: Phase; rl: number; w: number; c: number;
  p: number[][]; j: number[][]; k: number[][]; e: Ev[];
}
export interface RoundMsg { t: 'round'; map: string; players: Fighter[]; round: number; wins: number; scores: Record<number, number> }
export type HostMsg =
  | { t: 'welcome'; id: number }
  | { t: 'full' }
  | { t: 'lobby'; players: Fighter[]; opts: Options }
  | RoundMsg
  | Snap
  | { t: 'score'; scores: Record<number, number>; winner: number; final: boolean }
  | { t: 'ping' };
export type GuestMsg =
  | ({ t: 'hello' } & Profile)
  | { t: 'i'; e: number; s: number[] }
  | { t: 'ping' };

export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
export const cleanName = (s: unknown) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) || 'Player';

function explain(e: { type?: string; message?: string }): string {
  if (e.type === 'peer-unavailable') return 'No game found with that code. Check it with the host.';
  if (e.type === 'browser-incompatible') return 'This browser cannot play online. Try Chrome, Edge or Firefox.';
  if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') return 'Could not reach the matchmaking service. Check your connection and try again.';
  return 'Could not connect. A strict network or firewall may be blocking it.';
}

interface Seat { conn: DataConnection; id: number; seen: number; queue: Ev[] }

export class HostNet {
  code = '';
  private peer: Peer | null = null;
  private seats = new Map<string, Seat>();
  private timer = 0;
  private nextId = 1;
  onHello: (id: number, p: Profile) => boolean = () => false;
  onLeave: (id: number) => void = () => {};
  onState: (id: number, epoch: number, s: number[]) => void = () => {};

  open(tries = 4): Promise<string> {
    return new Promise((ok, fail) => {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(CODE_LENGTH)), (b) => LETTERS[b % LETTERS.length]).join('');
      const peer = (this.peer = new Peer(PREFIX + code));
      let up = false;
      const late = setTimeout(() => { if (!up) { peer.destroy(); fail(new Error('Matchmaking took too long to answer. Try again.')); } }, 15000);
      peer.on('open', () => {
        clearTimeout(late);
        if (up) return;
        up = true;
        this.code = code;
        this.timer = window.setInterval(() => this.check(), 1000);
        ok(code);
      });
      peer.on('connection', (c) => this.accept(c));
      // Losing the matchmaker only stops new joins; players already in stay connected.
      peer.on('disconnected', () => { if (up && !peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
      peer.on('error', (e) => {
        if (up) return;
        clearTimeout(late);
        peer.destroy();
        if (e.type === 'unavailable-id' && tries > 1) this.open(tries - 1).then(ok, fail);
        else fail(new Error(explain(e)));
      });
    });
  }

  private accept(conn: DataConnection): void {
    conn.on('data', (raw) => {
      const m = raw as GuestMsg, seat = this.seats.get(conn.connectionId);
      if (!m || typeof m !== 'object') return;
      if (seat) seat.seen = performance.now();
      if (m.t === 'hello' && !seat) {
        const id = this.nextId++;
        // Seat first, so the welcome goes out ahead of the lobby update that the hello causes.
        this.seats.set(conn.connectionId, { conn, id, seen: performance.now(), queue: [] });
        void conn.send({ t: 'welcome', id });
        if (!this.onHello(id, { name: cleanName(m.name), color: Number(m.color) | 0, hat: Number(m.hat) | 0 })) {
          this.seats.delete(conn.connectionId);
          void conn.send({ t: 'full' });
          setTimeout(() => conn.close(), 800);
        }
      } else if (m.t === 'i' && seat && Array.isArray(m.s) && m.s.length === 9 && m.s.every(Number.isFinite)) this.onState(seat.id, m.e, m.s);
    });
    conn.on('close', () => this.drop(conn.connectionId));
    conn.on('error', () => this.drop(conn.connectionId));
  }

  private drop(key: string): void {
    const s = this.seats.get(key);
    if (!s) return;
    this.seats.delete(key);
    s.conn.close();
    this.onLeave(s.id);
  }

  private check(): void {
    for (const [k, s] of this.seats) if (performance.now() - s.seen > SILENCE) this.drop(k);
    this.send({ t: 'ping' });
  }

  send(m: HostMsg, only?: number): void {
    for (const s of this.seats.values()) if ((only === undefined || s.id === only) && s.conn.open) void s.conn.send(m);
  }

  /** Skips a guest whose link is backed up, but never loses the events meant for them. */
  snap(m: Snap): void {
    for (const s of this.seats.values()) {
      s.queue.push(...m.e);
      if (!s.conn.open || (s.conn.dataChannel?.bufferedAmount ?? 0) > 48000) continue;
      // Browsers cap one message at about 16 KB, so a long backlog goes out in slices.
      const e = s.queue.splice(0, 60);
      void s.conn.send({ ...m, e });
    }
  }

  close(): void {
    clearInterval(this.timer);
    for (const s of this.seats.values()) s.conn.close();
    this.seats.clear();
    this.peer?.destroy();
    this.peer = null;
  }
}

export class GuestNet {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private timer = 0;
  private seen = 0;
  private done = false;
  onMsg: (m: HostMsg) => void = () => {};
  onLost: (why: string) => void = () => {};

  join(code: string, me: Profile): Promise<void> {
    return new Promise((ok, fail) => {
      const peer = (this.peer = new Peer());
      let up = false;
      const stop = (why: string) => { clearTimeout(late); if (up) this.lose(why); else { this.close(); fail(new Error(why)); } };
      const late = setTimeout(() => stop('Could not connect. A strict network or firewall may be blocking it.'), 20000);
      peer.on('error', (e) => { if (!up) stop(explain(e)); });
      peer.on('open', () => {
        if (this.conn) return;
        const conn = (this.conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
        conn.on('open', () => void conn.send({ t: 'hello', ...me }));
        conn.on('data', (raw) => {
          const m = raw as HostMsg;
          this.seen = performance.now();
          if (m.t === 'full') return stop('That game is full.');
          if (m.t === 'welcome' && !up) {
            up = true;
            clearTimeout(late);
            this.timer = window.setInterval(() => {
              if (performance.now() - this.seen > SILENCE) this.lose('Lost the connection to the host.');
              else this.send({ t: 'ping' });
            }, 1000);
            ok();
          }
          this.onMsg(m);
        });
        conn.on('close', () => stop('The host closed the game.'));
      });
    });
  }

  private lose(why: string): void {
    if (this.done) return;
    this.close();
    this.onLost(why);
  }

  send(m: GuestMsg): void {
    if (this.conn?.open && (this.conn.dataChannel?.bufferedAmount ?? 0) < 32000) void this.conn.send(m);
  }

  close(): void {
    this.done = true;
    clearInterval(this.timer);
    this.conn?.close();
    this.peer?.destroy();
  }
}

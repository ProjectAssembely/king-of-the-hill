// How a person fares against each NPC level. The person is played by the medium NPC brain.
import { expect, it } from 'vitest';
import { think } from '../src/sim/bots';
import { Game } from '../src/sim/game';
import { MAPS } from '../src/sim/maps';
import { DEFAULT_OPTIONS } from '../src/sim/types';

function play(difficulty: 0 | 1 | 2 | 3) {
  let wins = 0, hits = 0, time = 0, n = 0;
  for (const m of MAPS) for (let s = 1; s <= 4; s++) {
    let seed = s * 7919;
    const g = new Game(m, Array.from({ length: 8 }, (_, id) => ({ id, name: '', color: 0, hat: 0, bot: id > 0, remote: false })), { ...DEFAULT_OPTIONS, difficulty }, () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32));
    const me = g.players[0];
    while (g.phase !== 'over' && me.alive) {
      think(g, me, 1 / 60, 1);
      g.step(1 / 60);
      for (const e of g.takeEvents()) if (e.k === 'hit' && e.id === 0) hits++;
      time += 1 / 60;
    }
    wins += me.alive ? 1 : 0; n++;
  }
  return { wins: wins / n, hitsPerMinute: (hits / time) * 60 };
}

it('easy NPCs are much gentler than medium ones', () => {
  const easy = play(0), medium = play(1);
  console.log({ easy, medium });
  expect(easy.wins).toBeGreaterThan(medium.wins * 2);
  expect(easy.hitsPerMinute).toBeLessThan(medium.hitsPerMinute / 2);
}, 30000);

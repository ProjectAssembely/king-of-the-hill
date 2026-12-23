// Not a pass/fail balance rule, just a printout: `npx vitest run balance` after tuning.
import { expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { MAPS } from '../src/sim/maps';
import { DEFAULT_OPTIONS } from '../src/sim/types';
import { WEAPONS } from '../src/sim/weapons';

it('prints round lengths and causes', () => {
  const rows: Record<string, unknown>[] = [], hits: Record<string, number> = {};
  for (const m of MAPS) for (const difficulty of [0, 1, 2, 3] as const) {
    let t = 0, ko = 0, self = 0, early = 0;
    for (let s = 1; s <= 2; s++) {
      let seed = s * 977;
      const g = new Game(m, Array.from({ length: 8 }, (_, id) => ({ id, name: '', color: 0, hat: 0, bot: true, remote: false })), { ...DEFAULT_OPTIONS, difficulty }, () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32));
      while (g.phase !== 'over') {
        g.step(1 / 60);
        for (const e of g.takeEvents()) {
          if (e.k === 'out') { if (e.by >= 0) { ko++; hits[WEAPONS[e.w].id] = (hits[WEAPONS[e.w].id] ?? 0) + 1; } else self++; if (g.time < 10) early++; }
        }
      }
      t += g.time;
    }
    rows.push({ map: m.id, difficulty, seconds: Math.round(t / 2), ko, self, early });
  }
  console.table(rows);
  console.log(hits);
  expect(rows.length).toBe(MAPS.length * 4);
}, 30000);

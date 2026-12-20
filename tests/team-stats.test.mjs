import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateStats, inferStatPoints } from '../src/utils/teamStats.mjs';

const stats = { hp: 147, atk: 187, def: 115, spa: 58, spd: 90, spe: 150 };
const kleavor = { species: 'Kleavor', nature: 'Alegre', level: 50, stats };

test('Kleavor: OCR a Showdown y vuelta a valores de impresión', () => {
  const result = inferStatPoints(kleavor);
  assert.equal(result.line, 'EVs: 2 HP / 32 Atk / 32 Spe');
  const ivs = Object.fromEntries(Object.keys(stats).map(key => [key, 31]));
  assert.deepEqual(calculateStats('Kleavor', ivs, result.evs, 50, 'Jolly'), stats);
  assert.deepEqual(inferStatPoints({ ...kleavor, nature: 'Jolly' }), result);
});

test('rechaza lecturas incompletas, imposibles y de más de 66 puntos', () => {
  for (const hp of [undefined, 178, 148]) {
    const result = inferStatPoints({ ...kleavor, stats: { ...stats, hp } });
    assert.equal(result.status, hp === undefined ? 'invalid' : 'incompatible');
  }
  assert.equal(inferStatPoints(kleavor, { atk: 0 }).status, 'incompatible');
});

test('no elige arbitrariamente entre dos inversiones con el mismo redondeo', () => {
  const input = { ...kleavor, stats: { ...stats, atk: 180, spa: 63 } };
  assert.deepEqual(inferStatPoints(input).candidates.spa, [5, 6]);
  input.stats.atk = 182;
  assert.equal(inferStatPoints(input).evs.spa, 5);
});

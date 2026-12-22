import test from 'node:test'; import assert from 'node:assert/strict';
import { oprav, VOLBY, nastaveni, zmen, pri } from '../src/nastaveni.js';

test('stará uložená data zůstanou a chybějící volby se doplní', () => {
  const o = oprav({ barva: 3, obtiznost: 'tezka', trat: 'slunecna', pohled: 1 });
  assert.deepEqual([o.barva, o.obtiznost, o.trat, o.pohled], [3, 'tezka', 'slunecna', 1]);
  for (const [k, v] of Object.entries(VOLBY)) assert.deepEqual(o[k], v.vychozi, k);
});
test('nesmysly v uložených datech se vrátí na výchozí hodnotu', () => {
  const o = oprav({ hlasMotor: 'nahlas', hlasEfekty: 900, kvalita: 'ultra', otresy: NaN, klid: 'ano' });
  assert.deepEqual([o.hlasMotor, o.hlasEfekty, o.kvalita, o.otresy, o.klid], [80, 80, 'auto', 1, null]);
  for (const x of [null, 5, 'x', []]) assert.equal(oprav(x).kvalita, 'auto');
  assert.equal(oprav({ hlasMotor: 0 }).hlasMotor, 0, 'nula je platná hlasitost');
});
test('změna se dozví všichni, kdo ji hlídají', () => {
  const videl = []; pri('otresy', (v) => videl.push(v)); zmen('otresy', 0.5); zmen('kvalita', 'nizka');
  assert.deepEqual(videl, [1, 0.5]); assert.equal(nastaveni.kvalita, 'nizka');
});

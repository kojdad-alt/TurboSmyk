import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, ZAKLAD } from '../src/jadro/auto.js';
import { krokVaku, zavetri, VAK } from '../src/jadro/vak.js';
import { novyZavod, krokZavodu } from '../src/jadro/zavod.js';

const DT = 1 / 60, PLYN = { plyn: 1, brzda: 0, zatac: 0, drift: false, nitro: false };
const t = vytvorTrat({ id: 'p', sirka: 320, okraj: 20, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]] });
const smer = t.bod(20).smer;
const auto = (vpred, bok, v = 55) => { const s = Math.sin(smer), c = Math.cos(smer), p = t.bod(20), a = noveAuto(ZAKLAD, { x: p.x + s * vpred + c * bok, y: p.y, z: p.z + c * vpred - s * bok, smer }); a.rychlost = v; a.misto = t.najdi(a.x, a.z); return a; };
function spolu(a, b, sek) { let vaku = 0; for (let i = 0; i < sek * 60; i++) { for (const x of [a, b]) { x.udalosti.length = 0; krokAuta(x, PLYN, t, DT); } krokVaku([a, b], DT); vaku += a.udalosti.filter((u) => u.typ === 'vak').length; } return vaku; }

test('závětří je jen za autem, a to zblízka a v zákrytu', () => {
  const b = auto(0, 0);
  assert.ok(zavetri(auto(-8, 0), b) > zavetri(auto(-18, 0), b) && zavetri(auto(-18, 0), b) > 0);
  for (const [d, bok, v] of [[-8, 4, 55], [-VAK.do - 4, 0, 55], [8, 0, 55], [-8, 0, 15]]) assert.equal(zavetri(auto(d, bok, v), b), 0, `${d} m, bok ${bok}, rychlost ${v}`);
});

test('kdo se drží za autem, toho vak vtáhne před něj', () => {
  const a = auto(-14, 0), b = auto(0, 0), predtim = Math.hypot(a.x - b.x, a.z - b.z);
  assert.equal(spolu(a, b, 3.2), 1);
  assert.ok(a.rychlost > ZAKLAD.max + 1, `rychlost ${a.rychlost.toFixed(1)}`);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < predtim - 5, 'nedotáhl se');
  assert.equal(b.vak, 0);
});

test('vedle auta ani na krátké škrtnutí závětřím vak nevznikne', () => {
  const a = auto(-10, 5), b = auto(0, 0);
  assert.equal(spolu(a, b, 3), 0);
  const c = auto(-10, 0), d = auto(0, 0); for (let i = 0; i < 20; i++) krokVaku([c, d], DT);
  assert.ok(c.vak > 0.1 && c.vak < 0.6);
  for (let i = 0; i < 60; i++) krokVaku([c], DT);
  assert.equal(c.vak, 0);
});

for (const def of TRATE) {
  test(`trať ${def.id}: ve smečce vak pomáhá předjíždět, ale není ho pořád plno`, () => {
    const z = novyZavod({ trat: vytvorTrat(def), kol: 3, seminko: 4, jezdci: [0.3, 0.42, 0.54, 0.66, 0.78, 0.9].map((um) => ({ um })) }); let vaku = 0;
    for (let i = 0; i < 60 * 300 && z.jezdci.some((j) => !j.cil); i++) { krokZavodu(z); for (const j of z.jezdci) vaku += j.auto.udalosti.filter((u) => u.typ === 'vak').length; }
    assert.ok(vaku >= 2 && vaku < 60, `vaků ${vaku}`);
  });
}

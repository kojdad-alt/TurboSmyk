import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { novyZavod, krokZavodu, NIC } from '../src/jadro/zavod.js';

const PLYN = { ...NIC, plyn: 1 };

for (const def of TRATE) {
  test(`trať ${def.id}: soupeři dojedou do cíle`, () => {
    const t = vytvorTrat(def);
    const z = novyZavod({ trat: t, kol: def.kol, jezdci: [0.95, 0.8, 0.65, 0.5, 0.35, 0.2].map((um, i) => ({ jmeno: 's' + i, um })) });
    for (let i = 0; i < 60 * 400 && z.jezdci.some((j) => !j.cil); i++) krokZavodu(z);
    for (const j of z.jezdci) assert.ok(j.cil > 0, `${j.jmeno} nedojel, ujeto ${j.ujeto.toFixed(0)} z ${(t.delka * def.kol).toFixed(0)}`);
    assert.ok(z.jezdci[0].cil < z.jezdci[5].cil, 'lepší řidič má být rychlejší');
    console.log(`  ${def.id}: ${t.delka.toFixed(0)} m, časy ${z.jezdci.map((j) => j.cil.toFixed(1)).join(' ')}`);
  });
}

test('jízda přes start tam a zpátky nepřidá kolo', () => {
  const t = vytvorTrat(TRATE[0]);
  const z = novyZavod({ trat: t, kol: 3, jezdci: [{ jmeno: 'h', hrac: true }] });
  for (let i = 0; i < 60 * 6; i++) krokZavodu(z, PLYN);
  assert.equal(z.jezdci[0].kolo, 1);
  for (let i = 0; i < 60 * 30; i++) krokZavodu(z, { ...NIC, brzda: 1 });
  for (let i = 0; i < 60 * 3; i++) krokZavodu(z, PLYN);
  assert.equal(z.jezdci[0].kola.length, 0);
});

test('stejné semínko = stejný závod', () => {
  const beh = () => {
    const z = novyZavod({ trat: vytvorTrat(TRATE[0]), seminko: 7, jezdci: [{ um: 0.8 }, { um: 0.6 }] });
    for (let i = 0; i < 1500; i++) krokZavodu(z);
    return z.jezdci.map((j) => j.ujeto);
  };
  assert.deepEqual(beh(), beh());
});

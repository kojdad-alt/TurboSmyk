import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, ZAKLAD } from '../src/jadro/auto.js';
import { novyZavod, krokZavodu, NIC } from '../src/jadro/zavod.js';
import { vyberPocasi, MOKRO, SANCE } from '../src/jadro/pocasi.js';

test('počasí je dané semínkem a drží volbu hráče', () => {
  assert.equal(vyberPocasi('dest', true, 1), 'dest'); assert.equal(vyberPocasi('sucho', true, 1), 'sucho');
  assert.equal(vyberPocasi('dest', false, 1), 'sucho');   // na poušti neprší ani na přání
  let prsi = 0;
  for (let i = 0; i < 3000; i++) { const p = vyberPocasi('nahodne', true, i); assert.equal(p, vyberPocasi('nahodne', true, i)); if (p === 'dest') prsi++; }
  assert.ok(Math.abs(prsi / 3000 - SANCE) < 0.04, `prší v ${prsi} z 3000`);
});

test('na mokru je delší brzdná dráha a auto v zatáčce víc plave', () => {
  const t = vytvorTrat({ id: 't', sirka: 320, okraj: 20, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]] });
  const zmer = (povrch) => {
    const a = noveAuto(ZAKLAD, t.bod(10)); a.povrch = povrch; a.rychlost = 50;
    let draha = 0; while (a.rychlost > 1) { krokAuta(a, { ...NIC, brzda: 1 }, t, 1 / 60); draha += a.rychlost / 60; }
    const b = noveAuto(ZAKLAD, t.bod(10)); b.povrch = povrch; b.rychlost = 50; let smyk = 0;
    for (let i = 0; i < 40; i++) { krokAuta(b, { ...NIC, plyn: 1, zatac: 1 }, t, 1 / 60); smyk = Math.max(smyk, Math.abs(b.smyk)); }
    return { draha, smyk };
  };
  const s = zmer(1), m = zmer(MOKRO);
  assert.ok(m.draha > s.draha * 1.15 && m.draha < s.draha * 1.5, `${s.draha.toFixed(1)} m → ${m.draha.toFixed(1)} m`);
  assert.ok(m.smyk > s.smyk * 1.05, `${s.smyk} → ${m.smyk}`);
});

for (const def of TRATE.filter((d) => d.prsi)) test(`déšť na trati ${def.id}: všichni dojedou, o něco pomaleji`, () => {
  const jed = (pocasi) => {
    const z = novyZavod({ trat: vytvorTrat(def), kol: 2, pocasi, seminko: 3, jezdci: [0.9, 0.7, 0.5, 0.3].map((um, i) => ({ jmeno: 's' + i, um })) });
    for (let i = 0; i < 60 * 300 && z.jezdci.some((j) => !j.cil); i++) krokZavodu(z);
    return z.jezdci.map((j) => j.cil);
  };
  const sucho = jed('sucho'), mokro = jed('dest'), prumer = (v) => v.reduce((a, b) => a + b) / v.length;
  assert.ok(mokro.every((c) => c > 0), `nedojeli: ${mokro}`);
  assert.ok(prumer(mokro) > prumer(sucho) && prumer(mokro) < prumer(sucho) * 1.2, `${prumer(sucho).toFixed(1)} → ${prumer(mokro).toFixed(1)}`);
  assert.deepEqual(jed('dest'), mokro);
  console.log(`  ${def.id}: sucho ${sucho.map((x) => x.toFixed(1)).join(' ')} · déšť ${mokro.map((x) => x.toFixed(1)).join(' ')}`);
});

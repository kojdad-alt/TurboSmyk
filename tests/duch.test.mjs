import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { MEDAILE } from '../src/data/medaile.js';
import { novyZavod, krokZavodu, ROZJEZD } from '../src/jadro/zavod.js';
import { nactiDucha, otiskTrati } from '../src/jadro/duch.js';
import { koloRidice, medaileZa, casyMedaili, zajedKolo, duchNaCas } from '../src/jadro/medaile.js';

const trat = vytvorTrat(TRATE[0]), stopa = [], zaznam = zajedKolo(trat, 0.9, (j) => stopa.push({ t: j.casKola, x: j.auto.x, z: j.auto.z, s: j.auto.misto.s }));

test('duch jede přesně tam, kudy jelo auto, a záznam je malý', () => {
  const d = nactiDucha(JSON.parse(JSON.stringify(zaznam)), trat), m = {};
  let nej = 0;
  // poslední desetina vteřiny už plynule přechází na začátek dalšího kola
  for (const b of stopa.filter((x) => x.t < d.cas - 0.1)) { d.misto(b.t, m); nej = Math.max(nej, Math.hypot(m.x - b.x, m.z - b.z)); }
  assert.ok(nej < 0.35, `největší odchylka ${nej.toFixed(2)} m`);
  assert.ok(JSON.stringify(zaznam).length < 6000, `záznam má ${JSON.stringify(zaznam).length} znaků`);
});

test('rozdíl proti duchovi: vlastní stopa dává nulu', () => {
  const d = nactiDucha(zaznam, trat);
  for (const b of stopa.slice(5, -5)) assert.ok(Math.abs(d.casNaDraze(b.s) - b.t) < 0.05, `v čase ${b.t.toFixed(2)} vyšlo ${d.casNaDraze(b.s).toFixed(2)}`);
  assert.ok(Math.abs(d.casNaDraze(trat.delka) - d.cas) < 0.02);
});

test('po konci kola duch plynule pokračuje dalším', () => {
  const d = nactiDucha(zaznam, trat), m = {};
  let minule = null;
  for (let t = d.cas - 0.6; t < d.cas + 0.6; t += 1 / 60) { d.misto(t, m); if (minule) assert.ok(Math.hypot(m.x - minule.x, m.z - minule.z) < 2.6, `skok v čase ${t}`); minule = { ...m }; }
});

test('poškozený nebo cizí záznam hru nerozbije', () => {
  for (const x of [null, {}, { v: 1, cas: 20 }, { v: 1, cas: 20, data: '%%%' }, { v: 1, cas: 20, data: 'AAAA' }, { ...zaznam, v: 9 }, { ...zaznam, otisk: 'jina' }]) assert.equal(nactiDucha(x, trat), null);
});

test('čas kola se počítá přesněji než na jeden krok', () => {
  const zbytky = new Set([1, 2, 3, 4].map((seminko) => { const z = novyZavod({ trat, kol: 1, seminko, rozjezd: ROZJEZD, jezdci: [{ um: 0.8 }] }); while (!z.jezdci[0].cil) krokZavodu(z); return Math.round((z.jezdci[0].nejKolo * 60 % 1) * 100); }));
  assert.ok(zbytky.size > 1, 'časy nesmí ležet na mřížce šedesátin');
});

test('duch na medaili má kolo přesně za její čas', () => {
  const d = duchNaCas(trat, 30), m = {}, zac = {};
  assert.equal(d.cas, 30); assert.ok(Math.abs(d.casNaDraze(trat.delka) - 30) < 0.05);
  d.misto(0, zac); d.misto(29.99, m); assert.ok(Math.hypot(m.x - zac.x, m.z - zac.z) < 14, 'na konci kola je zase u čáry');
  d.misto(d.casNaDraze(400), m); assert.ok(Math.abs(trat.najdi(m.x, m.z).s - 400) < 4);
});

test('medaile: hranice, pořadí a náhradní výpočet', () => {
  assert.deepEqual([30, 26, 23, 21, 0].map((c) => medaileZa(c, [27, 24, 22])), [0, 1, 2, 3, 0]);
  const c = casyMedaili(trat, {});
  assert.ok(c[0] > c[1] && c[1] > c[2] && c[2] > 5, String(c));
});

for (const def of TRATE) {
  const m = MEDAILE[def.id];
  test(`medaile na trati ${def.id} odpovídají tomu, jak se teď jezdí`, { skip: m?.otisk === otiskTrati(def) ? false : 'časy jsou zastaralé, spusť node nastroje/medaile.mjs' }, () => {
    const nej = Math.min(...[1, 0.75].map((um) => koloRidice(vytvorTrat(def), um)));
    assert.ok(m.casy[2] > nej * 0.88 && m.casy[2] < nej * 1.06, `zlato ${m.casy[2]} s, počítač jede ${nej.toFixed(1)} s: spusť node nastroje/medaile.mjs`);
  });
}

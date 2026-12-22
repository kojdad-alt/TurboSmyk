import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, ZAKLAD } from '../src/jadro/auto.js';
import { vytvorObjekty, rozmisti, krokObjekty, SIPKY, NITRO } from '../src/jadro/objekty.js';
import { novyZavod, krokZavodu } from '../src/jadro/zavod.js';

const DT = 1 / 60, PLYN = { plyn: 1, brzda: 0, zatac: 0, drift: false, nitro: false };
const rovna = (objekty) => vytvorTrat({ id: 'r', sirka: 40, okraj: 8, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]], objekty });

for (const def of TRATE) {
  test(`trať ${def.id}: šipky a kanystry leží na silnici, ne na startu a ne přes sebe`, () => {
    const t = vytvorTrat(def), samy = rozmisti(t).flatMap((o) => [o.bok].flat().map((bok) => ({ ...o, bok })));
    for (const seznam of [vytvorObjekty(t), samy]) {
      assert.ok(seznam.some((o) => o.typ === 'sipky') && seznam.filter((o) => o.typ === 'nitro').length >= 3, 'něco chybí');
      for (const o of seznam) {
        assert.ok(o.s > 60 && o.s < t.delka - 50, `${o.typ} v ${o.s.toFixed(0)} m stojí na startu`);
        assert.ok(Math.abs(o.bok) + (o.typ === 'sipky' ? SIPKY.sirka : 0.6) <= t.bod(o.s).sirka / 2, `${o.typ} v ${o.s.toFixed(0)} m přečnívá ze silnice`);
      }
      const mista = [...new Set(seznam.map((o) => o.s))].sort((a, b) => a - b);
      mista.slice(1).forEach((s, i) => assert.ok(s - mista[i] > 35, `v ${s.toFixed(0)} m je toho moc na sobě`));
    }
  });

  test(`trať ${def.id}: soupeři šipky i kanystry používají`, () => {
    const z = novyZavod({ trat: vytvorTrat(def), kol: 2, jezdci: [0.9, 0.7, 0.5].map((um) => ({ um })) }); let sipek = 0, nitra = 0;
    for (let i = 0; i < 60 * 300 && z.jezdci.some((j) => !j.cil); i++) { krokZavodu(z); for (const j of z.jezdci) for (const u of j.auto.udalosti) { if (u.zdroj === 'sipky') sipek++; if (u.typ === 'nitro') nitra++; } }
    assert.ok(sipek >= 4 && nitra >= 9, `šipek ${sipek}, kanystrů ${nitra}`);
  });
}

test('šipka dá turbo jednou za přejezd', () => {
  const t = rovna([{ typ: 'sipky', s: 60, bok: 0 }]), ob = vytvorObjekty(t), a = noveAuto(ZAKLAD, t.bod(20)); let turb = 0; a.rychlost = 40;
  for (let i = 0; i < 90; i++) { a.udalosti.length = 0; krokAuta(a, PLYN, t, DT); krokObjekty(ob, [a], t, DT); turb += a.udalosti.filter((u) => u.typ === 'turbo' && u.zdroj === 'sipky').length; }
  assert.equal(turb, 1);
  assert.ok(a.rychlost > ZAKLAD.max, `rychlost ${a.rychlost.toFixed(1)}`);
  const vedle = noveAuto(ZAKLAD, t.bod(60, 6)); vedle.misto = t.najdi(vedle.x, vedle.z); vedle.rychlost = 20; krokObjekty(ob, [vedle], t, DT);
  assert.equal(vedle.turbo, 0);
});

test('kanystr dolije nitro prvnímu autu, zmizí a za chvíli je zpátky', () => {
  const t = rovna([{ typ: 'nitro', s: 60, bok: 2 }]), ob = vytvorObjekty(t);
  const [a, b] = [0, 1].map(() => { const x = noveAuto(ZAKLAD, t.bod(60, 2.5)); x.misto = t.najdi(x.x, x.z); x.nitro = 0.5; return x; });
  krokObjekty(ob, [a, b], t, DT);
  assert.ok(Math.abs(a.nitro - 0.5 - NITRO.dolije) < 1e-9 && b.nitro === 0.5);
  for (let s = 0; s < NITRO.navrat - 0.1; s += DT) krokObjekty(ob, [], t, DT);
  assert.ok(ob[0].chybi > 0);
  for (let s = 0; s < 0.2; s += DT) krokObjekty(ob, [], t, DT);
  krokObjekty(ob, [b], t, DT);
  assert.ok(b.nitro > 0.7);
});

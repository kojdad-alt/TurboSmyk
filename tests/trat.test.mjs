import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta } from '../src/jadro/auto.js';

for (const def of TRATE) {
  test(`trať ${def.id}: uzavřená, plynulá a sjízdná`, () => {
    const t = vytvorTrat(def);
    assert.ok(t.delka > 700 && t.delka < 3000, `délka ${t.delka.toFixed(0)} m`);
    const nej = Math.max(...t.vzorky.map((v) => Math.abs(v.krivost)));
    assert.ok(nej < 1 / 17, `nejprudší zatáčka má poloměr ${(1 / nej).toFixed(1)} m`);
    // osa se nesmí přiblížit sama k sobě (kromě mimoúrovňového křížení)
    for (let i = 0; i < t.pocet; i += 4) for (let j = i + 40; j < t.pocet; j += 4) {
      if (t.pocet - (j - i) < 40) continue;
      const a = t.vzorky[i], b = t.vzorky[j];
      if (Math.abs(a.y - b.y) > 6) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z), min = (a.sirka + b.sirka) / 2 + 2 * t.okraj;
      assert.ok(d > min, `úseky ${i} a ${j} jsou jen ${d.toFixed(0)} m od sebe (min ${min})`);
    }
  });
}

test('úsek trati platí od bodu do bodu, i přes start', () => {
  const def = { ...TRATE[0], useky: [{ od: 2, do: 4, typ: 'most' }, { od: 17, do: 1, typ: 'tunel' }] }, t = vytvorTrat(def);
  const u = (x, z) => t.vzorky[t.najdi(x, z).i].usek;
  assert.equal(u(...def.body[3]), 'most');
  assert.equal(u(...def.body[0]), 'tunel');
  assert.equal(u(...def.body[7]), undefined);
});

test('město: pod mostem i na mostě se auto drží svého patra', () => {
  const t = vytvorTrat(TRATE.find((d) => d.id === 'mesto'));
  const nahore = t.vzorky.filter((v) => v.usek === 'most' && Math.hypot(v.x, v.z - 94) < 12), dole = t.vzorky.filter((v) => !v.usek && Math.hypot(v.x, v.z - 94) < 12);
  assert.ok(nahore.length > 5 && dole.length > 5);
  for (const [sada, patro] of [[nahore, (y) => y > 8], [dole, (y) => y < 0.5]]) {
    let i = t.vzorky.indexOf(sada[0]);
    for (const v of sada) { const m = t.najdi(v.x, v.z, i); assert.ok(patro(m.y), `výška ${m.y}`); i = m.i; }
  }
});

const zkusebni = (dal) => vytvorTrat({ id: 'z', sirka: 16, okraj: 8, body: [[0, 0], [0, 100], [0, 200], [0, 300], [200, 500], [400, 300], [400, 0], [200, -300], [0, -200], [0, -100]], ...dal });

test('můstek vystřelí auto do vzduchu a to zase dopadne', () => {
  const t = zkusebni({ skoky: [{ bod: 1, delka: 24, vyska: 2 }] }), a = noveAuto(undefined, t.bod(20)), hrana = t.sBodu(1);
  a.rychlost = 55;
  let vzduch = 0, dopad = 0, nej = 0;
  for (let i = 0; i < 60 * 6; i++) {
    krokAuta(a, { plyn: 1, brzda: 0, zatac: 0, drift: false, nitro: true }, t, 1 / 60);
    vzduch = Math.max(vzduch, a.veVzduchu); nej = Math.max(nej, a.y);
    if (a.udalosti.some((u) => u.typ === 'dopad')) dopad ||= a.misto.s;
    a.udalosti.length = 0;
  }
  assert.ok(vzduch > 0.4, `ve vzduchu ${vzduch.toFixed(2)} s`);
  assert.ok(nej > 2.3, `nejvýš ${nej.toFixed(1)} m`);
  assert.ok(dopad > hrana + 15 && dopad < hrana + 90, `dopad ${dopad.toFixed(0)}, hrana ${hrana.toFixed(0)}`);
});

test('úsek s užší krajnicí posune svodidla a přechod je plynulý', () => {
  const t = zkusebni({ useky: [{ od: 1, do: 2, typ: 'most', okraj: 1.5 }] }), v = t.vzorky, i = Math.round(150 / t.krok);
  assert.equal(v[i].usek, 'most'); assert.equal(v[i].okraj, 1.5); assert.equal(v[Math.round(30 / t.krok)].okraj, 8);
  for (let k = 0; k < t.pocet; k++) assert.ok(Math.abs(v[k].okraj - v[(k + 1) % t.pocet].okraj) < 1.6);
  const a = noveAuto(undefined, t.bod(110));
  for (let k = 0; k < 60; k++) { krokAuta(a, { plyn: 1, brzda: 0, zatac: 1, drift: false, nitro: false }, t, 1 / 60); assert.ok(Math.abs(a.misto.bok) <= a.misto.sirka / 2 + a.misto.okraj + 0.01); }
});

test('po každém skoku se dopadne na silnici, i když auto letí rovně', () => {
  for (const def of TRATE) for (const sk of def.skoky ?? []) {
    const t = vytvorTrat(def), hrana = t.sBodu(sk.bod) + (sk.posun ?? 0), b = t.bod(hrana);
    for (const let_ of [45, 60]) {
      const m = t.najdi(b.x + Math.sin(b.smer) * let_, b.z + Math.cos(b.smer) * let_, Math.round((hrana + let_) / t.krok));
      assert.ok(Math.abs(m.bok) < m.sirka / 2 - 1, `${def.id}, skok u bodu ${sk.bod}: po ${let_} m letu je auto ${m.bok.toFixed(1)} m od osy, silnice je široká ${m.sirka.toFixed(0)} m`);
    }
  }
});

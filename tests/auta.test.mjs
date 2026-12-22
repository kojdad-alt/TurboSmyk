import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { AUTA, vlastnosti } from '../src/data/auta.js';
import { MODELY } from '../src/data/modely.js';
import { SOUPERI } from '../src/data/souperi.js';
import { CVICNE, STYLY, ztraty } from '../nastroje/vyvazeni.mjs';
import cs from '../src/texty/cs.js';
import en from '../src/texty/en.js';

test('vlastnosti v garáži jsou v mezích a v každé je někdo nejlepší', () => {
  const v = AUTA.map(vlastnosti);
  for (const k of Object.keys(v[0])) { const x = v.map((a) => a[k]); assert.ok(Math.max(...x) > 0.999 && Math.min(...x) > 0.1, k); }
});

test('každé auto má recept na vzhled, jméno a popis v obou jazycích', () => {
  for (const a of AUTA) {
    assert.ok(MODELY[a.id]?.dily.length > 5, `${a.id} nemá recept`);
    for (const T of [cs, en]) assert.ok(T['auto_' + a.id] && T['popisAuta_' + a.id], `${a.id} nemá text`);
  }
  for (const s of SOUPERI) assert.ok(AUTA.some((a) => a.id === s.typ), `${s.jmeno} řídí neznámé auto ${s.typ}`);
});

// Na skutečných tratích se vyvážení jen vypisuje (nastroje/vyvazeni.mjs), tady stačí dvě cvičné: rychlá a klikatá.
test('každé auto má trať nebo styl, kde patří ke špičce, a žádné není všude pozadu', () => {
  const T = CVICNE.map(vytvorTrat), nej = AUTA.map(() => Infinity), soucet = AUTA.map(() => 0); let vyher = new Set(), n = 0;
  for (const t of T) for (const st of STYLY) { const z = ztraty(t, st, 8); n++; z.forEach((x, i) => { nej[i] = Math.min(nej[i], x); soucet[i] += x; if (x === 0) vyher.add(i); }); }
  AUTA.forEach((a, i) => {
    assert.ok(nej[i] < 4, `${a.id} ztrácí všude aspoň ${nej[i].toFixed(1)} %`);
    assert.ok(soucet[i] / n < 9, `${a.id} ztrácí v průměru ${(soucet[i] / n).toFixed(1)} %`);
  });
  assert.ok(vyher.size >= 2, 'jedno auto je nejrychlejší úplně všude');
});

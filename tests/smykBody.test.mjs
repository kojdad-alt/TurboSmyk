import test from 'node:test';
import assert from 'node:assert/strict';
import { novySmyk, krokSmyku, SMYK } from '../src/jadro/smykBody.js';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { novyZavod, krokZavodu } from '../src/jadro/zavod.js';

const DT = 1 / 60;
const jezdec = () => ({ smykBody: novySmyk(), cil: 0, auto: { drift: 0, mimo: false, veVzduchu: 0, rychlost: 55, smyk: 0, udalosti: [] } });
/** Nechá jezdce `sek` vteřin driftovat (nebo jet rovně) a vrátí události. */
function jed(j, sek, drift, dalsi = {}) {
  const u = []; Object.assign(j.auto, { drift, smyk: drift * -0.45, ...dalsi });
  for (let i = 0; i < Math.round(sek * 60); i++) krokSmyku([j], u, DT);
  return u;
}

test('navázané drifty zvedají násobič a připíšou se, až když řetěz skončí', () => {
  const j = jezdec();
  jed(j, 1, 1); jed(j, 0.8, 0); jed(j, 1, -1);
  assert.equal(j.smykBody.nasobic, 2);
  assert.equal(j.smykBody.celkem, 0);
  const retez = j.smykBody.retez, u = jed(j, SMYK.okno + 0.1, 0);
  assert.deepEqual(u.map((x) => [x.druh, x.body, x.nasobic]), [['konec', Math.round(retez * 2), 2]]);
  assert.equal(j.smykBody.celkem, Math.round(retez * 2));
  assert.equal(j.smykBody.retez, 0);
  jed(j, 1, 1);
  assert.equal(j.smykBody.nasobic, 1, 'nový řetěz začíná od jedničky');
});

test('násobič má strop, vyklikat na rovince nejde a mimo silnici se nepočítá', () => {
  const j = jezdec();
  for (let i = 0; i < 12; i++) { jed(j, 0.6, i % 2 ? 1 : -1); jed(j, 0.3, 0); }
  assert.equal(j.smykBody.nasobic, SMYK.nejvic);
  const k = jezdec(); for (let i = 0; i < 20; i++) { jed(k, 0.2, 1); jed(k, 0.1, 0); }
  assert.equal(k.smykBody.retez + k.smykBody.celkem, 0);
  const m = jezdec(); jed(m, 2, 1, { mimo: true });
  assert.equal(m.smykBody.retez, 0);
});

test('větší úhel a vyšší rychlost dají víc, náraz do svodidla násobič shodí', () => {
  const body = (o) => { const j = jezdec(); jed(j, 1.5, 1, o); return j.smykBody.retez; };
  assert.ok(body({ smyk: 0.5 }) > body({ smyk: 0.2 }) && body({ rychlost: 60 }) > body({ rychlost: 35 }));
  const j = jezdec(); jed(j, 1, 1); jed(j, 0.5, 0); jed(j, 1, 1); const r = j.smykBody.retez, u = [];
  j.auto.udalosti.push({ typ: 'naraz', sila: 4 }); krokSmyku([j], u, DT); assert.equal(u.length, 0, 'škrtnutí nevadí');
  j.auto.udalosti = [{ typ: 'naraz', sila: 15 }]; krokSmyku([j], u, DT);
  assert.equal(u[0].druh, 'rozbity');
  assert.ok(Math.abs(j.smykBody.celkem - r) < 5, 'body bez násobiče zůstanou');
});

for (const def of TRATE) {
  test(`trať ${def.id}: rozdělaný řetěz se v cíli připíše`, () => {
    const z = novyZavod({ trat: vytvorTrat(def), kol: 1, jezdci: [{ um: 0.9 }] }), j = z.jezdci[0]; let soucet = 0;
    for (let i = 0; i < 60 * 120 && !(j.cil && !j.smykBody.retez); i++) { krokZavodu(z); for (const u of z.udalosti) if (u.typ === 'smyk') soucet += u.body; }
    assert.ok(j.cil && j.smykBody.celkem > 300 && soucet === j.smykBody.celkem, `bodů ${j.smykBody.celkem}, z událostí ${soucet}`);
  });
}

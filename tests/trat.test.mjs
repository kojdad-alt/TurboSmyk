import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';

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

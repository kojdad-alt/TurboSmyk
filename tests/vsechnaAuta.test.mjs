// Každé auto musí dojet na každé trati: v chumlu i samo, s nejslabším i nejlepším řidičem, za sucha i v dešti.
// Nová trať nebo auto se sem dostane samo z dat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { novyZavod, krokZavodu, ROZJEZD } from '../src/jadro/zavod.js';
import { TRATE } from '../src/data/trate.js';
import { AUTA } from '../src/data/auta.js';
import { OBTIZNOSTI } from '../src/data/obtiznosti.js';

const UMY = Object.values(OBTIZNOSTI).flat(), NEJ = Math.max(...UMY), NEJMIN = Math.min(...UMY);

/** Odjede závod a vrátí časy; `mimo` = kolik procent času bylo auto vedle silnice. */
function odjed(o, nejdyl = 300) {
  const z = novyZavod(o), mimo = z.jezdci.map(() => 0);
  let n = 0;
  for (; n < 60 * nejdyl && z.jezdci.some((j) => !j.cil); n++) { krokZavodu(z); z.jezdci.forEach((j, i) => { if (j.auto.mimo && !j.cil) mimo[i]++; }); }
  return z.jezdci.map((j, i) => ({ id: j.typ.id, um: j.um, cil: j.cil, mimo: 100 * mimo[i] / (60 * (j.cil || nejdyl)), ujeto: j.ujeto / (z.trat.delka * z.kol) }));
}
const zkontroluj = (v, kde) => {
  for (const j of v) assert.ok(j.cil > 0, `${kde}: ${j.id} (um ${j.um}) nedojel, ujel ${(j.ujeto * 100).toFixed(0)} %`);
  const nej = Math.min(...v.map((j) => j.cil));
  for (const j of v) {
    assert.ok(j.cil < nej * 1.5, `${kde}: ${j.id} (um ${j.um}) jel ${j.cil.toFixed(1)} s, nejrychlejší ${nej.toFixed(1)} s; nejspíš se někde zasekl`);
    assert.ok(j.mimo < 12, `${kde}: ${j.id} (um ${j.um}) strávil ${j.mimo.toFixed(0)} % času vedle silnice`);
  }
};

for (const def of TRATE) {
  const trat = vytvorTrat(def), kol = def.kol ?? 3;
  test(`trať ${def.id}: všechna auta spolu`, () => {
    for (const pocasi of def.prsi ? ['sucho', 'dest'] : ['sucho']) for (const um of [NEJMIN, NEJ]) zkontroluj(odjed({ trat, kol, pocasi, seminko: 11, jezdci: AUTA.map((typ) => ({ typ, um })) }), `${pocasi}, um ${um}`);
  });
  test(`trať ${def.id}: každé auto samo`, () => zkontroluj(AUTA.flatMap((typ) => [NEJMIN, NEJ].flatMap((um) => odjed({ trat, kol: 1, rozjezd: ROZJEZD, seminko: 3, jezdci: [{ typ, um }] }))), 'samo'));
}

// Jak se auto řídí: typické vstupy hráče a co z nich má vyjít. Když se fyzika ladí, tohle hlídá pocit z jízdy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, srazka, ZAKLAD, KRUHY } from '../src/jadro/auto.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';
import { uhel } from '../src/jadro/matika.js';

const DT = 1 / 60, PLYN = { plyn: 1, brzda: 0, zatac: 0, drift: false, nitro: false };
const BODY = [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]];
const plocha = vytvorTrat({ id: 'p', sirka: 320, okraj: 20, body: BODY }), silnice = vytvorTrat({ id: 's', sirka: 16, okraj: 8, body: BODY });
const rozjete = (t, s = 10, bok = 0) => { const a = noveAuto(ZAKLAD, t.bod(s, bok)); a.rychlost = 55; return a; };
/** Rychlost zatáčení dráhy auta (rad/s, kladně vpravo) po každém kroku. */
function zatacky(a, trat, n, vstup) {
  const v = []; let pred = a.pohyb;
  for (let i = 0; i < n; i++) { krokAuta(a, vstup(i * DT), trat, DT); v.push(-uhel(a.pohyb - pred) / DT); pred = a.pohyb; }
  return v;
}

test('vjezd do driftu auto nevyvalí ven a výjezd s ním netrhne', () => {
  const a = rozjete(plocha), v = zatacky(a, plocha, 150, (s) => ({ ...PLYN, zatac: s < 1.8 ? 1 : 0, drift: s > 0.5 && s < 1.8 }));
  const pred = v[29];
  assert.ok(Math.min(...v.slice(31, 100)) >= pred, `před driftem ${pred.toFixed(2)}, v něm nejmíň ${Math.min(...v.slice(31, 100)).toFixed(2)} rad/s`);
  const skok = Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i])));
  assert.ok(skok < 0.4, `dráha se zlomila o ${skok.toFixed(2)} rad/s za jediný krok`);
});

test('v driftu se dá utáhnout i povolit', () => {
  const zat = (z) => { const a = rozjete(plocha); return zatacky(a, plocha, 90, (s) => ({ ...PLYN, zatac: s < 0.1 ? 1 : z, drift: true })).at(-1); };
  assert.ok(zat(1) > 1.5 && zat(0) > 0.8 && zat(0) < 1.1 && zat(-1) > 0.1 && zat(-1) < 0.45, `${zat(1)} ${zat(0)} ${zat(-1)}`);
});

test('škrtnutí o svodidlo skoro nezpomalí, kolmý náraz auto otočí a pustí dál', () => {
  const naraz = (stupnu) => {
    const a = rozjete(silnice, 150, 13); a.smer = a.pohyb = uhel(silnice.bod(150).smer + stupnu / 57.3);
    const pred = [], po = []; let nejmin = 99, zpet = 0, rany = 0;
    for (let i = 0; i < 300; i++) {
      const m = a.misto ?? silnice.najdi(a.x, a.z), c = silnice.bod(m.s + 16), o = uhel(Math.atan2(c.x - a.x, c.z - a.z) - a.smer), v = a.rychlost;
      krokAuta(a, { ...PLYN, zatac: i < 9 || Math.abs(o) < 0.06 ? 0 : -Math.sign(o) }, silnice, DT);
      if (a.udalosti.some((u) => u.typ === 'naraz')) { rany++; pred.push(v); po.push(a.rychlost); a.udalosti.length = 0; }
      nejmin = Math.min(nejmin, a.rychlost); if (!zpet && i > 20 && !a.mimo && a.rychlost > 40) zpet = i * DT;
    }
    return { rany, ztrata: 1 - po[0] / pred[0], nejmin, zpet };
  };
  const s = naraz(12), k = naraz(90);
  assert.ok(s.rany === 1 && s.ztrata < 0.12, `škrtnutí: ${JSON.stringify(s)}`);
  assert.ok(k.rany <= 2 && k.zpet > 0 && k.zpet < 3.4, `kolmo: ${JSON.stringify(k)}`);
});

test('auta se nezaklíní do sebe a bokem se vedle sebe vejdou', () => {
  const m = plocha.bod(20), delka = 2 * (KRUHY.posun + KRUHY.polomer);
  const auto = (vpred, bok, v) => { const p = plocha.bod(20 + vpred, bok), a = noveAuto(ZAKLAD, { ...p, smer: m.smer }); a.rychlost = v; a.misto = plocha.najdi(a.x, a.z); return a; };
  const a = auto(0, 0, 55), b = auto(9, 0, 30);
  let nej = 99, tuk = 0;
  for (let i = 0; i < 60; i++) { krokAuta(a, PLYN, plocha, DT); krokAuta(b, PLYN, plocha, DT); srazka(a, b); nej = Math.min(nej, Math.hypot(a.x - b.x, a.z - b.z)); tuk += a.udalosti.filter((u) => u.typ === 'tuk').length; a.udalosti.length = 0; }
  assert.ok(nej > delka - 0.1, `předek a záď se dostaly na ${nej.toFixed(2)} m`);
  assert.ok(tuk >= 1 && a.rychlost < b.rychlost + 1, 'zadní auto postrčí to přední');
  assert.equal(srazka(auto(0, 0, 40), auto(0, 2.3, 40)), false);
  const c = auto(0, 0, 40), d = auto(0, 1.9, 40);
  assert.equal(srazka(c, d), true);
  assert.ok(Math.hypot(c.x - d.x, c.z - d.z) >= 2 * KRUHY.polomer - 1e-6);
});

for (const def of TRATE) {
  test(`trať ${def.id}: drift se vyplatí`, () => {
    const t = vytvorTrat(def), jed = (smi) => {
      const a = noveAuto(ZAKLAD, t.bod(2)), o = novySouper(0.95, 5); let cas = 0, ujeto = 0, s = 2;
      while (ujeto < t.delka * 2 && cas < 400) {
        const v = ridSoupere(o, a, t, cas); a.udalosti.length = 0; krokAuta(a, { ...v, nitro: false, drift: smi && v.drift }, t, DT); cas += DT;
        ujeto += ((a.misto.s - s + t.delka * 1.5) % t.delka) - t.delka / 2; s = a.misto.s;
      }
      return cas;
    };
    const s = jed(true), bez = jed(false);
    assert.ok(s < bez, `s driftem ${s.toFixed(1)} s, bez něj ${bez.toFixed(1)} s`);
  });
}

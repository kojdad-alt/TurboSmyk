import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, srazka, ZAKLAD } from '../src/jadro/auto.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';

const DT = 1 / 60, PLYN = { plyn: 1, brzda: 0, zatac: 0, drift: false, nitro: false };

for (const def of TRATE) {
  test(`trať ${def.id}: soupeř drží silnici, driftuje a lepší je znatelně rychlejší`, () => {
    const t = vytvorTrat(def), jed = (um) => {
      const a = noveAuto(ZAKLAD, t.bod(2)), o = novySouper(um, 3); let cas = 0, mimo = 0, ujeto = 0, s = 2, turb = 0;
      while (ujeto < t.delka * 2 && cas < 400) {
        krokAuta(a, ridSoupere(o, a, t, cas), t, DT); cas += DT; if (a.mimo) mimo += DT;
        ujeto += ((a.misto.s - s + t.delka * 1.5) % t.delka) - t.delka / 2; s = a.misto.s;
        turb += a.udalosti.filter((u) => u.typ === 'turbo').length; a.udalosti.length = 0;
      }
      return { cas, mimo, turb };
    };
    const [d, s, z] = [1, 0.6, 0.15].map(jed);
    for (const j of [d, s, z]) assert.ok(j.mimo < j.cas * 0.06, `mimo trať ${j.mimo.toFixed(1)} s z ${j.cas.toFixed(1)}`);
    assert.ok(d.turb >= 4, `turb z driftu ${d.turb}`);
    assert.ok(d.cas < s.cas && s.cas < z.cas && d.cas < z.cas * 0.92, `${d.cas.toFixed(1)} ${s.cas.toFixed(1)} ${z.cas.toFixed(1)}`);
  });
}

test('soupeř pomalé auto objede a nenatlačí se do něj', () => {
  const t = vytvorTrat({ id: 'r', sirka: 16, okraj: 8, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]] });
  for (const bok of [-4, 0, 3]) {
    const a = noveAuto(ZAKLAD, t.bod(10, bok)), b = noveAuto({ ...ZAKLAD, max: 32 }, t.bod(70, bok)), o = novySouper(0.8, 2); a.rychlost = 50; b.rychlost = 30; let tuk = 0;
    for (const x of [a, b]) x.misto = t.najdi(x.x, x.z);
    for (let i = 0; i < 60 * 6; i++) {
      const v = ridSoupere(o, a, t, i * DT, 1, { auta: [a, b] }); a.udalosti.length = 0;
      krokAuta(a, v, t, DT); krokAuta(b, { ...PLYN, zatac: Math.max(-1, Math.min(1, (b.misto.bok - bok) * 0.2)) }, t, DT); srazka(a, b);
      tuk += a.udalosti.filter((u) => u.typ === 'tuk').length;
    }
    assert.ok(a.misto.s > b.misto.s + 8 && tuk === 0, `bok ${bok}: náskok ${(a.misto.s - b.misto.s).toFixed(0)} m, ťuků ${tuk}`);
  }
});

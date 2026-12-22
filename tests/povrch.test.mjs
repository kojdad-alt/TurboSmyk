// Povrch úseku mění přilnavost: led musí klouzat, ale zůstat zvládnutelný pro hráče i soupeře.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, ZAKLAD } from '../src/jadro/auto.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';

const DT = 1 / 60, PLYN = { plyn: 1, brzda: 0, zatac: 0, drift: false, nitro: false };
const plocha = (povrch) => vytvorTrat({ id: 'p', sirka: 320, okraj: 20, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]], useky: povrch ? [{ od: 5, do: 4.9, typ: 'led', povrch }] : [] });
const jed = (povrch, vstup, sekund, rychlost = 45) => {
  const t = plocha(povrch), a = noveAuto(ZAKLAD, t.bod(10)); a.rychlost = rychlost; let smyk = 0;
  for (let i = 0; i < sekund / DT; i++) { krokAuta(a, vstup, t, DT); smyk = Math.max(smyk, Math.abs(a.smyk)); }
  return { a, smyk };
};

test('povrch úseku se dostane do vzorků, najdi() i na hranici plynule', () => {
  const def = { ...TRATE[0], useky: [{ od: 2, do: 4, typ: 'led', povrch: 0.4 }] }, t = vytvorTrat(def), p = (b) => t.najdi(...def.body[b]).povrch;
  assert.ok(Math.abs(p(3) - 0.4) < 1e-9 && p(7) === 1);
  const s0 = t.vzorky.findIndex((v) => v.usek === 'led') * t.krok, na = (s) => { const b = t.bod(s); return t.najdi(b.x, b.z).povrch; };
  assert.ok(na(s0 - 1) < 1 && na(s0 - 1) > 0.4, 'mezi asfaltem a ledem není skok');
});

test('led: auto víc klouže, hůř brzdí i zrychluje', () => {
  const zatacka = { ...PLYN, zatac: 0.8 };
  assert.ok(jed(0.4, zatacka, 1.2).smyk > jed(0, zatacka, 1.2).smyk * 1.6);
  const brzda = { ...PLYN, plyn: 0, brzda: 1 }, l = jed(0.4, brzda, 0.8).a.rychlost, s = jed(0, brzda, 0.8).a.rychlost;
  assert.ok(l > s + 12, `po brzdění na ledu ${l.toFixed(0)}, na silnici ${s.toFixed(0)}`);
  assert.ok(jed(0.4, PLYN, 1.5, 5).a.rychlost < jed(0, PLYN, 1.5, 5).a.rychlost * 0.85);
});

test('drift na ledu jde víc bokem, nabije turbo dřív a neskončí hodinami', () => {
  const drift = { ...PLYN, zatac: 0.6, drift: true }, l = jed(0.4, drift, 1.1), s = jed(0, drift, 1.1);
  assert.ok(l.a.naboj > s.a.naboj * 1.04, `náboj ${l.a.naboj.toFixed(2)} a ${s.a.naboj.toFixed(2)}`);
  assert.ok(jed(0.4, drift, 3).smyk < 1.25, 'úhel driftu se nesmí utrhnout');
});

test('soupeři přejedou zamrzlé jezero po silnici', () => {
  const t = vytvorTrat(TRATE.find((d) => d.id === 'hory'));
  for (const um of [1, 0.6, 0.2]) {
    const a = noveAuto(ZAKLAD, t.bod(2)), o = novySouper(um, 4); let led = 0, mimo = 0, rany = 0;
    for (let i = 0; i < 60 * 90; i++) { a.udalosti.length = 0; krokAuta(a, ridSoupere(o, a, t, i * DT), t, DT); if (t.vzorky[a.misto.i].usek === 'led') { led += DT; if (a.mimo) mimo += DT; rany += a.udalosti.filter((u) => u.typ === 'naraz').length; } }
    assert.ok(led > 10 && mimo < led * 0.12 && rany <= 2, `um ${um}: na ledu ${led.toFixed(1)} s, mimo ${mimo.toFixed(1)} s, náraz ${rany}x`);
  }
});

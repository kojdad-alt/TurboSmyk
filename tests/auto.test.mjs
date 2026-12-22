import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { noveAuto, krokAuta, ZAKLAD } from '../src/jadro/auto.js';

const DT = 1 / 60, NIC = { plyn: 0, brzda: 0, zatac: 0, drift: false, nitro: false };
const rovinka = () => vytvorTrat({ id: 't', sirka: 320, okraj: 20, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]] });
const PLYN = { ...NIC, plyn: 1 };

test('auto zrychlí na maximum a nepřekročí ho', () => {
  const t = rovinka(), a = noveAuto(ZAKLAD, t.bod(10));
  for (let i = 0; i < 60 * 5; i++) krokAuta(a, PLYN, t, DT);
  assert.ok(a.rychlost > ZAKLAD.max * 0.9 && a.rychlost <= ZAKLAD.max + 0.5, `rychlost ${a.rychlost}`);
});

test('drift nabije turbo a po puštění auto zrychlí nad maximum', () => {
  const t = rovinka(), a = noveAuto(ZAKLAD, t.bod(10));
  for (let i = 0; i < 60 * 3; i++) krokAuta(a, PLYN, t, DT);
  for (let i = 0; i < 60 * 1.5; i++) krokAuta(a, { ...PLYN, zatac: 1, drift: true }, t, DT);
  assert.ok(a.drift === 1 && a.stupen >= 1, `drift ${a.drift} stupeň ${a.stupen}`);
  assert.ok(Math.abs(a.smyk) > 0.2, `smyk ${a.smyk}`);
  krokAuta(a, PLYN, t, DT);
  assert.ok(a.turbo > 0.5);
  for (let i = 0; i < 30; i++) krokAuta(a, PLYN, t, DT);
  assert.ok(a.rychlost > ZAKLAD.max, `po turbu ${a.rychlost}`);
});

test('zatac +1 je doprava a trava zpomaluje', () => {
  const t = rovinka(), a = noveAuto(ZAKLAD, t.bod(10));
  for (let i = 0; i < 60; i++) krokAuta(a, { ...PLYN, zatac: 1 }, t, DT);
  assert.ok(a.misto.bok < -1, 'doprava = záporný bok');
  const u = vytvorTrat({ id: 'u', sirka: 10, okraj: 40, body: [[0, 0], [0, 400], [200, 600], [400, 400], [400, 0], [200, -200]] });
  const b = noveAuto(ZAKLAD, u.bod(10, 20));
  for (let i = 0; i < 60 * 4; i++) krokAuta(b, PLYN, u, DT);
  assert.ok(b.mimo && b.rychlost < ZAKLAD.max * 0.6);
});

test('mantinel auto nepustí ven', () => {
  const t = vytvorTrat(TRATE[0]), a = noveAuto(ZAKLAD, t.bod(0));
  for (let i = 0; i < 60 * 30; i++) {
    krokAuta(a, { ...PLYN, zatac: Math.sin(i / 40), nitro: true }, t, DT);
    assert.ok(Math.abs(a.misto.bok) <= a.misto.sirka / 2 + t.okraj + 0.01);
    assert.ok(Number.isFinite(a.x + a.z + a.y + a.rychlost));
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { OBTIZNOSTI } from '../src/data/obtiznosti.js';
import { zkus } from '../nastroje/obtiznost.mjs';

test('obtížnosti drží slib: na Pohodu stačí začátečník, na Legendách se zapotí i zkušený', () => {
  const T = TRATE.slice(0, 2).map(vytvorTrat), prumer = (ob, hrac) => { const r = T.map((t) => zkus(t, OBTIZNOSTI[ob], hrac, 2)); return { misto: r.reduce((s, x) => s + x.misto, 0) / r.length, ztrata: Math.max(...r.map((x) => x.ztrata)) }; };
  const z = prumer('lehka', 'zacatecnik'), b = prumer('stredni', 'bezny'), m = prumer('tezka', 'zkuseny');
  assert.ok(z.misto < 4.5 && z.ztrata < 4, `začátečník na Pohodě: ${z.misto}. místo, ztráta ${z.ztrata.toFixed(1)} s`);
  assert.ok(b.misto > 1.5 && b.misto < 5.5, `běžný hráč na Závodnících: ${b.misto}. místo`);
  assert.ok(m.misto > 1 && m.ztrata < 5, `zkušený na Legendách: ${m.misto}. místo, ztráta ${m.ztrata.toFixed(1)} s`);
});

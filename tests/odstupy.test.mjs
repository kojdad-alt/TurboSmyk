import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { TRATE } from '../src/data/trate.js';
import { novyZavod, krokZavodu } from '../src/jadro/zavod.js';
import { novePrehledy, krokPrehledu, odstupy } from '../src/jadro/odstupy.js';

const maketa = () => {
  const j = (ujeto, poradi) => ({ ujeto, poradi, cil: 0, auto: { rychlost: 50 } });
  return { cas: 0, jezdci: [j(0, 1), j(-20, 2), j(-60, 3)] };
};

test('odstup je čas, který dělí jezdce na stejném místě', () => {
  const z = maketa(), [a, b, c] = z.jezdci, p = novePrehledy(z, b);
  for (let i = 0; i < 600; i++) { z.cas += 1 / 60; a.ujeto += 50 / 60; b.ujeto += 50 / 60; c.ujeto += 50 / 60; krokPrehledu(p); }
  const o = odstupy(p);
  assert.ok(Math.abs(o.pred.cas - 0.4) < 0.02, `dopředu ${o.pred.cas}`);
  assert.ok(Math.abs(o.za.cas - 0.8) < 0.02, `dozadu ${o.za.cas}`);
  assert.equal(o.pred.jezdec, a); assert.equal(o.za.jezdec, c);
});

test('odstup nezávisí na snímkové frekvenci', () => {
  const zmer = (kroku) => {
    const z = maketa(), [a, b, c] = z.jezdci, p = novePrehledy(z, b);
    for (let i = 0; i < 480; i++) { z.cas += 1 / 60; a.ujeto += 55 / 60; b.ujeto += 50 / 60; c.ujeto += 45 / 60; if ((i + 1) % kroku === 0) krokPrehledu(p); }
    return odstupy(p).pred.cas;
  };
  assert.ok(Math.abs(zmer(1) - zmer(4)) < 0.01);
});

test('předjetí se hlásí jednou, i když auta jedou bok po boku', () => {
  const z = maketa(), [a, b] = z.jezdci, p = novePrehledy(z, b), zpravy = [];
  a.ujeto = 0; b.ujeto = -2;
  for (let i = 0; i < 300; i++) { z.cas += 1 / 60; a.ujeto += 0.8; b.ujeto = a.ujeto + Math.sin(i / 9) * 3; zpravy.push(...krokPrehledu(p)); }
  assert.equal(zpravy.length, 0);
  b.ujeto = a.ujeto + 6; assert.deepEqual(krokPrehledu(p), [{ typ: 'predjel', koho: a }]);
  assert.deepEqual(krokPrehledu(p), []);
  a.ujeto = b.ujeto + 6; assert.deepEqual(krokPrehledu(p), [{ typ: 'predjet', koho: a }]);
});

test('ve skutečném závodě sedí odstupy s časy v cíli', () => {
  const z = novyZavod({ trat: vytvorTrat(TRATE[0]), kol: 1, jezdci: [0.95, 0.7, 0.4].map((um, i) => ({ jmeno: 's' + i, um })) }), ja = z.jezdci[1], p = novePrehledy(z, ja);
  while (!ja.cil && z.cas < 120) { krokZavodu(z); krokPrehledu(p); }
  const o = odstupy(p), pred = z.jezdci.find((j) => j.poradi === ja.poradi - 1);
  assert.ok(!pred || Math.abs(o.pred.cas - (ja.cil - pred.cil)) < 0.05, `odstup ${o.pred?.cas}, v cíli ${ja.cil - pred?.cil}`);
  assert.ok(o.za === undefined || (o.za.cas > 0 && o.za.cas < 60));
});

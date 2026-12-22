import test from 'node:test'; import assert from 'node:assert/strict';
import { nejblizsi } from '../src/ui/pohyb.js';
const o = (left, top, w = 100, h = 44) => ({ left, top, right: left + w, bottom: top + h });

test('do stran se zůstává v řádku', () => {
  const r = [o(0, 0), o(108, 0), o(216, 0), o(320, 60)];
  assert.equal(nejblizsi(r[0], r.slice(1), 1, 0), 0);
  assert.equal(nejblizsi(r[2], [r[0], r[1], r[3]], 1, 0), -1, 'tlačítko o řádek níž není vpravo');
  assert.equal(nejblizsi(r[2], [r[0], r[1], r[3]], -1, 0), 1);
});
test('nahoru a dolů se bere nejbližší řádek', () => {
  const tl = o(0, 200, 180, 60), nad = [o(0, 0, 44), o(400, 130, 90), o(0, 100, 44)];
  assert.equal(nejblizsi(tl, [nad[0], nad[2]], 0, -1), 1);
  assert.equal(nejblizsi(tl, nad, 0, 1), -1);
  assert.equal(nejblizsi(nad[0], [tl, nad[2]], 0, 1), 1);
});
test('zkosené překrývání o pár bodů nevadí', () => assert.equal(nejblizsi(o(0, 0), [o(91, 0)], 1, 0), 0));

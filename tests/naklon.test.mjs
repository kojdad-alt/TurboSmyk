import test from 'node:test'; import assert from 'node:assert/strict';
import { naklonNaZatac as n, palecNaZatac as p, PLNY_NAKLON } from '../src/jadro/naklon.js';
const RAD = Math.PI / 180;
/** Opačný výpočet: telefon drží hráč na šířku, zakloněný o `zaklon` a pootočený jako volant o `volant` stupňů doprava. */
function drzeni(volant, zaklon, uhel) {
  const v = volant * RAD, z = zaklon * RAD, nahoru = [-Math.sin(v) * Math.cos(z), Math.cos(v) * Math.cos(z), Math.sin(z)];   // v souřadnicích displeje: vpravo, nahoru, k hráči
  const c = Math.cos(uhel * RAD), s = Math.sin(uhel * RAD), t = [nahoru[0] * c + nahoru[1] * s, -nahoru[0] * s + nahoru[1] * c, nahoru[2]];
  return [Math.asin(t[1]) / RAD, Math.atan2(-t[0], t[2]) / RAD, uhel];
}
test('rovně držený telefon jede rovně v obou polohách na šířku i na výšku', () => { for (const u of [90, 270, 0]) for (const z of [10, 45, 70]) assert.equal(n(...drzeni(0, z, u)), 0); });
test('volant doprava zatáčí doprava, ať je telefon otočený kamkoli', () => {
  for (const u of [90, 270, 0]) { const vp = n(...drzeni(15, 30, u)), vl = n(...drzeni(-15, 30, u)); assert.ok(vp > 0.3 && vp < 1, `${u}: ${vp}`); assert.ok(Math.abs(vp + vl) < 1e-9); }
});
test('větší náklon zatáčí víc a zastaví se na plném', () => { assert.ok(n(...drzeni(8, 20, 90)) < n(...drzeni(16, 20, 90))); assert.equal(n(...drzeni(PLNY_NAKLON + 12, 10, 90)), 1); });
test('palec na posuvníku', () => { assert.equal(p(100, 100, 200), 0); assert.equal(p(104, 100, 200), 0); assert.equal(p(190, 100, 200), 1); assert.equal(p(5, 100, 200), -1); assert.ok(p(140, 100, 200) > 0.35 && p(140, 100, 200) < 0.6); });

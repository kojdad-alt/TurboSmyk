import test from 'node:test'; import assert from 'node:assert/strict';
import { chveni, vytvorVibrace } from '../src/vibrace.js';
import { zmen } from '../src/nastaveni.js';

test('silnější rána víc vibruje a nikdy nepřeteče', () => {
  const a = chveni({ typ: 'naraz', sila: 6 }), b = chveni({ typ: 'naraz', sila: 20 }), c = chveni({ typ: 'naraz', sila: 500 });
  assert.ok(a.silny < b.silny && b.silny < c.silny && c.silny <= 1 && a.telefon < c.telefon); assert.equal(chveni({ typ: 'tuk', sila: 1 }), null); assert.equal(chveni({ typ: 'drift' }), null);
});
test('vibruje to, co hráč drží, a jen když chce', () => {
  const hraje = [], pad = { vibrationActuator: { playEffect: (t, o) => { hraje.push(o.strongMagnitude); return Promise.resolve(); } } }, v = vytvorVibrace({ pad: () => pad, dotykem: () => false });
  v.udalost({ typ: 'naraz', sila: 26 }); v.udalost({ typ: 'naraz', sila: 5 }); assert.deepEqual(hraje, [1], 'slabší rána tu silnou nepřebije');
  zmen('vibrace', false); v.udalost({ typ: 'turbo', stupen: 3 }); assert.equal(hraje.length, 1); zmen('vibrace', true);
  assert.doesNotThrow(() => vytvorVibrace({ pad: () => ({}), dotykem: () => false }).ukazka(), 'gamepad bez motorků nevadí');
});

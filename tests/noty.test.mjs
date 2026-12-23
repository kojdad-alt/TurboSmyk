import test from 'node:test';
import assert from 'node:assert/strict';
import { nota, akord, takt, rozepis, podMelodii, polozAkord, frekvence } from '../src/jadro/noty.js';
import { SKLADBY, RYTMY } from '../src/data/skladby.js';
import { TRATE } from '../src/data/trate.js';

test('noty a akordy se čtou správně', () => {
  assert.equal(nota('A4'), 69); assert.equal(nota('C#5'), 73); assert.equal(nota('Bb4'), 70);
  assert.ok(Math.abs(frekvence(nota('A5')) - 880) < 1e-6);
  assert.deepEqual(akord('Bbmaj7'), { koren: 10, tony: [10, 2, 5, 9] });
  assert.throws(() => takt('D5.3 A4.3'), /šestnáctin/);
  assert.throws(() => nota('H4')); assert.throws(() => akord('Cx'));
});

test('akord se vejde do oktávy a druhý hlas ladí s akordem', () => {
  for (const jm of ['Dm', 'A', 'Fmaj7']) {
    const a = akord(jm), p = polozAkord(a, 55);
    assert.ok(p.every((n) => n >= 55 && n < 67 && a.tony.includes(n % 12)));
    const d = podMelodii(76, a);
    assert.ok(d <= 73 && d >= 64);
  }
});

test('hudba zůstává klidným pozadím: pomalá, hluboká a s místy bez melodie', () => {
  for (const [id, s] of Object.entries(SKLADBY)) {
    const takty = rozepis(s), noty = takty.flatMap((t) => t.melodie);
    assert.ok(s.tempo <= 120, `${id}: tempo ${s.tempo}`);
    for (const n of noty) assert.ok(n.nota <= nota('D5'), `${id}: tón ${n.nota} je moc vysoko`);
    assert.ok(takty.some((t) => !t.melodie.length), `${id}: chybí díl bez melodie`);
    assert.ok(noty.length / takty.length <= 3, `${id}: moc not na takt`);
  }
});

test('každá trať odkazuje na existující skladbu', () => { for (const t of TRATE) assert.ok(!t.hudba || SKLADBY[t.hudba], t.id); });

for (const [id, s] of Object.entries(SKLADBY)) {
  test(`skladba ${id}: melodie drží tóninu i akordy`, () => {
    const st = s.stupnice.map((x) => nota(x + '4') % 12), takty = rozepis(s);
    for (const [i, t] of takty.entries()) {
      assert.ok(RYTMY.bici[t.bici] && RYTMY.basa[t.basa], `takt ${i}: neznámý rytmus`);
      assert.ok(!t.doprovod || RYTMY.doprovod[t.doprovod]);
      for (const n of t.melodie) {
        const pc = n.nota % 12;
        assert.ok(st.includes(pc) || t.akord.tony.includes(pc), `takt ${i}, krok ${n.krok}: tón mimo tóninu`);
        // na těžkých dobách musí znít tón akordu, jinak to zní jako omyl
        if (n.krok % 8 === 0) assert.ok(t.akord.tony.includes(pc), `takt ${i} (${t.cast}), krok ${n.krok}: tón ${pc} není v akordu`);
      }
    }
    // celá skladba včetně skoku na začátek nemá v melodii větší skok než oktávu
    const m = takty.flatMap((t) => t.melodie.map((n) => n.nota));
    m.forEach((n, i) => assert.ok(Math.abs(n - m[(i + 1) % m.length]) <= 12, `skok u noty ${i}`));
  });
}

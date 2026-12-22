import test from 'node:test';
import assert from 'node:assert/strict';
import { AUTA } from '../src/data/auta.js';
import { novySledovac, odmena, soucet, nactiKasu, kup, dalsiAuto } from '../src/jadro/odmeny.js';
import { kariera } from '../nastroje/postup.mjs';
import cs from '../src/texty/cs.js';
import en from '../src/texty/en.js';

const jezdec = (a = {}) => ({ kola: [], auto: { drift: 0, stupen: 0, mimo: false, udalosti: [], ...a } });

test('za body za smyk jsou mince, první se počítají nejvíc a mají strop', () => {
  const za = (smyk) => odmena({ poradi: 6, smyk }).find((r) => r.klic === 'drift')?.mince ?? 0;
  assert.equal(za(0), 0);
  assert.ok(za(1000) > 25 && za(4000) > za(1000) && za(4000) < 4 * za(1000));
  assert.equal(za(1e6), za(1e7));
});

test('čisté kolo zkazí náraz i jízda trávou, další kolo začíná znovu', () => {
  const s = novySledovac(), j = jezdec(), kolo = () => { j.kola.push(20); s.krok(j); };
  s.krok(j); kolo(); assert.equal(s.stav.cista, 1);
  j.auto.udalosti = [{ typ: 'naraz', sila: 15 }]; s.krok(j); j.auto.udalosti = []; kolo(); assert.equal(s.stav.cista, 1);
  j.auto.mimo = true; for (let i = 0; i < 60; i++) s.krok(j); j.auto.mimo = false; kolo(); assert.equal(s.stav.cista, 1);
  kolo(); assert.equal(s.stav.cista, 2);
});

test('lepší umístění a těžší soupeři znamenají víc mincí', () => {
  const za = (poradi, obtiznost) => soucet(odmena({ poradi, obtiznost }));
  for (let p = 1; p < 6; p++) assert.ok(za(p, 'stredni') > za(p + 1, 'stredni'));
  assert.ok(za(3, 'tezka') > za(3, 'stredni') && za(3, 'stredni') > za(3, 'lehka'));
  const vse = odmena({ poradi: 1, obtiznost: 'tezka', smyk: 5432, cista: 3, rekord: true, prvniVyhra: true, medaile: [1, 2], pohar: 1 });
  assert.ok(vse.every((r) => Number.isInteger(r.mince) && r.mince > 0));
  for (const r of vse) for (const T of [cs, en]) assert.ok(T[r.klic === 'medaile' ? 'medaile' + r.n : 'za_' + r.klic], `chybí text ${r.klic}`);
});

test('uložený stav: první auto je zdarma, dřív vybrané auto zůstane, nesmysly se opraví', () => {
  assert.deepEqual(nactiKasu(null).auta, [AUTA[0].id]);
  assert.deepEqual(nactiKasu(null, 'britva').auta, [AUTA[0].id, 'britva']);
  assert.deepEqual(nactiKasu({ v: 1, mince: -5, auta: ['neznamé'], vyhry: 3 }), { v: 1, mince: 0, auta: [AUTA[0].id], vyhry: [] });
});

test('koupit jde jen za dost mincí a jen jednou', () => {
  const k = { ...nactiKasu(null), mince: 400 }, d = dalsiAuto(k), n = kup(k, d.id);
  assert.equal(n.mince, 400 - d.cena); assert.ok(n.auta.includes(d.id)); assert.equal(k.auta.length, 1);
  assert.equal(kup(n, d.id), null); assert.equal(kup(k, 'britva'), null);
  assert.equal(dalsiAuto({ ...n, auta: AUTA.map((a) => a.id) }), null);
});

test('nový hráč má první auto za pár závodů a celou garáž zhruba za hodinu až dvě', () => {
  const { nakupy } = kariera(24);
  assert.ok(nakupy[0]?.zavod <= 6, `první auto až po ${nakupy[0]?.zavod}. závodě`);
  assert.ok(nakupy.length >= 2 && nakupy.length < AUTA.length, `po 24 závodech ${nakupy.length} aut`);
});

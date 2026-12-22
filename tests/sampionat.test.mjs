import test from 'node:test';
import assert from 'node:assert/strict';
import { novySampionat, zapisZavod, tabulka, rost, hotovo, platny, BODY } from '../src/jadro/sampionat.js';

const souperi = [0.8, 0.7, 0.6, 0.5, 0.4].map((um, i) => ({ jmeno: 'S' + i, barva: i, um }));
const novy = (trate = ['a', 'b', 'c']) => novySampionat({ trate, souperi, seminko: 5 });

test('body se sčítají a po posledním závodě je konec', () => {
  let s = novy();
  s = zapisZavod(s, [2, 3, 4, 5, 6, 1]); s = zapisZavod(s, [1, 3, 4, 5, 6, 2]);
  assert.equal(hotovo(s), false);
  s = zapisZavod(s, [3, 1, 2, 4, 5, 6]);
  assert.equal(hotovo(s), true);
  const t = tabulka(s);
  assert.deepEqual(t.map((r) => r.i), [0, 1, 5, 2, 3, 4]);
  assert.equal(t[0].body, BODY[1] + BODY[0] + BODY[2]);
  assert.equal(t.reduce((a, r) => a + r.body, 0), 3 * BODY.reduce((a, b) => a + b));
  assert.equal(zapisZavod(s, [1, 2, 3, 4, 5, 6]), s, 'po konci se už nic nezapíše');
  assert.deepEqual(tabulka(s, 1).map((r) => r.i), [5, 0, 1, 2, 3, 4], 'tabulka po prvním závodě');
});

test('při shodě bodů rozhodují výhry a pak poslední závod', () => {
  let s = novySampionat({ trate: ['a'], souperi: souperi.slice(0, 1) });
  s = zapisZavod(zapisZavod(s, [1, 2]), [2, 1]);
  assert.equal(tabulka(s)[0].jezdec.hrac, true);
});

test('málo tratí: pohár má aspoň tři závody, víc tratí se nezkracuje', () => {
  assert.deepEqual(novy(['a']).trate, ['a', 'a', 'a']);
  assert.deepEqual(novy(['a', 'b']).trate, ['a', 'b', 'a']);
  assert.equal(novy(['a', 'b', 'c', 'd', 'e']).trate.length, 5);
});

test('rošt: bez hráče, vedoucí vzadu, stejný po novém načtení, jiná forma v dalším závodě', () => {
  let s = novy(); const prvni = rost(s);
  assert.equal(prvni.length, 5); assert.ok(prvni.every((j) => !j.hrac && j.um >= 0.05 && j.um <= 1));
  assert.deepEqual(rost(JSON.parse(JSON.stringify(s))), prvni);
  s = zapisZavod(s, [1, 2, 3, 4, 5, 6]);
  assert.equal(rost(s).at(-1).cislo, 0);
  assert.notEqual(rost(s).find((j) => j.cislo === 0).um, prvni.find((j) => j.cislo === 0).um);
});

test('poškozený nebo zastaralý uložený šampionát se zahodí', () => {
  const s = zapisZavod(novy(), [1, 2, 3, 4, 5, 6]), T = ['a', 'b', 'c'];
  assert.equal(platny(JSON.parse(JSON.stringify(s)), T), true);
  for (const x of [null, {}, { ...s, v: 0 }, { ...s, zavody: [[1, 1, 1, 1, 1, 1]] }, { ...s, zavody: [[1, 2]] }, { ...s, jezdci: souperi }]) assert.equal(platny(x, T), false);
  assert.equal(platny(s, ['a', 'b']), false);
});

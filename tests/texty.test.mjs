// Texty pro hráče: oba jazyky mají totéž, nic se nepoužívá bez překladu a nový obsah má jméno.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import cs from '../src/texty/cs.js';
import en from '../src/texty/en.js';
import { TRATE } from '../src/data/trate.js';

const src = path.resolve(import.meta.dirname, '../src'), cti = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const kod = fs.readdirSync(src, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js') && !f.startsWith('texty/')).map(cti).join('\n');

test('čeština i angličtina mají stejné texty a žádný není prázdný nebo dvakrát', () => {
  assert.deepEqual(Object.keys(cs).sort(), Object.keys(en).sort());
  for (const [j, T] of [['cs', cs], ['en', en]]) {
    for (const [k, v] of Object.entries(T)) assert.ok(v.trim(), `${j}.${k} je prázdný`);
    const klice = [...cti(`texty/${j}.js`).matchAll(/(?:^|[{,]\s*)([a-zA-Z]\w*): ['"`]/gm)].map((m) => m[1]);
    assert.deepEqual(klice.filter((k, i) => klice.indexOf(k) !== i), [], `${j}: text je zapsaný dvakrát`);
  }
});

test('překlad má stejná místa na doplnění jako čeština', () => {
  const mista = (s) => (s.match(/\{\w*\}/g) ?? []).sort().join();
  for (const k of Object.keys(cs)) assert.equal(mista(en[k]), mista(cs[k]), k);
});

test('každý text, o který si kód řekne, existuje', () => {
  const pouzite = [...kod.matchAll(/\bt\('(\w+)'\)/g), ...kod.matchAll(/data-t(?:-popis)?="(\w+)"/g)].map((m) => m[1]);
  assert.ok(pouzite.length > 60);
  assert.deepEqual(pouzite.filter((k) => !(k in cs)), []);
  for (const d of TRATE) assert.ok(cs['trat_' + d.id], `trať ${d.id} nemá jméno`);
});

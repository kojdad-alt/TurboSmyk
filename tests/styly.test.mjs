// Styly jsou ve více souborech: animace se stejným jménem by se tiše přepsaly navzájem.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';

const koren = path.resolve(import.meta.dirname, '..'), ui = path.join(koren, 'src/ui');
const css = ['style.css', ...fs.readdirSync(ui).filter((f) => f.endsWith('.css')).map((f) => 'src/ui/' + f)].map((f) => fs.readFileSync(path.join(koren, f), 'utf8')).join('\n');

test('každá animace je pojmenovaná jen jednou a každá použitá existuje', () => {
  const jmena = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  assert.ok(jmena.length > 10);
  assert.deepEqual(jmena.filter((j, i) => jmena.indexOf(j) !== i), [], 'dvě animace stejného jména');
  const pouzite = [...css.matchAll(/animation:\s*([a-zA-Z][\w-]*)/g)].map((m) => m[1]).filter((j) => j !== 'none' && j !== 'inherit');
  assert.deepEqual(pouzite.filter((j) => !jmena.includes(j)), [], 'animace bez @keyframes');
});

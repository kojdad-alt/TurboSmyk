import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const koren = path.resolve(import.meta.dirname, '..'), cti = (f) => fs.readFileSync(path.join(koren, f));

test('ikony z manifestu existují a mají slíbenou velikost', () => {
  const m = JSON.parse(cti('manifest.webmanifest'));
  for (const i of m.icons) { const d = cti(i.src); assert.equal(d.toString('latin1', 1, 4), 'PNG'); assert.equal(`${d.readUInt32BE(16)}x${d.readUInt32BE(20)}`, i.sizes, i.src); }
  assert.ok(m.icons.some((i) => i.purpose === 'maskable') && m.icons.some((i) => i.sizes === '192x192'));
});
test('cesty jsou relativní, hra běží v podsložce', () => {
  const m = JSON.parse(cti('manifest.webmanifest')); for (const c of [m.id, m.start_url, m.scope, ...m.icons.map((i) => i.src)]) assert.ok(!c.startsWith('/') && !c.includes('://'), c);
  for (const [, c] of cti('index.html').toString().matchAll(/(?:href|src)="([^"]+)"/g)) { assert.ok(!c.startsWith('/'), c); assert.ok(fs.existsSync(path.join(koren, c)), c); }
});
test('hra se načte celá při startu, jinak by v zásobě pro hraní bez internetu něco chybělo', () => {
  const projdi = (d) => fs.readdirSync(path.join(koren, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? projdi(`${d}/${e.name}`) : `${d}/${e.name}`));
  for (const f of projdi('src').filter((x) => x.endsWith('.js'))) assert.ok(!/\bimport\s*\(/.test(cti(f).toString()), `${f}: import() za běhu`);
});

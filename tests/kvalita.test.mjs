import test from 'node:test'; import assert from 'node:assert/strict';
import { novaKvalita, uroven, zmerFps, hustotaBodu } from '../src/jadro/kvalita.js';
const opakuj = (k, fps, n = 40) => { let zmen = 0; for (let i = 0; i < n; i++) if (zmerFps(k, typeof fps === 'function' ? fps(k) : fps)) zmen++; return zmen; };

test('co si hráč vybral sám, automatika nemění', () => { const k = novaKvalita('vysoka'); assert.equal(opakuj(k, 15), 0); assert.deepEqual(uroven(k), ['vysoka', 1]); });
test('když hra běží plynule, kvalita zůstane nahoře', () => { const k = novaKvalita('auto'); assert.equal(opakuj(k, 60), 0); assert.equal(uroven(k)[0], 'vysoka'); });
test('mobil začíná na střední', () => assert.equal(uroven(novaKvalita('auto', true))[0], 'stredni'));
test('pomalý počítač se zastaví na prvním stupni, který stačí', () => {
  const k = novaKvalita('auto'); opakuj(k, (x) => 25 + x.i * 12);
  assert.equal(k.i, 2); assert.equal(uroven(k)[0], 'stredni');
});
test('když snižování nepomáhá (30 snímků v úsporném režimu), kvalita se vrátí', () => { const k = novaKvalita('auto', true); opakuj(k, 30); assert.equal(uroven(k)[0], 'stredni'); assert.equal(opakuj(k, 30), 0, 'a dál se nemění'); });
test('příště se začne o stupeň výš, než kde se skončilo', () => { assert.equal(novaKvalita('auto', false, 4).i, 3); assert.equal(novaKvalita('auto', true, 0).i, 2); });
test('hustota bodů má strop a nikdy neklesne pod polovinu', () => { assert.equal(hustotaBodu(novaKvalita('vysoka'), 3), 2); assert.equal(hustotaBodu(novaKvalita('nizka'), 3), 0.8); assert.ok(hustotaBodu(novaKvalita('auto', true, 9), 0.5) >= 0.5); });

import test from 'node:test'; import assert from 'node:assert/strict';
import { VYCHOZI_KLAVESY as V, prirad, platneKlavesy, podleKodu, smiSe, nazevKlavesy, sjednot } from '../src/jadro/klavesy.js';
import { oprav } from '../src/nastaveni.js';

test('výchozí klávesy jsou platné a každá patří jedné akci', () => { assert.ok(platneKlavesy(V)); const k = podleKodu(V); assert.equal(k.ArrowUp, 'plyn'); assert.equal(k.Space, 'drift'); assert.equal(k[sjednot('ShiftRight')], 'nitro'); });
test('obsazená klávesa se vymění, takže nikdo nezůstane bez ovládání', () => {
  const m = prirad(V, 'drift', 0, 'KeyC');
  assert.deepEqual(m.drift, ['KeyC', '']); assert.deepEqual(m.kamera, ['Space', '']); assert.ok(platneKlavesy(m)); assert.deepEqual(V.drift, ['Space', ''], 'výchozí mapa se nezměnila');
});
test('kdo má náhradní klávesu, ten o tu první jen přijde', () => { const m = prirad(V, 'drift', 1, 'KeyW'); assert.deepEqual(m.plyn, ['ArrowUp', '']); assert.deepEqual(m.drift, ['Space', 'KeyW']); });
test('přehození dvou míst u jedné akce', () => assert.deepEqual(prirad(V, 'plyn', 0, 'KeyW').plyn, ['KeyW', 'ArrowUp']));
test('smazání nechá místo prázdné', () => { const m = prirad(V, 'nitro', 1, ''); assert.deepEqual(m.nitro, ['ShiftLeft', '']); assert.ok(platneKlavesy(m)); });
test('klávesy prohlížeče nejdou použít', () => { for (const k of ['Escape', 'Tab', 'ControlLeft', 'AltRight', 'MetaLeft', 'F5', '', undefined, '<b>']) assert.equal(smiSe(k), false, String(k)); for (const k of ['KeyX', 'Enter', 'Numpad4', 'Comma', 'ShiftLeft']) assert.ok(smiSe(k), k); });
test('poškozené uložené klávesy se zahodí', () => { for (const k of [5, [], { plyn: 'KeyW' }, { ...V, drift: ['KeyW', ''] }, { ...V, drift: ['F5', ''] }]) assert.equal(oprav({ klavesy: k }).klavesy, null); const m = prirad(V, 'zpet', 0, 'KeyE'); assert.deepEqual(oprav({ klavesy: m }).klavesy, m); });
test('popisky', () => { assert.equal(nazevKlavesy('KeyW'), 'W'); assert.equal(nazevKlavesy('KeyW', new Map([['KeyW', 'z']])), 'Z'); assert.equal(nazevKlavesy('ArrowLeft'), '←'); assert.equal(nazevKlavesy('Space', null, 'Space'), 'Space'); assert.equal(nazevKlavesy('Digit2', new Map([['Digit2', 'ě']])), '2'); });

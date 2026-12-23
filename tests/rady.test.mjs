// Rady pro začátečníka: přijdou ve správnou chvíli, neblikají a po naučení zmizí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vytvorTrat } from '../src/jadro/trat.js';
import { novyZavod, krokZavodu, DT } from '../src/jadro/zavod.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';
import { noveRady, krokRad } from '../src/jadro/rady.js';
import { TRATE } from '../src/data/trate.js';

const NIC = { plyn: 0, brzda: 0, zatac: 0, drift: false, nitro: false };
/** Projede závod a vrátí, co kdy svítilo: [{ co, od, do }] v pořadí. `uprav` změní, co hráč mačká. */
function jizda(def, umi, uprav, sekund = 70) {
  const trat = vytvorTrat(def), zavod = novyZavod({ trat, kol: 3, jezdci: [{ jmeno: 'a', um: 0.5 }, { jmeno: 'ty', hrac: true }] }), ja = zavod.jezdci[1], ridic = novySouper(0.9, 3), r = noveRady(umi), videl = []; let cas = 0;
  for (let i = 0; i < sekund * 60 && !ja.cil; i++) {
    const v = zavod.stav === 'odpocet' ? NIC : ridSoupere(ridic, ja.auto, trat, zavod.cas, 1, { objekty: zavod.objekty, auta: zavod.jezdci.map((j) => j.auto) });
    krokZavodu(zavod, uprav?.(v, zavod) ?? v); krokRad(r, zavod, ja, DT); cas += DT;
    const m = videl.at(-1); if (r.ted !== (m && !m.do ? m.co : null)) { if (m && !m.do) m.do = cas; if (r.ted) videl.push({ co: r.ted, od: cas, stav: zavod.stav }); }
  }
  return { videl, r };
}

test('nováček dostane rady popořadě a naučené už se nevrátí', () => {
  const { videl, r } = jizda(TRATE[0], {});
  assert.equal(videl[0].co, 'jed'); assert.equal(videl[0].stav, 'odpocet');
  for (const co of ['jed', 'drift', 'pust', 'nitro']) assert.ok(r.umi[co], co);
  for (const co of ['jed', 'drift', 'pust']) assert.equal(videl.filter((x) => x.co === co).length, 1, co);
  assert.ok(videl.findIndex((x) => x.co === 'drift') < videl.findIndex((x) => x.co === 'pust'));
});

test('kdo nedriftuje, tomu se rada připomene, ale nebliká a nesvítí pořád', () => {
  for (const def of TRATE) {
    const { videl } = jizda(def, {}, (v) => ({ ...v, drift: false, nitro: false })), rady = videl.filter((x) => x.co === 'drift' && x.do);
    assert.ok(rady.length >= 2, `${def.id}: rada na drift přišla jen ${rady.length}×`);
    rady.forEach((x, i) => { assert.ok(x.do - x.od > 1.3 && x.do - x.od < 5.2, `${def.id}: svítila ${(x.do - x.od).toFixed(1)} s`); if (i) assert.ok(x.od - rady[i - 1].do > 6, `${def.id}: připomněla se moc brzo`); });
    assert.ok(!videl.some((x) => x.co === 'pust'), def.id); assert.ok(videl.some((x) => x.co === 'nitro'), `${def.id}: o nitru se nedozvěděl`);
  }
});

test('kdo stojí na startu, vidí, čím se jede', () => {
  const { videl } = jizda(TRATE[0], {}, () => NIC, 12);
  assert.equal(videl.length, 1); assert.equal(videl[0].co, 'jed'); assert.ok(!videl[0].do, 'rada zmizela, i když hráč pořád stojí');
});

test('zkušenému se ukáže jen raketový start, a když ho umí, nic', () => {
  const umi = { jed: true, drift: true, pust: true, nitro: true };
  assert.deepEqual([...new Set(jizda(TRATE[1], umi).videl.map((x) => x.co))], ['raketa']);
  assert.equal(jizda(TRATE[1], { ...umi, raketa: true }).videl.length, 0);
});

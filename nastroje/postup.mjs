// Za jak dlouho si nový hráč vydělá na další auta: node nastroje/postup.mjs [závodů]
// Začátečníka hraje počítačový řidič, který se s každým závodem trochu zlepší. Kupuje vždycky to nejlevnější, na co má.
import { pathToFileURL } from 'node:url';
import { vytvorTrat } from '../src/jadro/trat.js';
import { novyZavod, krokZavodu } from '../src/jadro/zavod.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';
import { novySledovac, odmena, soucet, nactiKasu, kup, dalsiAuto } from '../src/jadro/odmeny.js';
import { TRATE } from '../src/data/trate.js';
import { AUTA, auto } from '../src/data/auta.js';

/** Soupeři podle obtížnosti „Závodníci“ z hlavní hry. */
const UM = [0.78, 0.68, 0.58, 0.46, 0.34], MEZI_ZAVODY = 25;

export function kariera(zavodu = 40, { od = 0.35, zlepseni = 0.012 } = {}) {
  const trate = TRATE.map(vytvorTrat), nakupy = [], jizdy = []; let kasa = nactiKasu(null), vuz = AUTA[0].id, cas = 0;
  const rekordy = {};
  for (let n = 0; n < zavodu; n++) {
    const trat = trate[n % trate.length], um = Math.min(0.92, od + zlepseni * n), ridic = novySouper(um, n + 5), sl = novySledovac();
    const z = novyZavod({ trat, kol: trat.def.kol ?? 3, seminko: n * 7 + 3, jezdci: [...UM.map((u, i) => ({ um: u, typ: AUTA[(n + i) % AUTA.length] })), { hrac: true, typ: auto(vuz) }] }), ja = z.jezdci.at(-1);
    for (let i = 0; i < 60 * 400 && !ja.cil; i++) { krokZavodu(z, z.stav === 'jede' ? ridSoupere(ridic, ja.auto, trat, z.cas) : undefined); sl.krok(ja); }
    const vyhra = ja.poradi === 1 && !kasa.vyhry.includes(trat.id), rekord = ja.nejKolo < (rekordy[trat.id] ?? Infinity); if (rekord) rekordy[trat.id] = ja.nejKolo; if (vyhra) kasa.vyhry.push(trat.id);
    const zisk = soucet(odmena({ poradi: ja.poradi, obtiznost: 'stredni', cista: sl.stav.cista, smyk: ja.smykBody.celkem, rekord, prvniVyhra: vyhra }));
    cas += ja.cil + 4 + MEZI_ZAVODY; kasa = { ...kasa, mince: kasa.mince + zisk }; jizdy.push({ poradi: ja.poradi, zisk, smyk: ja.smykBody.celkem });
    for (let d = dalsiAuto(kasa); d && kasa.mince >= d.cena; d = dalsiAuto(kasa)) { kasa = kup(kasa, d.id); vuz = d.id; nakupy.push({ id: d.id, zavod: n + 1, minut: cas / 60 }); }
  }
  return { nakupy, jizdy, minut: cas / 60 };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const k = kariera(+(process.argv[2] ?? 45));
  console.log(`${k.jizdy.length} závodů, ${k.minut.toFixed(0)} minut, průměr ${(k.jizdy.reduce((s, j) => s + j.zisk, 0) / k.jizdy.length).toFixed(0)} mincí za závod`);
  console.log('místo/mince/body za smyk: ' + k.jizdy.map((j) => `${j.poradi}./${j.zisk}/${j.smyk}`).join(' '));
  for (const n of k.nakupy) console.log(`${n.id.padEnd(9)} po ${n.zavod}. závodě, ${n.minut.toFixed(0)}. minuta`);
}

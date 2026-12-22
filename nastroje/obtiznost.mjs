// Obtížnosti očima hráče: node nastroje/obtiznost.mjs [id trati]
// Tři napodobení hráči odjedou celé závody proti soupeřům z každé obtížnosti a vypíše se, kolikátí dojeli a o kolik jim ujel první.
//   začátečník  jen šipky, zpožděná reakce, nedriftuje, před ostrou zatáčkou brzdí
//   běžný       driftuje a sbírá, ale jen na klávesách a s krátkým zpožděním
//   zkušený     jede jako velmi dobrý soupeř
import { pathToFileURL } from 'node:url';
import { vytvorTrat } from '../src/jadro/trat.js';
import { novyZavod, krokZavodu, NIC } from '../src/jadro/zavod.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';
import { uhel } from '../src/jadro/matika.js';
import { TRATE } from '../src/data/trate.js';
import { AUTA } from '../src/data/auta.js';
import { OBTIZNOSTI } from '../src/data/obtiznosti.js';

const PLYN = { ...NIC, plyn: 1 };
const okoli = (z) => ({ objekty: z.objekty, auta: z.jezdci.map((x) => x.auto) });
const zpozdi = (kroku, f) => { const fronta = []; return (z, j) => { fronta.push(f(z, j)); return fronta.length > kroku ? fronta.shift() : PLYN; }; };
export const HRACI = {
  zacatecnik() {
    let pred = null;
    return zpozdi(9, (z, j) => {
      const a = j.auto, m = a.misto, v = Math.max(10, a.rychlost), c = z.trat.bod(m.s + 6 + v * 0.4), toci = pred === null ? 0 : uhel(a.pohyb - pred) * 60; pred = a.pohyb;
      const o = uhel(Math.atan2(c.x - a.x, c.z - a.z) - a.pohyb - toci * 0.14); let k = 0;
      for (let d = 0; d < v; d += 5) k = Math.max(k, Math.abs(z.trat.bod(m.s + d).krivost));
      return { plyn: k * v > 1.9 ? 0 : 1, brzda: k * v > 1.9 ? 1 : 0, zatac: Math.abs(o) < 0.06 ? 0 : -Math.sign(o), drift: false, nitro: k < 0.01 && a.nitro > 0.3 };
    });
  },
  bezny() { const o = novySouper(0.75, 3); return zpozdi(5, (z, j) => { const v = ridSoupere(o, j.auto, z.trat, z.cas, 1, okoli(z)); return { ...v, zatac: Math.abs(v.zatac) < 0.3 ? 0 : Math.sign(v.zatac) }; }); },
  zkuseny() { const o = novySouper(0.97, 3); return (z, j) => ridSoupere(o, j.auto, z.trat, z.cas, 1, okoli(z)); },
};

/** Průměrné umístění a ztráta na prvního soupeře ve vteřinách. */
export function zkus(trat, um, hrac, zavodu = 3) {
  let misto = 0, ztrata = 0;
  for (let n = 1; n <= zavodu; n++) {
    const ridi = HRACI[hrac](), z = novyZavod({ trat, kol: 3, seminko: n * 7, jezdci: [...um.map((u, i) => ({ um: u, typ: AUTA[(i + n) % AUTA.length] })), { hrac: true, typ: AUTA[0] }] }), j = z.jezdci.at(-1);
    for (let i = 0; i < 60 * 300 && !j.cil; i++) krokZavodu(z, z.stav === 'jede' ? ridi(z, j) : PLYN);
    misto += j.poradi / zavodu; ztrata += Math.max(0, j.cil - Math.min(...z.jezdci.slice(0, -1).map((x) => x.cil || Infinity))) / zavodu;
  }
  return { misto, ztrata };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const T = TRATE.filter((d) => !process.argv[2] || d.id === process.argv[2]).map(vytvorTrat);
  console.log('místo (ztráta na prvního)'.padEnd(30) + T.map((t) => t.id.padStart(16)).join(''));
  for (const [ob, um] of Object.entries(OBTIZNOSTI)) for (const h of Object.keys(HRACI)) console.log(`${ob} ${h}`.padEnd(30) + T.map((t) => { const r = zkus(t, um, h); return `${r.misto.toFixed(1)}. (${r.ztrata.toFixed(1)} s)`.padStart(16); }).join(''));
}

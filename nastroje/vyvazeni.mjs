// Vyvážení aut: node nastroje/vyvazeni.mjs [pokusů]
// Každé auto projede každou trať třemi styly (se smykem, čistě po asfaltu, zkratkami přes trávu) a pak se utká s ostatními ve smečce.
// Vypíše ztrátu na nejrychlejší auto v procentech. Pravidlo: každé auto má mít trať nebo styl, kde je v čele nebo těsně za ním.
import { pathToFileURL } from 'node:url';
import { vytvorTrat } from '../src/jadro/trat.js';
import { noveAuto, krokAuta } from '../src/jadro/auto.js';
import { novySouper, ridSoupere } from '../src/jadro/souper.js';
import { novyZavod, krokZavodu } from '../src/jadro/zavod.js';
import { TRATE } from '../src/data/trate.js';
import { AUTA } from '../src/data/auta.js';

/** Dvě cvičné tratě, aby vyvážení nezáviselo jen na tom, které okruhy zrovna ve hře jsou. */
export const CVICNE = [
  { id: 'ovál', sirka: 18, okraj: 8, body: [[0, 0], [0, 160], [0, 320], [70, 420], [170, 420], [240, 320], [240, 160], [240, 0], [170, -100], [70, -100]] },
  { id: 'klikatá', sirka: 14, okraj: 8, body: [[0, 0], [0, 60], [30, 110], [85, 110], [110, 160], [165, 180], [210, 140], [195, 85], [225, 40], [210, -15], [155, -25], [130, -75], [75, -85], [55, -35], [12, -45]] },
];
export const STYLY = ['smyk', 'čistě', 'zkratky'];

/** Čas dvou kol jednoho auta samotného na trati. Každé semínko je jiný řidič: jinou stopou a jinak odvážně. */
export function casAuta(trat, typ, styl, seminko = 1, kol = 2) {
  const a = noveAuto(typ, trat.bod(2)), o = novySouper(0.7 + 0.1 * (seminko % 4), seminko * 31 + 7); a.misto = trat.najdi(a.x, a.z);
  let cas = 0, ujeto = 0, s = 2;
  while (ujeto < trat.delka * kol && cas < 500) {
    // zkratky: řidič si myslí, že je trať o kus širší
    const vidi = styl === 'zkratky' ? Object.create(a, { misto: { value: { ...a.misto, sirka: a.misto.sirka + 9 } }, mimo: { value: false } }) : a;
    const v = ridSoupere(o, vidi, trat, cas);
    a.udalosti.length = 0; krokAuta(a, { ...v, drift: styl !== 'čistě' && v.drift }, trat, 1 / 60); cas += 1 / 60;
    ujeto += ((a.misto.s - s + trat.delka * 1.5) % trat.delka) - trat.delka / 2; s = a.misto.s;
  }
  return cas;
}

/** Ztráta aut na nejrychlejší [%] pro jednu trať a styl. Bere se nejlepší pokus, hráč se taky naučí, co autu sedí. */
export function ztraty(trat, styl, pokusu = 8) {
  const casy = AUTA.map((t) => Math.min(...Array.from({ length: pokusu }, (_, i) => casAuta(trat, t, styl, i)))), nej = Math.min(...casy);
  return casy.map((c) => (c / nej - 1) * 100);
}

/** Průměrné umístění ve smečce šesti stejně dobrých řidičů, každý v jiném autě. */
export function smecka(trat, pokusu = 6) {
  const por = AUTA.map(() => 0);
  for (let p = 0; p < pokusu; p++) {
    const z = novyZavod({ trat, kol: 2, seminko: p * 13 + 1, jezdci: AUTA.map((_, i) => ({ typ: AUTA[(i + p) % AUTA.length], um: 0.85 })) });
    for (let i = 0; i < 60 * 240 && z.jezdci.some((j) => !j.cil); i++) krokZavodu(z);
    for (const j of z.jezdci) por[AUTA.indexOf(j.typ)] += j.poradi / pokusu;
  }
  return por;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = +(process.argv[2] ?? 8), radek = (t, h) => console.log(t.padEnd(24) + h.map((x) => String(x).padStart(9)).join(''));
  radek('ztráta v %', AUTA.map((a) => a.id));
  const nej = AUTA.map(() => [Infinity, '']), soucet = AUTA.map(() => 0); let k = 0;
  for (const def of [...TRATE, ...CVICNE]) {
    const t = vytvorTrat(def);
    for (const st of STYLY) { const z = ztraty(t, st, n); k++; z.forEach((x, i) => { soucet[i] += x; if (x < nej[i][0]) nej[i] = [x, `${def.id} ${st}`]; }); radek(`${def.id} ${st}`, z.map((x) => x.toFixed(1))); }
  }
  radek('průměr', soucet.map((x) => (x / k).toFixed(1)));
  for (const def of TRATE) radek(`${def.id} smečka (místo)`, smecka(vytvorTrat(def), n).map((x) => x.toFixed(1)));
  AUTA.forEach((a, i) => console.log(`${a.id.padEnd(9)} nejlépe ${nej[i][1]} (+${nej[i][0].toFixed(1)} %)`));
}

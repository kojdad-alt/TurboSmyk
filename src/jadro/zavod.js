// Průběh závodu: rošt, odpočet, kola, pořadí, cíl. Pevný krok 1/60 s, aby závod dopadl stejně na každém počítači.
import { noveAuto, krokAuta, srazka, zapalTurbo, ZAKLAD } from './auto.js';
import { novySouper, ridSoupere } from './souper.js';
import { vytvorObjekty, krokObjekty } from './objekty.js';
import { krokVaku } from './vak.js';
import { novySmyk, krokSmyku } from './smykBody.js';
import { omez } from './matika.js';
import { MOKRO } from './pocasi.js';

export const DT = 1 / 60;
/** Letmý start: kolik metrů před čárou stojí auto v jízdě na čas, aby i první kolo začínalo v plné rychlosti. */
export const ROZJEZD = 120;
export const NIC = Object.freeze({ plyn: 0, brzda: 0, zatac: 0, drift: false, nitro: false });

/**
 * @param o {{trat, kol?:number, jezdci:{jmeno:string, typ?:object, barva?:number, hrac?:boolean, um?:number}[], seminko?:number, rozjezd?:number, pocasi?:'sucho'|'dest'}} rozjezd: kolik metrů před čárou stojí první auto
 */
export function novyZavod(o) {
  const { trat } = o, seminko = o.seminko ?? 1;
  const jezdci = o.jezdci.map((j, i) => {
    const m = trat.bod(trat.delka - (o.rozjezd ?? 9) - Math.floor(i / 2) * 8 - (i % 2) * 3, o.jezdci.length > 1 ? (i % 2 ? -1 : 1) * 3.4 : 0);
    const auto = noveAuto(j.typ ?? ZAKLAD, m);
    auto.misto = trat.najdi(m.x, m.z); if (o.pocasi === 'dest') auto.povrch = MOKRO;
    return { ...j, i, auto, kolo: 1, ujeto: auto.misto.s - trat.delka, nejDal: 0, casKola: 0, nejKolo: Infinity, kola: [], cil: 0, poradi: i + 1,
      protismer: 0, smykBody: novySmyk(), ridic: j.hrac ? null : novySouper(j.um ?? 0.7, seminko * 97 + i) };
  });
  return { trat, kol: o.kol ?? 3, pocasi: o.pocasi ?? 'sucho', jezdci, objekty: vytvorObjekty(trat), stav: 'odpocet', odpocet: 3.6, cas: 0, udalosti: [], plynVOdpoctu: 0 };
}

const hrac = (z) => z.jezdci.find((j) => j.hrac);

export function krokZavodu(z, vstupHrace = NIC, dt = DT) {
  z.udalosti.length = 0;
  if (z.stav === 'odpocet') {
    const pred = Math.ceil(z.odpocet - 0.6);
    z.odpocet -= dt;
    const po = Math.ceil(z.odpocet - 0.6);
    if (po !== pred && po >= 1) z.udalosti.push({ typ: 'odpocet', cislo: po });
    // raketový start: plyn stisknutý až těsně před zelenou
    z.plynVOdpoctu = vstupHrace.plyn > 0 ? z.plynVOdpoctu + dt : 0;
    if (z.odpocet <= 0.6) {
      z.stav = 'jede';
      z.udalosti.push({ typ: 'start' });
      const h = hrac(z);
      if (h && z.plynVOdpoctu > 0.02 && z.plynVOdpoctu < 0.62) { zapalTurbo(h.auto, 1.1, 2, 'raketa'); z.udalosti.push({ typ: 'raketa' }); }
    }
    return z;
  }
  z.cas += dt;
  const h = hrac(z), okoli = { auta: z.jezdci.map((j) => j.auto), objekty: z.objekty };
  for (const j of z.jezdci) {
    j.auto.udalosti.length = 0;
    let v;
    if (j.hrac && !j.cil) v = vstupHrace;
    else {
      j.ridic ??= novySouper(0.8, 5);
      // guma: kdo je daleko před hráčem ubere (slabší soupeř víc, ať má začátečník s kým závodit), kdo je daleko za ním přidá
      const naskok = h && !j.hrac ? j.ujeto - h.ujeto : 0;
      const u = j.um ?? 0.7, tahoun = omez(1 - naskok * (0.0012 - 0.0005 * u), 0.79 + 0.12 * u, 1.07);
      v = ridSoupere(j.ridic, j.auto, z.trat, z.cas, tahoun, okoli);
      if (j.cil) v = { ...v, plyn: Math.min(v.plyn, 0.45), nitro: false, drift: false };
    }
    krokAuta(j.auto, v, z.trat, dt);
  }
  for (let a = 0; a < z.jezdci.length; a++) for (let b = a + 1; b < z.jezdci.length; b++) srazka(z.jezdci[a].auto, z.jezdci[b].auto);
  krokObjekty(z.objekty, okoli.auta, z.trat, dt);
  krokVaku(okoli.auta, dt);

  for (const j of z.jezdci) {
    const m = (j.auto.misto = z.trat.najdi(j.auto.x, j.auto.z, j.auto.misto.i));
    // posun po trati; přes start se s překlápí, počítá se nejkratší cesta (jízda zpátky tak kolo odečte)
    let d = m.s - (((j.ujeto % z.trat.delka) + z.trat.delka) % z.trat.delka);
    if (d > z.trat.delka / 2) d -= z.trat.delka; else if (d < -z.trat.delka / 2) d += z.trat.delka;
    j.ujeto += d;
    j.protismer = d < -0.05 ? j.protismer + dt : Math.max(0, j.protismer - dt * 3);
    if (!j.cil) j.casKola += dt;
    const kolo = Math.floor(j.ujeto / z.trat.delka) + 1;
    if (kolo > j.nejDal && !j.cil) {
      // čáru auto projelo někde uprostřed kroku; bez toho by všechny časy skákaly po šedesátinách
      const presah = d > 0 ? omez((j.ujeto - (kolo - 1) * z.trat.delka) / d, 0, 1) * dt : 0;
      j.casKola -= presah;
      if (j.nejDal > 0) {
        j.kola.push(j.casKola);
        const nej = j.casKola < j.nejKolo;
        if (nej) j.nejKolo = j.casKola;
        z.udalosti.push({ typ: 'kolo', jezdec: j, cas: j.casKola, nejlepsi: nej && j.kola.length > 1, posledni: kolo === z.kol });
      }
      j.casKola = presah;
      j.nejDal = kolo;
      if (kolo > z.kol) { j.cil = z.cas - presah; z.udalosti.push({ typ: 'cil', jezdec: j }); }
    }
    j.kolo = omez(kolo, 1, z.kol);
  }
  krokSmyku(z.jezdci, z.udalosti, dt);
  const serazeni = [...z.jezdci].sort((a, b) => (a.cil && b.cil ? a.cil - b.cil : a.cil ? -1 : b.cil ? 1 : b.ujeto - a.ujeto));
  serazeni.forEach((j, i) => { j.poradi = i + 1; });
  if (h?.cil && z.stav === 'jede') { z.stav = 'cil'; z.udalosti.push({ typ: 'konec', poradi: h.poradi }); }
  return z;
}

/** Výsledky; kdo ještě nedojel, dostane odhad podle ujeté vzdálenosti. */
export function vysledky(z) {
  const cel = z.trat.delka * z.kol;
  return [...z.jezdci].sort((a, b) => a.poradi - b.poradi).map((j) => ({
    jezdec: j, poradi: j.poradi, cas: j.cil || z.cas * (cel / Math.max(1, j.ujeto)), odhad: !j.cil, nejKolo: j.nejKolo,
  }));
}

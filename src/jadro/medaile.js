// Medaile za čas na kolo. Hranice vycházejí z kol, která na prázdné trati zajede počítačový řidič.
import { novyZavod, krokZavodu, DT, ROZJEZD } from './zavod.js';
import { novyZaznam, nactiDucha, otiskTrati } from './duch.js';

export const BRONZ = 1, STRIBRO = 2, ZLATO = 3;

/** Nejlepší letmé kolo řidiče s dovedností `um`, ze tří jízd po pěti kolech. */
export function koloRidice(trat, um) {
  let nej = Infinity;
  for (const seminko of [1, 2, 3]) {
    const z = novyZavod({ trat, kol: 5, seminko, rozjezd: ROZJEZD, jezdci: [{ um }] });
    for (let i = 0; i < 300 / DT && !z.jezdci[0].cil; i++) krokZavodu(z);
    nej = Math.min(nej, z.jezdci[0].nejKolo);
  }
  return nej;
}

/** Zajede letmé kolo a vrátí jeho záznam pro ducha; `kazdyKrok` dostane po každém kroku jezdce. */
export function zajedKolo(trat, um = 0.9, kazdyKrok) {
  const z = novyZavod({ trat, kol: 3, rozjezd: ROZJEZD, jezdci: [{ um }] }), j = z.jezdci[0];
  let zapis = null;
  for (let i = 0; i < 300 / DT; i++) {
    const pred = j.nejDal; krokZavodu(z);
    if (pred === 2 && j.nejDal === 3) return { ...zapis.hotovo(j.kola[1]), otisk: otiskTrati(trat.def) };
    if (pred === 1 && j.nejDal === 2) zapis = novyZaznam(j.casKola);   // první kolo ještě chytá rychlost
    if (zapis) { zapis.krok(j.auto); kazdyKrok?.(j); }
  }
  return null;
}

let nahrane = { otisk: '', zaznam: null };
/** Duch, který má kolo přesně za `cas`: jízda počítače, jen přehraná o trochu rychleji nebo pomaleji. */
export function duchNaCas(trat, cas) {
  const otisk = otiskTrati(trat.def);
  if (nahrane.otisk !== otisk) nahrane = { otisk, zaznam: zajedKolo(trat) };
  const d = nactiDucha(nahrane.zaznam, trat), k = d ? d.cas / cas : 1;
  return d && { cas, misto: (t, cil) => d.misto(t * k, cil), casNaDraze: (s) => d.casNaDraze(s) / k };
}

const naDesetinu = (s) => Math.round(s * 10) / 10;
/** Zlato = porazit nejlepší kolo počítače, stříbro = být skoro stejně rychlý, bronz je pro každého, kdo zajede kolo bez velkých chyb. */
export function spocitejMedaile(trat) {
  const nej = Math.min(...[1, 0.9, 0.75].map((um) => koloRidice(trat, um)));
  if (!Number.isFinite(nej)) return null;
  return { otisk: otiskTrati(trat.def), casy: [1.28, 1.1, 1].map((x) => naDesetinu(nej * x)) };
}

const pocitane = new Map();
/** Časy [bronz, stříbro, zlato] pro trať. Když v datech chybí nebo trať od té doby někdo změnil, spočítají se. */
export function casyMedaili(trat, data = {}) {
  const otisk = otiskTrati(trat.def), z = data[trat.id];
  if (z?.otisk === otisk) return z.casy;
  if (!pocitane.has(otisk)) pocitane.set(otisk, spocitejMedaile(trat)?.casy ?? [Infinity, 0, 0]);
  return pocitane.get(otisk);
}

/** 0 = nic, 1 = bronz, 2 = stříbro, 3 = zlato. */
export const medaileZa = (cas, casy) => (cas > 0 ? casy.filter((c) => cas <= c).length : 0);

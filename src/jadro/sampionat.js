// Pravidla šampionátu: seznam závodů, body a tabulka. Stav je obyčejný objekt, aby šel uložit a po čase pokračovat.
import { nahoda, omez } from './matika.js';

/** Body za umístění; kdo dojede hůř než poslední položka, nedostane nic. */
export const BODY = [12, 9, 7, 5, 3, 1];
export const bodyZa = (misto) => BODY[misto - 1] ?? 0;
/** Kratší pohár než tři závody nemá napětí, při málo tratích se proto zajedou znovu. */
const NEJMIN = 3;

/** @param souperi {{jmeno:string, barva:number, um:number}[]} hráč se přidá jako poslední */
export function novySampionat({ trate, souperi, obtiznost = 'stredni', seminko = 1 }) {
  const poradi = []; while (poradi.length < Math.max(NEJMIN, trate.length)) poradi.push(...trate.slice(0, Math.max(NEJMIN, trate.length) - poradi.length));
  return { v: 1, obtiznost, seminko, trate: poradi, jezdci: [...souperi.map((s) => ({ ...s })), { hrac: true }], zavody: [] };
}

export const hotovo = (s) => s.zavody.length >= s.trate.length;

/** Zapíše závod. @param mista umístění (1 = první) každého jezdce, ve stejném pořadí jako s.jezdci */
export const zapisZavod = (s, mista) => (hotovo(s) ? s : { ...s, zavody: [...s.zavody, mista] });

/** Tabulka po `po` závodech. Při shodě bodů rozhodne počet výher, pak lepší výsledek v posledním závodě. */
export function tabulka(s, po = s.zavody.length) {
  const z = s.zavody.slice(0, po);
  return s.jezdci.map((jezdec, i) => ({ jezdec, i, body: z.reduce((b, m) => b + bodyZa(m[i]), 0), vyhry: z.filter((m) => m[i] === 1).length, naposled: z.at(-1)?.[i] ?? i + 1 }))
    .sort((a, b) => b.body - a.body || b.vyhry - a.vyhry || a.naposled - b.naposled)
    .map((r, p) => ({ ...r, poradi: p + 1 }));
}

/**
 * Soupeři na rošt dalšího závodu: vedoucí stojí nejdál vzadu a každý má pokaždé trochu jinou formu,
 * jinak by všechny závody dopadly stejně. `i` = číslo jezdce v šampionátu.
 */
export function rost(s) {
  const r = nahoda(s.seminko * 31 + s.zavody.length * 7 + 1), forma = s.jezdci.map(() => (r() - 0.5) * 0.24);
  return tabulka(s).reverse().filter((x) => !x.jezdec.hrac).map(({ jezdec, i }) => ({ ...jezdec, um: omez(jezdec.um + forma[i], 0.05, 1), cislo: i }));
}

/** Uložený šampionát jde použít jen celý a na tratích, které ve hře pořád jsou. */
export function platny(s, trate) {
  if (s?.v !== 1 || !Array.isArray(s.trate) || !Array.isArray(s.jezdci) || !Array.isArray(s.zavody)) return false;
  return s.trate.length > 0 && s.trate.every((t) => trate.includes(t)) && s.jezdci.filter((j) => j?.hrac).length === 1 && s.zavody.length <= s.trate.length
    && s.zavody.every((m) => Array.isArray(m) && m.length === s.jezdci.length && [...m].sort((a, b) => a - b).every((x, i) => x === i + 1));
}

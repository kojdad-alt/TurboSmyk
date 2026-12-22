// Výzdoba prostředí. Záznam v PROSTREDI (barvy.js) určuje barvy a světlo, funkce tady přidá stavby, které umí jen jedno prostředí.
// Funkce dostane { trat, P, vyska, hranice, r, Plochy, zem, silnice, led } a vrátí { koren, krok(cas, hrac, kamera, auta), zahod() }.
import { postavMesto } from './mesto.js';
import { postavHory } from './hory.js';
import { terenHor, skalaVeSvahu } from './horyTeren.js';
import * as poust from './poust.js';
import * as pobrezi from './pobrezi.js';

export const VYZDOBA = { mesto: postavMesto, hory: postavHory, poust: poust.postav, pobrezi: pobrezi.postav };

/** Vlastní tvar země: `vyska(trat, P)` vrátí (x, z, v) => výška, `barva(P)` vrátí (barva, a, b, c, r) a barvu trojúhelníku upraví. */
export const TEREN = { hory: { vyska: terenHor, barva: skalaVeSvahu }, poust: { vyska: poust.teren, barva: poust.barvaZeme }, pobrezi: { vyska: pobrezi.teren, barva: pobrezi.barvaZeme } };

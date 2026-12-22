// Výzdoba prostředí. Záznam v PROSTREDI (barvy.js) určuje barvy a světlo, funkce tady přidá stavby, které umí jen jedno prostředí.
// Funkce dostane { trat, P, vyska, hranice, r, Plochy, zem, silnice } a vrátí { koren, krok(cas, hrac, kamera, auta), zahod() }.
import { postavMesto } from './mesto.js';
import * as poust from './poust.js';

export const VYZDOBA = { mesto: postavMesto, poust: poust.postav };

/** Vlastní tvar země: `vyska(trat, P)` vrátí (x, z, v) => výška, `barva(P)` vrátí (barva, a, b, c, r) a barvu trojúhelníku upraví. */
export const TEREN = { poust: { vyska: poust.teren, barva: poust.barvaZeme } };

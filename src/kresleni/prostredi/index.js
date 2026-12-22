// Výzdoba prostředí. Záznam v PROSTREDI (barvy.js) určuje barvy a světlo, funkce tady přidá stavby, které umí jen jedno prostředí.
// Funkce dostane { trat, P, vyska, hranice, r, Plochy, zem, silnice } a vrátí { koren, krok(cas, hrac, kamera, auta), zahod() }.
import { postavMesto } from './mesto.js';

export const VYZDOBA = { mesto: postavMesto };

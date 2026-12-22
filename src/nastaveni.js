// Nastavení hráče na jednom místě. Kdokoli si hodnotu přečte z `nastaveni`, změní přes `zmen` a hlídá přes `pri`.
// Ukládá se do `smyk.nastaveni` spolu s volbami z menu. Nová volba = nový záznam ve VOLBY.
import { platneKlavesy } from './jadro/klavesy.js';

/** Povolené hodnoty: `od`–`do` pro posuvník, `z` pro výběr, `over` pro cokoli jiného. Co v uložených datech nesedí, vrátí se na `vychozi`. */
export const VOLBY = {
  hlasMotor: { vychozi: 80, od: 0, do: 100 },
  hlasEfekty: { vychozi: 80, od: 0, do: 100 },
  hlasHudba: { vychozi: 80, od: 0, do: 100 },
  kvalita: { vychozi: 'auto', z: ['auto', 'nizka', 'stredni', 'vysoka'] },
  autoStupen: { vychozi: 0, od: 0, do: 9 },   // kam až se minule snížila automatická kvalita
  pocasi: { vychozi: 'nahodne', z: ['nahodne', 'sucho', 'dest'] },
  otresy: { vychozi: 1, z: [0, 0.5, 1] },
  rizeni: { vychozi: 'tlacitka', z: ['tlacitka', 'posuvnik', 'naklon'] },   // čím se zatáčí na dotyku
  vibrace: { vychozi: true, z: [true, false] },
  klavesy: { vychozi: null, over: platneKlavesy },   // null = výchozí klávesy
  klid: { vychozi: null, z: [null, true, false] },   // null = podle nastavení systému
};

/** Doplní chybějící a opraví nesmyslné hodnoty; volby, které tu nejsou popsané, nechá být. */
export function oprav(data, volby = VOLBY) {
  const o = { ...(data && typeof data === 'object' && !Array.isArray(data) ? data : {}) };
  for (const [k, v] of Object.entries(volby)) {
    const ok = v.z ? v.z.includes(o[k]) : v.over ? v.over(o[k]) : Number.isFinite(o[k]) && o[k] >= v.od && o[k] <= v.do;
    if (!ok) o[k] = v.vychozi;
  }
  return o;
}

export const nastaveni = oprav({});
const hlidaci = new Map();

/** Načte uložené volby do sdíleného objektu; `dalsi` jsou výchozí hodnoty voleb z menu (barva, trať…). */
export function nactiNastaveni(dalsi = {}) {
  let ulozene = null; try { ulozene = JSON.parse(localStorage.getItem('smyk.nastaveni')); } catch { /* poškozená data = výchozí hodnoty */ }
  return Object.assign(nastaveni, oprav({ ...dalsi, ...ulozene }));
}
export function zmen(klic, hodnota) {
  nastaveni[klic] = hodnota;
  try { localStorage.setItem('smyk.nastaveni', JSON.stringify(nastaveni)); } catch { /* soukromé okno */ }
  hlidaci.get(klic)?.forEach((f) => f(hodnota));
}
/** Zavolá `f` hned a pak po každé změně. */
export function pri(klic, f) { if (!hlidaci.has(klic)) hlidaci.set(klic, []); hlidaci.get(klic).push(f); f(nastaveni[klic]); }
/** Chce hráč méně pohybu? Když si nevybral, rozhodne systém. */
export const chceKlid = () => nastaveni.klid ?? matchMedia('(prefers-reduced-motion: reduce)').matches;

// Úrovně grafiky a automatika, která je snižuje, když počítač nestíhá. Čistá logika, kreslení ji jen poslechne.

/** strop = nejvyšší hustota bodů, nasobek = zmenšení obrazu, stin = velikost mapy stínů (0 = bez), ozdoby a castice = podíl. */
export const UROVNE = {
  nizka: { strop: 1, nasobek: 0.8, stin: 0, ozdoby: 0.4, castice: 0.4 },
  stredni: { strop: 1.5, nasobek: 1, stin: 1024, ozdoby: 0.7, castice: 0.7 },
  vysoka: { strop: 2, nasobek: 1, stin: 2048, ozdoby: 1, castice: 1 },
};
// Nejdřív se ubírá rozlišení, to je vidět nejmíň. Druhé číslo násobí rozlišení úrovně.
const SCHODY = [['vysoka', 1], ['vysoka', 0.8], ['stredni', 0.9], ['stredni', 0.75], ['nizka', 1], ['nizka', 0.8]];
const SLABE_OD = 2, POMALE = 45;

/** @param minule stupeň, na kterém automatika skončila minule: zkusí se o jeden lepší, třeba tehdy jen něco běželo vedle */
export function novaKvalita(volba, slabe = false, minule = 0) {
  const od = slabe ? SLABE_OD : 0;
  return { auto: volba === 'auto', volba, od, i: Math.min(SCHODY.length - 1, Math.max(od, minule - 1)), prvni: 0, zamceno: false, preskoc: true };
}
export const uroven = (k) => (k.auto ? SCHODY[k.i] : [k.volba, 1]);

/** Dostane změřené snímky za sekundu, vrátí true, když se má kvalita změnit. */
export function zmerFps(k, fps) {
  if (!k.auto || k.zamceno) return false;
  if (k.preskoc) { k.preskoc = false; return false; }   // hned po změně se překládají shadery, to se nepočítá
  if (fps >= POMALE) return false;
  k.prvni ||= fps;
  if (k.i < SCHODY.length - 1) { k.i++; k.preskoc = true; return true; }
  k.zamceno = true;
  // ani nejnižší kvalita nepomohla: brzdí něco jiného (úsporný režim baterie), tak ať je hra aspoň hezká
  if (fps < k.prvni * 1.15) { k.i = Math.min(k.od + 1, SCHODY.length - 1); return true; }
  return false;
}
/** Hustota bodů pro vykreslování. */
export function hustotaBodu(k, dpr = 1) { const [u, m] = uroven(k), U = UROVNE[u]; return Math.max(0.5, Math.min(dpr, U.strop) * U.nasobek * m); }

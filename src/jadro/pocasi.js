// Počasí závodu. Déšť jen ubere přilnavost všem autům stejně, kreslení je v src/kresleni/pocasi.js.
import { nahoda } from './matika.js';

/** Násobek přilnavosti na mokré silnici (1 = sucho, 0.4 = led). */
export const MOKRO = 0.8;
/** Jak často při náhodném počasí prší. */
export const SANCE = 0.3;

/** @param volba 'nahodne' | 'sucho' | 'dest' @param prsi jestli na trati vůbec může pršet */
export function vyberPocasi(volba, prsi, seminko) {
  if (!prsi || volba === 'sucho') return 'sucho';
  return volba === 'dest' || nahoda(seminko * 31 + 7)() < SANCE ? 'dest' : 'sucho';
}

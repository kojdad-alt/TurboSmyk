// Řízení náklonem telefonu a posuvníkem: převod na zatáčení -1 (vlevo) až +1 (vpravo).
import { omez } from './matika.js';
const RAD = Math.PI / 180;

/** Kolik stupňů náklonu je plné zatočení a kolik se nepočítá, aby auto na rovince nekličkovalo. */
export const PLNY_NAKLON = 24, KLID_NAKLON = 2.5;

/**
 * Bere jen to, o kolik je jeden okraj displeje výš než druhý, takže nezáleží na tom, jak moc má hráč telefon položený.
 * @param beta @param gamma z události deviceorientation ve stupních @param uhel screen.orientation.angle (0, 90, 180, 270)
 */
export function naklonNaZatac(beta, gamma, uhel) {
  const b = beta * RAD, g = gamma * RAD, u = uhel * RAD;
  // směr „nahoru“ v souřadnicích telefonu, promítnutý na pravý okraj displeje
  const nahoru = -Math.cos(b) * Math.sin(g) * Math.cos(u) - Math.sin(b) * Math.sin(u);
  const st = Math.asin(omez(nahoru, -1, 1)) / RAD, vel = Math.max(0, Math.abs(st) - KLID_NAKLON) / (PLNY_NAKLON - KLID_NAKLON);
  return -Math.sign(st) * Math.min(1, vel) || 0;
}
/** Palec na posuvníku: krajních 18 % už je plné zatočení, uprostřed je malý klid. */
export function palecNaZatac(x, stred, sirka) {
  const v = (x - stred) / (sirka / 2 * 0.82), a = Math.abs(v);
  return a < 0.07 ? 0 : Math.sign(v) * Math.min(1, (a - 0.07) / 0.93);
}

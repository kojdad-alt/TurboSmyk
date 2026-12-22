// Řidič soupeře: míří na bod před sebou, hlídá rychlost do zatáčky, v prudkých driftuje a na rovinkách pouští nitro.
import { omez, uhel, nahoda } from './matika.js';

/** @param um 0..1: jak dobrý řidič je (rychlost v zatáčkách, přesnost, práce s nitrem) */
export function novySouper(um = 0.7, seminko = 1) {
  const r = nahoda(seminko);
  return { um, linka: (r() - 0.5) * 6, faze: r() * 6, chyba: 0, zaseknuty: 0, couva: 0, driftDo: 0 };
}

export function ridSoupere(o, a, trat, cas, tahoun = 1) {
  const m = a.misto ?? trat.najdi(a.x, a.z), v = Math.max(8, a.rychlost);
  // nejprudší zatáčka na příštích metrech (co mám ještě čas ubrzdit)
  let nej = 0, kde = 0;
  for (let d = 4; d < 18 + v * 1.25; d += 5) {
    const k = trat.bod(m.s + d).krivost;
    if (Math.abs(k) > Math.abs(nej)) { nej = k; kde = d; }
  }
  // stopa: před zatáčkou ven, v ní dovnitř (kladná křivost = vlevo, kladný bok = vlevo)
  const pul = m.sirka / 2 - 2.6, sila = omez(Math.abs(nej) * 45, 0, 1);
  const dovnitr = Math.sign(nej) * pul * (kde < v * 0.55 ? 0.75 : -0.45) * sila;
  const vlnka = Math.sin(cas * 0.5 + o.faze) * (1 - o.um) * 2.2;
  const cil = trat.bod(m.s + 7 + v * 0.42, omez(dovnitr + o.linka * (1 - sila * 0.6) + vlnka, -pul, pul));
  // v driftu míří kapota schválně dovnitř, rozhoduje proto hlavně směr pohybu
  const odchylka = uhel(Math.atan2(cil.x - a.x, cil.z - a.z) - a.pohyb - uhel(a.smer - a.pohyb) * (a.drift ? 0.12 : 0.45));
  let zatac = omez(-odchylka * 2.6, -1, 1);

  // auto, které se hůř stáčí, musí do zatáčky pomaleji
  const toceni = (1.18 + 0.34 * o.um) * tahoun * (0.45 + 0.55 * a.typ.zataceni / 1.75);
  const doZatacky = Math.abs(nej) > 0.004 ? toceni / Math.abs(nej) : 999;
  const brzdna = Math.max(0, kde - 6);
  const smi = Math.sqrt(doZatacky ** 2 + 2 * a.typ.brzdy * 0.55 * brzdna);
  let plyn = a.rychlost < smi ? 1 : 0, brzda = a.rychlost > smi + 4 ? 0.8 : 0;

  const chceDrift = Math.abs(nej) * v > 0.95 && kde < v * 0.5 && a.rychlost > 24 && !a.mimo;
  if (chceDrift && !a.drift && Math.sign(-nej) === Math.sign(zatac) && Math.abs(zatac) > 0.3) o.driftDo = cas + 0.35 + 1.4 * o.um;
  let drift = cas < o.driftDo && (a.drift === 0 || Math.abs(nej) * v > 0.55);
  if (a.drift && Math.sign(zatac) !== a.drift && Math.abs(odchylka) > 0.25) drift = false;

  const nitro = o.um > 0.35 && a.nitro > 0.3 * (1.3 - o.um) && Math.abs(nej) < 0.008 && !a.mimo && a.rychlost > 25;

  // zaseknutí u zdi: chvíli couvat a zatočit zpátky k ose
  if (Math.abs(a.rychlost) < 3 && plyn) o.zaseknuty += 1 / 60; else o.zaseknuty = Math.max(0, o.zaseknuty - 1 / 60);
  if (o.zaseknuty > 0.9) { o.couva = cas + 0.9; o.zaseknuty = 0; }
  if (cas < o.couva) return { plyn: 0, brzda: 1, zatac: -zatac, drift: false, nitro: false };
  return { plyn: plyn * Math.min(1, tahoun), brzda, zatac, drift, nitro };
}

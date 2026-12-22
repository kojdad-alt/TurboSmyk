// Řidič soupeře: vede auto po stopě, hlídá rychlost do zatáčky, v prudkých driftuje a na rovinkách pouští nitro.
import { omez, uhel, nahoda, hladce, michej } from './matika.js';
import { DRIFT, zataceniPri } from './auto.js';
import { lakadlo } from './objekty.js';
import { vlecnik } from './vak.js';

/** @param um 0..1: jak dobrý řidič je (rychlost v zatáčkách, přesnost, práce s driftem a nitrem) */
export function novySouper(um = 0.7, seminko = 1) {
  const r = nahoda(seminko);
  return { um, linka: (r() - 0.5) * 6, faze: r() * 6, zaseknuty: 0, couva: 0 };
}

/** Kudy objet auta přede mnou: posune zamýšlený bok na tu stranu, kde je víc místa (nebo kde už skoro jsem). */
function objed(a, m, bok, auta, trat, pul, tahne) {
  let nejbliz = Infinity;
  for (const b of auta) {
    if (b === a || !b.misto) continue;
    const d = ((b.misto.s - m.s + trat.delka * 1.5) % trat.delka) - trat.delka / 2, dohani = a.rychlost - b.rychlost;
    if (d < 1.5 || d > 10 + Math.max(0, dohani) * 1.6 || d > nejbliz || Math.abs(b.misto.bok - bok) > 3.1 || dohani < -3 || b === tahne) continue;
    nejbliz = d;
    const vedle = m.bok - b.misto.bok, strana = Math.abs(vedle) > 0.8 ? Math.sign(vedle) : -Math.sign(b.misto.bok) || 1;
    bok = b.misto.bok + strana * 3.3;
    if (Math.abs(bok) > pul + 0.8) bok = b.misto.bok - strana * 3.3;
  }
  // kdo jede vedle mě, toho nevytlačím: dál než k němu nejedu
  for (const b of auta) {
    if (b === a || !b.misto) continue;
    const d = ((b.misto.s - m.s + trat.delka * 1.5) % trat.delka) - trat.delka / 2, vedle = b.misto.bok - m.bok, st = Math.sign(vedle);
    if (Math.abs(d) < 5 && Math.abs(vedle) < 6 && (bok - b.misto.bok) * st > -2.5) bok = b.misto.bok - st * 2.6;
  }
  return bok;
}

/** @param okoli {{auta?:object[], objekty?:object[]}} ostatní auta, kterým se má vyhnout, a šipky s kanystry, které má sbírat */
export function ridSoupere(o, a, trat, cas, tahoun = 1, okoli = null) {
  const m = a.misto ?? trat.najdi(a.x, a.z), T = a.typ, v = Math.max(8, a.rychlost);
  // co je přede mnou: nejprudší místo a rychlost, na kterou se dá do každého místa včas ubrzdit
  // slabší řidič ubírá dřív a na rovince nejde úplně naplno; auto, které se hůř stáčí, musí do zatáčky pomaleji
  const ostre = T.driftToceni ?? 1, toceni = (0.84 + 0.82 * o.um) * tahoun * (0.6 * ostre + 0.4 * T.zataceni / 1.75);
  let nej = 0, kde = 0, smi = o.um > 0.9 ? 999 : T.max * (0.81 + 0.2 * o.um) * tahoun * (a.nitroJede || a.turbo > 0 || a.vakTah > 0 ? 1.25 : 1), brzy = 0;
  const V = (d) => trat.vzorky[(Math.round((m.s + d) / trat.krok) + trat.pocet) % trat.pocet], K = (d) => V(d).krivost;
  for (let d = 2; d < 16 + v * 1.4; d += 4) {
    // průměr přes kus trati: krátkou zatáčku auto uřízne, takže není tak ostrá, jak vypadá
    const k = (K(d - 5) + K(d + 3) + K(d + 11)) / 3, q = Math.abs(k);
    if (q > Math.abs(nej) * 1.05) { nej = k; kde = d; }
    if (d < v * 0.4 && q > Math.abs(brzy)) brzy = k;
    if (q > 0.004) smi = Math.min(smi, Math.sqrt((toceni * michej(0.6, 1, V(d).povrch * a.povrch) * (1 / q + 1.2)) ** 2 + 2 * T.brzdy * m.povrch * a.povrch * 0.6 * Math.max(0, d - 5)));
  }
  // stopa: před zatáčkou ven, v ní dovnitř (kladná křivost = vlevo, kladný bok = vlevo)
  const pul = m.sirka / 2 - 2.6, sila = omez(Math.abs(nej) * 45, 0, 1);
  const dovnitr = Math.sign(nej) * pul * michej(-0.5, 0.72, hladce(v * 0.95, v * 0.4, kde)) * sila;
  const vlnka = Math.sin(cas * 0.5 + o.faze) * (1 - o.um) * 2.2;
  let bok = omez(dovnitr + o.linka * (1 - sila * 0.6) + vlnka, -pul, pul);
  const lak = okoli?.objekty && !a.drift ? lakadlo(okoli.objekty, a, trat, o.um, o.faze, okoli.auta) : null;
  const pred = !lak && sila < 0.5 && o.um > 0.3 && okoli?.auta ? vlecnik(a, okoli.auta, trat) : null;
  if (lak) bok = lak.bok; else if (pred) bok = pred.misto.bok;
  if (okoli?.auta) bok = omez(objed(a, m, bok, okoli.auta, trat, pul, pred), -pul - 0.8, pul + 0.8);
  const vyhled = 7 + v * 0.4, cil = trat.bod(m.s + vyhled, bok);
  // o kolik musí dráha za vteřinu zatočit, aby auto cílem projelo (kladně vpravo)
  const odchylka = uhel(Math.atan2(cil.x - a.x, cil.z - a.z) - a.pohyb), chci = -2 * Math.sin(omez(odchylka, -1.5, 1.5)) * v / Math.max(6, Math.hypot(cil.x - a.x, cil.z - a.z));

  // dráha se za kapotou opožďuje, nejvíc v driftu: volant proto míří o kus dál, než kolik je zrovna potřeba
  const toci = -a.smyk * a.prilTed * m.povrch, vol = toci + (chci - toci) * 2;

  // drift: jen když obyčejné zatáčení nestačí a zatáčka už je tady; pustí se, až když je potřeba jet skoro rovně
  const grip = zataceniPri(T, v), kam = Math.sign(chci);
  let drift = a.drift !== 0;
  if (!drift) drift = o.um > 0.28 && !a.mimo && a.rychlost > 24 && Math.abs(brzy) * v > grip * 0.86 && Math.abs(chci) > grip * 0.6 && kam === -Math.sign(brzy);
  else if (vol * a.drift < -0.3 || (Math.abs(brzy) * v < 0.42 && a.stupen > 0)) drift = false;
  const zatac = omez(a.drift && drift ? a.drift * (vol * a.drift / ostre - DRIFT.zaklad) / DRIFT.volant : drift ? kam : chci / grip, -1, 1);

  const plyn = a.rychlost < smi ? 1 : 0, brzda = a.rychlost > smi + 3 ? 0.8 : 0;
  const nitro = o.um > 0.35 && a.nitro > 0.3 * (1.3 - o.um) && Math.abs(nej) < 0.008 && !a.mimo && a.rychlost > 25;

  // zaseknutí u zdi: chvíli couvat a zatočit zpátky k ose
  if (Math.abs(a.rychlost) < 3 && plyn) o.zaseknuty += 1 / 60; else o.zaseknuty = Math.max(0, o.zaseknuty - 1 / 60);
  if (o.zaseknuty > 0.9) { o.couva = cas + 0.9; o.zaseknuty = 0; }
  if (cas < o.couva) return { plyn: 0, brzda: 1, zatac: -zatac, drift: false, nitro: false };
  return { plyn: plyn * Math.min(1, tahoun), brzda, zatac, drift, nitro };
}

// Věci na trati: šipky, které dají krátké turbo, a kanystry, které dolijí nitro a za chvíli se vrátí.
// V datech trati: objekty: [{ typ: 'sipky', s: metry od startu, bok }, { typ: 'nitro', s, bok: [-4, 0, 4] }]. Bez nich se rozmístí samy.
import { zapalTurbo } from './auto.js';
import { omez } from './matika.js';

export const SIPKY = { pul: 4.6, sirka: 2.4, turbo: 0.9, stupen: 2 };
/** Tak daleko před čárou stojí auto v jízdě na čas (viz zavod.js), hned u něj šipka být nemá. */
const ROZJEZD = 120;
export const NITRO = { dosah: 2.3, dolije: 0.24, navrat: 6 };

/** Rozmístí objekty podle tvaru trati: šipky na výjezdu ze zatáčky na vnější straně, řada kanystrů na rovinkách. */
export function rozmisti(trat) {
  const v = trat.vzorky, N = trat.pocet, K = (i) => v[((i % N) + N) % N].krivost, rovne = (i) => Math.abs(K(i)) < 0.0115, ven = [];
  let od = 0;
  while (od < N && rovne(od)) od++;   // začít v zatáčce, ať se rovinka přes start nerozdělí
  if (od === N) return [];
  let minule = -Infinity, nitro = -Infinity, sipka = -Infinity;
  const pridej = (typ, kde, vnejsi) => {
    const s = ((kde % trat.delka) + trat.delka) % trat.delka, pul = trat.bod(s).sirka / 2;
    // na roštu a těsně za startem nic není, ať tam první nevysbírá všechno zadarmo
    if (kde - minule < 58 || s < 70 || s > trat.delka - 55 || Math.abs(s - trat.delka + ROZJEZD) < 22) return false;
    ven.push(typ === 'sipky' ? { typ, s, bok: vnejsi * (pul - SIPKY.sirka - 1.4) * 0.65 } : { typ, s, bok: pul > 6 ? [-pul * 0.58, 0, pul * 0.58] : [-pul * 0.45, pul * 0.45] });
    minule = kde; return true;
  };
  for (let i = od + 1; i <= od + N; i++) {
    if (!rovne(i) || rovne(i - 1)) continue;
    let k = i; while (rovne(k)) k++;
    const zac = i * trat.krok, d = (k - i) * trat.krok, vnejsi = -Math.sign(K(i - 1)) || 1;
    if (d < 24) continue;
    // turbo těsně před ostrou zatáčkou by auto jen vyhodilo z trati
    let volno = 0; while (volno < 90 && Math.abs(K(i + Math.round((8 + volno) / trat.krok))) < 1 / 42) volno += trat.krok;
    const kde = zac + omez(d * 0.35, 8, 26);
    if (volno >= 52 && kde - sipka > 110 && pridej('sipky', kde, vnejsi)) sipka = kde;
    for (let x = zac + d * 0.45; x < zac + d - 8; x += 12) if (x - nitro > 130 && pridej('nitro', x, 0)) nitro = x;
  }
  return ven;
}

/** Objekty pro jeden závod. Stejná trať dá vždy stejné pořadí, kreslení se na něj spoléhá. */
export function vytvorObjekty(trat) {
  return (trat.def.objekty ?? rozmisti(trat)).flatMap((o) => [o.bok ?? 0].flat().map((bok) => {
    const p = trat.bod(o.s, bok), s = ((o.s % trat.delka) + trat.delka) % trat.delka;
    return { typ: o.typ, s, bok, x: p.x, y: p.y, z: p.z, smer: p.smer, chybi: 0 };
  }));
}

/** O kolik metrů po trati je `do` před `od` (záporně = za ním). */
const vpred = (trat, od, kam) => { const d = (kam - od + trat.delka * 1.5) % trat.delka; return d - trat.delka / 2; };

export function krokObjekty(objekty, auta, trat, dt) {
  for (const o of objekty) if (o.chybi > 0) o.chybi = Math.max(0, o.chybi - dt);
  for (const a of auta) {
    let na = null;
    if (a.veVzduchu < 0.12 && a.misto) for (const o of objekty) {
      if (o.typ === 'sipky') {
        if (Math.abs(a.misto.bok - o.bok) > SIPKY.sirka + 0.7 || Math.abs(vpred(trat, a.misto.s, o.s)) > SIPKY.pul) continue;
        na = o;
        if (a.naSipce !== o && a.rychlost > 0) zapalTurbo(a, SIPKY.turbo, SIPKY.stupen, 'sipky');
      } else if (o.chybi === 0 && (a.x - o.x) ** 2 + (a.z - o.z) ** 2 < NITRO.dosah ** 2 && Math.abs(a.y - o.y) < 3) {
        o.chybi = NITRO.navrat; a.nitro = Math.min(1, a.nitro + NITRO.dolije);
        a.udalosti.push({ typ: 'nitro', objekt: o });
      }
    }
    a.naSipce = na;
  }
}

/**
 * Za čím má soupeř zajet: vrátí objekt, na který se dá bez trhnutí volantem dosáhnout, nebo null.
 * @param um 0..1 slabší řidič si všimne jen něčeho
 */
export function lakadlo(objekty, a, trat, um = 1, osobnost = 0, auta = []) {
  const m = a.misto; if (!m || !objekty) return null;
  const dal = 16 + a.rychlost * 0.75; let nej = null, cena = Infinity;
  for (let i = 0; i < objekty.length; i++) {
    const o = objekty[i], d = vpred(trat, m.s, o.s), b = Math.abs(o.bok - m.bok);
    if (d < 3 || d > dal || b > 1.2 + d * 0.2 || o.chybi > d / Math.max(20, a.rychlost) || (o.typ === 'nitro' && a.nitro > 0.85)) continue;
    if (Math.abs(Math.sin(i * 12.9 + osobnost * 7.7)) > 0.3 + 0.8 * um) continue;
    // někdo je k tomu blíž nebo mi stojí v cestě
    if (auta.some((x) => { if (x === a || !x.misto) return false; const p = vpred(trat, m.s, x.misto.s); return p > -4 && p < d && Math.abs(x.misto.bok - o.bok) < Math.min(3.2, b + 1); })) continue;
    const c = b * 4 + d * 0.25 - (o.typ === 'sipky' ? 6 : 0);
    if (c < cena) { cena = c; nej = o; }
  }
  return nej;
}

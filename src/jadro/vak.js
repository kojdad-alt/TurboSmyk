// Vzduchový vak: kdo se chvíli drží těsně za jiným autem, toho jeho závětří vtáhne dopředu a může předjet.
import { omez, uhel } from './matika.js';

/** Dosah závětří v metrech, za jak dlouho se vak nabije a jak dlouho potom táhne. */
export const VAK = { od: 2.5, do: 24, nabiti: 1.1, tah: 1.5, minRychlost: 32 };

/** Jak dobře auto `a` sedí v závětří auta `b`: 0 = vůbec, 1 = těsně za ním. */
export function zavetri(a, b) {
  if (a === b || b.rychlost < VAK.minRychlost || a.rychlost < VAK.minRychlost || Math.abs(a.y - b.y) > 2.5 || Math.abs(uhel(a.pohyb - b.pohyb)) > 0.4) return 0;
  const s = Math.sin(b.pohyb), c = Math.cos(b.pohyb), dx = b.x - a.x, dz = b.z - a.z, d = dx * s + dz * c, bok = Math.abs(dx * c - dz * s);
  if (d < VAK.od || d > VAK.do) return 0;
  // závětří se za autem trochu rozšiřuje a slábne
  const sirka = 1.5 + d * 0.05;
  return bok > sirka ? 0 : (1 - 0.55 * d / VAK.do) * (1 - 0.4 * bok / sirka);
}

export function krokVaku(auta, dt) {
  for (const a of auta) {
    a.vak ??= 0;
    let nej = 0;
    if (a.vakTah === 0 && a.veVzduchu < 0.2 && !a.mimo) for (const b of auta) nej = Math.max(nej, zavetri(a, b));
    a.vZavetri = nej > 0;
    a.vak = omez(a.vak + (nej ? dt / VAK.nabiti * nej * 1.25 : -dt * 1.6), 0, 1);
    if (a.vak === 1) { a.vak = 0; a.vakTah = VAK.tah; a.udalosti.push({ typ: 'vak' }); }
  }
}

/** Za kým se má soupeř na rovince zařadit, aby se svezl v závětří. */
export function vlecnik(a, auta, trat) {
  if (a.vakTah > 0 || a.rychlost < VAK.minRychlost || !a.misto) return null;
  let kdo = null, nej = 30;
  for (const b of auta) {
    if (b === a || !b.misto || b.rychlost < VAK.minRychlost || b.mimo) continue;
    const d = ((b.misto.s - a.misto.s + trat.delka * 1.5) % trat.delka) - trat.delka / 2;
    // moc rychle dojíždím = rovnou předjet, brzdit se kvůli tomu nebude
    if (d > 6 && d < nej && a.rychlost - b.rychlost < 7 && Math.abs(b.misto.bok - a.misto.bok) < 1.5 + d * 0.16) { nej = d; kdo = b; }
  }
  return kdo;
}

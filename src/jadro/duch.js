// Záznam nejlepšího kola a jeho přehrání jako „duch“. Ukládá se poloha desetkrát za vteřinu, ne vstupy hráče:
// kdyby se později změnila fyzika, starý záznam pojede pořád správně.
import { uhel, omez } from './matika.js';

/** Jeden vzorek za tolik kroků fyziky (6 kroků po 1/60 s = 0,1 s). */
export const KROKU = 6;
const VZOREK = KROKU / 60, CISEL = 5, DO_CASU = 180;
// 5 cm v půdorysu, 2 cm ve výšce, necelá setina stupně ve směru; všechno se vejde do 16 bitů
const MX = 20, MY = 50, MU = 10000;

/** Otisk tvaru trati. Když se trať přestaví, staré duchy ani medaile na ni nesedí. */
export function otiskTrati(def) {
  let h = 2166136261;
  for (const c of JSON.stringify([def.body, def.sirka ?? 15, def.okraj ?? 8])) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

const doTextu = (cisla) => {
  const b = new Uint8Array(Int16Array.from(cisla).buffer); let s = '';
  for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096));
  return btoa(s);
};
const zTextu = (t) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer, 0, b.length >> 1); };

/** Zapisovač jednoho kola. `od` = kolik času z kola už uběhlo ve chvíli prvního vzorku. */
export function novyZaznam(od = 0) {
  const cisla = [];
  let n = 0;
  const zapis = (a) => cisla.push(omez(a.x * MX, -32767, 32767), omez(a.y * MY, -32767, 32767), omez(a.z * MX, -32767, 32767), uhel(a.smer) * MU, a.drift + 1 + (a.nitroJede ? 4 : 0) + (a.turbo > 0 ? 8 : 0));
  return {
    /** Volá se po každém kroku fyziky. */
    krok(a) { if (n++ % KROKU === 0 && cisla.length < (DO_CASU / VZOREK) * CISEL) zapis(a); },
    hotovo: (cas) => ({ v: 1, cas, od, data: doTextu(cisla) }),
  };
}

/** Přehrávač. Vrátí null, když záznam chybí, je poškozený nebo patří k jinému tvaru trati. */
export function nactiDucha(zaznam, trat) {
  if (zaznam?.v !== 1 || !(zaznam.cas > 0) || typeof zaznam.data !== 'string') return null;
  if (zaznam.otisk && zaznam.otisk !== otiskTrati(trat.def)) return null;
  let d; try { d = zTextu(zaznam.data); } catch { return null; }
  const n = Math.floor(d.length / CISEL), od = zaznam.od ?? 0;
  if (n < 10) return null;
  // jak daleko od startu duch v každém vzorku byl; hodnota nikdy neklesá, aby šlo hledat půlením
  const draha = new Float64Array(n);
  for (let i = 0, m = { i: 0 }, minule = 0; i < n; i++) {
    m = trat.najdi(d[i * CISEL] / MX, d[i * CISEL + 2] / MX, m.i);
    const s = i < 3 && m.s > trat.delka / 2 ? 0 : i > n / 2 && m.s < trat.delka / 4 ? trat.delka : m.s;
    minule = draha[i] = Math.max(minule, s);
  }
  const x = (i, o) => d[((i + n) % n) * CISEL + o];
  // kolem startovní čáry nejsou vzorky stejně daleko od sebe, tam křivka nesedí a stačí úsečka
  const krivka = (i, t, o) => { const a = x(i - 1, o), b = x(i, o), c = x(i + 1, o), e = x(i + 2, o); return i < 1 || i > n - 3 ? b + (c - b) * t : 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); };

  return {
    cas: zaznam.cas, zaznam,
    /** Zapíše do `cil` polohu ducha v čase kola t. Po konci kola pokračuje zase od začátku (kolo je uzavřené). */
    misto(t, cil) {
      const zbytek = ((t % zaznam.cas) + zaznam.cas) % zaznam.cas, konec = zaznam.cas - (od + (n - 1) * VZOREK);
      let p = (zbytek - od) / VZOREK;
      // mezera mezi posledním vzorkem a čárou je kratší než ostatní
      if (p < 0) p = n - 1 + (konec + zbytek) / (konec + od || 1); else if (p > n - 1) p = n - 1 + ((p - n + 1) * VZOREK) / (konec + od || 1);
      const i = Math.floor(p) % n, f = p - Math.floor(p), znak = x(i, 4), s0 = x(i, 3) / MU;
      cil.x = krivka(i, f, 0) / MX; cil.z = krivka(i, f, 2) / MX; cil.y = (x(i, 1) + (x(i + 1, 1) - x(i, 1)) * f) / MY;
      cil.smer = uhel(s0 + uhel(x(i + 1, 3) / MU - s0) * f);
      cil.drift = (znak & 3) - 1; cil.nitro = !!(znak & 4); cil.turbo = !!(znak & 8);
      return cil;
    },
    /** Za jak dlouho od startu kola byl duch ve vzdálenosti s. Rozdíl proti času hráče = náskok nebo ztráta. */
    casNaDraze(s) {
      if (s <= draha[0]) return od * omez(s / (draha[0] || 1), 0, 1);
      let a = 0, b = n - 1;
      if (s >= draha[b]) { const t = od + b * VZOREK, zb = trat.delka - draha[b]; return zb > 0.01 ? t + (zaznam.cas - t) * omez((s - draha[b]) / zb, 0, 1) : zaznam.cas; }
      while (b - a > 1) { const c = (a + b) >> 1; if (draha[c] <= s) a = c; else b = c; }
      return od + (a + (s - draha[a]) / (draha[b] - draha[a] || 1)) * VZOREK;
    },
  };
}

// Čtení not a akordů z textu. Skladby jsou v src/data/skladby.js, hraje je src/hudba.js.
const TONY = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const AKORDY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7] };
/** Kolik šestnáctin má takt. */
export const TAKT = 16;

const tonina = (p, z) => TONY[p] + (z === '#' ? 1 : z === 'b' ? -1 : 0);

/** 'C#5' → číslo tónu (69 = komorní A). */
export function nota(jmeno) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(jmeno);
  if (!m) throw new Error(`Neznámá nota „${jmeno}“`);
  return 12 * (+m[3] + 1) + tonina(m[1], m[2]);
}
export const frekvence = (n) => 440 * 2 ** ((n - 69) / 12);

/** 'Bbmaj7' → { koren: 0..11, tony: [0..11, …] }. */
export function akord(jmeno) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(jmeno), druh = m && AKORDY[m[3]];
  if (!druh) throw new Error(`Neznámý akord „${jmeno}“`);
  const koren = (tonina(m[1], m[2]) + 12) % 12;
  return { koren, tony: druh.map((i) => (koren + i) % 12) };
}

/** Takt melodie: 'D5.3 A4.3 -.2' = nota.délka v šestnáctinách, '-' je pomlka. → [{ krok, nota, delka }] */
export function takt(text) {
  let krok = 0;
  const v = [];
  for (const kus of text.trim().split(/\s+/)) {
    const [j, d] = kus.split('.');
    if (j !== '-') v.push({ krok, nota: nota(j), delka: +d });
    krok += +d;
  }
  if (krok !== TAKT) throw new Error(`Takt „${text}“ má ${krok} šestnáctin místo ${TAKT}`);
  return v;
}

/** Akord rozložený do daného rozsahu; sousední akordy tak mění tóny jen o kousek a neskáčou. */
export function polozAkord(a, od) {
  return a.tony.map((t) => od + ((((t - od) % 12) + 12) % 12)).sort((x, y) => x - y);
}

/** Druhý hlas: nejvyšší tón akordu aspoň malou tercii pod melodií. */
export function podMelodii(n, a) {
  for (let k = n - 3; k > n - 12; k--) if (a.tony.includes(((k % 12) + 12) % 12)) return k;
  return n - 12;
}

/** Rozepíše skladbu na jednu řadu taktů. */
export function rozepis(s) {
  return s.poradi.flatMap((jm) => {
    const c = s.casti[jm], ak = c.akordy.trim().split(/\s+/);
    return ak.map((a, i) => ({
      cast: jm, prvni: i === 0, posledni: i === ak.length - 1, sude: i % 2 === 1,
      akord: akord(a), pristi: akord(ak[(i + 1) % ak.length]), melodie: c.melodie?.[i] ? takt(c.melodie[i]) : [], basa: c.basa, bici: c.bici, doprovod: c.doprovod,
    }));
  });
}

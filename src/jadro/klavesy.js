// Které klávesy co dělají. Každá akce má dvě místa, jedna klávesa patří nejvýš jedné akci. Klávesy se berou podle polohy
// (KeyboardEvent.code), takže WASD drží pohromadě i na jiném rozložení klávesnice.

export const VYCHOZI_KLAVESY = Object.freeze({
  plyn: ['ArrowUp', 'KeyW'], brzda: ['ArrowDown', 'KeyS'], vlevo: ['ArrowLeft', 'KeyA'], vpravo: ['ArrowRight', 'KeyD'],
  drift: ['Space', ''], nitro: ['ShiftLeft', 'KeyN'], zpet: ['KeyQ', ''], kamera: ['KeyC', ''], znovu: ['KeyR', ''], pauza: ['KeyP', ''], zvuk: ['KeyM', ''],
});
/** Levý a pravý Shift je pro hru jedna klávesa. */
export const sjednot = (kod) => (kod === 'ShiftRight' ? 'ShiftLeft' : kod);
/** Esc a Tab ovládají nabídky, zbytek patří prohlížeči: třeba Ctrl + W by uprostřed závodu zavřelo hru. */
export const smiSe = (kod) => typeof kod === 'string' && /^[A-Z][A-Za-z0-9]+$/.test(kod) && !/^(Escape|Tab|Control|Alt|Meta|OS|ContextMenu|PrintScreen|F\d|Unidentified|Fn|Power|Sleep|WakeUp|Browser|Launch|Media|Audio)/.test(kod);

/** Je to použitelné přiřazení z uložených dat? */
export function platneKlavesy(m) {
  if (m === null) return true;
  if (typeof m !== 'object' || Array.isArray(m)) return false;
  const videno = new Set();
  return Object.keys(VYCHOZI_KLAVESY).every((a) => Array.isArray(m[a]) && m[a].length === 2 && m[a].every((k) => k === '' || (smiSe(k) && !videno.has(k) && videno.add(k))));
}
/** Přiřadí klávesu ('' = smaže). Komu patřila, ten dostane výměnou tu původní, ať žádná akce nezůstane bez ovládání. */
export function prirad(mapa, akce, misto, kod) {
  const m = Object.fromEntries(Object.entries(mapa).map(([a, k]) => [a, [...k]])), stara = m[akce][misto];
  if (kod) for (const k of Object.values(m)) { const i = k.indexOf(kod); if (i >= 0) k[i] = k === m[akce] ? stara : k[1 - i] ? '' : stara; }
  m[akce][misto] = kod;
  return m;
}
/** { ArrowUp: 'plyn', … } pro rychlé hledání při stisku. */
export const podleKodu = (mapa) => Object.fromEntries(Object.entries(mapa).flatMap(([a, k]) => k.filter(Boolean).map((x) => [x, a])));

const ZNAKY = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', CapsLock: 'Caps', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num /', NumpadDecimal: 'Num ,', NumpadEnter: 'Num Enter', PageUp: 'PgUp', PageDown: 'PgDn' };
/** Popisek klávesy; `rozlozeni` je mapa z prohlížeče, aby na francouzské klávesnici stálo Z místo W. */
export function nazevKlavesy(kod, rozlozeni = null, mezernik = 'Mezerník') {
  if (!kod) return ''; if (kod === 'Space') return mezernik; if (ZNAKY[kod]) return ZNAKY[kod];
  if (/^Digit\d$/.test(kod)) return kod.at(-1); if (/^Numpad\d$/.test(kod)) return 'Num ' + kod.at(-1);
  const z = rozlozeni?.get?.(kod); if (z?.trim()) return z.toUpperCase();
  return kod.replace(/^Key/, '');
}

import cs from './texty/cs.js';
import en from './texty/en.js';
export const JAZYKY = { cs, en };
const chci = new URLSearchParams(location.search).get('jazyk') ?? localStorage.getItem('smyk.jazyk') ?? navigator.language.slice(0, 2);
export let jazyk = JAZYKY[chci] ? chci : chci === 'sk' ? 'cs' : 'en';
document.documentElement.lang = jazyk;
export const t = (k) => JAZYKY[jazyk][k] ?? cs[k] ?? k;
/** Přepne jazyk za běhu. Texty, které se nepřekreslují samy, se poznají podle data-t (obsah) a data-t-popis (aria-label). */
export function zmenJazyk(j) {
  jazyk = document.documentElement.lang = j; try { localStorage.setItem('smyk.jazyk', j); } catch { /* soukromé okno */ }
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-t-popis]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.tPopis)); });
}
export const casText = (s) => { if (!Number.isFinite(s)) return '–:––.–––'; const m = Math.floor(s / 60), z = s - m * 60; return `${m}:${z.toFixed(3).padStart(6, '0')}`; };

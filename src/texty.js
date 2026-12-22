import cs from './texty/cs.js';
import en from './texty/en.js';
const JAZYKY = { cs, en };
const chci = new URLSearchParams(location.search).get('jazyk') ?? localStorage.getItem('smyk.jazyk') ?? navigator.language.slice(0, 2);
export const jazyk = JAZYKY[chci] ? chci : chci === 'sk' ? 'cs' : 'en';
export const t = (k) => JAZYKY[jazyk][k] ?? cs[k] ?? k;
export const casText = (s) => { if (!Number.isFinite(s)) return '–:––.–––'; const m = Math.floor(s / 60), z = s - m * 60; return `${m}:${z.toFixed(3).padStart(6, '0')}`; };

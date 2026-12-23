// Výběr trati v menu: pás karet s nakresleným obrysem, délkou a rekordem. Nová trať v datech = nová karta.
import { t, casText } from '../texty.js';
import { TRATE } from '../data/trate.js';
import { vytvorTrat } from '../jadro/trat.js';
import { PROSTREDI } from '../kresleni/barvy.js';

const css = (b) => (typeof b === 'string' ? b : '#' + (b >>> 0).toString(16).padStart(6, '0'));
const W = 120, H = 72, OKRAJ = 9, hotove = new Map();

/** Obrys trati do SVG a její délka. Otočení je stejné jako na minimapě za jízdy. */
function obrys(def) {
  if (hotove.has(def.id)) return hotove.get(def.id);
  const tr = vytvorTrat(def), x = tr.vzorky.map((v) => v.x), z = tr.vzorky.map((v) => v.z), x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z);
  const m = Math.min((W - 2 * OKRAJ) / (x1 - x0), (H - 2 * OKRAJ) / (z1 - z0));
  const M = (a, b) => `${(W / 2 - (a - (x0 + x1) / 2) * m).toFixed(1)} ${(H / 2 - (b - (z0 + z1) / 2) * m).toFixed(1)}`;
  const d = 'M' + tr.vzorky.filter((_, i) => i % 4 === 0).map((v) => M(v.x, v.z)).join('L') + 'Z', s = tr.vzorky[0], k = 5.5 / m;
  const v = { delka: tr.delka, svg: `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="stin" d="${d}"/><path class="osa" d="${d}"/><path class="start" d="M${M(s.x + s.nx * k, s.z + s.nz * k)}L${M(s.x - s.nx * k, s.z - s.nz * k)}"/></svg>` };
  hotove.set(def.id, v);
  return v;
}

/** Jedna karta trati. @param popis {(trat:{delka:number}) => string} spodní řádek */
export function karta(def, popis, znacka = '', atributy = '', prvek = 'button') {
  const o = obrys(def), P = PROSTREDI[def.prostredi] ?? PROSTREDI.louka;
  return `<${prvek} class="karta" ${atributy} style="--nebe:${css(P.obloha[1])};--obzor:${css(P.obloha[2])};--zem:${css(P.karta ?? P.zem[0])}">
      ${o.svg}${znacka}<b>${t('trat_' + def.id)}</b><small>${popis(o)}</small></${prvek}>`;
}

/** @param rekord {(id:string) => number} nejlepší kolo na trati, 0 = ještě žádné @param znacka {(id:string) => string} obrázek do rohu karty */
export function kartyTrati(vybrana, rekord, znacka = () => '') {
  const km = (d) => (d / 1000).toFixed(1).replace('.', t('desetinna')) + ' km';
  const sipka = (kam, znak, popis) => `<button data-posun="${kam}" tabindex="-1" aria-label="${t(popis)}">${znak}&#xFE0E;</button>`;
  return `<div class="trate"><div class="tratHlava">${sipka(-1, '◀', 'predchozi')}<span>${t('trat')} <b class="kolikata"></b></span>${sipka(1, '▶', 'dalsi')}</div><div class="pas" role="group" aria-label="${t('trat')}" data-skupina>${TRATE.map((def) => {
    const r = rekord(def.id);
    return karta(def, (o) => `<i>${km(o.delka)}</i><i>${r ? casText(r) : t('bezRekordu')}</i>`, znacka(def.id), `data-akce="trat" data-hodnota="${def.id}" aria-pressed="${def.id === vybrana}"`);
  }).join('')}</div></div>`;
}

/** Posune pás na vybranou kartu a napíše, kolikátá je. Na šířku se jich vejde jen pár a hráč by o zbytku nevěděl. */
export function srovnejKarty(koren, behavior = 'smooth') {
  const pas = koren.querySelector('.pas'), k = pas?.querySelector('[aria-pressed="true"], [aria-current]'), cislo = koren.querySelector('.kolikata');
  if (!k) return;
  pas.scrollTo({ left: k.offsetLeft - (pas.clientWidth - k.offsetWidth) / 2, behavior });
  if (cislo) cislo.textContent = `${[...pas.children].indexOf(k) + 1}/${pas.children.length}`;
}

/** Oživí pás: vybraná karta je vždy vidět, najetí šipkou nebo páčkou trať rovnou ukáže, kolečko myši posouvá do strany. */
export function ozivKarty(koren, zmen) {
  const pas = koren.querySelector('.pas');
  if (!pas) return;
  srovnejKarty(koren, 'instant');
  koren.querySelectorAll('[data-posun]').forEach((b) => b.addEventListener('click', () => { const K = [...pas.children], i = K.findIndex((k) => k.getAttribute('aria-pressed') === 'true'); K[(i + +b.dataset.posun + K.length) % K.length].click(); }));
  let ceka = 0;
  pas.addEventListener('focusin', (e) => {
    const k = e.target.closest('.karta');
    clearTimeout(ceka);
    // chvilka čekání, ať se při rychlém přejíždění nestaví každá trať po cestě
    ceka = setTimeout(() => { if (document.activeElement === k) zmen(k.dataset.hodnota); }, 260);
  });
  pas.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) pas.scrollBy({ left: e.deltaY, behavior: 'instant' }); }, { passive: true });
}

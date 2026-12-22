// Jak vypadají mince: ikona, stav a panel výdělku na obrazovce výsledků.
import { t } from '../texty.js';
import { el } from './hud.js';

export const MINCE = '<svg class="ikonaMince" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="10" fill="#a86a00"/><circle cx="12" cy="11.4" r="10" fill="#ffc400"/><circle cx="12" cy="11.4" r="7.6" fill="none" stroke="#d99a00" stroke-width="1.4"/><path d="M8.2 7h8.6l-.7 2.6h-3L11.4 16H8.6l1.7-6.4H7.5z" fill="#8a5600"/></svg>';
export const stavMinci = (n) => `<span class="mince" aria-label="${n} ${t('minci')}">${MINCE}<b>${n}</b></span>`;

/** Popis řádku; {n} se doplní počtem nebo umístěním. */
const popis = (r) => (r.klic === 'medaile' ? t('medaile' + r.n) : t('za_' + r.klic).replace('{n}', r.n));

/** @param dalsi nejlevnější auto, které hráč nemá, nebo null */
export function panelVydelku(radky, mince, dalsi, doGaraze) {
  const celkem = radky.reduce((s, r) => s + r.mince, 0), chybi = dalsi ? dalsi.cena - mince : 0, jmeno = dalsi && t('auto_' + dalsi.id);
  return el(`<aside class="vydelek" aria-label="${t('vydelek')}"><p class="kolik">${MINCE}<b data-do="${celkem}">+${celkem}</b></p>
    <dl>${radky.map((r) => `<dt>${popis(r)}</dt><dd>+${r.mince}</dd>`).join('')}</dl>
    ${dalsi ? `<div class="kDalsimu ${chybi > 0 ? '' : 'mas'}"><p>${(chybi > 0 ? t('chybiNa') : t('masNa')).replace('{auto}', `<b>${jmeno}</b>`).replace('{n}', `<b>${chybi}</b>`)}</p>${chybi > 0 ? `<div class="kolik2"><i style="--v:${Math.min(1, mince / dalsi.cena).toFixed(3)}"></i></div>` : doGaraze ? `<button class="cudl" data-akce="garaz"><span>${t('doGaraze')}</span></button>` : ''}</div>` : ''}</aside>`);
}

/** Naběhne číslo od nuly, ať je vidět, že něco přibylo. */
export function pocitej(e, cinknuti, delka = 850) {
  const cil = +e.dataset.do, od = performance.now(); let minule = 0;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.textContent = '+0';
  const krok = () => {
    const p = Math.min(1, (performance.now() - od) / delka), n = Math.round(cil * (1 - (1 - p) ** 2)); e.textContent = '+' + n;
    if (n - minule >= cil / 7) { minule = n; cinknuti?.(); }
    if (p < 1 && e.isConnected) requestAnimationFrame(krok);
  };
  requestAnimationFrame(krok);
}

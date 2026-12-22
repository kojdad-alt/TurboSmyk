// Celá obrazovka a výzva k otočení telefonu. Na výšku hra běží taky, jen je v ní zatáčka vidět až na poslední chvíli.
import { t } from '../texty.js';
import { el } from './hud.js';

const samostatne = () => ['fullscreen', 'standalone'].some((d) => matchMedia(`(display-mode: ${d})`).matches);
/** iPhone celou obrazovku pro stránky neumí a nainstalovaná hra už ji má. */
export const umiCelou = () => !!document.fullscreenEnabled && (!samostatne() || !!document.fullscreenElement);
export const jeCela = () => !!document.fullscreenElement;
export const ROHY = '<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>';

export async function celaObrazovka(ano = !jeCela()) {
  try {
    if (!ano) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    navigator.keyboard?.lock?.(['Escape']).catch(() => {});   // Esc tak otevře pauzu; celou obrazovku zruší až podržení
    if (matchMedia('(pointer: coarse)').matches) await screen.orientation?.lock?.('landscape');
  } catch { /* prohlížeč to nedovolil, hraje se v okně */ }
}

/** @param poNavratu zavolá se, když hráč otočí telefon zpátky na šířku */
export function vytvorOtoceni(koren, { dotykovy, poNavratu }) {
  const naVysku = matchMedia('(orientation: portrait)'); let o = null, nechce = false, hlida = false;
  const zavri = () => { o?.remove(); o = null; };
  function zkontroluj() {
    if (!hlida || !naVysku.matches) { if (o) { zavri(); poNavratu?.(); } return; }
    if (o || nechce || !dotykovy) return;
    o = el(`<section class="obrazovka stred otoc"><svg viewBox="0 0 120 120" aria-hidden="true"><g><rect x="37" y="14" width="46" height="92" rx="7"/><path d="M53 97h14"/></g><path class="sipka" d="M96 34a44 44 0 0 1 8 26m0 0-9-7m9 7 8-8"/></svg>
      <h2>${t('otocTelefon')}</h2><p class="podtitul">${t('otocProc')}</p>
      <div class="radek">${umiCelou() && screen.orientation?.lock ? `<button class="cudl hlavni" data-otoc><span>${t('otocitZaMe')}</span></button>` : ''}<button class="cudl" data-vysku><span>${t('hratNaVysku')}</span></button></div></section>`);
    o.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('otoc' in b.dataset) celaObrazovka(true); else { nechce = true; zavri(); } });
    koren.append(o);
  }
  naVysku.addEventListener('change', zkontroluj);
  return { /** Hra má stát, dokud je výzva na obrazovce. */ get ceka() { return !!o; }, /** Hlídá se jen během závodu. */ hlidej(ano) { hlida = ano; zkontroluj(); } };
}

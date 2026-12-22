// Šikmý pruh, který přejede přes obraz. Schová okamžik, kdy se staví nová trať, aby nebylo vidět zaseknutí.
import { el } from './hud.js';
import { t } from '../texty.js';

export function vytvorPrechod(koren) {
  const p = el(`<div class="prechod"><i></i><b role="status" data-t="nacitam">${t('nacitam')}</b></div>`);
  koren.after(p);
  let casovac = 0, kolikaty = 0;
  /** Zakryje obraz, zavolá `zmena` (může vrátit slib) a zase odkryje. Nové volání nahradí to, které ještě čeká. */
  return (zmena) => {
    const ja = ++kolikaty;
    clearTimeout(casovac);
    p.className = 'prechod zakryj';
    casovac = setTimeout(async () => {
      const text = setTimeout(() => { if (ja === kolikaty) p.className = 'prechod zakryj nacita'; }, 450);
      try { await zmena(); } finally { clearTimeout(text); }
      if (ja !== kolikaty) return;
      casovac = setTimeout(() => { p.className = 'prechod odkryj'; casovac = setTimeout(() => { p.className = 'prechod'; }, 320); }, 50);
    }, 240);
  };
}

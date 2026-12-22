// Šikmý pruh, který přejede přes obraz. Schová okamžik, kdy se staví nová trať, aby nebylo vidět zaseknutí.
import { el } from './hud.js';

export function vytvorPrechod(koren) {
  const p = el('<div class="prechod" aria-hidden="true"><i></i></div>');
  koren.after(p);
  let casovac = 0;
  /** Zakryje obraz, zavolá `zmena` a zase odkryje. Nové volání nahradí to, které ještě čeká. */
  return (zmena) => {
    clearTimeout(casovac);
    p.className = 'prechod zakryj';
    casovac = setTimeout(() => {
      zmena();
      casovac = setTimeout(() => { p.className = 'prechod odkryj'; casovac = setTimeout(() => { p.className = 'prechod'; }, 320); }, 50);
    }, 240);
  };
}

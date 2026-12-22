// Řízení na dotyku jinak než šipkami: posuvník pod levým palcem, nebo náklon telefonu.
import { pri, nastaveni } from '../nastaveni.js';
import { naklonNaZatac, palecNaZatac } from '../jadro/naklon.js';
import { t } from '../texty.js';
import { el } from './hud.js';

/** @param koren obal dotykových tlačítek @param bezCidla zavolá se, když telefon náklon neposílá a jede se dál šipkami */
export function vytvorVolant(koren, { bezCidla }) {
  const e = el(`<div class="volant" aria-label="${t('nast_rizeni')}" data-t-popis="nast_rizeni"><i></i></div>`), knoflik = e.firstElementChild;
  let zpusob = 'tlacitka', hodnota = 0, prst = null, misto = null, slysel = false;
  koren.prepend(e);
  const nastav = (v) => { hodnota = v; knoflik.style.setProperty('--x', v.toFixed(3)); };
  const naklon = (u) => { if (u.gamma === null || u.beta === null) return; slysel = true; nastav(hodnota + (naklonNaZatac(u.beta, u.gamma, screen.orientation?.angle ?? window.orientation ?? 0) - hodnota) * 0.4); };
  const palec = (u) => { if (u.pointerId === prst) nastav(palecNaZatac(u.clientX, misto.left + misto.width / 2, misto.width)); };
  const pust = (u) => { if (u.pointerId === prst) { prst = null; e.classList.remove('drzi'); nastav(0); } };

  e.addEventListener('pointerdown', (u) => { if (zpusob !== 'posuvnik') return; u.preventDefault(); prst = u.pointerId; misto = e.getBoundingClientRect(); e.classList.add('drzi'); palec(u); });
  addEventListener('pointermove', palec); addEventListener('pointerup', pust); addEventListener('pointercancel', pust);
  addEventListener('blur', () => { if (prst !== null) pust({ pointerId: prst }); });

  function prepni(z) {
    if (z === zpusob) return;
    zpusob = koren.dataset.rizeni = z; prst = null; nastav(0);
    if (z === 'naklon') addEventListener('deviceorientation', naklon); else removeEventListener('deviceorientation', naklon);
  }
  pri('rizeni', prepni);

  return {
    /** Zatáčení -1 až 1, nebo null, když se řídí šipkami. */
    zatac: () => (zpusob === 'tlacitka' ? null : hodnota),
    /** Zavolat při klepnutí hráče: iPhone se na náklon ptá a dovolí to jen tehdy. Když čidlo mlčí, vrátí šipky. */
    async povol() {
      prepni(nastaveni.rizeni); if (zpusob !== 'naklon') return true;
      const ptej = window.DeviceOrientationEvent?.requestPermission;
      const smi = !window.DeviceOrientationEvent ? false : ptej ? await ptej.call(DeviceOrientationEvent).then((o) => o === 'granted', () => false) : true;
      if (smi && !slysel) await new Promise((f) => setTimeout(f, 1500));
      if ((smi && slysel) || zpusob !== 'naklon') return true;
      prepni('tlacitka'); bezCidla?.(); return false;
    },
  };
}

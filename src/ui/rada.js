// Rady na obrazovce: kdy kterou ukázat, rozhoduje src/jadro/rady.js, tady se z ní stane věta s klávesou, kterou hráč opravdu má.
import { t } from '../texty.js';
import { el } from './hud.js';
import { noveRady, krokRad } from '../jadro/rady.js';
import { klavesaAkce } from './klavesy.js';

const TEXTY = { jed: 'radaJed', drift: 'radaDrift', pust: 'radaPust', nitro: 'radaNitro', raketa: 'radaRaketa' };
/** Tlačítka gamepadu podle src/ovladani.js. */
const PAD = { plyn: 'RT', drift: 'A', nitro: 'X' };

/** @param ovl ovládání z src/ovladani.js, podle něj se pozná gamepad a dotyk */
export function vytvorRadu(koren, { ovl, nacti, uloz }) {
  const e = el('<div class="rada" role="status" hidden></div>'); koren.append(e);
  const r = noveRady({ ...nacti('umi', {}), raketa: nacti('raketa', false) }); let ukazuje = null;
  const cim = (akce) => (ovl.pad() ? PAD[akce] : ovl.dotykovy ? t(akce) : klavesaAkce(akce)) ?? '';
  function veta(co) {
    if (co === 'raketa' && ovl.dotykovy) return t('radaRaketaDotyk');
    if (co === 'jed' && (ovl.dotykovy || ovl.pad())) return t(ovl.dotykovy ? 'radaJedDotyk' : 'radaJedPad');
    return t(TEXTY[co]).replace(/\{(\w+)\}/g, (_, akce) => cim(akce));
  }
  return {
    krok(zavod, ja, dt) {
      const nove = krokRad(r, zavod, ja, dt); if (nove) uloz('umi', r.umi);
      if (r.ted === ukazuje) return;
      ukazuje = r.ted; e.hidden = !ukazuje; e.dataset.rada = ukazuje ?? ''; if (ukazuje) e.textContent = veta(ukazuje);
    },
    povedloSe() { if (!r.umi.raketa) { r.umi.raketa = true; uloz('raketa', true); } },
  };
}

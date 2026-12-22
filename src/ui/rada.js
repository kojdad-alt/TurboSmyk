// Rada při odpočtu, jak na raketový start. Jakmile se hráči jednou povede, už se neukazuje.
import { t } from '../texty.js';
import { el } from './hud.js';

export function vytvorRadu(koren, { dotykovy, nacti, uloz }) {
  const e = el('<div class="rada" hidden></div>'); koren.append(e);
  let umi = nacti('raketa', false);
  return {
    krok(zavod) {
      const ano = !umi && zavod.stav === 'odpocet'; if (e.hidden === ano) e.hidden = !ano;
      const text = ano ? t(dotykovy ? 'radaRaketaDotyk' : 'radaRaketa') : ''; if (ano && e.textContent !== text) e.textContent = text;
    },
    povedloSe() { if (!umi) { umi = true; uloz('raketa', true); } },
  };
}

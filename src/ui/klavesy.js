// Přehled kláves v nastavení a nápověda v menu, která se skládá z toho, co má hráč opravdu nastavené.
import { t } from '../texty.js';
import { nastaveni, zmen } from '../nastaveni.js';
import { VYCHOZI_KLAVESY, prirad, smiSe, sjednot, nazevKlavesy } from '../jadro/klavesy.js';

let rozlozeni = null; navigator.keyboard?.getLayoutMap?.().then((m) => { rozlozeni = m; }).catch(() => {});
let maKlavesnici = false; addEventListener('keydown', () => { maKlavesnici = true; }, { once: true });
const mapa = () => nastaveni.klavesy ?? VYCHOZI_KLAVESY;
const nazev = (k) => nazevKlavesy(k, rozlozeni, t('mezernik'));

/** Klávesa, kterou má hráč na akci teď nastavenou. */
export const klavesaAkce = (akce) => nazev(mapa()[akce].find(Boolean) ?? '');

export function napovedaKlaves() {
  const m = mapa(), smer = ['plyn', 'vlevo', 'brzda', 'vpravo'], druhe = smer.map((a) => nazev(m[a][1])).join(''), prvni = (a) => nazev(m[a].find(Boolean) ?? '');
  const sipky = smer.every((a) => m[a][0].startsWith('Arrow')), rizeni = !sipky ? smer.map(prvni).join(' ') : druhe.length === 4 ? `${t('sipky')} ${t('nebo')} ${druhe}` : t('sipky');
  return [[rizeni, 'rizeni'], ...['drift', 'nitro', 'kamera', 'pauza', 'zvuk'].map((a) => [prvni(a), 'klavesa_' + a])].filter(([k]) => k).map(([k, co]) => `${k} = ${t(co).toLowerCase()}`).join(' · ');
}

/** Řádek typu „vlastni“ pro obrazovku nastavení. */
export const radekKlaves = {
  typ: 'vlastni', klic: 'klavesy', kdyz: (h) => !h.dotykovy || maKlavesnici,   // na telefonu se objeví, až k němu hráč klávesnici připojí
  html: () => `<div class="klavesnice"><p class="nazev">${t('klavesnice')}<small class="ceka" role="status">${t('klavesyPopis')}</small></p>
    ${Object.entries(mapa()).map(([a, k]) => `<div class="klavesa"><span>${t('klavesa_' + a)}</span>${k.map((x, i) => `<button class="cudl" data-klavesa="${a}" data-misto="${i}" aria-label="${t('klavesa_' + a)}: ${nazev(x) || t('nic')}"><span>${nazev(x) || '–'}</span></button>`).join('')}</div>`).join('')}
    <button class="cudl" data-vychozi ${nastaveni.klavesy ? '' : 'disabled'}><span>${t('vychoziKlavesy')}</span></button></div>`,
  klik(b, prekresli) {
    if ('vychozi' in b.dataset) { zmen('klavesy', null); prekresli('[data-klavesa]'); return; }
    const { klavesa, misto } = b.dataset; if (!klavesa) return;
    const hlaska = b.closest('.klavesnice').querySelector('.ceka'), vyber = `[data-klavesa="${klavesa}"][data-misto="${misto}"]`;
    b.classList.add('nabira'); b.firstElementChild.textContent = '…'; hlaska.textContent = t('stiskniKlavesu'); hlaska.classList.add('ted');
    const konec = () => { removeEventListener('keydown', stisk, true); removeEventListener('pointerdown', konec, true); if (b.isConnected) prekresli(vyber); };
    function stisk(e) {
      e.preventDefault(); e.stopImmediatePropagation();
      // mezerník a Enter by po puštění znovu zmáčkly tlačítko, na kterém stojíme
      addEventListener('keyup', (u) => { u.preventDefault(); u.stopImmediatePropagation(); }, { capture: true, once: true });
      const kod = sjednot(e.code);
      if (kod === 'Escape') konec();
      else if (kod === 'Backspace' || kod === 'Delete') { zmen('klavesy', prirad(mapa(), klavesa, misto, '')); konec(); }
      else if (smiSe(kod)) { zmen('klavesy', prirad(mapa(), klavesa, misto, kod)); konec(); }
      else hlaska.textContent = t('klavesaNejde');
    }
    addEventListener('keydown', stisk, true); addEventListener('pointerdown', konec, true);
  },
};

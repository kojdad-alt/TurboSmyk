// Jízda na čas: rozdíl proti duchovi za jízdy, medaile v menu a výsledky.
import { t, casText } from '../texty.js';
import { el } from './hud.js';
import { medaileZa } from '../jadro/medaile.js';
import { medaile, BARVA_MEDAILE } from './medaile.js';

const seznam = (casy, ziskana) => [1, 2, 3].map((m) => `<li class="${ziskana >= m ? 'ma' : ''}">${medaile(m)}<span>${t('medaile' + m)}<b>${casText(casy[m - 1])}</b></span></li>`).join('');

export function vytvorHudNaCas(koren) {
  const e = el(`<div class="naCas"><b class="rozdil"></b><div class="dalsi"></div></div>`);
  koren.append(e);
  const roz = e.querySelector('.rozdil'), dalsi = e.querySelector('.dalsi');
  let minule = 0;
  return {
    /** Ukáže nejbližší medaili, kterou hráč ještě nemá. */
    cil(casy, ma) { dalsi.innerHTML = ma >= 3 ? `${medaile(3)}<span>${t('mamZlato')}</span>` : `${medaile(ma + 1)}<span>${casText(casy[ma])}</span>`; },
    rozdil(s) {
      if (s === null) { if (roz.textContent) roz.textContent = ''; return; }
      // přepisovat číslo šedesátkrát za vteřinu by nešlo číst
      const ted = performance.now(); if (ted - minule < 120 && minule <= ted) return; minule = ted;
      const x = Math.abs(s) < 0.005 ? 0 : s; roz.textContent = (x > 0 ? '+' : '−') + Math.abs(x).toFixed(2); roz.classList.toggle('ztraci', x > 0);
    },
  };
}

export const panelNaCas = (casy, nej) => {
  const ma = medaileZa(nej, casy);
  return `<div class="radek"><span>${nej ? `${t('tvojeKolo')} <b>${casText(nej)}</b>` : t('medaileZa')}</span><ul class="medaileCasy">${seznam(casy, ma)}</ul></div>`;
};

export function vysledkyNaCas({ kola, nej, pred, casy }) {
  const rekord = pred && pred < nej ? pred : nej, ma = medaileZa(rekord, casy);
  const novy = nej === rekord, rozdil = Math.abs(nej - pred).toFixed(3);
  const veta = !pred ? t('prvniCas') : novy ? `${t('novyRekord')} −${rozdil}` : `${t('rekord')} ${casText(pred)} (+${rozdil})`;
  const cil = ma < 3 ? `${t('chybi' + (ma + 1))} ${(rekord - casy[ma]).toFixed(2)} s` : t('vsechnyMedaile');
  return `<div class="casHlava">${medaile(ma, 'velka')}<div><h2>${casText(nej)}</h2><p class="podtitul" style="${novy ? 'color:var(--zluta)' : ''}">${veta}</p></div></div>
    <div class="casSloupce"><table class="tab"><tbody>${kola.map((c, i) => `<tr class="${c === nej ? 'ja' : ''}"><td>${t('kolo')} ${i + 1}</td><td>${c === nej ? '' : '+' + (c - nej).toFixed(3)}</td><td>${casText(c)}</td></tr>`).join('')}</tbody></table>
    <ul class="medaileCasy svisle">${seznam(casy, ma)}</ul></div><p class="casCil" style="color:${BARVA_MEDAILE[Math.min(3, ma + 1)]}">${cil}</p>`;
}

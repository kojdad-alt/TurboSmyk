// Obrazovky šampionátu: stav poháru v menu, výsledky závodu s body, průběžné pořadí a stupně vítězů.
import { t, casText } from '../texty.js';
import { el } from './hud.js';
import { karta } from './vyberTrati.js';
import { medaile } from './medaile.js';

const css = (b) => '#' + (b >>> 0).toString(16).padStart(6, '0');
export const zavodZ = (n, z) => t('zavodZ').replace('{n}', n).replace('{z}', z);
const misto = (n) => t('misto').replace('{}', n);
const jmeno = (r) => `<i style="--b:${css(r.barva)}"></i>${r.jmeno}`;

/** Krátký nápis před startem: kolikátý závod a kde se jede. */
export function vytvorUvod(koren) {
  const e = el('<div class="uvod" aria-hidden="true"><b></b><span></span></div>'); koren.append(e);
  return (nahore, dole) => { e.firstChild.textContent = nahore; e.lastChild.textContent = dole; e.classList.remove('ukaz'); void e.offsetWidth; e.classList.add('ukaz'); };
}

/** Rozjetý pohár v menu: první tři a hráč, i když je hůř. */
export function panelSampionatu(tab, kolikaty, zavodu, obtiznost) {
  const radky = tab.filter((r) => r.poradi <= 3 || r.hrac).map((r) => `<li class="${r.hrac ? 'ja' : ''}"><b>${r.poradi}.</b><span>${jmeno(r)}</span><em>${r.body}</em></li>`).join('');
  return `<div class="pohar"><p><b>${zavodZ(kolikaty, zavodu)}</b> · ${t(obtiznost)}</p><ol>${radky}</ol></div>`;
}
export const tlacitkoZahodit = (potvrdit) => `<button class="cudl" data-akce="vRezimu" data-hodnota="zahodit"><span>${t(potvrdit ? 'opravduZnovu' : 'zacitZnovu')}</span></button>`;

/** Pás závodů místo výběru trati. @param zavody {{def, misto?:number, body?:number}[]} v pořadí, jak se jedou */
export const pasZavodu = (zavody, ted) => `<div class="trate"><span>${t('zavodyPoharu')}</span><div class="pas">${zavody.map((z, i) =>
  karta(z.def, () => (z.misto ? `<i>${misto(z.misto)}</i><i>+${z.body} ${t('bodu')}</i>` : `<i>${zavodZ(i + 1, zavody.length)}</i>`), z.misto <= 3 ? medaile(4 - z.misto, 'naKarte') : '', i === ted ? 'aria-current="step"' : z.misto ? 'data-hotovo' : '', 'div')).join('')}</div></div>`;

export const vysledkyZavodu = (radky, kde) => {
  const ja = radky.find((r) => r.hrac);
  return `<h2>${ja.poradi === 1 ? t('vyhra') : `${t('cil')} · ${ja.poradi}.`}</h2><p class="podtitul">${kde}</p>
    <table class="tab body"><tbody>${radky.map((r) => `<tr class="${r.hrac ? 'ja' : ''}"><td>${r.poradi}.</td><td>${jmeno(r)}</td><td>${r.odhad ? '~' : ''}${casText(r.cas)}</td><td>+${r.zisk}</td></tr>`).join('')}</tbody></table>`;
};

/** Pořadí po závodě; řádky přijedou ze svého minulého místa. */
export const poradiSampionatu = (radky, nadpis, podtitul, dole) => `<h2>${nadpis}</h2><p class="podtitul">${podtitul}</p>
  <table class="tab body posun"><tbody>${radky.map((r) => { const o = r.predtim - r.poradi; return `<tr class="${r.hrac ? 'ja' : ''}" style="--od:${o}"><td>${r.poradi}.</td><td>${jmeno(r)}</td><td class="${o > 0 ? 'nahoru' : o < 0 ? 'dolu' : ''}">${o ? `${o > 0 ? '▲' : '▼'} ${Math.abs(o)}` : ''}</td><td>${r.body} ${t('bodu')}</td></tr>`; }).join('')}</tbody></table>${dole ? `<p class="casCil">${dole}</p>` : ''}`;

export const konecSampionatu = (ja, vitez) => `<div><h2>${ja.poradi === 1 ? t('sampion') : misto(ja.poradi)}</h2><p class="podtitul">${(ja.poradi === 1 ? t('sampionVeta') : t('poharBere').replace('{kdo}', vitez.jmeno)).replace('{b}', `${ja.body} ${t('bodu')}`)}</p></div>`;

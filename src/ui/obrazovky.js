// Menu, pauza a výsledky.
import { t, casText } from '../texty.js';
import { el } from './hud.js';
import { napovedaKlaves } from './klavesy.js';
import { ROHY, umiCelou } from './displej.js';
import { kartyTrati, ozivKarty } from './vyberTrati.js';
const css = (b) => '#' + (b >>> 0).toString(16).padStart(6, '0');
const KOLO = '<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="5.6" stroke-width="4"/><path stroke-width="4" d="M12 1v5m0 12v5M1 12h5m12 0h5M4.2 4.2l3.5 3.5m8.6 8.6 3.5 3.5m-15.6 0 3.5-3.5m8.6-8.6 3.5-3.5"/></svg>';
const cudl = (akce, text, dalsi = '') => `<button class="cudl ${dalsi}" data-akce="${akce}"><span>${text}</span></button>`;
/** Tlačítko s ikonou, na malém displeji se popisek schová. */
const ikonka = (akce, ikona, text, dalsi = '') => `<button class="cudl ikonka ${dalsi}" data-akce="${akce}" aria-label="${text}" title="${text}"><span>${ikona}<em>${text}</em></span></button>`;

export function vytvorObrazovky(koren, akce, zvuk) {
  let ted = null;
  const ukaz = (html) => {
    ted?.remove(); ted = null; if (!html) return null;
    ted = el(html); koren.append(ted);
    ted.addEventListener('click', (e) => { const b = e.target.closest('[data-akce]'); if (!b) return; zvuk.start(); zvuk.klik(); akce[b.dataset.akce]?.(b.dataset.hodnota, b); });
    ted.querySelector('.hlavni')?.focus({ preventScroll: true });
    return ted;
  };
  return {
    ukaz, zavri: () => ukaz(null), get otevrena() { return !!ted; }, potvrd: () => ted?.querySelector('.hlavni')?.click(),
    /** @param R vybraný režim z rezimy.menu() @param zaostri [akce, hodnota] tlačítka, které má po překreslení zůstat vybrané */
    menu(n, dotykovy, R, zaostri) {
      ukaz(`<section class="obrazovka menu"><header><h1>TURBO<br><span>SMYK</span></h1><p class="podtitul">${t('podtitul')}</p></header>
        <div class="volby">
          <div class="rezimy"><div class="radek">${R.seznam.map((r) => `<button class="cudl" data-akce="rezim" data-hodnota="${r}" aria-pressed="${r === n.rezim}"><span>${t('rezim_' + r)}</span></button>`).join('')}</div><p>${t('popis_' + n.rezim)}</p></div>
          <div class="panel">${R.panel ?? `<div class="radek"><span>${t('obtiznost')}</span>${['lehka', 'stredni', 'tezka'].map((o) => `<button class="cudl" data-akce="obtiznost" data-hodnota="${o}" aria-pressed="${o === n.obtiznost}"><span>${R.znackaObtiznosti?.(o) ?? ''}${t(o)}</span></button>`).join('')}</div>`}</div>
          <div class="radek vedle">${cudl('zavodit', R.tlacitko ?? t('jed_' + n.rezim), 'hlavni')}${cudl('garaz', t('garaz'), 'doGaraze')}${R.vedle ?? ''}${ikonka('nastaveni', KOLO, t('nastaveni'))}${umiCelou() ? ikonka('cela', ROHY, t('nast_cela'), 'jenIkona') : ''}</div>
        </div>
        <div class="vyberAuta"><button class="cudl" data-akce="auto" data-hodnota="-1" aria-label="${t('predchozi')}"><span>◀&#xFE0E;</span></button><p><b>${t('auto_' + n.auto)}</b><small>${t('popisAuta_' + n.auto)}</small></p><button class="cudl" data-akce="auto" data-hodnota="1" aria-label="${t('dalsi')}"><span>▶&#xFE0E;</span></button></div>
        ${R.karty ?? kartyTrati(n.trat, R.rekord, R.znacka)}
        <footer class="pata"><p class="tip">${t('tip')}</p><p>${dotykovy ? t('napovedaDotyk') : napovedaKlaves()}</p></footer></section>`);
      ozivKarty(ted, akce.trat);
      if (zaostri) ted.querySelector(`[data-akce="${zaostri[0]}"][data-hodnota="${zaostri[1]}"]`)?.focus({ preventScroll: true });
    },
    auto(id) { const p = ted?.querySelector('.vyberAuta p'); if (p) p.innerHTML = `<b>${t('auto_' + id)}</b><small>${t('popisAuta_' + id)}</small>`; },
    /** Překreslí jen vlastní nastavení režimu, třeba po výběru jiné trati. */
    panel(html) { const p = ted?.querySelector('.panel'); if (p && html) p.innerHTML = html; },
    oznac(akceJm, hodnota) { ted?.querySelectorAll(`[data-akce="${akceJm}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hodnota === String(hodnota)))); },
    pauza() { ukaz(`<section class="obrazovka stred"><h2>${t('pauza')}</h2><div class="volby" style="justify-items:center">${cudl('pokracovat', t('pokracovat'), 'hlavni')}<div class="radek">${cudl('znovu', t('znovu'))}${cudl('menu', t('menu'))}${cudl('nastaveni', t('nastaveni'))}</div></div></section>`); },
    /** Obrazovka, kterou si skládá režim sám. @param tlacitka [akce, text, hodnota][], první je hlavní */
    vlastni({ html, trida = '', tlacitka = [['znovu', t('znovu')], ['menu', t('menu')]] }) { ukaz(`<section class="obrazovka stred vysl ${trida}">${html}<div class="radek" style="justify-content:center">${tlacitka.map(([a, x, hod], i) => `<button class="cudl ${i ? '' : 'hlavni'}" data-akce="${a}" data-hodnota="${hod ?? ''}"><span>${x}</span></button>`).join('')}</div></section>`); },
    /** Přidá řádek do hotové obrazovky výsledků, nad tlačítka. */
    pridej(html) { if (html) ted?.querySelector(':scope > .radek:last-child')?.before(el(html)); },
    vysledky(v, rekord) {
      const ja = v.find((x) => x.jezdec.hrac);
      ukaz(`<section class="obrazovka stred vysl"><h2>${ja.poradi === 1 ? t('vyhra') : `${t('cil')} · ${ja.poradi}.`}</h2>${rekord ? `<p class="podtitul" style="color:var(--zluta)">${t('noveNej')} ${casText(ja.nejKolo)}</p>` : ''}
        <table class="tab"><tbody>${v.map((x) => `<tr class="${x.jezdec.hrac ? 'ja' : ''}"><td>${x.poradi}.</td><td><i style="--b:${css(x.jezdec.barva)}"></i>${x.jezdec.jmeno}</td><td>${x.odhad ? '~' : ''}${casText(x.cas)}</td></tr>`).join('')}</tbody></table>
        <div class="radek" style="justify-content:center">${cudl('znovu', t('znovu'), 'hlavni')}${cudl('menu', t('menu'))}</div></section>`);
    },
  };
}

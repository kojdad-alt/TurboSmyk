// Výsledky obyčejného závodu vedle stupňů vítězů.
import { t, casText } from '../texty.js';

const css = (b) => '#' + (b >>> 0).toString(16).padStart(6, '0');

/** @param v výsledky z jádra, seřazené kdo ještě nedojel, má odhad jen na desetiny @param rekord jestli hráč zajel svoje nejrychlejší kolo na trati */
export function vysledkyZavodu(v, rekord) {
  const ja = v.find((x) => x.jezdec.hrac), prvni = v[0].cas;
  const kolo = Number.isFinite(ja.nejKolo) ? `<p class="podtitul"${rekord ? ' style="color:var(--zluta)"' : ''}>${t(rekord ? 'noveNej' : 'nejKolo')} ${casText(ja.nejKolo)}</p>` : '';
  const radky = v.map((x, i) => `<tr class="${x.jezdec.hrac ? 'ja' : ''}" style="--n:${i}"><td>${x.poradi}.</td><td><i style="--b:${css(x.jezdec.barva)}"></i>${x.jezdec.jmeno}</td><td>${i ? x.odhad ? `<small>+${(x.cas - prvni).toFixed(1)}</small>` : `+${(x.cas - prvni).toFixed(3)}` : casText(x.cas)}</td></tr>`);
  return `<div><h2>${ja.poradi === 1 ? t('vyhra') : t('misto').replace('{}', ja.poradi)}</h2>${kolo}</div><table class="tab"><tbody>${radky.join('')}</tbody></table>`;
}

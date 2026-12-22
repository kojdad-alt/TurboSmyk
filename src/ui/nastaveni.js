// Obrazovka nastavení. Leží přes menu nebo pauzu, takže je hned vidět, co volba udělá s obrazem.
// Nová volba = nový řádek ve STRANKY a záznam ve VOLBY (src/nastaveni.js).
import { t, jazyk, JAZYKY, zmenJazyk } from '../texty.js';
import { nastaveni, zmen, chceKlid } from '../nastaveni.js';
import { el } from './hud.js';
import { radekKlaves } from './klavesy.js';
import { umiCelou, jeCela, celaObrazovka } from './displej.js';

const posuvnik = (klic, dalsi) => ({ typ: 'posuvnik', klic, ...dalsi });
/** moznosti: [hodnota, klíč textu] */
const volba = (klic, moznosti, dalsi) => ({ typ: 'volba', klic, moznosti, ...dalsi });
export const ANO_NE = [[true, 'zapnuto'], [false, 'vypnuto']];

/** h = { zvuk, kvalita }; `kdyz` řádek schová, `cti` přečte hodnotu, která se neukládá přímo, `po` je ukázka po změně.
 *  Řádek typu „vlastni“ má svoje `html()` a `klik(tlacitko, prekresli)`. */
export const STRANKY = {
  zvuk: [
    { typ: 'volba', klic: 'zvuk', moznosti: ANO_NE, cti: (h) => !h.zvuk.ztlumeno, zapis: (h, v) => { if (v === h.zvuk.ztlumeno) h.zvuk.prepni(); } },
    posuvnik('hlasMotor', { po: (h) => h.zvuk.ukazkaMotoru() }), posuvnik('hlasEfekty', { po: (h) => h.zvuk.stupen(2) }), posuvnik('hlasHudba'),
  ],
  obraz: [
    volba('kvalita', [['auto', 'kvalita_auto'], ['nizka', 'kvalita_nizka'], ['stredni', 'kvalita_stredni'], ['vysoka', 'kvalita_vysoka']], { poznamka: (h) => (nastaveni.kvalita === 'auto' ? `${t('kvalitaTed')}: ${t('kvalita_' + h.kvalita.uroven).toLowerCase()}` : t('kvalitaPopis_' + nastaveni.kvalita)) }),
    volba('otresy', [[0, 'otresy_0'], [0.5, 'otresy_pul'], [1, 'otresy_1']]),
    volba('klid', ANO_NE, { cti: chceKlid, poznamka: () => t('klidPopis') }),
    volba('cela', ANO_NE, { kdyz: umiCelou, cti: jeCela, zapis: (h, v) => celaObrazovka(v) }),
  ],
  ovladani: [
    volba('rizeni', [['tlacitka', 'riz_tlacitka'], ['posuvnik', 'riz_posuvnik'], ['naklon', 'riz_naklon']], { kdyz: (h) => h.dotykovy, poznamka: () => t('rizPopis_' + nastaveni.rizeni), po: (h) => h.volant.povol() }),
    volba('vibrace', ANO_NE, { poznamka: () => t('vibracePopis'), po: (h) => h.vibrace.ukazka() }),
    radekKlaves,
  ],
  hra: [
    volba('pocasi', [['nahodne', 'pocasi_nahodne'], ['sucho', 'pocasi_sucho'], ['dest', 'pocasi_dest']], { poznamka: () => t('pocasiPopis') }),
  ],
};
let stranka = 'zvuk';

const radek = (r, i, h) => {
  if (r.typ === 'vlastni') return `<div data-vlastni="${i}">${r.html(h)}</div>`;
  const v = r.cti ? r.cti(h) : nastaveni[r.klic], nazev = t('nast_' + r.klic), pozn = r.poznamka ? `<small data-poznamka="${i}">${r.poznamka(h)}</small>` : '';
  const kus = r.typ === 'posuvnik'
    ? `<input type="range" min="0" max="100" step="10" value="${v}" data-i="${i}" aria-label="${nazev}" style="--v:${v}%"><output>${v} %</output>`
    : `<div class="volbicky" role="group" aria-label="${nazev}">${r.moznosti.map(([hod, txt], k) => `<button class="cudl" data-i="${i}" data-k="${k}" aria-pressed="${hod === v}"><span>${t(txt)}</span></button>`).join('')}</div>`;
  return `<div class="nradek ${r.typ}"><span class="nazev">${nazev}${pozn}</span>${kus}</div>`;
};

export function vytvorNastaveni(koren, h) {
  let o = null, pod = null, poZavreni = null;
  const radky = () => STRANKY[stranka].filter((r) => !r.kdyz || r.kdyz(h));
  const poznamky = () => { const R = radky(); o?.querySelectorAll('[data-poznamka]').forEach((e) => { e.textContent = R[e.dataset.poznamka].poznamka(h); }); };

  const instalace = () => {
    const i = h.offline.instalace, pozn = [h.offline.hotovo && t('offlineHotovo'), i === 'rucne' && t('naPlochuRucne')].filter(Boolean).join(' ');
    return `${i === 'tlacitko' ? `<button class="cudl" data-instaluj><span>${t('nainstalovat')}</span></button>` : ''}${pozn ? `<small>${pozn}</small>` : ''}`;
  };
  function kresli(vyber) {
    const nove = el(`<section class="obrazovka nast" aria-label="${t('nastaveni')}">
      <header class="nhlava"><h2>${t('nastaveni')}</h2><div class="volbicky jazyky">${Object.keys(JAZYKY).map((j) => `<button class="cudl" lang="${j}" data-jazyk="${j}" aria-pressed="${j === jazyk}"><span>${JAZYKY[j].jmenoJazyka}</span></button>`).join('')}</div></header>
      <nav class="zalozky" role="tablist">${Object.keys(STRANKY).map((s) => `<button class="cudl" role="tab" data-stranka="${s}" aria-selected="${s === stranka}" aria-pressed="${s === stranka}"><span>${t('stranka_' + s)}</span></button>`).join('')}</nav>
      <div class="nradky">${radky().map((r, i) => radek(r, i, h)).join('')}</div>
      <footer><button class="cudl hlavni" data-zpet><span>${t('hotovo')}</span></button>${instalace()}</footer></section>`);
    const posunuto = o?.querySelector('.nradky').scrollTop ?? 0;
    if (o) o.replaceWith(nove); else koren.append(nove);
    o = nove; if (vyber) o.querySelector('.nradky').scrollTop = posunuto;
    o.addEventListener('click', klik); o.addEventListener('input', posun); o.addEventListener('change', pusteno);
    o.querySelector(vyber ?? `[data-stranka="${stranka}"]`)?.focus({ preventScroll: true });
  }
  function klik(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    h.zvuk.start(); h.zvuk.klik();
    if ('zpet' in d) zavri();
    else if ('instaluj' in d) h.offline.nainstaluj();
    else if (d.stranka) { stranka = d.stranka; kresli(); }
    else if (d.jazyk) { zmenJazyk(d.jazyk); kresli(`[data-jazyk="${d.jazyk}"]`); }
    else if (b.closest('[data-vlastni]')) radky()[b.closest('[data-vlastni]').dataset.vlastni].klik(b, kresli);
    else if (d.k) {
      const r = radky()[d.i], v = r.moznosti[d.k][0];
      if (r.zapis) r.zapis(h, v); else zmen(r.klic, v);
      b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      r.po?.(h); poznamky();
    }
  }
  function posun(e) {
    const p = e.target, r = radky()[p.dataset.i]; if (!r) return;
    p.style.setProperty('--v', p.value + '%'); p.nextElementSibling.textContent = p.value + ' %'; zmen(r.klic, +p.value);
    if (!e.isTrusted) r.po?.(h);   // z gamepadu a šipek, myš a prst dají ukázku až po puštění
  }
  function pusteno(e) { h.zvuk.start(); radky()[e.target.dataset.i]?.po?.(h); }
  function zavri() { if (!o) return; o.remove(); o = null; pod.inert = false; pod.classList.remove('schovana'); poZavreni?.(); koren.querySelector('[data-akce="nastaveni"]')?.focus({ preventScroll: true }); }

  return {
    get otevrene() { return !!o; }, zavri,
    /** Otevře se přes obrazovku, která je právě vidět; ta pod ní zůstane a po zavření se vrátí. */
    otevri(priZavreni) {
      if (o) return; poZavreni = priZavreni; pod = [...koren.querySelectorAll('.obrazovka')].at(-1); if (!pod) return;
      pod.inert = true; pod.classList.add('schovana'); kresli();
    },
    /** Překreslí otevřenou obrazovku, když se něco změnilo zvenku (třeba klávesou M). */
    obnov() { if (o) kresli(); },
  };
}

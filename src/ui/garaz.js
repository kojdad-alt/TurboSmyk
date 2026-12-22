// Obrazovka garáže nad 3D dílnou: jméno a vlastnosti auta, barva, kola, pruhy a pás karet se všemi auty.
import { t } from '../texty.js';
import { AUTA, auto, vlastnosti } from '../data/auta.js';
import { BARVY_AUT } from '../kresleni/barvy.js';
import { RAFKY, DRUHY_KOL } from '../kresleni/kolo3d.js';
import { DRUHY_PRUHU, kontrast } from '../kresleni/auto3d.js';
import { ozivKarty } from './vyberTrati.js';
import { MINCE, stavMinci } from './mince.js';

const css = (b) => '#' + (b >>> 0).toString(16).padStart(6, '0');
const VLASTNOSTI = ['rychlost', 'zrychleni', 'ovladani', 'drift', 'teren'];

/** Ikona ráfku podle stejných čísel, z jakých se staví kolo ve 3D. */
function ikonaKola(id) {
  const R = RAFKY[id], b = css(R.b), P = (q, w, f) => `${(Math.cos(f) * q - Math.sin(f) * w).toFixed(1)},${(Math.sin(f) * q + Math.cos(f) * w).toFixed(1)}`;
  const paprsky = Array.from({ length: R.p }, (_, i) => { const f = (i + 0.5) / R.p * 6.2832 - 1.5708, g = f - (R.sikmo ?? 0), [a, c] = R.s.map((x) => x * 11); return `<polygon points="${P(2, -a, f)} ${P(2, a, f)} ${P(14, c, g)} ${P(14, -c, g)}" fill="${b}"/>`; }).join('');
  return `<svg viewBox="-22 -22 44 44" aria-hidden="true"><circle r="21" fill="#17191f"/><circle r="14.6" fill="#0a0c10" stroke="${css(R.lem ?? R.b)}" stroke-width="1.6"/>${paprsky}<circle r="${((R.stred ?? 0.2) * 20).toFixed(1)}" fill="${css(R.lem ?? R.b)}"/></svg>`;
}
/** Auto shora s pruhy v barvě, kterou má hráč právě vybranou. */
const PRUHY = { dvojite: '<path d="M18 1h3v42h-3zM23 1h3v42h-3z"/>', stredovy: '<path d="M17.6 1h8.8v42h-8.8zM14.6 1h1.4v42h-1.4zM28 1h1.4v42H28z"/>', sikmy: '<path d="M24 1h5v42h-5zM30.4 2h1.6v40h-1.6z"/>', bok: '<path d="M11.6 6h2.6v32h-2.6zM29.8 6h2.6v32h-2.6z"/>', zadne: '' };
const ikonaPruhu = (id) => `<svg viewBox="4 0 36 44" aria-hidden="true"><rect x="11" y="1" width="22" height="42" rx="5" fill="var(--lak)"/><g fill="var(--pruh)">${PRUHY[id] ?? ''}</g><path d="M13.5 13h17l-1.6 6H15zM15 33h14l1.2 4H13.8z" fill="#16222e"/></svg>`;

/** @param obr obrazovky z main.js @param h {sal, vzhled(id), vyber(id)} */
export function vytvorObrazovkuGaraze(obr, h) {
  const volba = (akce, hodnota, obsah, popis, trida = 'vzorek') => `<button class="${trida}" data-akce="${akce}" data-hodnota="${hodnota}" aria-label="${popis}">${obsah}</button>`;
  const o = obr.ukaz(`<section class="obrazovka garaz">
    <header class="gHlava"><button class="cudl" data-akce="menu" data-zpet><span>◀ ${t('menu')}</span></button><h2>${t('garaz')}</h2></header><div class="gMince" role="status"></div>
    <div class="gAuto"><h3></h3><p></p><dl>${VLASTNOSTI.map((v) => `<dt>${t('vl_' + v)}</dt><dd data-vl="${v}"><i></i><u></u></dd>`).join('')}</dl><small class="srovnani"></small></div>
    <div class="gVzhled">
      <div class="gRada barvy" role="group" aria-label="${t('barva')}"><span>${t('barva')}</span>${BARVY_AUT.map((b, i) => `<button class="barva" data-akce="barva" data-hodnota="${i}" style="--b:${css(b)}" aria-label="${t('barva')} ${i + 1}"></button>`).join('')}</div>
      <div class="gRada" role="group" aria-label="${t('kola')}"><span>${t('kola')}</span>${DRUHY_KOL.map((k, i) => volba('kola', k, ikonaKola(k), `${t('kola')} ${i + 1}`)).join('')}</div>
      <div class="gRada" role="group" aria-label="${t('pruhy')}"><span>${t('pruhy')}</span>${DRUHY_PRUHU.map((k, i) => volba('pruhy', k, ikonaPruhu(k), `${t('pruhy')} ${i + 1}`)).join('')}</div>
    </div>
    <div class="gDole"><div class="pas" role="group" aria-label="${t('garaz')}" data-skupina>${AUTA.map((a) => `<button class="karta gKarta" data-akce="autoGaraz" data-hodnota="${a.id}"><canvas width="264" height="150"></canvas><small class="cena"></small><b>${t('auto_' + a.id)}</b></button>`).join('')}</div><button class="cudl hlavni" data-akce="menu"><span></span></button></div>
  </section>`);
  const q = (s) => o.querySelector(s), oznac = (akce, v) => o.querySelectorAll(`[data-akce="${akce}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hodnota === String(v))));
  let tah = null;
  o.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; tah = e.clientX; o.setPointerCapture(e.pointerId); });
  o.addEventListener('pointermove', (e) => { if (tah === null) return; h.sal.toc((e.clientX - tah) * 0.009); tah = e.clientX; });
  for (const u of ['pointerup', 'pointercancel']) o.addEventListener(u, () => { tah = null; });

  return {
    /** Přepíše jméno, vlastnosti, vybrané vzorky a hlavní tlačítko podle auta `id`. @param k {{mince:number, ma:(id:string) => boolean, jezdi:string}} jezdi = auto, se kterým se teď závodí */
    obnov(id, s, k) {
      const chybi = auto(id).cena - k.mince, b = q('.gDole .hlavni'), zamceno = !k.ma(id);
      o.classList.toggle('zamceno', zamceno); q('.gMince').innerHTML = stavMinci(k.mince);
      b.dataset.akce = zamceno ? 'koupit' : 'menu'; b.classList.toggle('koupit', zamceno && chybi <= 0); b.classList.toggle('chybi', zamceno && chybi > 0);
      b.firstElementChild.innerHTML = !zamceno ? t('hotovo') : chybi <= 0 ? `${t('koupit')}${MINCE}${auto(id).cena}` : `${t('chybi')}${MINCE}${chybi}`;
      for (const a of AUTA) { const e = q(`.gKarta[data-hodnota="${a.id}"]`), m = k.ma(a.id); e.classList.toggle('zamcene', !m); e.classList.toggle('dostupne', !m && a.cena <= k.mince); e.querySelector('.cena').innerHTML = m ? '' : `${MINCE}${a.cena}`; }
      const v = vlastnosti(auto(id)); q('h3').textContent = t('auto_' + id); q('.gAuto p').textContent = t('popisAuta_' + id);
      // u cizího auta značka ukazuje, jak je na tom to, se kterým hráč právě jezdí
      const moje = vlastnosti(auto(k.jezdi)); o.classList.toggle('srovnava', k.jezdi !== id); q('.srovnani').textContent = `${t('tvojeAuto')}: ${t('auto_' + k.jezdi)}`;
      for (const x of VLASTNOSTI) { const e = q(`[data-vl="${x}"]`); e.style.setProperty('--v', v[x].toFixed(3)); e.style.setProperty('--m', moje[x].toFixed(3)); e.classList.toggle('lepsi', v[x] > moje[x] + 0.02); }
      const lak = BARVY_AUT[s.barva]; o.style.setProperty('--lak', css(lak)); o.style.setProperty('--pruh', css(kontrast(lak)));
      oznac('autoGaraz', id); oznac('barva', s.barva); oznac('kola', s.kola); oznac('pruhy', s.pruhy);
      if (!o.dataset.ozivene) { o.dataset.ozivene = '1'; ozivKarty(o, h.vyber); }
    },
    nahledy(ids) { for (const id of ids) h.sal.vyfot(h.vzhled(id), q(`.gKarta[data-hodnota="${id}"] canvas`)); },
    /** Místo mezi panely, kde má stát auto. */
    volno() {
      const p = navigator.getGamepads?.()?.[0]?.axes[2] ?? 0; if (Math.abs(p) > 0.2) h.sal.toc(p * 0.05);
      const a = q('.gAuto').getBoundingClientRect(), b = q('.gVzhled').getBoundingClientRect(), d = q('.gDole').getBoundingClientRect(), H = q('.gHlava').getBoundingClientRect();
      return innerWidth > innerHeight ? { x: a.right, y: 0, w: b.left - a.right, h: d.top } : { x: 0, y: a.bottom, w: innerWidth, h: b.top - a.bottom, H };
    },
    /** Na auto nejsou mince: tlačítko zavrtí hlavou. */
    zatres() { const b = q('.gDole .hlavni'); b.classList.remove('ne'); void b.offsetWidth; b.classList.add('ne'); },
    zavri() { tah = null; },
  };
}

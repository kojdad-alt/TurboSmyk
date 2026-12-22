// Souboj na trati: kdo je těsně přede mnou a za mnou, hlášky o předjetí a čas kola proti nejlepšímu.
import { t, casText } from '../texty.js';
import { el } from './hud.js';
import { novePrehledy, krokPrehledu, odstupy } from '../jadro/odstupy.js';

const css = (b) => '#' + (b >>> 0).toString(16).padStart(6, '0');
const SIPKA = '<svg viewBox="0 0 12 10" aria-hidden="true"><path d="M6 0l6 10H0z" fill="currentColor"/></svg>';
const radek = (trida) => `<div class="${trida}" hidden>${SIPKA}<i></i><span></span><b></b></div>`;

/** @param rekord (idTrati) => nejlepší uložené kolo, 0 = žádné */
export function vytvorOdstupy(koren, zvuk, rekord) {
  const h = el(`<div class="souboje">${radek('pred')}${radek('za')}</div>`), hl = el(`<div class="predjeti" role="status">${SIPKA}<b></b><i></i><span></span></div>`), mez = el('<div class="mezicas" role="status"><span></span><b></b><em></em></div>');
  koren.append(h, hl, mez);
  const [pred, za] = h.children, napis = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  const znova = (e) => { e.classList.remove('ukaz'); void e.offsetWidth; e.classList.add('ukaz'); };
  let p = null, dalsi = 0, kol = 0, nej = 0;

  function ukaz(e, o) {
    e.hidden = !o; if (!o) return;
    napis(e.children[2], o.jezdec.jmeno); napis(e.children[3], o.cas.toFixed(1)); e.children[1].style.setProperty('--b', css(o.jezdec.barva));
    e.classList.toggle('blizko', o.cas < 0.6);
  }
  function kolo(ja, z) {
    const c = ja.kola.at(-1), d = nej ? c - nej : 0;
    mez.children[0].textContent = `${t('kolo')} ${ja.kola.length}`; mez.children[1].textContent = casText(c); mez.children[2].textContent = nej ? (d < 0 ? '−' : '+') + Math.abs(d).toFixed(3) : '';
    mez.classList.toggle('ztraci', d > 0); mez.classList.toggle('cil', !!ja.cil); znova(mez);
    nej = nej ? Math.min(nej, c) : c;
  }

  return {
    /** Jednou za snímek, když se jede. */
    krok(z, ja) {
      const sam = z.jezdci.length < 2 || z.rezim === 'cas';
      if (p?.z !== z) { p = novePrehledy(z, ja); dalsi = 0; kol = 0; nej = rekord(z.trat.id); h.hidden = sam; pred.hidden = za.hidden = true; hl.classList.remove('ukaz'); mez.classList.remove('ukaz'); }
      if (sam || z.stav === 'odpocet') return;
      const zpravy = krokPrehledu(p);
      // v chumlu po startu se pořadí mění pořád, hlásit se začne až po pár vteřinách
      if (zpravy.length && z.cas > 3) {
        const u = zpravy.at(-1), nahoru = u.typ === 'predjel';
        hl.children[1].textContent = t('misto').replace('{}', ja.poradi); hl.children[2].style.setProperty('--b', css(u.koho.barva)); hl.children[3].textContent = u.koho.jmeno;
        hl.classList.toggle('dolu', !nahoru); znova(hl); zvuk.predjeti(nahoru);
      }
      if (ja.kola.length !== kol) { kol = ja.kola.length; if (kol) kolo(ja, z); }
      // desetiny přepisované každý snímek by nešly číst
      if (z.cas < dalsi) return;
      dalsi = z.cas + 0.2; const o = odstupy(p); ukaz(pred, ja.cil ? null : o.pred); ukaz(za, ja.cil ? null : o.za);
    },
  };
}

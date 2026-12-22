// Body za smyk na obrazovce: běžící řetěz s násobičem dole uprostřed, součet pod časem a řádek ve výsledcích.
import { t, jazyk } from '../texty.js';
import { el } from './hud.js';
import { SMYK } from '../jadro/smykBody.js';

const cislo = (n) => Math.round(n).toLocaleString(jazyk);
const BARVA = ['#fff', '#fff', 'var(--modra)', 'var(--oranzova)', 'var(--fialova)', 'var(--fialova)', 'var(--zluta)'];
/** Od kolika bodů si řetěz zaslouží pochvalu. */
const POCHVALA = [500, 1500, 3300];

/** @param h {{hud, zvuk, nacti, uloz}} společné věci z main.js */
export function vytvorSmyk({ hud, zvuk, nacti, uloz }) {
  const e = el('<div class="smykRetez"><div><b></b><em></em></div><i></i><small></small></div>'), sou = el('<small class="smykCelkem"></small>');
  hud.koren.append(e); hud.koren.querySelector('.prave').append(sou);
  const [radek, cara, slovo] = e.children, [body, nas] = radek.children, napis = (x, v) => { if (x.textContent !== v) x.textContent = v; };
  const klic = (id) => 'smykRekord.' + id;
  let zavod = null, drzi = 0, rekord = 0, hlaseno = false;
  const trida = (x) => { if (e.dataset.stav !== x) e.dataset.stav = x; };

  return {
    /** Událost jádra {druh: 'drift' | 'konec' | 'rozbity', body, nasobic}, která patří hráči. */
    udalost(u) {
      if (u.druh === 'drift') { drzi = 0; napis(nas, '×' + u.nasobic); e.style.setProperty('--barva', BARVA[u.nasobic]); nas.classList.remove('ukaz'); void nas.offsetWidth; nas.classList.add('ukaz'); if (u.nasobic > 1) zvuk.retez(u.nasobic); return; }
      if (u.body < 100) { drzi = 0.01; return; }
      const p = POCHVALA.filter((x) => u.body >= x).length, rozbity = u.druh === 'rozbity';
      napis(body, '+' + cislo(u.body)); napis(nas, ''); napis(slovo, rozbity ? t('smykRozbity') : p ? t('smykPochvala' + p) : '');
      trida(rozbity ? 'rozbity' : 'hotovo'); drzi = rozbity || p ? 1.5 : 0.9;
      if (!rozbity) zvuk.smykHotovo(p);
      if (rekord && !hlaseno && zavod.ja.smykBody.celkem > rekord) { hlaseno = true; hud.hlaska(t('smykNovy'), 'var(--zluta)'); }
    },
    /** Jednou za snímek, když se jede. */
    krok(z, ja, dt) {
      if (zavod?.z !== z) { zavod = { z, ja }; drzi = 0; hlaseno = false; rekord = nacti(klic(z.trat.id), 0); trida(''); }
      const s = ja.smykBody;
      napis(sou, s.celkem ? `${t('smykBody')} ${cislo(s.celkem)}` : '');
      if (s.retez) { trida('jede'); napis(body, cislo(s.retez)); napis(slovo, ''); cara.style.setProperty('--v', Math.max(0, s.zbyva / SMYK.okno).toFixed(3)); } else if ((drzi -= dt) <= 0) trida('');
    },
    /** Po dojezdu uloží rekord trati a vrátí řádek do výsledků. */
    vysledek(ja, id) {
      const s = ja.smykBody, stary = nacti(klic(id), 0), novy = s.celkem > stary;
      if (novy) uloz(klic(id), s.celkem);
      if (!s.celkem && !stary) return '';
      return `<p class="smykVysledek${novy ? ' novy' : ''}"><span>${t('smykBody')}</span><b>${cislo(s.celkem)}</b>${s.nejRetez ? `<small>${t('smykNejRetez')} ${cislo(s.nejRetez)}</small>` : ''}<small>${novy ? t('smykNovy') : `${t('rekord')} ${cislo(stary)}`}</small></p>`;
    },
  };
}

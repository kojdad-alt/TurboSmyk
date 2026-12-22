// Garáž: výběr auta na otočném stole, vlastnosti, barva, kola a pruhy. main.js zná jen tohle rozhraní.
//   vzhled(id)   jak má hráčovo auto vypadat      otevri/krok/zavri   průběh obrazovky      akce   tlačítka obrazovky
import { AUTA, auto } from './data/auta.js';
import { MODELY } from './data/modely.js';
import { BARVY_AUT } from './kresleni/barvy.js';
import { vytvorGaraz3d } from './kresleni/garaz3d.js';
import { DRUHY_KOL } from './kresleni/kolo3d.js';
import { DRUHY_PRUHU } from './kresleni/auto3d.js';
import { vytvorObrazovkuGaraze } from './ui/garaz.js';

/** @param h společné věci z main.js: {r, nastaveni, uloz, zvuk, obr} */
export function vytvorGaraz({ r, nastaveni, uloz, zvuk, obr }) {
  let sal = null, okno = null;
  // starší uložená data měla jen jednu barvu, ta patří prvnímu autu
  const S = (nastaveni.vzhled ??= { [AUTA[0].id]: { barva: nastaveni.barva } });
  const styl = (id) => { const R = MODELY[id], s = S[id] ?? {}; return { barva: s.barva ?? R.barva, kola: DRUHY_KOL.includes(s.kola) ? s.kola : R.rafek, pruhy: DRUHY_PRUHU.includes(s.pruhy) ? s.pruhy : R.pruhy }; };
  const vzhled = (id = nastaveni.auto) => { const s = styl(id); return { typ: id, barva: BARVY_AUT[s.barva] ?? BARVY_AUT[0], kola: s.kola, pruhy: s.pruhy }; };
  const zapamatuj = () => { nastaveni.barva = styl(nastaveni.auto).barva; uloz('nastaveni', nastaveni); };
  const zmen = (co, hodnota) => { const id = nastaveni.auto; S[id] = { ...styl(id), [co]: hodnota }; zapamatuj(); sal?.vzhled(vzhled()); sal?.model.skok(); okno?.obnov(id, styl(id)); okno?.nahledy([id]); };

  function vyber(id) {
    if (id === nastaveni.auto) return;
    const smer = Math.sign(AUTA.indexOf(auto(id)) - AUTA.indexOf(auto(nastaveni.auto)));
    nastaveni.auto = id; zapamatuj();
    sal?.auto(vzhled(), smer); okno?.obnov(id, styl(id));
  }

  nastaveni.barva = styl(nastaveni.auto).barva;

  return {
    vzhled, vyber,
    /** Vedlejší auto v seznamu, pro šipky v menu. */
    dalsi(o) { const i = AUTA.indexOf(auto(nastaveni.auto)); vyber(AUTA[(i + o + AUTA.length) % AUTA.length].id); },
    otevri() {
      sal ??= vytvorGaraz3d(r); sal.auto(vzhled(), 0);
      okno = vytvorObrazovkuGaraze(obr, { sal, vzhled, vyber: (id) => { if (id !== nastaveni.auto) zvuk.klik(); vyber(id); } });
      okno.obnov(nastaveni.auto, styl(nastaveni.auto)); okno.nahledy(AUTA.map((a) => a.id));
    },
    zavri() { okno?.zavri(); okno = null; },
    krok(dt) { sal.krok(dt, okno?.volno()); },
    akce: { autoGaraz: vyber, barva: (h) => zmen('barva', +h), kola: (h) => zmen('kola', h), pruhy: (h) => zmen('pruhy', h) },
  };
}

// Garáž: výběr a nákup aut na otočném stole, vlastnosti, barva, kola a pruhy. main.js zná jen tohle rozhraní.
//   vzhled(id)   jak má hráčovo auto vypadat      otevri/krok/zavri   průběh obrazovky      akce   tlačítka obrazovky
import { AUTA, auto } from './data/auta.js';
import { MODELY } from './data/modely.js';
import { BARVY_AUT } from './kresleni/barvy.js';
import { vytvorGaraz3d } from './kresleni/garaz3d.js';
import { DRUHY_KOL } from './kresleni/kolo3d.js';
import { DRUHY_PRUHU } from './kresleni/auto3d.js';
import { vytvorObrazovkuGaraze } from './ui/garaz.js';

/** @param h společné věci z main.js: {r, nastaveni, uloz, zvuk, obr, kasa} */
export function vytvorGaraz({ r, nastaveni, uloz, zvuk, obr, kasa }) {
  // starší uložená data měla jen jednu barvu, ta patří prvnímu autu
  const S = (nastaveni.vzhled ??= { [AUTA[0].id]: { barva: nastaveni.barva } });
  if (!kasa.ma(nastaveni.auto)) nastaveni.auto = AUTA[0].id;
  // na stole může stát i auto, které hráč ještě nemá; jezdí se pořád v nastaveni.auto
  let sal = null, okno = null, videt = nastaveni.auto;
  const styl = (id) => { const R = MODELY[id], s = S[id] ?? {}; return { barva: s.barva ?? R.barva, kola: DRUHY_KOL.includes(s.kola) ? s.kola : R.rafek, pruhy: DRUHY_PRUHU.includes(s.pruhy) ? s.pruhy : R.pruhy }; };
  const vzhled = (id = nastaveni.auto) => { const s = styl(id); return { typ: id, barva: BARVY_AUT[s.barva] ?? BARVY_AUT[0], kola: s.kola, pruhy: s.pruhy }; };
  const zapamatuj = () => { nastaveni.barva = styl(nastaveni.auto).barva; uloz('nastaveni', nastaveni); };
  const obnov = () => okno?.obnov(videt, styl(videt), { mince: kasa.mince, ma: kasa.ma, jezdi: nastaveni.auto });
  const zmen = (co, hodnota) => { if (!kasa.ma(videt)) return; S[videt] = { ...styl(videt), [co]: hodnota }; zapamatuj(); sal?.vzhled(vzhled()); sal?.model.skok(); obnov(); okno?.nahledy([videt]); };

  function vyber(id) {
    if (id === videt) return;
    const smer = Math.sign(AUTA.indexOf(auto(id)) - AUTA.indexOf(auto(videt)));
    videt = id; if (kasa.ma(id)) { nastaveni.auto = id; zapamatuj(); }
    sal?.auto(vzhled(id), smer); obnov();
  }
  function koupit() {
    if (!kasa.koupit(videt)) { zvuk.nejde(); okno.zatres(); return; }
    nastaveni.auto = videt; zapamatuj(); sal.oslava(); obnov();
  }
  nastaveni.barva = styl(nastaveni.auto).barva;

  return {
    vzhled, vyber,
    /** Vedlejší koupené auto, pro šipky v menu. */
    dalsi(o) { const L = AUTA.filter((a) => kasa.ma(a.id)), i = L.indexOf(auto(nastaveni.auto)); videt = nastaveni.auto; vyber(L[(i + o + L.length) % L.length].id); },
    otevri() {
      videt = nastaveni.auto; sal ??= vytvorGaraz3d(r); sal.auto(vzhled(), 0);
      okno = vytvorObrazovkuGaraze(obr, { sal, vzhled, vyber: (id) => { if (id !== videt) zvuk.klik(); vyber(id); } });
      obnov(); okno.nahledy(AUTA.map((a) => a.id));
    },
    zavri() { okno?.zavri(); okno = null; },
    krok(dt) { sal.krok(dt, okno?.volno()); },
    akce: { autoGaraz: vyber, koupit, barva: (h) => zmen('barva', +h), kola: (h) => zmen('kola', h), pruhy: (h) => zmen('pruhy', h) },
  };
}

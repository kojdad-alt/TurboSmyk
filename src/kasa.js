// Mince hráče: počítá je po závodě, ukládá a ukazuje na výsledcích i v menu. Pravidla jsou v jadro/odmeny.js.
import { novySledovac, odmena, soucet, nactiKasu, kup, dalsiAuto } from './jadro/odmeny.js';
import { panelVydelku, stavMinci, pocitej } from './ui/mince.js';

/** @param h {nacti, uloz, zvuk, vybrane} vybrane = auto uložené z dřívějška */
export function vytvorKasu({ nacti, uloz, zvuk, vybrane }) {
  let k = nactiKasu(nacti('garaz', null), vybrane), sledovac = novySledovac();
  const zapis = (nova) => { k = nova; uloz('garaz', k); };
  /** Auto, na které už hráč našetřil. */
  const dosazitelne = () => { const d = dalsiAuto(k); return d && k.mince >= d.cena ? d : null; };

  return {
    get mince() { return k.mince; },
    ma: (id) => k.auta.includes(id),
    koupit(id) { const n = kup(k, id); if (n) { zapis(n); zvuk.koupeno(); } return !!n; },
    start() { sledovac = novySledovac(); },
    krok(ja) { sledovac.krok(ja); },
    /**
     * Připíše mince za dojetou jízdu a doplní je do otevřené obrazovky výsledků.
     * @param o {{koren, ja, trat, obtiznost, sam, rekord, navic, rozjete}} navic = co přidá režim (medaile, pohár), rozjete = režim pokračuje dál, do garáže se teď neodchází
     */
    vyplat({ koren, ja, trat, obtiznost, sam, rekord, navic, rozjete }) {
      const vyhra = `${trat.id}.${obtiznost}`, prvni = !sam && ja.poradi === 1 && !k.vyhry.includes(vyhra);
      const radky = odmena({ poradi: sam ? 0 : ja.poradi, obtiznost: sam ? '' : obtiznost, kol: ja.kola.length, cista: sledovac.stav.cista, smyk: ja.smykBody.celkem, rekord, prvniVyhra: prvni, ...navic });
      const pred = k.mince; zapis({ ...k, mince: pred + soucet(radky), vyhry: prvni ? [...k.vyhry, vyhra] : k.vyhry });
      const p = panelVydelku(radky, k.mince, dalsiAuto(k), !rozjete), o = koren.querySelector('.obrazovka.vysl'); if (!o) return;
      o.insertBefore(p, o.lastElementChild); pocitej(p.querySelector('[data-do]'), zvuk.mince);
    },
    /** V menu přidá k tlačítku garáže stav mincí a upozornění, že je na co utratit. */
    doMenu(koren) {
      const b = koren.querySelector('.doGaraze'); if (!b) return;
      b.firstElementChild.insertAdjacentHTML('beforeend', stavMinci(k.mince)); b.classList.toggle('novinka', !!dosazitelne());
      koren.querySelector('.vyberAuta')?.classList.toggle('jedine', k.auta.length < 2);
    },
  };
}

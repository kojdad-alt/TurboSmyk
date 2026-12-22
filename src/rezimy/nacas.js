// Jízda na čas: hráč sám na trati, zapisuje se jeho nejlepší kolo a při dalším kole jede proti němu jako duch.
// Druhý duch, v barvě kovu, ukazuje tempo na nejbližší medaili, kterou hráč ještě nemá.
import { ROZJEZD } from '../jadro/zavod.js';
import { novyZaznam, nactiDucha, otiskTrati } from '../jadro/duch.js';
import { casyMedaili, medaileZa, duchNaCas } from '../jadro/medaile.js';
import { MEDAILE } from '../data/medaile.js';
import { TRATE } from '../data/trate.js';
import { vytvorDucha3d } from '../kresleni/duch3d.js';
import { vytvorHudNaCas, panelNaCas, vysledkyNaCas } from '../ui/nacas.js';
import { medaile, BARVA_MEDAILE, KOV_DUCHA } from '../ui/medaile.js';
import { t, casText } from '../texty.js';

/** @param h společné věci z main.js: {scena, hud, zvuk, nacti, uloz, postavModel(jezdec), slavit()} */
export function vytvorNaCas(h) {
  const vlastni3d = vytvorDucha3d(h.scena), medaile3d = vytvorDucha3d(h.scena), hudCas = vytvorHudNaCas(h.hud.koren);
  const naMape = [{ x: 0, z: 0, barva: 'rgba(120,205,255,.8)' }, { x: 0, z: 0, barva: '' }];
  let trat, zavod, ja, casy, duch, cil, zapis, kolo, pred;
  const zaznam = (tr) => { const z = h.nacti('cas.' + tr.id, null); return nactiDucha(z, tr) ? z : null; };
  /** Nejlepší kolo na trati bez rozbalování ducha; po přestavbě trati starý čas neplatí. */
  const cas = (id) => { const z = h.nacti('cas.' + id, null), def = TRATE.find((x) => x.id === id); return z && z.otisk === otiskTrati(def) ? z.cas : 0; };

  function nasad(z) {
    duch = nactiDucha(z, trat); zavod.rekord = duch?.cas ?? Infinity;
    const ma = medaileZa(duch?.cas, casy); cil = ma < 3 ? duchNaCas(trat, casy[ma]) : null;
    vlastni3d.skryj(); medaile3d.skryj();
    if (duch) vlastni3d.model(h.postavModel(z.jezdec ?? {}));
    if (cil) { medaile3d.model(h.postavModel({ typ: ja.typ?.id })); medaile3d.barva(KOV_DUCHA[ma + 1]); naMape[1].barva = KOV_DUCHA[ma + 1]; }
    hudCas.cil(casy, ma);
    return ma;
  }

  return {
    id: 'cas', sam: true, rozjezd: ROZJEZD,
    start(z, jezdec, tr) {
      zavod = z; ja = jezdec; trat = tr; casy = casyMedaili(tr, MEDAILE); zapis = null; kolo = 0;
      z.rezim = 'cas';
      const minuly = zaznam(tr); pred = minuly?.cas ?? 0;
      const ma = nasad(minuly); z.popisek = ma < 3 ? `${t('dozen' + (ma + 1))}: ${casText(casy[ma])}` : `${t('dozenSebe')}: ${casText(pred)}`;
    },
    /** Po každém kroku fyziky. */
    krokJadra() {
      if (ja.nejDal !== kolo) {
        const cas = ja.kola.at(-1);
        if (kolo > 0) dojel(cas);
        kolo = ja.nejDal; zapis = novyZaznam(ja.casKola); vlastni3d.zablikej(); medaile3d.zablikej();
      }
      if (!ja.cil) zapis?.krok(ja.auto);
    },
    kresli(vja, oko, dt, jede) {
      if (!kolo || ja.cil) { vlastni3d.skryj(); medaile3d.skryj(); zavod.duchove = null; hudCas.rozdil(null); return; }
      if (!jede) return;
      zavod.duchove = naMape.filter((m, i) => {
        const d = i ? cil : duch; if (!d) return false;
        const p = (i ? medaile3d : vlastni3d).krok(d, ja.casKola, vja, oko, dt); m.x = p.x; m.z = p.z; return true;
      });
      // dokud hráč nemá vlastní čas, měří se s duchem na medaili
      hudCas.rozdil(ja.casKola - (duch ?? cil).casNaDraze(ja.ujeto - (kolo - 1) * trat.delka));
    },
    /** Hlášky o kolech si režim říká sám, proti uloženému rekordu, ne jen proti dnešní jízdě. */
    udalost: (u) => u.typ === 'kolo' || u.typ === 'cil',
    konec() { vlastni3d.skryj(); medaile3d.skryj(); },
    vysledky: () => ({ html: vysledkyNaCas({ kola: ja.kola, nej: ja.nejKolo, pred, casy }) }),
    /** Mince navíc jen za medaile, které v téhle jízdě přibyly. */
    odmena: () => { const bylo = medaileZa(pred, casy), ma = medaileZa(ja.nejKolo, casy); return { medaile: [1, 2, 3].filter((m) => m > bylo && m <= ma) }; },
    menu: (tr) => ({ panel: panelNaCas(casyMedaili(tr, MEDAILE), cas(tr.id)), rekord: cas, znacka: (id) => { const m = medaileZa(cas(id), MEDAILE[id]?.casy ?? []); return m ? medaile(m, 'naKarte') : ''; } }),
  };

  function dojel(cas) {
    const stary = duch?.cas ?? 0, m = medaileZa(cas, casy), bylo = medaileZa(stary, casy);
    if (!stary || cas < stary) {
      const z = { ...zapis.hotovo(cas), otisk: otiskTrati(trat.def), jezdec: { barva: ja.barva, typ: ja.typ?.id } };
      h.uloz('cas.' + trat.id, z); nasad(z);
      if (m > bylo) { h.hud.hlaska(`${t('medaile' + m)}! ${casText(cas)}`, BARVA_MEDAILE[m]); h.slavit(); } else h.hud.hlaska(stary ? `${t('rekord')}! −${(stary - cas).toFixed(3)}` : casText(cas), 'var(--zluta)');
      h.zvuk.cil(true);
    } else { h.hud.hlaska(`${casText(cas)}  +${(cas - stary).toFixed(3)}`); h.zvuk.kolo(); }
  }
}

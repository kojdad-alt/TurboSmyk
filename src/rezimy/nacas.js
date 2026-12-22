// Jízda na čas: hráč sám na trati, zapisuje se jeho nejlepší kolo a při dalším kole jede proti němu jako duch.
import { ROZJEZD } from '../jadro/zavod.js';
import { novyZaznam, nactiDucha, otiskTrati } from '../jadro/duch.js';
import { casyMedaili, medaileZa } from '../jadro/medaile.js';
import { MEDAILE } from '../data/medaile.js';
import { TRATE } from '../data/trate.js';
import { vytvorDucha3d } from '../kresleni/duch3d.js';
import { vytvorHudNaCas, panelNaCas, vysledkyNaCas } from '../ui/nacas.js';
import { medaile, BARVA_MEDAILE } from '../ui/medaile.js';
import { t, casText } from '../texty.js';

/** @param h společné věci z main.js: {scena, hud, zvuk, nacti, uloz, postavModel(jezdec), slavit()} */
export function vytvorNaCas(h) {
  const duch3d = vytvorDucha3d(h.scena), hudCas = vytvorHudNaCas(h.hud.koren);
  let trat, zavod, ja, casy, duch, zapis, kolo, pred, mapa;
  const zaznam = (tr) => { const z = h.nacti('cas.' + tr.id, null); return nactiDucha(z, tr) ? z : null; };
  /** Nejlepší kolo na trati bez rozbalování ducha; po přestavbě trati starý čas neplatí. */
  const cas = (id) => { const z = h.nacti('cas.' + id, null), def = TRATE.find((x) => x.id === id); return z && z.otisk === otiskTrati(def) ? z.cas : 0; };

  function nasad(z) {
    duch = nactiDucha(z, trat); zavod.rekord = duch?.cas ?? Infinity; zavod.duch = null;
    if (duch) duch3d.model(h.postavModel(z.jezdec ?? {})); else duch3d.skryj();
    hudCas.cil(casy, medaileZa(duch?.cas, casy));
  }

  return {
    id: 'cas', sam: true, rozjezd: ROZJEZD,
    start(z, jezdec, tr) {
      zavod = z; ja = jezdec; trat = tr; casy = casyMedaili(tr, MEDAILE); zapis = null; kolo = 0; mapa = { x: 0, z: 0 };
      z.rezim = 'cas';
      const minuly = zaznam(tr); pred = minuly?.cas ?? 0;
      nasad(minuly);
    },
    /** Po každém kroku fyziky. */
    krokJadra() {
      if (ja.nejDal !== kolo) {
        const cas = ja.kola.at(-1);
        if (kolo > 0) dojel(cas);
        kolo = ja.nejDal; zapis = novyZaznam(ja.casKola); duch3d.zablikej();
      }
      if (!ja.cil) zapis?.krok(ja.auto);
    },
    kresli(vja, oko, dt, jede) {
      if (!duch || !kolo || ja.cil) { duch3d.skryj(); zavod.duch = null; hudCas.rozdil(null); return; }
      if (!jede) return;
      const m = duch3d.krok(duch, ja.casKola, vja, oko, dt); mapa.x = m.x; mapa.z = m.z; zavod.duch = mapa;
      hudCas.rozdil(ja.casKola - duch.casNaDraze(ja.ujeto - (kolo - 1) * trat.delka));
    },
    /** Hlášky o kolech si režim říká sám, proti uloženému rekordu, ne jen proti dnešní jízdě. */
    udalost: (u) => u.typ === 'kolo' || u.typ === 'cil',
    konec() { duch3d.skryj(); },
    vysledky: () => ({ html: vysledkyNaCas({ kola: ja.kola, nej: ja.nejKolo, pred, casy }) }),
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

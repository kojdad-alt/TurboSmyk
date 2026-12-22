// Obyčejný závod: po dojezdu stupně vítězů s auty prvních tří a vedle nich výsledky.
import { vysledky } from '../jadro/zavod.js';
import { postavPodium } from '../kresleni/podium.js';
import { vysledkyZavodu } from '../ui/cil.js';
import { casText, t } from '../texty.js';

/** Jakou část šířky (na výšku výšky) obrazu mají stupně pro sebe, zbytek je pro tabulku. */
const PODIL = 0.58;

/** @param h společné věci z main.js: {scena, postavModel(jezdec), podium(), konfety(misto)} */
export function vytvorZavod(h) {
  let zavod = null, podium = null, konfety = 0, od = 0;
  return {
    id: 'zavod',
    start(z) { zavod = z; },
    vysledky(rekord) {
      const v = vysledky(zavod), prvni = v[0].cas;
      h.podium(); konfety = od = 0;
      podium = postavPodium(h.scena, zavod.trat, v.slice(0, 3).map((x) => ({
        misto: x.poradi, jmeno: x.jezdec.jmeno, body: x.poradi === 1 ? casText(x.cas) : `+${(x.cas - prvni).toFixed(3)} s`,
        model: h.postavModel({ ...x.jezdec, typ: x.jezdec.typ.id, cislo: x.jezdec.hrac ? 1 : (x.jezdec.cislo ?? x.jezdec.i) + 2 }),
      })));
      // kdo vyhrál, má první po ruce další trať, ostatní odvetu
      const znovu = ['znovu', t('znovu')], dal = ['dalsiTrat', t('dalsiTrat')];
      return { trida: 'cilZavodu', html: vysledkyZavodu(v, rekord), tlacitka: [...(v[0].jezdec.hrac ? [dal, znovu] : [znovu, dal]), ['menu', t('menu')]] };
    },
    /** Kamera na stupně; vrátí místo, kam má svítit slunce se stínem. */
    oko(k, cas) {
      if (!podium) return null;
      od ||= cas;
      const w = innerWidth, v = innerHeight, vys = w < v, x = Math.min(1, (cas - od) / 2.4), dojezd = 1 + 0.55 * (1 - x) ** 3;
      podium.kamera(k, cas - od, vys ? 1 : PODIL, dojezd);
      if (vys) k.setViewOffset(w, v, 0, v * 0.24, w, v); else k.setViewOffset(w, v, (-w * (1 - PODIL)) / 2, 0, w, v);
      if (cas > konfety) { konfety = cas + 1.3; h.konfety(podium.nadVitezem); }
      return podium.stred;
    },
    konec() { podium?.zahod(); podium = null; },
  };
}

// Šampionát: všechny tratě za sebou se stejnými soupeři, body za umístění a stupně vítězů. Ukládá se po každém závodě.
import { novySampionat, zapisZavod, tabulka, rost, hotovo, platny, bodyZa } from '../jadro/sampionat.js';
import { vysledky } from '../jadro/zavod.js';
import { TRATE } from '../data/trate.js';
import { auto } from '../data/auta.js';
import { BARVY_AUT } from '../kresleni/barvy.js';
import { postavPodium } from '../kresleni/podium.js';
import { vytvorUvod, zavodZ, panelSampionatu, tlacitkoZahodit, pasZavodu, vysledkyZavodu, poradiSampionatu, konecSampionatu } from '../ui/sampionat.js';
import { medaile } from '../ui/medaile.js';
import { t } from '../texty.js';

/** @param h společné věci z main.js, navíc {nastaveni, zavodit(), podium(), konfety(misto)} */
export function vytvorSampionat(h) {
  const id = TRATE.map((x) => x.id), uvod = vytvorUvod(h.hud.koren);
  let s = h.nacti('sampionat', null), zavod = null, podium = null, konfety = 0, ptaSe = false;
  if (!platny(s, id)) s = null;
  // dokud se nedojel první závod, není co ztratit a obtížnost jde ještě změnit
  const bezi = () => !!s && s.zavody.length > 0 && !hotovo(s), kolikaty = () => s.zavody.length + 1, jmenoTrati = (x) => t('trat_' + x);

  /** Kdyby si hráč během poháru vybral barvu některého soupeře, dostane ten soupeř volnou. */
  function barva(j) {
    const moje = BARVY_AUT[h.nastaveni.barva]; if (j.hrac) return moje;
    return j.barva !== moje ? j.barva : BARVY_AUT.find((b) => b !== moje && !s.jezdci.some((x) => x.barva === b));
  }
  const radek = (r) => ({ ...r, hrac: !!r.jezdec.hrac, jmeno: r.jezdec.hrac ? t('ty') : r.jezdec.jmeno, barva: barva(r.jezdec) });
  const poradi = (po) => tabulka(s, po).map(radek);

  function zapis() {
    const v = vysledky(zavod), mista = s.jezdci.map((j, i) => v.find((x) => (j.hrac ? x.jezdec.hrac : x.jezdec.cislo === i)).poradi), kde = `${zavodZ(kolikaty(), s.trate.length)} · ${jmenoTrati(zavod.trat.id)}`;
    s = zapisZavod(s, mista); h.uloz('sampionat', s);
    if (hotovo(s)) { const p = h.nacti('pohary', {}), ja = poradi().find((r) => r.hrac); h.uloz('pohary', { ...p, [s.obtiznost]: Math.min(p[s.obtiznost] ?? 99, ja.poradi) }); }
    return { html: vysledkyZavodu(v.map((x) => ({ poradi: x.poradi, cas: x.cas, odhad: x.odhad, zisk: bodyZa(x.poradi), hrac: x.jezdec.hrac, jmeno: x.jezdec.jmeno, barva: x.jezdec.barva })), kde), tlacitka: [['vRezimu', t('pokracovat'), 'poradi'], ['menu', t('menu')]] };
  }

  const AKCE = {
    poradi() {
      const n = s.zavody.length, konec = hotovo(s), pred = n > 1 ? tabulka(s, n - 1) : null;
      const radky = poradi().map((r) => ({ ...r, predtim: pred ? pred.find((x) => x.i === r.i).poradi : r.poradi }));
      return { html: poradiSampionatu(radky, t(konec ? 'konecnePoradi' : 'prubeznePoradi'), zavodZ(n, s.trate.length), konec ? '' : `${t('dalsiTrat')}: ${jmenoTrati(s.trate[n])}`), tlacitka: [['vRezimu', t(konec ? 'stupneVitezu' : 'dalsiZavod'), konec ? 'podium' : 'dalsi'], ['menu', t('menu')]] };
    },
    dalsi() { h.zavodit(); },
    podium() {
      const tab = poradi(), ja = tab.find((r) => r.hrac), trat = zavod.trat;
      h.podium(); podium = postavPodium(h.scena, trat, tab.slice(0, 3).map((r) => ({ misto: r.poradi, jmeno: r.jmeno, body: `${r.body} ${t('bodu')}`, model: h.postavModel({ ...r.jezdec, typ: r.jezdec.typ ?? h.nastaveni.auto, barva: r.barva, cislo: r.hrac ? 1 : r.i + 2 }) }))); konfety = 0;
      h.zvuk.cil(ja.poradi <= 3);
      return { trida: 'podium', html: konecSampionatu(ja, tab[0]), tlacitka: [['vRezimu', t('novySampionat'), 'dalsi'], ['menu', t('menu')]] };
    },
    zahodit() { if (ptaSe) { s = null; h.uloz('sampionat', null); } ptaSe = !ptaSe; return 'menu'; },
  };

  return {
    id: 'sampionat', jednou: true,
    trat: () => (bezi() ? s.trate[s.zavody.length] : id[0]),
    souperi(novi) {
      if (!bezi()) { s = novySampionat({ trate: id, souperi: novi.map((j) => ({ ...j, typ: j.typ.id })), obtiznost: h.nastaveni.obtiznost, seminko: (Math.random() * 1e6) | 0 }); }
      return rost(s).map((j) => ({ ...j, typ: auto(j.typ), barva: barva(j) }));
    },
    start(z) { zavod = z; ptaSe = false; z.popisek = zavodZ(kolikaty(), s.trate.length); uvod(zavodZ(kolikaty(), s.trate.length), jmenoTrati(z.trat.id)); },
    vysledky: zapis,
    akce: (co) => AKCE[co]?.(),
    /** Na stupních vítězů vede kameru režim; vrátí místo, kam má svítit slunce se stínem. */
    oko(k, cas) {
      if (!podium) return null;
      podium.kamera(k, cas); if (cas > konfety) { konfety = cas + 1.3; h.konfety(podium.nadVitezem); }
      return podium.stred;
    },
    konec() { podium?.zahod(); podium = null; },
    menu() {
      const pohary = h.nacti('pohary', {}), zavody = (bezi() ? s.trate : novySampionat({ trate: id, souperi: [] }).trate).map((x) => ({ def: TRATE.find((d) => d.id === x) }));
      if (bezi()) { const ja = s.jezdci.findIndex((j) => j.hrac); s.zavody.forEach((m, i) => { zavody[i].misto = m[ja]; zavody[i].body = bodyZa(m[ja]); }); }
      return {
        karty: pasZavodu(zavody, bezi() ? s.zavody.length : 0), tlacitko: t(bezi() ? 'pokracovat' : 'zacitSampionat'),
        panel: bezi() ? panelSampionatu(poradi(), kolikaty(), s.trate.length, s.obtiznost) : undefined,
        vedle: bezi() ? tlacitkoZahodit(ptaSe) : '',
        znackaObtiznosti: (o) => (pohary[o] <= 3 ? medaile(4 - pohary[o], 'uTextu') : ''),
      };
    },
  };
}

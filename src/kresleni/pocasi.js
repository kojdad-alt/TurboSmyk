// Déšť: šedá obloha, slabší slunce, mokrá silnice s loužemi, kapky a šum. Svět se nestaví znovu, jen se přebarví a po dešti vrátí.
import * as T from '../../vendor/three.min.js';
import { vytvorDest } from './prostredi/srazky.js';
import { vytvorMokro } from './prostredi/mokro.js';
import { prechodOblohy } from './krajina.js';

const DEST = {
  obloha: ['#4d5b6c', '#7f90a1', '#b4c0ca'], mlha: 0xa9b6c1, mlhaOd: 45, mlhaDo: 430, louze: 0x6f8193,
  slunce: 0xd4e0ec, slunceSila: 0.32, nebe: 0xb9c9d8, okolni: 1.18, mrak: 0x76828e, asfalt: 0x9ba1ab,
};

export function vytvorPocasi(scena, efekty, zvuk, slabe) {
  const kapky = vytvorDest({ pocet: slabe ? 700 : 1900, barva: 0xeaf1f8, sila: 0.5, denni: true });
  kapky.o.visible = false; scena.add(kapky.o);
  let prsi = false, svet = null, vrat = null, mokro = null;

  /** Přebarví svět a zapamatuje si, jak ho vrátit. Noční město je mokré samo, tomu stačí hustší déšť. */
  function zatahni(s) {
    const zpet = [], zmen = (o, k, v) => { const bylo = o[k]; o[k] = v; zpet.push(() => { o[k] = bylo; }); }, obarvi = (c, b) => { const bylo = c.getHex(); c.setHex(b); zpet.push(() => c.setHex(bylo)); };
    zmen(scena.fog, 'near', Math.min(scena.fog.near, DEST.mlhaOd)); zmen(scena.fog, 'far', Math.min(scena.fog.far, DEST.mlhaDo));
    if (!s.prostredi.noc) {
      obarvi(scena.fog.color, DEST.mlha);
      mokro = vytvorMokro({ textura: new T.DataTexture(new Uint8Array(4), 1, 1), meze: new T.Vector4(0, 0, 1, 1) }, [], DEST.louze); mokro.U.uMapa.value.needsUpdate = true;
      const obloha = prechodOblohy(DEST.obloha), nove = [obloha, mokro.U.uMapa.value];
      s.koren.traverse((o) => {
        if (o.name === 'obloha') zmen(o.material, 'map', obloha);
        else if (o.name === 'mraky') { obarvi(o.material.color, DEST.mrak); zmen(o.material, 'emissiveIntensity', 0.08); }
        else if (o.name === 'silnice') { const m = mokro.na(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7, color: DEST.asfalt })); nove.push(m); zmen(o, 'material', m); }
        else if (o.isDirectionalLight) { zmen(o, 'intensity', o.intensity * DEST.slunceSila); obarvi(o.color, DEST.slunce); }
        else if (o.isHemisphereLight) { zmen(o, 'intensity', o.intensity * DEST.okolni); obarvi(o.color, DEST.nebe); }
      });
      zpet.push(() => nove.forEach((x) => x.dispose()));
    }
    return () => { zpet.reverse().forEach((f) => f()); mokro = null; };
  }

  return {
    /** Před přestavbou světa a při každém novém závodě. */
    nastav(s, dest) {
      if (s === svet && dest === prsi) return;
      vrat?.(); vrat = null; svet = s; prsi = dest; kapky.o.visible = false;
      if (dest) vrat = zatahni(s);
    },
    /** @param stred auto nebo místo, kam se kouká @param auta poslední je hráč @param jede běží závod: kapky se natahují podle rychlosti a od kol stříká voda */
    krok(cas, dt, trat, stred, kamera, auta, jede) {
      if (!prsi) { zvuk.dest(0); return; }
      const strop = !!stred.misto && trat.vzorky[stred.misto.i].usek === 'tunel';
      zvuk.dest(!jede ? 0.55 : strop ? 0.2 : 1);
      if (jede && dt) for (const a of auta) if (Math.hypot(a.x - stred.x, a.z - stred.z) < 90) efekty.voda(a, a === auta.at(-1));
      kapky.krok(cas, dt, strop, jede ? stred : { pohyb: 0, rychlost: 0 }); mokro?.krok(cas, kamera.position.x, kamera.position.z, auta);
    },
  };
}

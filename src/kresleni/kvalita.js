// Přenáší zvolenou kvalitu do vykreslování: rozlišení, stíny, hustota ozdob a částic. Vše se mění za běhu bez přestavby světa.
import * as T from '../../vendor/three.min.js';
import { UROVNE, novaKvalita, uroven, zmerFps, hustotaBodu } from '../jadro/kvalita.js';

/**
 * @param priZmene zavolá se po každé změně, main podle toho přenastaví velikost plátna
 * @param priSnizeni dostane stupeň automatiky k uložení
 */
export function vytvorKvalitu({ efekty, slabe, volba, minule, priZmene, priSnizeni }) {
  let k = novaKvalita(volba, slabe, minule), koren = null, modely = [], mereno = 0, snimku = 0;
  // kruh pod autem nahrazuje stín, když jsou stíny vypnuté; bez něj auta vypadají, že se vznášejí
  const stinG = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(1.25, 1, 2.45), stinM = new T.MeshBasicMaterial({ color: 0x0b0d12, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 });
  const U = () => UROVNE[uroven(k)[0]];

  function naSvet() {
    koren?.traverse((o) => {
      if (o.isDirectionalLight) {
        o.castShadow = U().stin > 0;
        if (U().stin && o.shadow.mapSize.x !== U().stin) { o.shadow.mapSize.setScalar(U().stin); o.shadow.map?.dispose(); o.shadow.map = null; }
      }
      // ozdoby jsou rozhozené náhodně, takže stačí kreslit jen začátek seznamu a prořídnou rovnoměrně
      if (o.isInstancedMesh && o.userData.ozdoba) { o.userData.plno ??= o.count; o.count = Math.ceil(o.userData.plno * U().ozdoby); }
    });
  }
  function naAuta() {
    for (const m of modely) {
      if (!m.stinek) { m.stinek = new T.Mesh(stinG, stinM); m.stinek.position.y = 0.06; m.koren.add(m.stinek); }
      m.stinek.visible = !U().stin;
    }
  }
  function pouzij() { efekty.podil = U().castice; naSvet(); naAuta(); mereno = snimku = 0; priZmene?.(); }

  efekty.podil = U().castice;
  return {
    get hustota() { return hustotaBodu(k, devicePixelRatio || 1); },
    get uroven() { return uroven(k)[0]; },
    svet(s) { koren = s.koren; k.preskoc = true; naSvet(); },
    auta(m) { modely = m; naAuta(); },
    volba(v) { if (v === k.volba) return; k = novaKvalita(v, slabe); pouzij(); },
    /** Volá se každý snímek se skutečnou dobou od minulého. */
    snimek(dt) {
      if (dt > 0.25) { mereno = snimku = 0; return; }   // návrat z jiné karty
      mereno += dt; snimku++;
      if (mereno < 2.5) return;
      const fps = snimku / mereno; mereno = snimku = 0;
      if (zmerFps(k, fps)) { pouzij(); priSnizeni?.(k.i); }
    },
  };
}

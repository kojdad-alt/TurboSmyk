// Úvod závodu: tři krátké záběry na trať a startovní rošt, než začne odpočet. Závod během nich stojí.
// Celý se ukáže jen napoprvé, na trati, kterou hráč už zná, zbude krátký záběr na rošt. Čekat pokaždé by brzdilo.
// Přeskočí ho jakákoli klávesa, klepnutí nebo tlačítko gamepadu.
import * as T from '../vendor/three.min.js';
import { hladce, michej } from './jadro/matika.js';
import { el } from './ui/hud.js';
import { t } from './texty.js';

/** Nejprudší místo trati, dost daleko od startu, aby každý záběr ukázal něco jiného. */
function nejostrejsi(trat) {
  let nej = trat.delka / 2, sila = 0;
  for (let s = 130; s < trat.delka - 130; s += 6) {
    let k = 0; for (let d = -12; d <= 12; d += 6) k += trat.bod(s + d).krivost;
    if (Math.abs(k) > sila) { sila = Math.abs(k); nej = s; }
  }
  return nej;
}

/** Záběr: jak dlouho trvá, zorný úhel a dva body, mezi kterými kamera jede a mezi kterými se otáčí pohled. Bod = [vzdálenost, bok, výška]. */
function zabery(trat, zavod) {
  const z = nejostrejsi(trat), ven = -Math.sign(trat.bod(z).krivost), posledni = zavod.jezdci.at(-1).auto.misto;
  const rost = posledni.s - trat.delka, strana = Math.sign(posledni.bok) || -1;
  return [
    { trva: 2.1, fov: 52, od: [rost - 62, 0, 21], do: [rost - 14, 0, 7.5], pohledOd: [rost + 46, 0, 1], pohledDo: [30, 0, 3] },
    { trva: 2.1, fov: 50, od: [z - 62, ven * 5, 15], do: [z - 26, ven * 3, 7], pohledOd: [z + 4, 0, 0], pohledDo: [z + 22, 0, 0.5] },
    { trva: 2.4, fov: 44, od: [3, strana * 7, 1.5], do: [rost + 6.5, strana * 6.6, 1.35], pohledOd: [-12, strana * 1, 0.9], pohledDo: [rost - 1, strana * 3, 0.75] },
  ];
}

/** Jak dlouho trvá rošt, když je to jediný záběr. */
const ROST_SAM = 1.7;

/** @param ulozeni {{nacti, uloz}} pamatuje si, které tratě už hráč viděl */
export function vytvorUvod(koren, kamera, { nacti, uloz }) {
  const e = el(`<div class="uvodZavodu" hidden><div class="uvodText"><h2></h2><p></p></div><small>${t('preskocit')}</small></div>`);
  koren.append(e);
  const stred = new T.Vector3(), misto = new T.Vector3();
  let trat = null, plan = [], cas = 0, bezi = false, pad = null;

  const bod = (v, [s, bok, vys]) => { const b = trat.bod(s, bok); return v.set(b.x, b.y + vys, b.z); };
  const smes = (a, b, p) => a.map((x, i) => michej(x, b[i], p));
  // zachytává se dřív než ovládání hry, aby přeskočení zároveň neotevřelo pauzu nebo nerestartovalo závod
  const klavesa = (u) => { if (u.code === 'KeyM' || u.repeat) return; u.preventDefault(); u.stopImmediatePropagation(); konec(); };
  function konec() {
    if (!bezi) return;
    bezi = false; e.hidden = true; document.body.classList.remove('vUvodu'); removeEventListener('keydown', klavesa, true); kamera.reset();
  }
  e.addEventListener('pointerdown', (u) => { u.preventDefault(); konec(); });

  return {
    konec, stred, get bezi() { return bezi; },
    spust(zavod, tr) {
      konec(); if (kamera.klid) return;   // hráč si vybral méně pohybu
      trat = tr; plan = zabery(tr, zavod); cas = 0; bezi = true; pad = null;
      const zname = nacti('uvody', []);
      if (zname.includes(tr.id)) plan = [{ ...plan.at(-1), trva: ROST_SAM }]; else uloz('uvody', [...zname, tr.id]);
      const kol = zavod.kol, n = zavod.jezdci.length;
      e.querySelector('h2').textContent = t('trat_' + tr.id);
      e.querySelector('p').textContent = [zavod.popisek, `${kol} ${t(kol === 1 ? 'kol1' : kol < 5 ? 'kol2' : 'kol5')}`, n > 1 && `${n} ${t('jezdcu')}`, zavod.pocasi === 'dest' && t('mokro')].filter(Boolean).join(' · ');
      e.hidden = false; document.body.classList.add('vUvodu'); addEventListener('keydown', klavesa, true);
    },
    /** Posune záběr; vrací false, když úvod skončil. */
    krok(dt) {
      const tl = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected)?.buttons.map((b) => b.pressed);
      if (tl && pad && tl.some((x, i) => x && !pad[i])) { konec(); return false; }
      pad = tl ?? null; cas += dt;
      let i = 0, od = 0; while (i < plan.length && cas >= od + plan[i].trva) od += plan[i++].trva;
      if (i >= plan.length) { konec(); return false; }
      const z = plan[i], x = (cas - od) / z.trva, p = michej(x, hladce(0, 1, x), 0.6), k = kamera.k;
      bod(misto, smes(z.od, z.do, p)); bod(stred, smes(z.pohledOd, z.pohledDo, p));
      k.clearViewOffset(); k.position.copy(misto); k.lookAt(stred); k.fov = z.fov; k.updateProjectionMatrix();
      return true;
    },
  };
}

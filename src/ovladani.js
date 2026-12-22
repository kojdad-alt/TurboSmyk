// Klávesnice, gamepad a dotyk převedené na jeden vstup {plyn, brzda, zatac, drift, nitro}.
import { VYCHOZI_KLAVESY, podleKodu, sjednot } from './jadro/klavesy.js';
import { pri } from './nastaveni.js';

// v nabídkách platí šipky vždycky, i když v závodě dělají něco jiného
const SIPKY = { ArrowUp: 'plyn', ArrowDown: 'brzda', ArrowLeft: 'vlevo', ArrowRight: 'vpravo' }, PEVNE = { Escape: 'pauza', Enter: 'potvrd' };
const SMERY = { plyn: [0, -1], brzda: [0, 1], vlevo: [-1, 0], vpravo: [1, 0] };

export function vytvorOvladani(akce = {}) {
  const drzi = new Set(), dotyk = new Set(), JEDNOU = new Set(['kamera', 'pauza', 'znovu', 'zvuk']);
  let klavesy = {}; pri('klavesy', (m) => { klavesy = podleKodu(m ?? VYCHOZI_KLAVESY); drzi.clear(); });
  let volant = null, zdroj = '', padPredtim = [], padSmer = '', padZa = 0;
  addEventListener('keydown', () => { zdroj = 'klavesy'; }, true); addEventListener('pointerdown', (e) => { zdroj = e.pointerType; }, true);
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
    const kod = sjednot(e.code), co = klavesy[kod], smer = SMERY[SIPKY[kod] ?? co];
    if (smer && akce.vNabidce?.()) { e.preventDefault(); akce.posun?.(...smer); return; }
    if (PEVNE[kod]) { if (!e.repeat) akce[PEVNE[kod]]?.(e); return; }
    if (!co || e.ctrlKey || e.metaKey || e.altKey) return;
    if (JEDNOU.has(co)) { if (!e.repeat) akce[co]?.(e); return; }
    drzi.add(co); if (akce.jede?.()) e.preventDefault();
  });
  addEventListener('keyup', (e) => drzi.delete(klavesy[sjednot(e.code)]));
  addEventListener('blur', () => { drzi.clear(); dotyk.clear(); });

  /** Prst smí po tlačítkách klouzat: z šipky na šipku nebo z nitra na drift bez zvednutí. Mimo tlačítka platí poslední. */
  function pripojDotyk(koren) {
    const tl = [...koren.querySelectorAll('[data-dotyk]')], prsty = new Map(); let mista = [];
    const prepocti = () => { dotyk.clear(); for (const b of prsty.values()) dotyk.add(b.dataset.dotyk); for (const b of tl) b.classList.toggle('drzi', dotyk.has(b.dataset.dotyk)); };
    const pust = (e) => { if (prsty.delete(e.pointerId)) prepocti(); };
    koren.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-dotyk]'); if (!b) return; e.preventDefault();
      mista = tl.map((x) => [x, x.getBoundingClientRect()]); prsty.set(e.pointerId, b); prepocti();
    });
    addEventListener('pointermove', (e) => {
      if (!prsty.has(e.pointerId)) return;
      const b = mista.find(([, r]) => e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom)?.[0];
      if (b && b !== prsty.get(e.pointerId)) { prsty.set(e.pointerId, b); prepocti(); }
    });
    addEventListener('pointerup', pust); addEventListener('pointercancel', pust);
    addEventListener('blur', () => { prsty.clear(); prepocti(); });
    koren.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  const pad = () => { const p = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected); if (p && (p.buttons.some((b) => b.pressed) || p.axes.some((o) => Math.abs(o) > 0.4))) zdroj = 'pad'; return p; };
  /** Vrátí funkci, která řekne, jestli bylo tlačítko stisknuté právě teď. */
  const stisky = (p) => { const ted = p.buttons.map((b) => b.pressed), pred = padPredtim; padPredtim = ted; return (i) => ted[i] && !pred[i]; };

  return {
    /** Gamepad v nabídkách: křížek nebo páčka vybírá, A potvrdí, B jde zpět, Start je hlavní tlačítko. */
    nabidka(dt) {
      const p = pad(); if (!p) return;
      const novy = stisky(p), t = (i) => p.buttons[i]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0;
      const smer = t(12) || y < -0.6 ? 'plyn' : t(13) || y > 0.6 ? 'brzda' : t(14) || x < -0.6 ? 'vlevo' : t(15) || x > 0.6 ? 'vpravo' : '';
      if (smer !== padSmer) { padSmer = smer; padZa = 0.38; if (smer) akce.posun?.(...SMERY[smer]); } else if (smer && (padZa -= dt) <= 0) { padZa = 0.13; akce.posun?.(...SMERY[smer]); }
      if (novy(0)) akce.stisk?.(); else if (novy(9)) akce.start?.(); else if (novy(1)) akce.pauza?.();
    },
    /** Gamepad, který hráč právě používá, a jestli místo něj hraje prstem. */ pad: () => { const p = pad(); return zdroj === 'pad' ? p : null; }, dotykem: () => zdroj === 'touch',
    /** Posuvník nebo náklon: funkce vrací -1 až 1, nebo null, když se řídí šipkami. */ pripojVolant(f) { volant = f; },
    pripojDotyk, dotykovy: matchMedia('(pointer: coarse)').matches,
    zpet: () => drzi.has('zpet'),
    cti() {
      const ma = (x) => drzi.has(x) || dotyk.has(x);
      const v = { plyn: ma('plyn') ? 1 : 0, brzda: ma('brzda') ? 1 : 0, zatac: (ma('vpravo') ? 1 : 0) - (ma('vlevo') ? 1 : 0), drift: ma('drift'), nitro: ma('nitro') };
      // na dotyku se plyn drží sám, jen při odpočtu ho nahrazuje drift nebo nitro, jinak by nešel raketový start
      if (this.dotykovy && !v.brzda && (!akce.odpocet?.() || v.drift || v.nitro)) v.plyn = 1;
      if (this.dotykovy && !v.zatac) v.zatac = volant?.() ?? 0;
      const p = pad();
      if (p) {
        const t = (i) => p.buttons[i]?.value ?? 0, osa = p.axes[0] ?? 0;
        if (Math.abs(osa) > 0.14) v.zatac = Math.max(-1, Math.min(1, osa * 1.12)); else if (t(14)) v.zatac = -1; else if (t(15)) v.zatac = 1;
        v.plyn = Math.max(v.plyn, t(7)); v.brzda = Math.max(v.brzda, t(6)); v.drift ||= t(0) > 0.5 || t(5) > 0.5; v.nitro ||= t(2) > 0.5 || t(1) > 0.5;
        if (!akce.vNabidce?.()) { const novy = stisky(p); if (novy(9)) akce.pauza?.(); if (novy(3)) akce.kamera?.(); }
      }
      return v;
    },
  };
}

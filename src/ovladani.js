// Klávesnice, gamepad a dotyk převedené na jeden vstup {plyn, brzda, zatac, drift, nitro}.
const KLAVESY = { ArrowUp: 'plyn', KeyW: 'plyn', ArrowDown: 'brzda', KeyS: 'brzda', ArrowLeft: 'vlevo', KeyA: 'vlevo', ArrowRight: 'vpravo', KeyD: 'vpravo', Space: 'drift', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro' };

export function vytvorOvladani(akce = {}) {
  const drzi = new Set(), dotyk = new Set(), JEDNOU = { KeyC: 'kamera', Escape: 'pauza', KeyP: 'pauza', KeyR: 'znovu', KeyM: 'zvuk', Enter: 'potvrd' };
  let padPredtim = [];
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (KLAVESY[e.code]) { drzi.add(KLAVESY[e.code]); if (akce.jede?.()) e.preventDefault(); }
    if (!e.repeat && JEDNOU[e.code]) akce[JEDNOU[e.code]]?.(e);
    if (e.code === 'KeyQ') drzi.add('zpet');
  });
  addEventListener('keyup', (e) => { drzi.delete(KLAVESY[e.code]); if (e.code === 'KeyQ') drzi.delete('zpet'); });
  addEventListener('blur', () => { drzi.clear(); dotyk.clear(); });

  function pripojDotyk(koren) {
    for (const b of koren.querySelectorAll('[data-dotyk]')) {
      const co = b.dataset.dotyk, dolu = (e) => { e.preventDefault(); dotyk.add(co); b.classList.add('drzi'); b.setPointerCapture?.(e.pointerId); }, nahoru = () => { dotyk.delete(co); b.classList.remove('drzi'); };
      b.addEventListener('pointerdown', dolu);
      for (const u of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(u, nahoru);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  return {
    pripojDotyk, dotykovy: matchMedia('(pointer: coarse)').matches,
    zpet: () => drzi.has('zpet'),
    cti() {
      const ma = (x) => drzi.has(x) || dotyk.has(x);
      const v = { plyn: ma('plyn') ? 1 : 0, brzda: ma('brzda') ? 1 : 0, zatac: (ma('vpravo') ? 1 : 0) - (ma('vlevo') ? 1 : 0), drift: ma('drift'), nitro: ma('nitro') };
      if (this.dotykovy && !v.brzda) v.plyn = 1;   // na dotyku se plyn drží sám
      const p = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected);
      if (p) {
        const t = (i) => p.buttons[i]?.value ?? 0, osa = p.axes[0] ?? 0;
        if (Math.abs(osa) > 0.14) v.zatac = Math.max(-1, Math.min(1, osa * 1.12)); else if (t(14)) v.zatac = -1; else if (t(15)) v.zatac = 1;
        v.plyn = Math.max(v.plyn, t(7)); v.brzda = Math.max(v.brzda, t(6)); v.drift ||= t(0) > 0.5 || t(5) > 0.5; v.nitro ||= t(2) > 0.5 || t(1) > 0.5;
        const ted = p.buttons.map((b) => b.pressed), novy = (i) => ted[i] && !padPredtim[i];
        if (novy(9)) akce.pauza?.(); if (novy(3)) akce.kamera?.(); if (novy(0)) akce.potvrd?.();
        padPredtim = ted;
      }
      return v;
    },
  };
}

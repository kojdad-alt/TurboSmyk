// Pohyb po nabídkách šipkami a gamepadem. Funguje pro každou `.obrazovka`, nová obrazovka nemusí nic přidávat.

/**
 * Najde nejbližší obdélník ve směru stisku; -1, když tam nic není.
 * Do stran se drží stejného řádku, nahoru a dolů má přednost nejbližší řádek.
 */
export function nejblizsi(z, jine, dx, dy) {
  let nej = -1, skore = Infinity;
  jine.forEach((o, i) => {
    const vodorovne = dx !== 0;
    const dal = vodorovne ? (dx > 0 ? o.left - z.right : z.left - o.right) : (dy > 0 ? o.top - z.bottom : z.top - o.bottom);
    if (dal < -12) return;   // zkosená tlačítka se o pár bodů překrývají
    if (vodorovne && Math.min(z.bottom, o.bottom) - Math.max(z.top, o.top) < 8) return;
    const mezera = vodorovne ? 0 : Math.max(o.left - z.right, z.left - o.right, 0);
    const stred = vodorovne ? Math.abs((o.top + o.bottom - z.top - z.bottom) / 2) : Math.abs((o.left + o.right - z.left - z.right) / 2);
    const s = Math.max(0, dal) + mezera * 0.5 + stred * 0.1;
    if (s < skore) { skore = s; nej = i; }
  });
  return nej;
}

// s tabindex -1 jsou jen zkratky pro myš, šipkami a gamepadem se k témuž dojde přímo
const PRVKY = 'button:not([tabindex="-1"]), input, select, a[href], [tabindex="0"]';

export function vytvorPohyb(koren) {
  const obrazovka = () => [...koren.querySelectorAll('.obrazovka')].at(-1);
  const prvky = (o) => [...o.querySelectorAll(PRVKY)].filter((e) => !e.disabled && e.getClientRects().length);
  const vyber = (e) => { if (!e) return; document.body.classList.add('klavesami'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  addEventListener('pointerdown', () => document.body.classList.remove('klavesami'), true);
  addEventListener('keydown', (e) => { if (e.code === 'Tab') document.body.classList.add('klavesami'); }, true);

  return {
    posun(dx, dy) {
      const o = obrazovka(); if (!o) return;
      const ted = document.activeElement;
      // první stisk jen ukáže, co je vybrané
      if (!o.contains(ted) || ted === o) { vyber(o.querySelector('.hlavni') ?? prvky(o)[0]); return; }
      if (!document.body.classList.contains('klavesami')) { vyber(ted); return; }
      if (dx && ted.type === 'range') { if (dx > 0) ted.stepUp(); else ted.stepDown(); ted.dispatchEvent(new Event('input', { bubbles: true })); return; }
      const jine = prvky(o).filter((e) => e !== ted);
      const cil = jine[nejblizsi(ted.getBoundingClientRect(), jine.map((e) => e.getBoundingClientRect()), dx, dy)], sk = cil?.closest('[data-skupina]');
      // do skupiny (třeba tratě) se vstupuje na to, co je v ní právě vybrané
      if (cil) vyber(sk && !sk.contains(ted) ? sk.querySelector('[aria-pressed="true"]') ?? cil : cil); else if (dx && ted.closest('[data-skupina]')) vyber(o.querySelector('.hlavni'));
    },
    /** Zmáčkne vybraný prvek; když není vybraný žádný, hlavní tlačítko obrazovky. */
    stisk() { const o = obrazovka(), e = document.activeElement; (o?.contains(e) && e !== o ? e : o?.querySelector('.hlavni'))?.click(); },
    hlavni() { obrazovka()?.querySelector('.hlavni')?.click(); },
    /** Tlačítko zpět (`data-zpet`); vrátí false, když ho obrazovka nemá. */
    zpet() { const b = obrazovka()?.querySelector('[data-zpet]'); b?.click(); return !!b; },
  };
}

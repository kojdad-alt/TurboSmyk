// Údaje za jízdy: pořadí, kola, čas, rychlost, nitro, náboj driftu, minimapa a hlášky.
import { t, casText } from '../texty.js';
import { STUPNE } from '../jadro/auto.js';

export const el = (h) => { const d = document.createElement('template'); d.innerHTML = h.trim(); return d.content.firstElementChild; };
const css = (b) => '#' + (b >>> 0).toString(16).padStart(6, '0');
const STUPEN_BARVA = ['#fff', 'var(--modra)', 'var(--oranzova)', 'var(--fialova)'];
// kreslená, protože znaky ◀ ▶ ukazují mobily jako barevné emoji
const SIPKA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3 5 12l12 9z" fill="currentColor"/></svg>';

export function vytvorHud(koren) {
  const h = el(`<div class="hud" hidden>
    <div class="poradi"><b></b><span></span></div>
    <button class="pauzaBtn" aria-label="${t('pauza')}" data-t-popis="pauza">❚❚</button>
    <div class="prave"><div class="velke cas"></div><div class="kolo"></div><small class="nej"></small></div>
    <canvas class="mapa" width="360" height="360"></canvas>
    <div class="budik"><div class="rychlost"><span></span><small data-t="kmh">${t('kmh')}</small></div><div class="lista naboj"><i></i></div><div class="lista nitro"><i></i></div></div>
    <div class="hlaska" role="status"></div><div class="cislo" aria-hidden="true"></div><div class="protismer" data-t="protismer" hidden>${t('protismer')}</div>
    <div class="dotyk" hidden><button class="sip l" data-dotyk="vlevo" aria-label="←">${SIPKA}</button><button class="sip p" data-dotyk="vpravo" aria-label="→">${SIPKA}</button><button class="b" data-dotyk="brzda" data-t="brzda">${t('brzda')}</button><button class="n" data-dotyk="nitro" data-t="nitro">${t('nitro')}</button><button class="d" data-dotyk="drift" data-t="drift">${t('drift')}</button></div>
  </div>`);
  koren.append(h);
  const q = (s) => h.querySelector(s), por = q('.poradi'), porB = q('.poradi b'), porS = q('.poradi span'), cas = q('.cas'), kolo = q('.kolo'), nej = q('.nej'), rych = q('.rychlost span'), nitro = q('.nitro i'), nitroT = q('.dotyk .n'), nab = q('.naboj'), nabI = q('.naboj i'), pro = q('.protismer'), map = q('.mapa'), mx = map.getContext('2d');
  const napis = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  let pozadi = null, M = null, minule = 0;
  const znova = (e) => { e.classList.remove('ukaz'); void e.offsetWidth; e.classList.add('ukaz'); };

  return {
    koren: h, tlacitkoPauzy: q('.pauzaBtn'), dotyk: q('.dotyk'),
    ukaz(ano, dotykovy) { h.hidden = !ano; q('.dotyk').hidden = !dotykovy; document.body.classList.toggle('dotykovy', !!dotykovy); minule = 0; },
    /** Připraví obrys trati pro minimapu (kreslí se jen jednou). */
    trat(tr) {
      const x = tr.vzorky.map((v) => v.x), z = tr.vzorky.map((v) => v.z), x0 = Math.min(...x), z0 = Math.min(...z), v = Math.max(Math.max(...x) - x0, Math.max(...z) - z0), m = 316 / v;
      const ox = (360 - (Math.max(...x) - x0) * m) / 2, oz = (360 - (Math.max(...z) - z0) * m) / 2;
      // svět má +x vlevo při pohledu po +z, mapa se proto zrcadlí
      M = (a, b) => [360 - ox - (a - x0) * m, 360 - oz - (b - z0) * m];
      pozadi = document.createElement('canvas'); pozadi.width = pozadi.height = 360; const c = pozadi.getContext('2d'); c.lineJoin = 'round';
      const cesta = () => { c.beginPath(); tr.vzorky.forEach((b, i) => c[i ? 'lineTo' : 'moveTo'](...M(b.x, b.z))); c.closePath(); };
      cesta(); c.strokeStyle = 'rgba(12,14,20,.8)'; c.lineWidth = 24; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 13; c.stroke();
      const s = tr.vzorky[0], a = M(s.x + s.nx * 14, s.z + s.nz * 14), b = M(s.x - s.nx * 14, s.z - s.nz * 14); c.strokeStyle = '#ff3b30'; c.lineWidth = 8; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
    },
    /** @param za za kolik vteřin se má ukázat, když je na jejím místě zrovna něco jiného */
    hlaska(text, barva = '#fff', za = 0) { const e = q('.hlaska'); e.textContent = text; e.style.setProperty('--barva', barva); e.style.animationDelay = za + 's'; znova(e); },
    stupen(s) { this.hlaska(t('stupen' + s), STUPEN_BARVA[s]); },
    /** Bliknutí ukazatele nitra po sebrání kanystru. */
    nitro() { const e = q('.lista.nitro'); znova(e); znova(nitroT); },
    cislo(text) { const e = q('.cislo'); e.textContent = text; znova(e); },
    krok(z, j) {
      const a = j.auto;
      if (h.dataset.rezim !== (z.rezim ?? '')) h.dataset.rezim = z.rezim ?? '';
      if (j.poradi !== minule) { napis(porB, String(j.poradi)); if (minule) { por.classList.remove('zmena'); void por.offsetWidth; por.classList.add('zmena'); } minule = j.poradi; }
      napis(porS, '/' + z.jezdci.length); napis(cas, casText(z.rezim !== 'cas' ? z.cas : j.nejDal ? j.casKola : 0)); napis(kolo, `${t('kolo')} ${j.kolo}/${z.kol}`); const nejK = z.rekord ?? j.nejKolo; napis(nej, nejK < Infinity ? `${t(z.rekord ? 'rekord' : 'nejKolo')} ${casText(nejK)}` : '');
      napis(rych, String(Math.round(Math.abs(a.rychlost) * 3.9)));
      nitro.style.setProperty('--v', a.nitro.toFixed(3)); nitroT.style.setProperty('--plno', (a.nitro * 100).toFixed(0) + '%');
      nab.classList.toggle('vidi', !!a.drift || a.vak > 0.05);
      const od = a.stupen ? STUPNE[a.stupen - 1] : 0, po = STUPNE[a.stupen] ?? a.naboj; nabI.style.setProperty('--v', a.stupen === 3 ? 1 : ((a.naboj - od) / (po - od || 1)).toFixed(3)); nab.style.setProperty('--barva', STUPEN_BARVA[Math.min(3, a.stupen + 1)]);
      if (!a.drift) { nabI.style.setProperty('--v', a.vak.toFixed(3)); nab.style.setProperty('--barva', 'var(--vzduch)'); }
      pro.hidden = j.protismer < 0.8;
      mx.clearRect(0, 0, 360, 360); mx.drawImage(pozadi, 0, 0);
      for (const d of z.duchove ?? []) { mx.beginPath(); mx.arc(...M(d.x, d.z), 11, 0, 7); mx.fillStyle = d.barva; mx.fill(); mx.lineWidth = 4; mx.strokeStyle = '#fff'; mx.stroke(); }
      for (const o of [...z.jezdci].sort((x, y) => (x === j) - (y === j))) { const [x, y] = M(o.auto.x, o.auto.z), r = o === j ? 14 : 10; mx.beginPath(); mx.arc(x, y, r, 0, 7); mx.fillStyle = css(o.barva); mx.strokeStyle = '#14161d';
        if (o === j) { mx.lineWidth = 18; mx.stroke(); mx.strokeStyle = '#fff'; }   // tmavý okraj: i bílé auto je na bílé trati vidět
        mx.fill(); mx.lineWidth = o === j ? 7 : 3; mx.stroke(); }
    },
  };
}

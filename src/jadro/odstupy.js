// Odstupy mezi jezdci v čase a kdo koho předjel. Jen čte závod, nic v něm nemění.
// Odstup = před jakou dobou byl soupeř přede mnou na místě, kde jsem teď já. Na to stačí zapisovat, kdy kdo minul značku.
import { michej } from './matika.js';

/** Vzdálenost značek podél trati v metrech; mezi nimi se čas dopočítá. */
export const ZNACKA = 12;
/** O kolik metrů musí být auto napřed, aby se předjetí ohlásilo. Bez rezervy by se při jízdě bok po boku hlásilo pořád dokola. */
export const REZERVA = 3.5;

export function novePrehledy(z, ja) {
  return { z, ja, casy: z.jezdci.map(() => new Map()), minule: z.jezdci.map((j) => ({ u: j.ujeto, c: z.cas })), prede: z.jezdci.map((j) => j.ujeto > ja.ujeto) };
}

/** Kdy jezdec i projel vzdálenost u; undefined, když tam ještě nebyl nebo odtamtud nestartoval. */
export function kdy(p, i, u) {
  const k = Math.floor(u / ZNACKA), a = p.casy[i].get(k), m = p.minule[i];
  if (a === undefined || u > m.u) return undefined;
  const b = p.casy[i].get(k + 1);
  if (b !== undefined) return michej(a, b, u / ZNACKA - k);
  const do_ = m.u - k * ZNACKA;
  return do_ > 0 ? michej(a, m.c, (u - k * ZNACKA) / do_) : a;
}

/** Volá se po kroku závodu (klidně jednou za snímek). @returns {{typ:'predjel'|'predjet', koho:object}[]} */
export function krokPrehledu(p) {
  const { z, ja } = p, zpravy = [];
  z.jezdci.forEach((j, i) => {
    const m = p.minule[i];
    for (let k = Math.floor(m.u / ZNACKA) + 1; k * ZNACKA <= j.ujeto; k++) if (!p.casy[i].has(k)) p.casy[i].set(k, michej(m.c, z.cas, (k * ZNACKA - m.u) / (j.ujeto - m.u)));
    m.u = j.ujeto; m.c = z.cas;
    if (j === ja || ja.cil || j.cil) return;
    const napred = j.ujeto - ja.ujeto;
    if (p.prede[i] ? napred < -REZERVA : napred > REZERVA) { p.prede[i] = !p.prede[i]; zpravy.push({ typ: p.prede[i] ? 'predjet' : 'predjel', koho: j }); }
  });
  return zpravy;
}

/** Odstup v sekundách mezi jezdcem vpředu a vzadu. */
function mezi(p, vpredu, vzadu) {
  const c = kdy(p, p.z.jezdci.indexOf(vpredu), vzadu.ujeto);
  // na startu soupeř na mém místě nikdy nebyl, tak se odhadne z rychlosti
  return c === undefined ? Math.max(0, vpredu.ujeto - vzadu.ujeto) / Math.max(12, vzadu.auto.rychlost) : Math.max(0, p.z.cas - c);
}

/** Nejbližší jezdec přede mnou a za mnou i s časem. */
export function odstupy(p) {
  const { z, ja } = p, pred = z.jezdci.find((j) => j.poradi === ja.poradi - 1), za = z.jezdci.find((j) => j.poradi === ja.poradi + 1);
  return { pred: pred && { jezdec: pred, cas: mezi(p, pred, ja) }, za: za && { jezdec: za, cas: mezi(p, ja, za) } };
}

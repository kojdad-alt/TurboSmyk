// Rady za jízdy: řeknou začátečníkovi věc ve chvíli, kdy se mu hodí, a jakmile ji jednou udělá, už se k ní nevrátí.
// Pořadí je schválně: nejdřív se rozjet, pak drift, pak turbo z driftu a nakonec nitro
// (kdo drift nezkusí, dozví se o nitru ve druhém kole).

/** Co se hráč učí. „raketa“ je bonus na startu, přijde na řadu, až když umí jet. */
export const RADY = ['jed', 'drift', 'pust', 'nitro', 'raketa'];
/** Rada zůstane aspoň chvíli, ať se dá přečíst; když neposlechne, dá pokoj a zkusí to později. */
const NEJMIN = 1.4, NEJDEL = 5, POKOJ = 7;
/** Zatáčka, ve které se drift vyplatí (1/poloměr), a rychlost, od které drift jde. */
const ZATACKA = 0.0135, RYCHLOST = 24;

export function noveRady(umi = {}) { return { umi: { ...umi }, ted: null, sviti: 0, pokoj: {}, bylNaboj: false }; }

/** Jak ostrá je trať v úseku před autem. */
function pred(trat, s, od, do_) { let k = 0; for (let d = od; d <= do_; d += 6) k = Math.max(k, Math.abs(trat.bod(s + d).krivost)); return k; }

/** Která rada by se zrovna hodila, bez ohledu na to, co hráč umí. */
function hodiSe(co, zavod, ja) {
  const a = ja.auto, jede = zavod.stav === 'jede' && !ja.cil;
  if (co === 'raketa') return zavod.stav === 'odpocet';
  if (co === 'jed') return zavod.stav === 'odpocet' || (jede && a.rychlost < 14);
  if (!jede || a.veVzduchu > 0.1) return false;
  if (co === 'pust') return !!a.drift && a.stupen >= 1;
  if (co === 'drift') return !a.drift && !a.mimo && a.rychlost > RYCHLOST && pred(zavod.trat, a.misto.s, 14, 38) > ZATACKA;
  return a.nitro > 0.3 && !a.drift && !a.mimo && a.rychlost > RYCHLOST && pred(zavod.trat, a.misto.s, 0, 90) < ZATACKA * 0.6;
}

/**
 * Posune rady o dt vteřin. Vrací, co se hráč právě naučil (nebo null); radu, která má svítit, má v `r.ted`.
 * @param r stav z noveRady()
 */
export function krokRad(r, zavod, ja, dt) {
  const a = ja.auto, U = r.umi; let nove = null;
  const naucil = (co) => { if (!U[co]) { U[co] = true; nove = co; if (r.ted === co) { r.ted = null; r.sviti = 0; } } };
  if (zavod.stav === 'jede') {
    if (a.rychlost > RYCHLOST) naucil('jed');
    if (a.drift && a.stupen >= 1) naucil('drift');
    if (r.bylNaboj && !a.drift && a.turbo > 0) naucil('pust');
    if (a.nitroJede) naucil('nitro');
  }
  r.bylNaboj = !!a.drift && a.stupen >= 1;
  for (const k in r.pokoj) if ((r.pokoj[k] -= dt) <= 0) delete r.pokoj[k];
  if (r.ted) {
    r.sviti += dt;
    const co = r.ted, porad = hodiSe(co, zavod, ja);
    // rady při odpočtu končí zelenou, ostatní dosvítí, i když zatáčka mezitím skončila
    // a kdo pořád stojí, tomu se ovládání neschová
    if (porad ? co !== 'jed' && r.sviti > NEJDEL && zavod.stav === 'jede' : r.sviti > NEJMIN || co === 'raketa') { r.ted = null; r.sviti = 0; if (zavod.stav === 'jede') r.pokoj[co] = POKOJ; }
    else if (co !== 'pust' && !U.pust && U.drift && hodiSe('pust', zavod, ja)) { r.ted = 'pust'; r.sviti = 0; }   // náboj nepočká
    return nove;
  }
  r.ted = RADY.find((co) => !U[co] && !r.pokoj[co] && (co !== 'raketa' || U.jed) && (co !== 'nitro' || U.drift || ja.nejDal > 1) && hodiSe(co, zavod, ja)) ?? null;
  return nove;
}

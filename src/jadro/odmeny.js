// Mince: za co se dostávají, co stojí auta a co se ukládá. Čistá pravidla bez obrazovky, aby šla ladit a testovat v Node.
import { AUTA } from '../data/auta.js';

export const ZA_OBTIZNOST = { lehka: 1, stredni: 1.3, tezka: 1.7 };
const ZA_MISTO = [120, 90, 70, 55, 45, 35], STROP_DRIFTU = 160, ZA_CISTE_KOLO = 15, ZA_KOLO = 10, ZA_REKORD = 30, ZA_PRVNI_VYHRU = 150, ZA_MEDAILI = [0, 80, 120, 180], ZA_POHAR = [400, 250, 150, 60, 60, 60];

/** Hlídá za jízdy, která kola hráč zajel čistě: bez nárazu a bez jízdy trávou. */
export function novySledovac() {
  const s = { cista: 0, spina: false, mimo: 0, kol: 0 };
  return {
    stav: s,
    /** Po každém kroku fyziky. */
    krok(j) {
      if (j.auto.mimo) s.mimo += 1 / 60;
      if (s.mimo > 0.6 || j.auto.udalosti.some((u) => u.typ === 'naraz' && u.sila > 6)) s.spina = true;
      if (j.kola.length > s.kol) { if (!s.spina) s.cista++; s.kol = j.kola.length; s.spina = false; s.mimo = 0; }
    },
  };
}

/**
 * Řádky odměny za dojetou jízdu: {klic, n, mince}. Prázdné řádky se vynechají.
 * @param o {{poradi?:number, obtiznost?:string, kol?:number, cista?:number, smyk?:number, rekord?:boolean, prvniVyhra?:boolean, medaile?:number[], pohar?:number}}
 *   poradi chybí u jízdy na čas, smyk = body za smyk (jadro/smykBody.js), medaile = nově získané stupně, pohar = konečné místo v šampionátu
 */
export function odmena(o) {
  const k = ZA_OBTIZNOST[o.obtiznost] ?? 1, radky = [];
  const radek = (klic, n, mince) => { if (mince > 0) radky.push({ klic, n, mince: Math.round(mince) }); };
  if (o.poradi) radek('misto', o.poradi, (ZA_MISTO[o.poradi - 1] ?? 30) * k); else radek('kola', o.kol, ZA_KOLO * o.kol);
  // odmocnina: první smyky se vyplatí hned, ale kroužit celý závod dokola kvůli mincím ne
  radek('drift', o.smyk, Math.min(STROP_DRIFTU, Math.sqrt(o.smyk ?? 0)));
  radek('cista', o.cista, (o.cista ?? 0) * ZA_CISTE_KOLO);
  if (o.rekord) radek('rekord', 1, ZA_REKORD);
  if (o.prvniVyhra) radek('prvniVyhra', 1, ZA_PRVNI_VYHRU * k);
  for (const m of o.medaile ?? []) radek('medaile', m, ZA_MEDAILI[m]);
  if (o.pohar) radek('pohar', o.pohar, (ZA_POHAR[o.pohar - 1] ?? 0) * k);
  return radky;
}
export const soucet = (radky) => radky.reduce((s, r) => s + r.mince, 0);

/** Uložený stav hráče. Kdo hrál dřív, než byla auta na mince, o svoje vybrané auto nepřijde. */
export function nactiKasu(ulozena, vybrane) {
  const u = ulozena?.v === 1 ? ulozena : { mince: 0, auta: vybrane ? [vybrane] : [], vyhry: [] };
  const auta = AUTA.filter((a) => !a.cena || u.auta?.includes?.(a.id)).map((a) => a.id);
  return { v: 1, mince: Number.isFinite(u.mince) ? Math.max(0, Math.floor(u.mince)) : 0, auta, vyhry: Array.isArray(u.vyhry) ? u.vyhry : [] };
}
/** Koupí auto a vrátí nový stav; null, když na něj nejsou mince nebo už ho hráč má. */
export function kup(kasa, id) {
  const a = AUTA.find((x) => x.id === id);
  return !a || kasa.auta.includes(id) || kasa.mince < a.cena ? null : { ...kasa, mince: kasa.mince - a.cena, auta: [...kasa.auta, id] };
}
/** Nejlevnější auto, které hráč ještě nemá. */
export const dalsiAuto = (kasa) => AUTA.filter((a) => !kasa.auta.includes(a.id)).sort((a, b) => a.cena - b.cena)[0] ?? null;

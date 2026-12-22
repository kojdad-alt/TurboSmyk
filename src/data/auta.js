// Auta a jejich jízdní vlastnosti. Nové auto = nový záznam tady a recept na vzhled v modely.js (stejné id).
//   max m/s, zrychleni, brzdy m/s², zataceni = jak ochotně se kapota točí, prilnavost = jak rychle se smyk srovná,
//   driftPrilnavost nižší = delší a širší skluz, driftToceni = jak ostrý oblouk v driftu drží, nabijeni = jak rychle drift plní turbo, teren 0..1 = kolik mu nevadí tráva,
//   vaha = kdo koho odstrčí, hlas = výška motoru, cena v mincích (0 = zdarma od začátku)
// Po každé změně pusť `node nastroje/vyvazeni.mjs`: každé auto má mít trať nebo styl, kde patří ke špičce.
export const AUTA = [
  { id: 'cvrcek', cena: 0, max: 60, zrychleni: 30, brzdy: 48, zataceni: 1.85, prilnavost: 9.6, driftPrilnavost: 3.7, driftToceni: 1.06, nabijeni: 1.05, teren: 0, vaha: 0.85, hlas: 1.16 },
  { id: 'srnec', cena: 350, max: 59.8, zrychleni: 29.5, brzdy: 48, zataceni: 1.8, prilnavost: 8.6, driftPrilnavost: 3.4, driftToceni: 1.08, nabijeni: 1.1, teren: 0.65, vaha: 1, hlas: 1.04 },
  { id: 'blecha', cena: 700, max: 59.2, zrychleni: 38, brzdy: 50, zataceni: 1.96, prilnavost: 8, driftPrilnavost: 3.2, driftToceni: 1.1, nabijeni: 0.95, teren: 0.4, vaha: 0.6, hlas: 1.32 },
  { id: 'medojed', cena: 1300, max: 61.3, zrychleni: 27, brzdy: 48, zataceni: 1.76, prilnavost: 7.8, driftPrilnavost: 3.4, driftToceni: 1.17, nabijeni: 1.1, teren: 0, vaha: 1.4, hlas: 0.74 },
  { id: 'britva', cena: 3200, max: 62.3, zrychleni: 25, brzdy: 54, zataceni: 1.71, prilnavost: 11.5, driftPrilnavost: 3.8, driftToceni: 0.95, nabijeni: 0.75, teren: 0, vaha: 0.95, hlas: 1.24 },
  { id: 'bochnik', cena: 2100, max: 59.5, zrychleni: 25.5, brzdy: 44, zataceni: 1.77, prilnavost: 8, driftPrilnavost: 3.5, driftToceni: 1.18, nabijeni: 1.7, teren: 0.25, vaha: 2.1, hlas: 0.62 },
];
export const auto = (id) => AUTA.find((a) => a.id === id) ?? AUTA[0];

const MERENE = { rychlost: (a) => a.max, zrychleni: (a) => a.zrychleni, ovladani: (a) => a.zataceni / 1.75 * 0.6 + a.prilnavost * 0.04, drift: (a) => a.driftToceni * a.nabijeni, teren: (a) => a.teren };
/** Vlastnosti pro garáž: 0,16 = nejhorší auto ve hře, 1 = nejlepší. Počítají se z dat, takže nikdy nelžou. */
export const vlastnosti = (a) => Object.fromEntries(Object.entries(MERENE).map(([k, f]) => { const v = AUTA.map(f), min = Math.min(...v); return [k, 0.16 + 0.84 * (f(a) - min) / (Math.max(...v) - min || 1)]; }));

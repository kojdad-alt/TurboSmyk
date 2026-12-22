// Seznam herních režimů. Režim řekne, kdo a odkud jede, hlídá si vlastní průběh a po dojezdu ukáže vlastní výsledky.
// main.js zná jen tohle rozhraní, všechno ostatní je v src/rezimy/.
//   sam        hráč jede bez soupeřů            rozjezd    kolik metrů před čárou se startuje
//   start      nový závod je na roštu           krokJadra  po každém kroku fyziky
//   kresli     jednou za snímek                 udalost    true = hlášku už řeší režim, main ji nemá opakovat
//   vysledky   HTML obrazovky po dojezdu        menu       co ukázat v menu: panel, rekord a značka na kartě trati
import { vytvorNaCas } from './rezimy/nacas.js';

export function vytvorRezimy(h) {
  const R = { zavod: { id: 'zavod' }, cas: vytvorNaCas(h) };
  const seznam = Object.keys(R), vyber = (id) => R[id] ?? R.zavod;
  return { vyber, menu: (id, trat) => ({ seznam, rekord: (tr) => h.nacti('rekord.' + tr, 0), ...vyber(id).menu?.(trat) }) };
}

// Seznam herních režimů. Režim řekne, kdo a odkud jede, hlídá si vlastní průběh a po dojezdu ukáže vlastní výsledky.
// main.js zná jen tohle rozhraní, všechno ostatní je v src/rezimy/.
//   sam        hráč jede bez soupeřů            rozjezd    kolik metrů před čárou se startuje
//   start      nový závod je na roštu           krokJadra  po každém kroku fyziky
//   kresli     jednou za snímek                 udalost    true = hlášku už řeší režim, main ji nemá opakovat
//   vysledky   obrazovka po dojezdu {html, tlacitka}   menu   co ukázat v menu: panel, karty, rekord a značka na kartě
//   souperi    vlastní soupeři místo náhodných     trat       vlastní trať místo té vybrané v menu
//   oko        režim si vede kameru sám            akce       tlačítka s data-akce="vRezimu"; vrátí další obrazovku, nebo 'menu'
//   jednou     po dojezdu už závod nejde zopakovat                odmena    za co režim přidá mince navíc (viz jadro/odmeny.js)
// Ve start() může režim nastavit zavod.popisek, ten se ukáže v úvodním průletu.
import { vytvorZavod } from './rezimy/zavod.js';
import { vytvorNaCas } from './rezimy/nacas.js';
import { vytvorSampionat } from './rezimy/sampionat.js';

export function vytvorRezimy(h) {
  const R = { zavod: vytvorZavod(h), cas: vytvorNaCas(h), sampionat: vytvorSampionat(h) };
  const seznam = Object.keys(R), vyber = (id) => R[id] ?? R.zavod;
  return { vyber, menu: (id, trat) => ({ seznam, rekord: (tr) => h.nacti('rekord.' + tr, 0), ...vyber(id).menu?.(trat) }) };
}

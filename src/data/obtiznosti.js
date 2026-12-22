// Jak dobří jsou soupeři na jednotlivých obtížnostech (0..1, viz jadro/souper.js), od nejlepšího. Pod nulou je řidič, který v zatáčkách schválně čeká na začátečníky.
// Po úpravě pusť `node nastroje/obtiznost.mjs`: ukáže, kolikátý na ní dojede začátečník, běžný hráč a zkušený jezdec.
export const OBTIZNOSTI = {
  lehka: [0.24, 0.16, 0.08, 0, -0.08],
  stredni: [0.7, 0.58, 0.46, 0.34, 0.24],
  tezka: [1, 0.93, 0.86, 0.78, 0.68],
};

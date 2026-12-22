// Vlastní skladby. Takt má 16 šestnáctin, melodie se píše jako nota.délka, '-' je pomlka.
// bici, basa a doprovod jsou názvy vzorů z RYTMY níže, nástroje viz `nastroje` v src/hudba.js. Nová skladba = nový záznam.
// Která skladba kde hraje, říká `hudba` u trati (src/data/trate.js), bez ní zní „zavod“. `od` = o kolik půltónů je základ nad D, podle toho ladí předehra.
export const RYTMY = {
  bici: {
    rovne: { kopak: [0, 4, 8, 12], virbl: [4, 12], otevrena: [2, 6, 10, 14] },
    zlomene: { kopak: [0, 6, 8, 14], virbl: [4, 12], otevrena: [2, 10] },
    dunive: { kopak: [0, 3, 6, 8, 11, 14], virbl: [4, 12], otevrena: [14] },
    mekke: { kopak: [0, 10], virbl: [4, 12], otevrena: [] },
    skocne: { kopak: [0, 7, 8], virbl: [4, 12], otevrena: [2, 6, 10, 14] },
    cval: { kopak: [0, 4, 8, 12], virbl: [4, 11, 12], otevrena: [6, 14] },
    tikani: { kopak: [0, 8], virbl: [], otevrena: [] },
  },
  // [krok, posun od základního tónu, délka]; 'k' = krok do základu příštího akordu
  basa: {
    osminy: [[0, 0, 2], [2, 0, 1.6], [4, 12, 1.6], [6, 0, 1.6], [8, 0, 2], [10, 0, 1.6], [12, 12, 1.6], [14, 'k', 1.8]],
    skok: [[0, 0, 2.6], [3, 0, 2.6], [6, 12, 1.8], [8, 0, 2.6], [11, 0, 2.6], [14, 'k', 1.8]],
    cval: [[0, 0, 1.6], [2, 0, 0.9], [3, 0, 0.9], [4, 0, 1.6], [6, 0, 0.9], [7, 0, 0.9], [8, 0, 1.6], [10, 0, 0.9], [11, 0, 0.9], [12, 12, 1.6], [14, 'k', 1.8]],
    poskoky: [[0, 0, 2.6], [4, 7, 2], [6, 12, 1.4], [8, 0, 2.6], [12, 7, 1.6], [14, 'k', 1.8]],
    klid: [[0, 0, 7], [8, 0, 1.8], [10, 7, 5]],
    tep: [[0, 0, 1.4], [2, 0, 1.2], [4, 0, 1.2], [6, 0, 1.2], [8, 0, 1.4], [10, 0, 1.2], [12, 0, 1.2], [14, 0, 1.2]],
  },
  // tlumené akordy: [krok, délka]
  doprovod: {
    trojky: [[0, 2.4], [3, 2.4], [6, 1.6], [8, 2.4], [11, 2.4], [14, 1.6]],
    navic: [[2, 1.3], [6, 1.3], [10, 1.3], [14, 1.3]],
    drzene: [[0, 7], [8, 5], [14, 1.6]],
    sekane: [[0, 1], [2, 1], [3, 1], [6, 1], [8, 1], [10, 1], [11, 1], [14, 1]],
  },
};

export const SKLADBY = {
  // Hlavní závodní motiv: d moll, stoupá po terciích a pokaždé se vrací na rozběh D-A-D.
  zavod: {
    tempo: 148, hlasitost: 1, stupnice: ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'],
    poradi: ['motiv', 'odpoved', 'zpev', 'odpoved', 'riff'],
    casti: {
      motiv: {
        akordy: 'Dm Bb F C Dm Bb Gm A', bici: 'rovne', basa: 'osminy', doprovod: 'trojky',
        melodie: [
          'D5.3 A4.3 D5.2 F5.4 E5.2 D5.2', 'F5.3 D5.3 Bb4.2 D5.6 -.2', 'C5.3 A4.3 C5.2 F5.4 G5.2 A5.2', 'G5.6 E5.2 C5.4 E5.4',
          'D5.3 A4.3 D5.2 F5.4 E5.2 D5.2', 'F5.3 D5.3 F5.2 Bb5.4 A5.2 F5.2', 'G5.3 D5.3 G5.2 Bb5.4 A5.2 G5.2', 'A5.6 E5.2 C#5.2 E5.2 A5.4',
        ],
      },
      odpoved: {
        akordy: 'Dm Bb F C Bb C Dm Dm', bici: 'rovne', basa: 'osminy', doprovod: 'trojky',
        melodie: [
          'D5.3 A4.3 D5.2 F5.4 E5.2 D5.2', 'F5.3 D5.3 Bb4.2 D5.6 -.2', 'C5.3 A4.3 C5.2 F5.4 G5.2 A5.2', 'G5.6 E5.2 C5.4 E5.4',
          'Bb5.4 A5.2 F5.2 D5.4 F5.4', 'C6.4 Bb5.2 G5.2 E5.4 G5.4', 'A5.6 F5.2 D5.8', '-.4 D5.2 E5.2 F5.2 E5.2 D5.2 C5.2',
        ],
      },
      zpev: {
        akordy: 'Gm C F Bb Gm A Dm A', bici: 'zlomene', basa: 'skok', doprovod: 'drzene',
        melodie: [
          'Bb5.8 G5.4 A5.4', 'G5.6 A5.2 E5.8', 'A5.8 F5.4 G5.4', 'F5.6 G5.2 D5.8',
          'G5.4 A5.4 Bb5.4 D6.4', 'C#6.6 Bb5.2 A5.4 G5.4', 'A5.6 G5.2 F5.4 E5.4', 'E5.6 F5.2 E5.4 C#5.4',
        ],
      },
      riff: {
        akordy: 'Dm Dm Bb Bb Gm Gm A A', bici: 'dunive', basa: 'cval', doprovod: 'sekane',
        melodie: [
          'D4.3 F4.3 G4.2 A4.3 G4.3 F4.2', 'D4.3 F4.3 G4.2 D5.4 A4.4', 'D4.3 F4.3 G4.2 Bb4.3 A4.3 F4.2', 'D4.3 F4.3 Bb4.2 D5.4 F5.4',
          'G4.3 Bb4.3 C5.2 D5.3 C5.3 Bb4.2', 'G4.3 Bb4.3 D5.2 G5.4 D5.4', 'A4.3 C#5.3 D5.2 E5.3 D5.3 C#5.2', 'A4.2 C#5.2 E5.2 G5.2 A5.8',
        ],
      },
    },
  },
  // Neonová noc: e moll, dlouhé tóny s ozvěnou, akordy stoupají k refrénu.
  neon: {
    tempo: 138, hlasitost: 1, od: 2, stupnice: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'], nastroje: { vedeni: 'pila', doprovod: 'plochy' }, ozvena: 0.4, arpOd: 0.15,
    poradi: ['motiv', 'stoupani', 'motiv', 'stoupani', 'tma'],
    casti: {
      motiv: {
        akordy: 'Em Em C D Em G C D', bici: 'rovne', basa: 'osminy', doprovod: 'drzene',
        melodie: [
          'E5.6 B4.2 G4.4 B4.4', 'E5.3 D5.3 E5.2 G5.4 F#5.4', 'E5.6 D5.2 C5.4 G4.4', 'A4.3 D5.3 F#5.2 A5.4 F#5.4',
          'G5.6 F#5.2 E5.4 B4.4', 'D5.3 G5.3 A5.2 B5.4 A5.4', 'G5.6 E5.2 C5.4 E5.4', 'F#5.6 E5.2 D5.8',
        ],
      },
      stoupani: {
        akordy: 'Am Bm C D Am Bm C B', bici: 'zlomene', basa: 'skok', doprovod: 'drzene',
        melodie: [
          'C5.4 E5.4 A5.6 G5.2', 'F#5.6 D5.2 B4.8', 'E5.4 G5.4 C6.6 B5.2', 'A5.6 F#5.2 D5.8',
          'E5.4 A5.4 C6.4 B5.2 A5.2', 'B5.6 A5.2 F#5.4 D5.4', 'G5.4 A5.4 G5.4 E5.4', 'D#5.4 F#5.4 B5.8',
        ],
      },
      tma: {
        akordy: 'Em Em C C Am Am B B7', bici: 'dunive', basa: 'cval', doprovod: 'drzene',
        melodie: ['B4.8 G4.8', 'B4.12 -.4', 'C5.8 G4.8', 'E4.12 -.4', 'A4.8 C5.8', 'E5.12 -.4', 'D#5.8 F#5.8', 'B5.8 A5.4 F#5.4'],
      },
    },
  },
  // Slaná zátoka: G dur, akordy na lehkou dobu a skákavá basa.
  slunce: {
    tempo: 160, hlasitost: 1, od: 2, stupnice: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'], nastroje: { vedeni: 'pistala', doprovod: 'brnkani' }, ozvena: 0.16,
    poradi: ['motiv', 'motiv', 'refren', 'motiv', 'mezihra', 'refren'],
    casti: {
      motiv: {
        akordy: 'G D Em C G D C D', bici: 'skocne', basa: 'poskoky', doprovod: 'navic',
        melodie: [
          'B4.2 D5.2 G5.4 G5.2 F#5.2 D5.4', 'A4.2 D5.2 F#5.4 A5.2 G5.2 F#5.4', 'G5.3 F#5.3 E5.2 B4.4 E5.4', 'E5.6 D5.2 C5.4 D5.4',
          'B4.2 D5.2 G5.4 B5.4 A5.2 G5.2', 'A5.3 F#5.3 D5.2 F#5.4 A5.4', 'G5.3 E5.3 C5.2 E5.4 G5.4', 'F#5.6 E5.2 D5.8',
        ],
      },
      refren: {
        akordy: 'C D Bm Em C D G G', bici: 'skocne', basa: 'osminy', doprovod: 'navic',
        melodie: [
          'G5.6 E5.2 G5.4 C6.4', 'A5.6 F#5.2 A5.4 D6.4', 'B5.6 A5.2 F#5.4 D5.4', 'G5.6 F#5.2 E5.8',
          'E5.4 G5.4 C6.4 B5.4', 'A5.4 B5.4 A5.4 F#5.4', 'G5.3 D5.3 B4.2 D5.4 G5.4', 'B5.6 A5.2 G5.8',
        ],
      },
      mezihra: {
        akordy: 'Em Em C C D D G D', bici: 'zlomene', basa: 'poskoky', doprovod: 'navic',
        melodie: [
          'E4.2 G4.2 B4.4 E5.2 D5.2 B4.4', 'E4.2 G4.2 B4.4 G4.8', 'C5.2 E5.2 G5.4 E5.2 D5.2 C5.4', 'C5.2 E5.2 G5.4 C5.8',
          'D5.2 F#5.2 A5.4 F#5.2 E5.2 D5.4', 'D5.2 F#5.2 A5.4 D5.8', 'G5.3 B5.3 A5.2 G5.4 D5.4', 'F#5.3 A5.3 G5.2 F#5.4 D5.4',
        ],
      },
    },
  },
  // Rudý kaňon: cval v e moll s durovou subdominantou, vede drnkavá kytara.
  divocina: {
    tempo: 150, hlasitost: 1, od: 2, stupnice: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'], nastroje: { vedeni: 'drnkacka', doprovod: 'kytara' }, ozvena: 0.34,
    poradi: ['motiv', 'jizda', 'motiv', 'jizda', 'duel'],
    casti: {
      motiv: {
        akordy: 'Em G D A Em G B Em', bici: 'cval', basa: 'cval', doprovod: 'trojky',
        melodie: [
          'E5.2 B4.2 E5.4 G5.4 F#5.2 E5.2', 'D5.6 B4.2 D5.8', 'F#5.2 D5.2 F#5.4 A5.4 G5.2 F#5.2', 'E5.6 C#5.2 A4.8',
          'E5.2 B4.2 E5.4 G5.4 A5.2 B5.2', 'B5.6 A5.2 G5.4 D5.4', 'F#5.4 G5.2 F#5.2 D#5.4 B4.4', 'E5.12 -.4',
        ],
      },
      jizda: {
        akordy: 'C D Em Em C D B B', bici: 'rovne', basa: 'cval', doprovod: 'trojky',
        melodie: [
          'G5.6 E5.2 C5.4 E5.4', 'A5.6 F#5.2 D5.4 F#5.4', 'B5.4 A5.2 G5.2 E5.8', 'E5.2 F#5.2 G5.4 B5.8',
          'C6.6 B5.2 G5.4 E5.4', 'D6.6 C6.2 A5.4 F#5.4', 'B5.6 A5.2 F#5.4 D#5.4', 'B4.2 D#5.2 F#5.2 A5.2 B5.8',
        ],
      },
      duel: {
        akordy: 'Em Em G G A A B B', bici: 'zlomene', basa: 'skok', doprovod: 'drzene',
        melodie: [
          'B4.4 G4.2 A4.2 B4.8', 'B4.4 A4.2 G4.2 E4.8', 'G4.4 B4.2 C5.2 D5.8', 'D5.4 C5.2 B4.2 G4.8',
          'A4.4 C#5.2 D5.2 E5.8', 'E5.4 D5.2 C#5.2 A4.8', 'B4.4 D#5.2 E5.2 F#5.8', 'F#5.2 G5.2 A5.2 G5.2 B5.4 A5.4',
        ],
      },
    },
  },
  // Před startem: jen tep basy a hodinky, napětí na jednom akordu.
  start: {
    tempo: 148, hlasitost: 0.8, stupnice: ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'], poradi: ['tep'],
    casti: { tep: { akordy: 'Dm Dm Bb C', bici: 'tikani', basa: 'tep', doprovod: 'drzene' } },
  },
  // Menu a výsledky: stejná tónová rodina v dur, pomalu a měkce.
  menu: {
    tempo: 92, hlasitost: 0.85, stupnice: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'], klidna: true,
    poradi: ['uvod', 'prvni', 'druha'],
    casti: {
      uvod: { akordy: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 F', bici: 'mekke', basa: 'klid' },
      prvni: {
        akordy: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 F', bici: 'mekke', basa: 'klid',
        melodie: ['D5.6 C5.2 A4.8', 'G4.4 A4.4 C5.8', 'E5.6 D5.2 C5.8', 'A4.8 -.8', 'Bb4.6 A4.2 G4.4 Bb4.4', 'E5.6 D5.2 C5.4 G4.4', 'A4.12 -.4', '-.8 C5.4 D5.4'],
      },
      druha: {
        akordy: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 F', bici: 'mekke', basa: 'klid',
        melodie: ['F5.6 D5.2 A4.8', 'G5.6 E5.2 C5.8', 'E5.4 G5.4 A5.4 G5.4', 'F5.12 E5.4', 'D5.6 F5.2 G5.4 F5.4', 'E5.6 D5.2 E5.4 G5.4', 'A5.8 E5.8', 'C5.12 -.4'],
      },
    },
  },
};

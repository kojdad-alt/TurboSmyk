// Vlastní skladby. Takt má 16 šestnáctin, melodie se píše jako nota.délka, '-' je pomlka.
// Hudba je klidné pozadí: tempo do 120, melodie pod 1 kHz (nejvýš D5) a mezi díly s melodií vždy jeden bez ní, ať si ucho odpočine.
// bici, basa a doprovod jsou názvy vzorů z RYTMY níže, nástroje viz `nastroje` v src/hudba.js. Nová skladba = nový záznam.
// Která skladba kde hraje, říká `hudba` u trati (src/data/trate.js), bez ní zní „zavod“. `od` = o kolik půltónů je základ nad D, podle toho ladí předehra.
export const RYTMY = {
  bici: {
    krok: { kopak: [0, 8], metla: [4, 12], chrestitko: [2, 6, 10, 14] },
    zlomene: { kopak: [0, 6, 10], metla: [4, 12], chrestitko: [2, 8, 14] },
    houpave: { kopak: [0, 7, 8], metla: [4, 12], chrestitko: [2, 6, 10, 14] },
    cval: { kopak: [0, 6, 8, 14], metla: [4, 12], chrestitko: [2, 10] },
    mekke: { kopak: [0, 10], metla: [4, 12], chrestitko: [] },
    tikani: { kopak: [0, 8], metla: [], chrestitko: [4, 12] },
  },
  // [krok, posun od základního tónu, délka]; 'k' = krok do základu příštího akordu
  basa: {
    osminy: [[0, 0, 3], [4, 0, 1.6], [6, 0, 1.6], [8, 0, 3], [12, 0, 1.6], [14, 'k', 1.8]],
    skok: [[0, 0, 5], [6, 7, 1.8], [8, 0, 5], [14, 'k', 1.8]],
    cval: [[0, 0, 3], [4, 0, 1.6], [6, 0, 1.6], [8, 0, 3], [12, 7, 1.6], [14, 'k', 1.8]],
    poskoky: [[0, 0, 2.6], [4, 7, 2], [8, 0, 2.6], [12, 7, 1.6], [14, 'k', 1.8]],
    klid: [[0, 0, 7], [8, 0, 1.8], [10, 7, 5]],
    tep: [[0, 0, 3], [4, 0, 3], [8, 0, 3], [12, 0, 3]],
  },
  // brnknuté akordy: [krok, délka]
  doprovod: {
    trojky: [[0, 5], [6, 4], [11, 4]],
    navic: [[2, 3], [10, 3]],
    drzene: [[0, 7], [8, 6]],
  },
};

export const SKLADBY = {
  // Hlavní závodní motiv: d moll, stoupá po terciích a pokaždé se vrací na rozběh D-A.
  zavod: {
    tempo: 112, hlasitost: 1, stupnice: ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'], nastroje: { vedeni: 'klavir', doprovod: 'brnkani' },
    poradi: ['cesta', 'motiv', 'odpoved', 'cesta', 'zpev', 'odpoved'],
    casti: {
      cesta: { akordy: 'Dm Bb F C', bici: 'krok', basa: 'osminy', doprovod: 'trojky' },
      motiv: {
        akordy: 'Dm Bb F C Dm Bb Gm A', bici: 'krok', basa: 'osminy', doprovod: 'trojky',
        melodie: ['D4.4 A3.4 F4.8', 'F4.4 D4.4 D4.8', 'C4.4 A3.4 F4.6 G4.2', 'G4.6 E4.2 C4.8', 'D4.4 A3.4 F4.6 G4.2', 'F4.4 D4.4 Bb4.8', 'G4.4 D4.4 Bb4.6 A4.2', 'A4.6 E4.2 C#4.8'],
      },
      odpoved: {
        akordy: 'Dm Bb F C Bb C Dm Dm', bici: 'krok', basa: 'osminy', doprovod: 'trojky',
        melodie: ['D4.4 A3.4 F4.8', 'F4.4 D4.4 D4.8', 'C4.4 A3.4 F4.6 G4.2', 'G4.6 E4.2 C4.8', 'Bb4.6 A4.2 F4.8', 'C5.6 Bb4.2 G4.8', 'A4.6 F4.2 D4.8', '-.16'],
      },
      zpev: {
        akordy: 'Gm C F Bb Gm A Dm A', bici: 'zlomene', basa: 'skok', doprovod: 'drzene',
        melodie: ['Bb4.8 G4.8', 'G4.6 A4.2 E4.8', 'A4.8 F4.8', 'F4.6 G4.2 D4.8', 'G4.4 A4.4 Bb4.8', 'A4.6 G4.2 E4.8', 'F4.6 E4.2 D4.8', 'E4.8 C#4.8'],
      },
    },
  },
  // Neonová noc: e moll, dlouhé tóny flétny s ozvěnou nad drženými akordy.
  neon: {
    tempo: 100, hlasitost: 0.56, od: 2, stupnice: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'], nastroje: { vedeni: 'fletna', doprovod: 'plochy' }, ozvena: 0.4, arpOd: 0.15,
    poradi: ['ulice', 'motiv', 'stoupani', 'ulice', 'motiv', 'stoupani'],
    casti: {
      ulice: { akordy: 'Em C Am B', bici: 'zlomene', basa: 'skok', doprovod: 'drzene' },
      motiv: {
        akordy: 'Em Em C D Em G C D', bici: 'krok', basa: 'osminy', doprovod: 'drzene',
        melodie: ['E4.8 G4.8', 'B4.12 -.4', 'G4.6 E4.2 C4.8', 'D4.6 E4.2 F#4.8', 'G4.8 E4.8', 'D4.6 G4.2 B4.8', 'G4.6 E4.2 C4.8', 'F#4.6 E4.2 D4.8'],
      },
      stoupani: {
        akordy: 'Am Bm C D Am Bm C B', bici: 'zlomene', basa: 'skok', doprovod: 'drzene',
        melodie: ['C4.8 E4.8', 'F#4.6 D4.2 B3.8', 'E4.8 G4.8', 'A4.6 F#4.2 D4.8', 'E4.8 A4.8', 'B4.6 A4.2 F#4.8', 'G4.8 E4.8', 'D#4.4 F#4.4 B4.8'],
      },
    },
  },
  // Slaná zátoka: G dur, dřevěná marimba a houpavá basa.
  slunce: {
    tempo: 116, hlasitost: 0.9, od: 2, stupnice: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'], nastroje: { vedeni: 'marimba', doprovod: 'brnkani' }, ozvena: 0.16,
    poradi: ['plaz', 'motiv', 'refren'],
    casti: {
      plaz: { akordy: 'Em C G D', bici: 'houpave', basa: 'poskoky', doprovod: 'navic' },
      motiv: {
        akordy: 'G D Em C G D C D', bici: 'houpave', basa: 'poskoky', doprovod: 'navic',
        melodie: ['B3.4 D4.4 G4.8', 'A3.4 D4.4 F#4.8', 'G4.4 E4.4 B3.8', 'E4.6 D4.2 C4.8', 'B3.4 D4.4 G4.6 A4.2', 'A4.4 F#4.4 D4.8', 'E4.4 G4.4 C5.8', 'A4.6 F#4.2 D4.8'],
      },
      refren: {
        akordy: 'C D Bm Em C D G G', bici: 'houpave', basa: 'osminy', doprovod: 'navic',
        melodie: ['G4.6 E4.2 C5.8', 'A4.6 F#4.2 D5.8', 'B4.6 A4.2 F#4.8', 'G4.6 F#4.2 E4.8', 'E4.4 G4.4 C5.8', 'A4.6 B4.2 A4.8', 'G4.4 D4.4 B3.8', '-.16'],
      },
    },
  },
  // Rudý kaňon: pomalý cval v e moll s durovou subdominantou, vede kytara s nylonovými strunami.
  divocina: {
    tempo: 108, hlasitost: 0.62, od: 2, stupnice: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'], nastroje: { vedeni: 'kytara', doprovod: 'brnkani' }, ozvena: 0.3,
    poradi: ['prerie', 'motiv', 'jizda', 'prerie', 'jizda'],
    casti: {
      prerie: { akordy: 'Em G D A', bici: 'cval', basa: 'cval', doprovod: 'trojky' },
      motiv: {
        akordy: 'Em G D A Em G B Em', bici: 'cval', basa: 'cval', doprovod: 'trojky',
        melodie: ['E4.4 B3.4 G4.8', 'D4.6 B3.2 D4.8', 'F#4.4 D4.4 A4.8', 'E4.6 C#4.2 A3.8', 'E4.4 B3.4 G4.6 A4.2', 'B4.6 A4.2 G4.8', 'F#4.6 E4.2 D#4.8', 'E4.12 -.4'],
      },
      jizda: {
        akordy: 'C D Em Em C D B B', bici: 'cval', basa: 'cval', doprovod: 'trojky',
        melodie: ['G4.6 E4.2 C4.8', 'A4.6 F#4.2 D4.8', 'B4.6 A4.2 G4.8', 'E4.12 -.4', 'G4.6 E4.2 C5.8', 'A4.6 C5.2 D5.8', 'B4.6 A4.2 F#4.8', 'D#4.4 F#4.4 B4.8'],
      },
    },
  },
  // Před startem: jen tep basy a tiché ťukání, napětí na jednom akordu.
  start: {
    tempo: 112, hlasitost: 1.3, stupnice: ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'], nastroje: { doprovod: 'plochy' }, poradi: ['tep'],
    casti: { tep: { akordy: 'Dm Dm Bb C', bici: 'tikani', basa: 'tep', doprovod: 'drzene' } },
  },
  // Menu a výsledky: stejná tónová rodina v dur, ještě pomaleji.
  menu: {
    tempo: 84, hlasitost: 1, stupnice: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'], nastroje: { vedeni: 'klavir', doprovod: 'plochy' }, klidna: true, ozvena: 0.4,
    poradi: ['uvod', 'prvni', 'uvod', 'druha'],
    casti: {
      uvod: { akordy: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 F', bici: 'mekke', basa: 'klid', doprovod: 'drzene' },
      prvni: {
        akordy: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 F', bici: 'mekke', basa: 'klid', doprovod: 'drzene',
        melodie: ['D4.6 C4.2 A3.8', 'G4.6 E4.2 C4.8', 'E4.6 D4.2 C4.8', 'A4.8 -.8', 'Bb4.6 A4.2 G4.8', 'E4.6 D4.2 C4.8', 'A4.12 -.4', '-.16'],
      },
      druha: {
        akordy: 'Bbmaj7 C Am7 Dm7 Gm7 C Fmaj7 F', bici: 'mekke', basa: 'klid', doprovod: 'drzene',
        melodie: ['F4.6 D4.2 A3.8', 'G4.6 E4.2 C4.8', 'E4.4 G4.4 A4.8', 'F4.12 -.4', 'D4.6 F4.2 G4.8', 'E4.6 D4.2 C4.8', 'A4.8 E4.8', 'C4.12 -.4'],
      },
    },
  },
};

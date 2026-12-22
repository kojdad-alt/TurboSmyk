// Tratě. Bod = [x, z, výška, šířka]. Trať je uzavřená, start je v prvním bodě a jede se směrem k druhému.
// objekty = šipky a kanystry (viz jadro/objekty.js), s = metry od startu, kladný bok = vlevo. Bez nich se rozmístí samy.
// useky: zvláštní kusy trati od bodu do bodu (pořadí v seznamu, jde i zlomek): most = pod silnicí je volno, tunel = strop a stěny, kanon = skalní stěny, led = zamrzlé jezero.
// prsi = na trati může být závod v dešti.
//   `okraj` u úseku zúží krajnici, `povrch` je násobek přilnavosti (bez něj 1, tedy asfalt). skoky: můstek, jehož hrana je u bodu. ozdoby: co má prostředí postavit u bodu.
export const TRATE = [
  {
    id: 'slunecna', prostredi: 'louka', kol: 3, prsi: true, sirka: 16, okraj: 8,
    body: [
      [0, 0, 0, 18], [0, 66, 0, 18], [2, 134, 0], [40, 196, 1], [104, 208, 3], [158, 176, 5],
      [178, 118, 6], [218, 76, 6], [276, 74, 5], [318, 36, 3], [306, -22, 1], [252, -48, 2],
      [196, -38, 4], [148, -66, 5], [132, -122, 4], [78, -166, 2], [20, -146, 0], [0, -92, 0, 18], [0, -44, 0, 18],
    ],
    objekty: [
      { typ: 'nitro', s: 96, bok: [-5, 0, 5] }, { typ: 'sipky', s: 160, bok: -4 }, { typ: 'sipky', s: 252, bok: -3.6 }, { typ: 'nitro', s: 312, bok: [-4.5, 0, 4.5] },
      { typ: 'nitro', s: 421, bok: [-3, 3] }, { typ: 'nitro', s: 537, bok: [-3, 3] }, { typ: 'nitro', s: 680, bok: [-4.5, 0, 4.5] },
      { typ: 'nitro', s: 842, bok: [-3, 3] }, { typ: 'sipky', s: 892, bok: -3.6 }, { typ: 'sipky', s: 1088, bok: -4 },
    ],
  },
  {
    id: 'mesto', prostredi: 'mesto', kol: 3, hudba: 'neon', prsi: true, sirka: 16, okraj: 5, seminko: 7,
    body: [
      [0, 0, 0, 18], [0, 60, 0, 18], [0, 120, 0], [0, 176, 0], [11, 205, 0], [40, 216, 0], [90, 216, 0], [138, 216, 0], [167, 205, 0], [178, 176, 0],
      [178, 134, 0.4], [167, 105, 2], [138, 94, 4.2], [84, 94, 7.6], [40, 94, 9], [0, 94, 9.2], [-46, 94, 9], [-96, 94, 6.8], [-146, 92, 3.2], [-177, 81, 1.2], [-188, 51, 0.1],
      [-188, 6, 0], [-188, -40, 0], [-188, -96, 0], [-188, -142, 0], [-177, -170, 0], [-148, -181, 0], [-112, -180, 0], [-80, -168, 0], [-48, -153, 0], [-14, -160, 0], [14, -184, 0], [46, -201, 0], [86, -204, 0], [116, -192, 0],
      [129, -156, 0], [116, -120, 0], [86, -108, 0], [40, -107, 0], [11, -96, 0], [0, -67, 0], [0, -34, 0, 18],
    ],
    useky: [{ od: 10.5, do: 19.2, typ: 'most' }, { od: 21.2, do: 23.6, typ: 'tunel' }],
  },
  {
    // kaňonem nahoru, skok přes rokli, vracečka mezi stolovými horami a šikana před cílem
    id: 'poust', prostredi: 'poust', kol: 3, hudba: 'divocina', sirka: 16, okraj: 8,
    body: [
      [0, 0, 0, 18], [0, 70, 0, 18], [0, 136, 0, 18], [-16, 204, 1], [-66, 246, 3], [-130, 250, 6],
      [-190, 230, 9], [-248, 238, 11], [-300, 276, 12], [-358, 296, 12], [-416, 270, 11], [-444, 214, 10, 18],
      [-446, 150, 9, 18], [-446, 84, 7, 18], [-444, 14, 5], [-432, -58, 3], [-388, -100, 2], [-336, -80, 3],
      [-312, -20, 6], [-306, 48, 9], [-276, 94, 10], [-238, 78, 10], [-230, 22, 9, 17], [-226, -52, 5, 17],
      [-204, -112, 3], [-150, -138, 2], [-104, -112, 1], [-62, -128, 0], [-16, -108, 0], [0, -52, 0, 18],
    ],
    useky: [{ od: 7, do: 10, typ: 'kanon', okraj: 4 }, { od: 12, do: 13, typ: 'most', okraj: 1.4 }],
    skoky: [{ bod: 12, posun: 4, delka: 26, vyska: 2.4 }, { bod: 22, posun: 8, delka: 20, vyska: 1.5 }],
    ozdoby: [{ typ: 'oblouk', bod: 4 }, { typ: 'oblouk', bod: 10, posun: 14, vyska: 17 }, { typ: 'oblouk', bod: 18, posun: -18 }],
    objekty: [
      { typ: 'nitro', s: 112, bok: [-5, 0, 5] }, { typ: 'sipky', s: 318, bok: 3.8 }, { typ: 'nitro', s: 436, bok: [-4, 4] }, { typ: 'nitro', s: 545, bok: [-3, 3] },
      { typ: 'sipky', s: 728, bok: -3.8 }, { typ: 'nitro', s: 912, bok: [-4.5, 0, 4.5] }, { typ: 'nitro', s: 1190, bok: [-4, 0, 4] },
      { typ: 'sipky', s: 1376, bok: 3.6 }, { typ: 'nitro', s: 1576, bok: [-3.5, 3.5] }, { typ: 'sipky', s: 1806, bok: -3.8 },
    ],
  },
  {
    // vracečky nahoru k vrcholu, dlouhý sjezd se skokem a klouzačka přes zamrzlé jezero
    id: 'hory', prostredi: 'hory', kol: 3, sirka: 14, okraj: 5, seminko: 12,
    body: [
      [0, 0, 8, 17], [0, 56, 8, 17], [4, 108, 9], [32, 144, 11.5], [80, 152, 15], [130, 150, 19.5], [168, 160, 23], [181, 182, 25], [167, 204, 27],
      [124, 211, 30.5], [70, 208, 35], [33, 215, 38], [19, 238, 40], [33, 261, 42], [80, 267, 45.5], [140, 262, 49.5], [200, 250, 52], [252, 222, 50.5],
      [275, 180, 46], [279, 152, 44.4], [278, 137, 44.2], [275, 118, 40.2], [267, 78, 34.5], [257, 38, 28.5], [243, -2, 23], [238, -50, 17], [262, -94, 11],
      [254, -146, 5.4, 16], [212, -182, 3.2, 20], [158, -184, 3, 21], [108, -158, 3, 21], [58, -164, 3, 21], [14, -194, 3, 21], [-36, -186, 3.4, 19], [-64, -146, 5, 15], [-52, -102, 6.8], [-16, -74, 7.8], [0, -36, 8, 17],
    ],
    useky: [{ od: 27.6, do: 33.2, typ: 'led', povrch: 0.4 }],
    objekty: [
      { typ: 'nitro', s: 100, bok: [-4.5, 0, 4.5] }, { typ: 'sipky', s: 236, bok: -2.8 }, { typ: 'nitro', s: 415, bok: [-3, 3] }, { typ: 'sipky', s: 600, bok: 2.8 }, { typ: 'nitro', s: 690, bok: [-4, 0, 4] },
      { typ: 'sipky', s: 812, bok: 0 }, { typ: 'nitro', s: 968, bok: [-3, 3] }, { typ: 'nitro', s: 1140, bok: [-3, 3] }, { typ: 'nitro', s: 1278, bok: [2.5, 6.5] }, { typ: 'nitro', s: 1334, bok: [-6.5, -2.5] }, { typ: 'nitro', s: 1436, bok: [2.5, 6.5] },
    ],
    skoky: [{ bod: 20, posun: 0, delka: 24, vyska: 1.7 }],
    lanovka: [[-52, 66], [212, 308]],   // odkud kam jezdí kabinky
  },
  {
    // po promenádě u pláže, zavěšeným mostem na ostrov s majákem, druhým mostem zpátky nad startovní rovinkou a vracečkou z kopce
    id: 'pobrezi', prostredi: 'pobrezi', kol: 3, hudba: 'slunce', prsi: true, sirka: 16, okraj: 7, seminko: 5,
    body: [
      [0, 0, 2, 18], [0, 66, 2, 18], [0, 132, 2, 18], [0, 196, 2], [14, 250, 2.4], [60, 290, 3.6],
      [122, 298, 5.4], [186, 288, 6.6], [246, 270, 6], [302, 238, 5], [332, 186, 4.6], [316, 134, 6],
      [270, 110, 8.2], [214, 118, 9.6], [158, 131, 10.6], [96, 134, 11], [30, 132, 11], [-34, 130, 11], [-92, 124, 11],
      [-150, 129, 13], [-204, 150, 16], [-256, 155, 17.6], [-290, 120, 17], [-274, 79, 14.6], [-228, 69, 11.6],
      [-178, 64, 9], [-141, 34, 6.8], [-143, -14, 5], [-166, -62, 4], [-158, -112, 3.2], [-116, -138, 2.6],
      [-74, -123, 2.2], [-39, -128, 2], [-10, -106, 2], [0, -54, 2, 18],
    ],
    useky: [{ od: 5.5, do: 8.3, typ: 'most', okraj: 1.6 }, { od: 12.7, do: 18.1, typ: 'most', okraj: 1.6 }],
    ozdoby: [{ typ: 'pylon', bod: 6.35 }, { typ: 'pylon', bod: 7.5 }],
  },
];

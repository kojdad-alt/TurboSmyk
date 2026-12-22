// Tratě. Bod = [x, z, výška, šířka]. Trať je uzavřená, start je v prvním bodě a jede se směrem k druhému.
// objekty = šipky a kanystry (viz jadro/objekty.js), s = metry od startu, kladný bok = vlevo. Bez nich se rozmístí samy.
// useky: zvláštní kusy trati od bodu do bodu (pořadí v seznamu, jde i zlomek): most = pod silnicí je volno, tunel = strop a stěny, kanon = skalní stěny.
//   `okraj` u úseku zúží krajnici. skoky: můstek, jehož hrana je u bodu. ozdoby: co má prostředí postavit u bodu.
export const TRATE = [
  {
    id: 'slunecna', prostredi: 'louka', kol: 3, sirka: 16, okraj: 8,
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
    id: 'mesto', prostredi: 'mesto', kol: 3, sirka: 16, okraj: 5, seminko: 7,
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
    id: 'poust', prostredi: 'poust', kol: 3, sirka: 16, okraj: 8,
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
];

// Tratě. Bod = [x, z, výška, šířka]. Trať je uzavřená, start je v prvním bodě a jede se směrem k druhému.
// useky: zvláštní kusy trati od bodu do bodu (pořadí v seznamu, jde i zlomek): most = pod silnicí je volno, tunel = strop a stěny.
// objekty = šipky a kanystry (viz jadro/objekty.js), s = metry od startu, kladný bok = vlevo. Bez nich se rozmístí samy.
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
];

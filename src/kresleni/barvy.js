// Prostředí tratí: obloha, světlo, zem, stromy. Nová trať = nový záznam, kreslení se nemění.
export const PROSTREDI = {
  louka: {
    obloha: ['#1565d8', '#5fb8ff', '#d9f0ff'], mlha: 0xc4e4fb, mlhaOd: 190, mlhaDo: 720,
    slunce: 0xfff0d0, slunceSila: 3.1, slunceSmer: [0.5, 0.85, 0.3], nebe: 0xa8d4ff, zemOdraz: 0x5d8a3c, okolni: 1.15,
    zem: [0x55ad35, 0x489f2d, 0x64b83f], kopce: [0x3b8a34, 0x2f7a31, 0x6f9a4c], krajnice: 0x6cc043, asfalt: [0x3f444f, 0x474d59],
    cara: 0xf4f4ee, obrubnik: [0xe5383b, 0xf6f6f6], svodidlo: [0xf2f4f7, 0xe5383b],
    stromy: ['smrk', 'listnac'], listi: [0x2c8b3c, 0x47a53c, 0x1f7540, 0xf08a1f], kmen: 0x7a5236, kamen: 0x9aa0a8, kopcovitost: 26, mraky: 16,
  },
  mesto: {
    noc: true,
    obloha: ['#050614', '#17133f', '#4d2a69'], mlha: 0x2a1c4c, mlhaOd: 50, mlhaDo: 540,
    slunce: 0x9fb4ff, slunceSila: 0.9, slunceSmer: [0.45, 0.5, 0.62], nebe: 0x6470c8, zemOdraz: 0x6a3a78, okolni: 1.5,
    zem: [0x1b1d2b, 0x191b28, 0x1e202f], kopce: [0x1b1d2b, 0x191b28, 0x1e202f], krajnice: 0x363a50, asfalt: [0x191b26, 0x1d1f2b],
    cara: 0xc9d0ee, prach: 0x7d82a0, obrubnik: [0xd1286a, 0xd9dcf2], svodidlo: [0x2c3048, 0x363b57],
    stromy: [], listi: [], kmen: 0, kamen: 0, kopcovitost: 0, mraky: 0,
  },
  poust: {
    obloha: ['#3f5cc0', '#c7879c', '#ffdda6'], mlha: 0xf6c296, mlhaOd: 180, mlhaDo: 860,
    slunce: 0xffcf96, slunceSila: 3.9, slunceSmer: [0.62, 0.44, 0.68], nebe: 0xd3c6f2, zemOdraz: 0xd39a6a, okolni: 1.75,
    zem: [0xe2b27a, 0xd9a66b, 0xeabd86], kopce: [0xcf8450, 0xc47646, 0xdb9860], krajnice: 0xecc890, asfalt: [0x625a60, 0x6b6267],
    cara: 0xfff2da, prach: 0xe0b483, obrubnik: [0xd9472b, 0xfff0d8], svodidlo: [0xfff0d8, 0xd9472b],
    stromy: ['kaktus', 'kaktus', 'ker'], listi: [0x5c8f3f, 0x4d8246, 0x7a9a45, 0xc9a94a], kmen: 0x7a5236, kamen: 0xb5603a, kopcovitost: 13, mraky: 9, mrak: 0xf6b99c,
    porost: 330, sit: 9, strecha: 0x169a9a, most: { bok: 0x8a5531, bok2: 0x9b6238, pilir: 0x6f4427, opera: 0xb9562f, deska: [0xa9713f, 0x9a6435], tloustka: 0.8, roztec: 7, rozkrok: 3.2, sila: 0.42, vzpery: true },
  },
  hory: {
    obloha: ['#2c5fb8', '#8dbbee', '#ffe2d0'], mlha: 0xd3dff2, mlhaOd: 130, mlhaDo: 900,
    slunce: 0xffe0bd, slunceSila: 3.0, slunceSmer: [-0.62, 0.6, -0.42], nebe: 0xb4d0ff, zemOdraz: 0xc3d2f2, okolni: 2.1,
    zem: [0xf4f8ff, 0xecf2fc, 0xfafcff], kopce: [0xf4f8ff, 0xecf2fc, 0xfafcff], skala: [0x5f6880, 0x6c7690, 0x535c74], krajnice: 0xf0f5ff, asfalt: [0x474f61, 0x4f586b],
    cara: 0xffc02e, caraLed: 0x2468c8, prach: 0xf4f8ff, obrubnik: [0xd42f3c, 0xf6f8fc], svodidlo: [0xd42f3c, 0xf4f7fc],
    stromy: [], listi: [], kmen: 0, kamen: 0, kopcovitost: 118, mraky: 9, sit: 9, strecha: 0xd42f3c,
  },
  pobrezi: {
    obloha: ['#0f6fe0', '#4fb4ff', '#e2f6ff'], mlha: 0xcdeafa, mlhaOd: 260, mlhaDo: 900,
    slunce: 0xfff3da, slunceSila: 3.2, slunceSmer: [0.55, 0.75, -0.25], nebe: 0xbfe4ff, zemOdraz: 0xc9b98a, okolni: 1.35,
    zem: [0x7dbb4a, 0x70ae42, 0x8ac653], kopce: [0x5b9a45, 0x4f8d40, 0x86a758], krajnice: 0xf0d9a2, asfalt: [0x565c68, 0x5e6571],
    cara: 0xffffff, obrubnik: [0x1482cf, 0xffffff], svodidlo: [0xffffff, 0x1aa6c9], strecha: 0xff7a3d,
    stromy: ['palma', 'palma', 'listnac'], listi: [0x3fa34d, 0x55b04a, 0x2f8f52, 0x9cc044], kmen: 0xb08a5c, kamen: 0xc4b8a2, kopcovitost: 30, mraky: 14,
    karta: 0x1fa9cf, porost: 380, porostOd: 1.1, most: { bok: 0xf6f3ea, pilir: 0xe9e4d6, deska: [0x646b78, 0x5d6470], tloustka: 1.3, roztec: 11, sila: 1.05, zabradli: 0xffffff },
  },
};
export const BARVY_AUT = [0xff3b30, 0x1e90ff, 0xffc400, 0x22c55e, 0xb14bff, 0xff7a1a, 0x13c4c4, 0xf8f9fb];

// Prostředí tratí: obloha, světlo, zem, stromy. Nová trať = nový záznam, kreslení se nemění.
export const PROSTREDI = {
  louka: {
    obloha: ['#1565d8', '#5fb8ff', '#d9f0ff'], mlha: 0xc4e4fb, mlhaOd: 190, mlhaDo: 720,
    slunce: 0xfff0d0, slunceSila: 3.1, slunceSmer: [0.5, 0.85, 0.3], nebe: 0xa8d4ff, zemOdraz: 0x5d8a3c, okolni: 1.15,
    zem: [0x55ad35, 0x489f2d, 0x64b83f], kopce: [0x3b8a34, 0x2f7a31, 0x6f9a4c], krajnice: 0x6cc043, asfalt: [0x3f444f, 0x474d59],
    cara: 0xf4f4ee, obrubnik: [0xe5383b, 0xf6f6f6], svodidlo: [0xf2f4f7, 0xe5383b],
    stromy: ['smrk', 'listnac'], listi: [0x2c8b3c, 0x47a53c, 0x1f7540, 0xf08a1f], kmen: 0x7a5236, kamen: 0x9aa0a8, kopcovitost: 26, mraky: 16,
  },
};
export const BARVY_AUT = [0xff3b30, 0x1e90ff, 0xffc400, 0x22c55e, 0xb14bff, 0xff7a1a, 0x13c4c4, 0xf8f9fb];

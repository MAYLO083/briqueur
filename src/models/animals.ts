import { at, step, type ModelDef } from '../model.ts';

// Animaux : tortue, manchot, cochon.
// Repère : x et z en tenons, y en plaques (1 brique = 3), avant = côté z 0.
// Pentes : rot 0 penche vers l'avant (-z), 1 vers la gauche (-x), 2 vers l'arrière, 3 vers la droite.

export const tortue: ModelDef = {
  id: 'tortue',
  name: 'Tortue',
  keywords: ['tortue', 'carapace', 'reptile', 'plage', 'animal', 'turtle'],
  description: 'Une tortue sur la plage, carapace bombée à deux tons, tête et pattes bien sorties.',
  slots: [
    { key: 'shell', label: 'Carapace', default: 2, options: [2, 28, 288, 70, 25] },
    { key: 'top', label: 'Dessus', default: 288, options: [288, 10, 28, 70, 14] },
    { key: 'skin', label: 'Peau', default: 27, options: [27, 10, 2, 19] },
    { key: 'ground', label: 'Sol', default: 19, options: [19, 10, 2] },
  ],
  build: ({ shell, top, skin, ground }) => [
    step(at('3036', ground, 0, 0, 0, 1)),
    step(at('3005', skin, 1, 1, 2), at('3005', skin, 4, 1, 2), at('3005', skin, 1, 1, 5), at('3005', skin, 4, 1, 5)),
    step(at('3032', shell, 1, 4, 1, 1)),
    step(at('3003', skin, 2, 5, 0), at('15068', skin, 2, 8, 0)),
    step(at('3001', shell, 1, 5, 2), at('3001', shell, 1, 5, 4), at('3010', shell, 1, 5, 6)),
    step(at('3039', shell, 1, 8, 2), at('3039', shell, 3, 8, 2), at('3010', shell, 1, 8, 4), at('3039', shell, 1, 8, 5, 2), at('3039', shell, 3, 8, 5, 2)),
    step(at('15068', top, 1, 11, 3), at('15068', top, 3, 11, 3), at('3069b', top, 1, 11, 5), at('3069b', top, 3, 11, 5)),
    step(at('32607', 10, 0, 1, 0), at('24866', 29, 5, 1, 7), at('6141', 15, 5, 1, 0)),
  ],
};

export const pingouin: ModelDef = {
  id: 'manchot',
  name: 'Manchot',
  keywords: ['pingouin', 'manchot', 'banquise', 'pole', 'pole sud', 'antarctique', 'oiseau', 'animal', 'penguin'],
  description: 'Un manchot au ventre blanc sur la banquise, avec son bec et ses pattes orange.',
  slots: [
    { key: 'body', label: 'Dos', default: 0, options: [0, 272, 72] },
    { key: 'ice', label: 'Banquise', default: 322, options: [322, 15, 1] },
  ],
  build: ({ body, ice }) => {
    const BELLY = 15, BEAK = 25;
    return [
      step(at('3958', ice, 0, 0, 0)),
      step(at('3023b', BEAK, 2, 1, 1, 1), at('3023b', BEAK, 3, 1, 1, 1), at('3024', body, 1, 1, 2), at('3024', body, 4, 1, 2), at('3710', body, 1, 1, 3)),
      step(at('3005', body, 1, 2, 2), at('3004', BELLY, 2, 2, 2), at('3005', body, 4, 2, 2), at('3010', body, 1, 2, 3)),
      step(at('3004', body, 1, 5, 2, 1), at('3004', BELLY, 2, 5, 2), at('3004', body, 2, 5, 3), at('3004', body, 4, 5, 2, 1)),
      step(at('3005', body, 1, 8, 2), at('3004', BELLY, 2, 8, 2), at('3005', body, 4, 8, 2), at('3010', body, 1, 8, 3)),
      step(at('3020', body, 1, 11, 2)),
      step(at('3022', BEAK, 2, 12, 1), at('3023b', body, 2, 12, 3)),
      step(at('3003', body, 2, 13, 2)),
      step(at('15068', body, 2, 16, 2)),
      step(at('6141', 15, 0, 1, 5), at('6141', 15, 5, 1, 0), at('6141', 15, 5, 1, 1)),
    ];
  },
};

export const cochon: ModelDef = {
  id: 'cochon',
  name: 'Cochon',
  keywords: ['cochon', 'porc', 'porcelet', 'truie', 'ferme', 'groin', 'animal', 'pig'],
  description: 'Un cochon tout rond de la ferme, avec son groin, ses narines et ses oreilles pointues.',
  slots: [
    { key: 'pig', label: 'Cochon', default: 29, options: [29, 5, 19, 15] },
    { key: 'ground', label: 'Sol', default: 10, options: [10, 2, 70] },
  ],
  build: ({ pig, ground }) => [
    step(at('3036', ground, 0, 0, 0, 1)),
    step(at('3005', pig, 1, 1, 2), at('3005', pig, 4, 1, 2), at('3005', pig, 1, 1, 5), at('3005', pig, 4, 1, 5)),
    step(at('3795', pig, 1, 4, 1, 1), at('3795', pig, 3, 4, 1, 1)),
    step(at('3001', pig, 1, 5, 1), at('3001', pig, 1, 5, 3), at('3001', pig, 1, 5, 5)),
    step(at('3005', pig, 1, 8, 1), at('3003', pig, 2, 8, 0), at('3005', pig, 4, 8, 1), at('3010', pig, 1, 8, 2)),
    step(at('3001', pig, 1, 8, 3, 1), at('3001', pig, 3, 8, 3, 1)),
    step(at('3001', pig, 1, 11, 1), at('6141', 26, 2, 11, 0), at('6141', 26, 3, 11, 0)),
    step(at('3068b', pig, 1, 11, 3), at('3068b', pig, 3, 11, 3), at('3068b', pig, 1, 11, 5), at('3068b', pig, 3, 11, 5)),
    step(at('3040b', pig, 1, 14, 1), at('3068b', pig, 2, 14, 1), at('3040b', pig, 4, 14, 1)),
  ],
};

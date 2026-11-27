import { at, step, type ModelDef } from '../model.ts';

// Gourmandises : gâteau d'anniversaire, cornet de glace.
// Repère : x et z en tenons, y en plaques (1 brique = 3), avant = côté z 0.

export const gateau: ModelDef = {
  id: 'gateau',
  name: 'Gâteau d\'anniversaire',
  keywords: ['gateau', 'anniversaire', 'fete', 'bougie', 'bougies', 'patisserie', 'dessert', 'cake', 'fraisier'],
  description: 'Un gâteau à deux étages sur son plat, glaçage, fraises et quatre bougies allumées.',
  slots: [
    { key: 'cake', label: 'Gâteau', default: 19, options: [19, 70, 15, 29, 78] },
    { key: 'icing', label: 'Glaçage', default: 29, options: [29, 15, 70, 5, 226, 14] },
    { key: 'candle', label: 'Bougies', default: 15, options: [15, 1, 14, 4, 29] },
    { key: 'plate', label: 'Plat', default: 322, options: [322, 15, 71, 1] },
  ],
  build: ({ cake, icing, candle, plate }) => [
    step(at('3958', plate, 0, 0, 0)),
    step(at('3001', cake, 1, 1, 1), at('3001', cake, 1, 1, 3)),
    step(at('3001', cake, 1, 4, 1, 1), at('3001', cake, 3, 4, 1, 1)),
    step(at('3031', icing, 1, 7, 1)),
    step(at('3941', cake, 2, 8, 2), at('4032a', icing, 2, 11, 2)),
    step(at('6141', 4, 2, 12, 2), at('6141', 4, 3, 12, 2), at('6141', 4, 2, 12, 3), at('6141', 4, 3, 12, 3)),
    step(at('3062b', candle, 1, 8, 1), at('3062b', candle, 4, 8, 1), at('3062b', candle, 1, 8, 4), at('3062b', candle, 4, 8, 4)),
    step(at('4589', 46, 1, 11, 1), at('4589', 46, 4, 11, 1), at('4589', 46, 1, 11, 4), at('4589', 46, 4, 11, 4)),
  ],
};

export const glace: ModelDef = {
  id: 'cornet-de-glace',
  name: 'Cornet de glace',
  keywords: ['glace', 'cornet', 'creme glacee', 'boule', 'sorbet', 'dessert', 'ete', 'gourmandise', 'ice cream'],
  description: 'Un cornet à trois boules surmonté d\'une cerise, posé sur son présentoir.',
  slots: [
    { key: 's1', label: 'Boule du bas', default: 70, options: [70, 29, 15, 14, 27, 5] },
    { key: 's2', label: 'Boule du milieu', default: 29, options: [29, 70, 15, 14, 27, 5] },
    { key: 's3', label: 'Boule du haut', default: 15, options: [15, 14, 25, 19] },
    { key: 'stand', label: 'Présentoir', default: 322, options: [322, 15, 1, 29] },
  ],
  build: ({ s1, s2, s3, stand }) => {
    const CONE = 19;
    return [
      step(at('3958', stand, 0, 0, 0)),
      step(at('87580', CONE, 2, 1, 2), at('3062b', CONE, 2.5, 2, 2.5)),
      step(at('3941', CONE, 2, 5, 2), at('3941', CONE, 2, 8, 2)),
      step(at('3031', CONE, 1, 11, 1)),
      step(at('3001', s1, 1, 12, 1), at('3001', s1, 1, 12, 3)),
      step(at('3039', s1, 1, 15, 1), at('3039', s1, 3, 15, 1), at('3039', s1, 1, 15, 3, 2), at('3039', s1, 3, 15, 3, 2)),
      step(at('3941', s2, 2, 18, 2)),
      step(at('30367a', s3, 2, 21, 2), at('6141', 4, 2.5, 24, 2.5)),
    ];
  },
};

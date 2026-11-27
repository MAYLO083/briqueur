import { at, step, type ModelDef } from '../model.ts';

// Pot de fleurs : un pot rond de briques, une grande fleur et deux petites.
// Repère : x de 0 à 4, z de 0 à 4 (avant = z 0), y en plaques.

export const flower: ModelDef = {
  id: 'fleur-en-pot',
  name: 'Fleur en pot',
  keywords: ['fleur', 'fleurs', 'pot', 'plante', 'bouquet', 'tulipe', 'marguerite', 'jardin', 'cadeau'],
  description: 'Une grande fleur et deux boutons dans un pot en terre cuite, à poser sur une étagère.',
  slots: [
    { key: 'petals', label: 'Grande fleur', default: 4, options: [4, 14, 15, 1, 322] },
    { key: 'small', label: 'Petites fleurs', default: 14, options: [14, 15, 29, 4, 25, 1, 5, 26] },
    { key: 'pot', label: 'Pot', default: 484, options: [484, 15, 1, 72, 4, 14, 0, 19] },
  ],
  build: ({ petals, small, pot }) => {
    const SOIL = 70, EARTH = 308, STEM = 2, LEAF = 27, HEART = 14;
    return [
      // Le pot
      step(at('3020', pot, 0, 0, 0), at('3020', pot, 0, 0, 2)),
      step(
        at('3010', pot, 0, 1, 0), at('3010', pot, 0, 1, 3),
        at('3004', pot, 0, 1, 1, 1), at('3004', pot, 3, 1, 1, 1),
      ),
      step(at('3003', SOIL, 1, 1, 1)),
      step(
        at('3010', pot, 0, 4, 0, 1), at('3010', pot, 3, 4, 0, 1),
        at('3004', pot, 1, 4, 0), at('3004', pot, 1, 4, 3),
      ),
      step(at('3003', SOIL, 1, 4, 1)),
      step(
        at('3710', pot, 0, 7, 0), at('3710', pot, 0, 7, 3),
        at('3023b', pot, 0, 7, 1, 1), at('3023b', pot, 3, 7, 1, 1),
        at('3022', EARTH, 1, 7, 1),
      ),
      step(
        at('2431', pot, 0, 8, 0), at('2431', pot, 0, 8, 3),
        at('3069b', pot, 0, 8, 1, 1), at('3069b', pot, 3, 8, 1, 1),
      ),
      // Les plantes
      step(at('3062b', STEM, 1, 8, 2), at('32607', LEAF, 1, 11, 2, 2)),
      step(at('3062b', STEM, 2, 8, 1), at('32607', 10, 2, 11, 1), at('33291', small, 2, 12, 1)),
      step(at('3062b', STEM, 2, 8, 2), at('3062b', STEM, 2, 11, 2), at('24866', small, 2, 14, 2)),
      step(at('3062b', STEM, 1, 8, 1), at('3062b', STEM, 1, 11, 1), at('3062b', STEM, 1, 14, 1)),
      step(at('2423', STEM, 1, 17, 1, 1), at('3062b', STEM, 1, 18, 1), at('3062b', STEM, 1, 21, 1)),
      step(at('98262', petals, 0.5, 24, 0.5), at('98138', HEART, 1, 25, 1)),
    ];
  },
};

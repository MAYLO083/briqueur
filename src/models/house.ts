import { at, free, step, type ModelDef, type Placement } from '../model.ts';

// Petite maison avec porte voûtée, deux fenêtres, toit à deux pans et jardinet.
// Repère : plaque de base x 0 à 8, z 0 à 6 (avant = z 0). Murs sur x 0 à 8, z 1 à 5.

/** Fenêtre 1×2×2 avec sa vitre (même position). */
function windowAt(x: number, y: number, z: number, frame: number): Placement[] {
  const f = at('60592', frame, x, y, z);
  return [f, free('60601', 47, [...f.m])];
}

export const house: ModelDef = {
  id: 'maison',
  name: 'Maison de campagne',
  keywords: ['maison', 'house', 'chalet', 'cabane', 'villa', 'batiment', 'habitation', 'foyer', 'toit'],
  description: 'Une maison avec porte voûtée, deux fenêtres, un toit à deux pans et un petit jardin fleuri.',
  slots: [
    { key: 'walls', label: 'Murs', default: 15, options: [15, 19, 14, 4, 322, 71, 78] },
    { key: 'roof', label: 'Toit', default: 320, options: [320, 4, 72, 0, 1, 288, 70] },
    { key: 'ground', label: 'Terrain', default: 10, options: [10, 2, 19, 71] },
  ],
  build: ({ walls, roof, ground }) => {
    const FRAME = 15, PATH = 19, LEAF = 2, FLOWER = 14, FLOWER2 = 4;
    return [
      // Terrain et allée
      step(at('3036', ground, 0, 0, 0)),
      step(at('3069b', PATH, 3, 1, 0), at('3069b', PATH, 3, 1, 1)),
      // Rez-de-chaussée
      step(...windowAt(0, 1, 1, FRAME), ...windowAt(6, 1, 1, FRAME)),
      step(at('3005', walls, 2, 1, 1), at('3005', walls, 5, 1, 1), at('3004', walls, 0, 1, 2, 1), at('3004', walls, 7, 1, 2, 1)),
      step(at('3008', walls, 0, 1, 4)),
      step(at('3005', walls, 2, 4, 1), at('3005', walls, 5, 4, 1), at('3622', walls, 0, 4, 2, 1), at('3622', walls, 7, 4, 2, 1)),
      step(at('3009', walls, 1, 4, 4)),
      // Haut des murs et porte voûtée
      step(at('3004', walls, 0, 7, 1), at('3659', walls, 2, 7, 1), at('3004', walls, 6, 7, 1)),
      step(at('3004', walls, 0, 7, 2, 1), at('3004', walls, 7, 7, 2, 1), at('3008', walls, 0, 7, 4)),
      // Toit
      step(at('3035', roof, 0, 10, 1)),
      step(at('3037', roof, 0, 11, 1), at('3037', roof, 4, 11, 1)),
      step(at('3037', roof, 0, 11, 3, 2), at('3037', roof, 4, 11, 3, 2)),
      step(at('3043', roof, 0, 14, 2), at('3043', roof, 2, 14, 2), at('3043', roof, 4, 14, 2), at('3043', roof, 6, 14, 2)),
      // Jardin
      step(at('32607', LEAF, 0, 1, 0), at('33291', FLOWER, 1, 1, 0), at('33291', FLOWER2, 2, 1, 0)),
      step(at('32607', LEAF, 7, 1, 0, 1), at('24866', FLOWER, 6, 1, 0), at('6141', LEAF, 5, 1, 0)),
    ];
  },
};

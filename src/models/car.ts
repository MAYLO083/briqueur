import { at, free, lm, step, type ModelDef, type Placement } from '../model.ts';

// Petite voiture décapotable 4 tenons de large.
// Repère : x de 0 à 4, z de 0 à 8 (avant = z 0), y en plaques.
// Les porte-roues sont sous le châssis ; les roues tournent autour de l'axe x.

/** Jante + pneu sur le picot d'un porte-roues posé à (x, z), dessus à la hauteur y (plaques). */
function wheels(x: number, y: number, z: number, rim: number, tyre: number): Placement[] {
  const cx = (x + 1) * 20, cz = (z + 1) * 20, cy = -y * 8 + 5; // axe des picots : 5 unités sous le dessus
  return [
    free('4624', rim, lm('y', -90, cx - 30, cy, cz)), free('3641', tyre, lm('y', -90, cx - 30, cy, cz)),
    free('4624', rim, lm('y', 90, cx + 30, cy, cz)), free('3641', tyre, lm('y', 90, cx + 30, cy, cz)),
  ];
}

export const car: ModelDef = {
  id: 'voiture',
  name: 'Voiture décapotable',
  keywords: ['voiture', 'auto', 'automobile', 'decapotable', 'cabriolet', 'bolide', 'course', 'vehicule', 'car'],
  description: 'Un petit cabriolet avec volant, siège et phares, monté sur quatre roues qui tournent.',
  slots: [
    { key: 'body', label: 'Carrosserie', default: 4, options: [4, 1, 14, 2, 15, 0, 25, 322] },
    { key: 'seat', label: 'Siège', default: 0, options: [0, 15, 19, 70, 72] },
  ],
  build: ({ body, seat }) => {
    const FRAME = 72, BLACK = 0, RIM = 71;
    return [
      // Châssis
      step(at('4600', BLACK, 1, 2, 1), at('4600', BLACK, 1, 2, 5)),
      step(at('3034', FRAME, 1, 3, 0, 1)),
      step(at('3034', FRAME, 1, 4, 0, 1), at('3035', body, 0, 5, 0, 1)),
      step(...wheels(1, 3, 1, RIM, BLACK)),
      step(...wheels(1, 3, 5, RIM, BLACK)),
      // Carrosserie
      step(at('4070', body, 0, 6, 0), at('3004', body, 1, 6, 0), at('4070', body, 3, 6, 0), at('3010', body, 0, 6, 1)),
      step(at('3004', body, 0, 6, 2, 1), at('3004', body, 3, 6, 2, 1), at('3004', body, 0, 6, 4, 1), at('3004', body, 3, 6, 4, 1)),
      step(at('3829c01', BLACK, 1, 6, 2, 2), at('3004', seat, 1, 6, 4), at('3004', seat, 1, 6, 5)),
      step(at('3001', body, 0, 6, 6), at('3004', seat, 1, 9, 5)),
      step(at('3037', body, 0, 9, 0)),
      step(
        at('3069b', body, 0, 9, 2, 1), at('3069b', body, 3, 9, 2, 1),
        at('3069b', body, 0, 9, 4, 1), at('3069b', body, 3, 9, 4, 1),
      ),
      step(at('3068b', body, 0, 9, 6), at('3068b', body, 2, 9, 6)),
    ];
  },
};

import { at, free, lm, step, type Placement, type Step } from '../model.ts';

// Sous-ensembles réutilisés par plusieurs modèles.

/** Jantes + pneus sur les deux picots d'un porte-roues 4600 posé en (x, z), dessus à la hauteur y (plaques). */
export function wheels(x: number, y: number, z: number, rim: number, tyre = 0): Placement[] {
  const cx = (x + 1) * 20, cz = (z + 1) * 20, cy = -y * 8 + 5; // axe des picots : 5 unités sous le dessus
  return [
    free('4624', rim, lm('y', -90, cx - 30, cy, cz)), free('3641', tyre, lm('y', -90, cx - 30, cy, cz)),
    free('4624', rim, lm('y', 90, cx + 30, cy, cz)), free('3641', tyre, lm('y', 90, cx + 30, cy, cz)),
  ];
}

/** Fenêtre 1×2×2 avec sa vitre transparente (même position). rot comme `at`. */
export function windowAt(x: number, y: number, z: number, frame: number, rot = 0): Placement[] {
  const f = at('60592', frame, x, y, z, rot);
  return [f, free('60601', 47, [...f.m] as Placement['m'])];
}

/**
 * Pot carré 4×4 (x 0 à 4, z 0 à 4) : fond, deux rangs de briques, rebord lisse.
 * La terre est à la hauteur 8, avec 4 tenons au centre (x 1 à 3, z 1 à 3).
 */
export function pot4(pot: number, earth = 308, soil = 70): Step[] {
  return [
    step(at('3020', pot, 0, 0, 0), at('3020', pot, 0, 0, 2)),
    step(
      at('3010', pot, 0, 1, 0), at('3010', pot, 0, 1, 3),
      at('3004', pot, 0, 1, 1, 1), at('3004', pot, 3, 1, 1, 1),
      at('3003', soil, 1, 1, 1),
    ),
    step(
      at('3010', pot, 0, 4, 0, 1), at('3010', pot, 3, 4, 0, 1),
      at('3004', pot, 1, 4, 0), at('3004', pot, 1, 4, 3),
      at('3003', soil, 1, 4, 1),
    ),
    step(
      at('3710', pot, 0, 7, 0), at('3710', pot, 0, 7, 3),
      at('3023b', pot, 0, 7, 1, 1), at('3023b', pot, 3, 7, 1, 1),
      at('3022', earth, 1, 7, 1),
    ),
    step(
      at('2431', pot, 0, 8, 0), at('2431', pot, 0, 8, 3),
      at('3069b', pot, 0, 8, 1, 1), at('3069b', pot, 3, 8, 1, 1),
    ),
  ];
}

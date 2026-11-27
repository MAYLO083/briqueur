import { at, step, type ModelDef } from '../model.ts';

// Objets et personnages : fusée, robot, canard, cœur.
// Repère : x et z en tenons, y en plaques (1 brique = 3), avant = côté z 0.
// Pentes : rot 0 penche vers l'avant (-z), 1 vers la gauche (-x), 2 vers l'arrière, 3 vers la droite.

export const fusee: ModelDef = {
  id: 'fusee',
  name: 'Fusée',
  keywords: ['fusee', 'espace', 'spatial', 'navette', 'cosmos', 'astronaute', 'lune', 'decollage', 'rocket'],
  description: 'Une fusée à quatre ailerons sur son pas de tir balisé, prête au décollage.',
  slots: [
    { key: 'body', label: 'Corps', default: 15, options: [15, 71, 19] },
    { key: 'accent', label: 'Ailerons et pointe', default: 4, options: [4, 1, 14, 25, 0] },
  ],
  build: ({ body, accent }) => [
    step(at('3958', 72, 0, 0, 0)),
    step(at('6141', 46, 0, 1, 0), at('6141', 46, 5, 1, 0), at('6141', 46, 0, 1, 5), at('6141', 46, 5, 1, 5)),
    step(at('3941', body, 2, 1, 2)),
    step(at('3040b', accent, 2, 1, 0), at('3040b', accent, 3, 1, 4, 2), at('3040b', accent, 0, 1, 3, 1), at('3040b', accent, 4, 1, 2, 3)),
    step(at('3941', body, 2, 4, 2), at('3941', accent, 2, 7, 2)),
    step(at('3941', body, 2, 10, 2)),
    step(at('30367a', 15, 2, 13, 2), at('4589', accent, 2.5, 16, 2.5)),
  ],
};

export const robot: ModelDef = {
  id: 'robot',
  name: 'Robot',
  keywords: ['robot', 'androide', 'droide', 'machine', 'automate', 'cyborg', 'mecha'],
  description: 'Un robot costaud aux bras articulés vers le bas, avec yeux-phares et antenne.',
  slots: [
    { key: 'body', label: 'Corps', default: 1, options: [1, 4, 14, 15, 2, 25] },
    { key: 'head', label: 'Tête', default: 71, options: [71, 15, 14] },
  ],
  build: ({ body, head }) => [
    step(at('3021', 72, 2, 0, 0, 1), at('3021', 72, 4, 0, 0, 1)),
    step(at('3003', 71, 2, 1, 1), at('3003', 71, 4, 1, 1)),
    step(at('3003', 71, 2, 4, 1), at('3003', 71, 4, 4, 1)),
    step(at('3020', 72, 2, 7, 1)),
    step(at('3001', body, 2, 8, 1), at('3001', body, 2, 11, 1)),
    step(at('3034', 72, 0, 14, 1)),
    step(at('3003', body, 0, 11, 1), at('3003', body, 6, 11, 1), at('3062b', 71, 0, 8, 1), at('3062b', 71, 7, 8, 1)),
    step(at('3005', head, 2, 15, 1), at('4070', 0, 3, 15, 1), at('4070', 0, 4, 15, 1), at('3005', head, 5, 15, 1), at('3010', head, 2, 15, 2)),
    step(at('3020', 72, 2, 18, 1), at('3062b', 71, 3, 19, 2), at('4589', 4, 3, 22, 2)),
  ],
};

export const canard: ModelDef = {
  id: 'canard',
  name: 'Canard',
  keywords: ['canard', 'caneton', 'cane', 'oiseau', 'mare', 'bain', 'animal', 'duck'],
  description: 'Un canard au bec orange qui flotte sur l\'eau, ailes et queue relevées.',
  slots: [
    { key: 'duck', label: 'Plumage', default: 14, options: [14, 15] },
    { key: 'beak', label: 'Bec', default: 25, options: [25, 4, 191] },
    { key: 'water', label: 'Eau', default: 322, options: [322, 1, 321] },
  ],
  build: ({ duck, beak, water }) => [
    step(at('3958', water, 0, 0, 0)),
    step(at('3032', duck, 1, 1, 0, 1)),
    step(at('3039', duck, 1, 2, 0), at('3039', duck, 3, 2, 0), at('3001', duck, 1, 2, 2)),
    step(at('3039', duck, 1, 2, 4, 2), at('3039', duck, 3, 2, 4, 2)),
    step(at('3031', duck, 1, 5, 1)),
    step(at('3003', duck, 2, 6, 1), at('3040b', duck, 1, 6, 3, 1), at('3040b', duck, 3, 6, 3, 3), at('3040b', duck, 2, 6, 4, 2)),
    step(at('3003', duck, 2, 9, 1)),
    step(at('3021', beak, 2, 12, -1, 1)),
    step(at('30367a', duck, 2, 13, 0)),
  ],
};

export const coeur: ModelDef = {
  id: 'coeur',
  name: 'Cœur',
  keywords: ['coeur', 'amour', 'saint valentin', 'valentin', 'love', 'cadeau', 'maman', 'fete des meres'],
  description: 'Un grand cœur en briques, monté en quinconce pour être solide, à offrir ou à poser.',
  slots: [
    { key: 'heart', label: 'Cœur', default: 4, options: [4, 29, 5, 13, 26] },
    { key: 'base', label: 'Socle', default: 15, options: [15, 0, 19] },
  ],
  build: ({ heart, base }) => [
    step(at('3795', base, 1, 0, 0)),
    step(at('3004', heart, 3, 1, 0)),
    step(at('3004', heart, 2, 4, 0), at('3004', heart, 4, 4, 0)),
    step(at('3622', heart, 1, 7, 0), at('3622', heart, 4, 7, 0)),
    step(at('3622', heart, 0, 10, 0), at('3004', heart, 3, 10, 0), at('3622', heart, 5, 10, 0)),
    step(at('3010', heart, 0, 13, 0), at('3010', heart, 4, 13, 0)),
    step(at('3004', heart, 1, 16, 0), at('3004', heart, 5, 16, 0)),
    step(at('3070b', heart, 0, 16, 0), at('3069b', heart, 3, 16, 0), at('3070b', heart, 7, 16, 0), at('3069b', heart, 1, 19, 0), at('3069b', heart, 5, 19, 0)),
  ],
};

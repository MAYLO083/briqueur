import { at, step, type ModelDef } from '../model.ts';
import { pot4 } from './common.ts';

// Nature : sapin, arbre fruitier, champignon, cactus.
// Repère commun : x et z en tenons, y en plaques (1 brique = 3), avant = côté z 0.
// Pentes : rot 0 penche vers l'avant (-z), 1 vers la gauche (-x), 2 vers l'arrière, 3 vers la droite.

export const sapin: ModelDef = {
  id: 'sapin',
  name: 'Sapin de Noël',
  keywords: ['sapin', 'noel', 'arbre de noel', 'conifere', 'pin', 'hiver', 'cadeau', 'cadeaux', 'fete'],
  description: 'Un sapin à étages décoré de boules, une étoile au sommet et des cadeaux au pied.',
  slots: [
    { key: 'tree', label: 'Sapin', default: 2, options: [2, 288, 15, 27] },
    { key: 'balls', label: 'Boules', default: 4, options: [4, 14, 1, 15, 322, 29] },
    { key: 'snow', label: 'Sol', default: 15, options: [15, 2, 71] },
  ],
  build: ({ tree, balls, snow }) => [
    step(at('3958', snow, 0, 0, 0)),
    step(at('3003', 70, 2, 1, 2), at('3003', 70, 2, 4, 2), at('3004', 4, 0, 1, 4), at('3005', 1, 4, 1, 1), at('3005', 14, 5, 1, 4)),
    step(at('3958', tree, 0, 7, 0)),
    step(at('3039', tree, 1, 8, 0), at('3039', tree, 3, 8, 0), at('3039', tree, 1, 8, 4, 2), at('3039', tree, 3, 8, 4, 2)),
    step(at('3039', tree, 0, 8, 2, 1), at('3039', tree, 4, 8, 2, 3), at('3003', tree, 2, 8, 2)),
    step(at('6141', balls, 0, 8, 0), at('6141', balls, 5, 8, 0), at('6141', balls, 0, 8, 5), at('6141', balls, 5, 8, 5)),
    step(at('3031', tree, 1, 11, 1)),
    step(at('3039', tree, 1, 12, 1), at('3039', tree, 3, 12, 1), at('3039', tree, 1, 12, 3, 2), at('3039', tree, 3, 12, 3, 2)),
    step(at('6141', balls, 1, 15, 2), at('6141', balls, 1, 15, 3), at('6141', balls, 4, 15, 2), at('6141', balls, 4, 15, 3)),
    step(at('87580', tree, 2, 15, 2), at('4589', 14, 2.5, 16, 2.5)),
  ],
};

export const arbre: ModelDef = {
  id: 'arbre',
  name: 'Arbre fruitier',
  keywords: ['arbre', 'pommier', 'fruitier', 'pomme', 'pommes', 'fruit', 'foret', 'nature', 'feuillu'],
  description: 'Un pommier au feuillage arrondi, chargé de fruits, avec des fleurs à son pied.',
  slots: [
    { key: 'leaves', label: 'Feuillage', default: 2, options: [2, 288, 27, 25] },
    { key: 'fruit', label: 'Fruits', default: 4, options: [4, 25, 14, 29] },
    { key: 'ground', label: 'Pelouse', default: 10, options: [10, 2, 19] },
  ],
  build: ({ leaves, fruit, ground }) => [
    step(at('3958', ground, 0, 0, 0)),
    step(at('3941', 70, 2, 1, 2), at('3941', 70, 2, 4, 2), at('3941', 70, 2, 7, 2)),
    step(at('33291', 14, 0, 1, 0), at('33291', 15, 5, 1, 5), at('32607', 10, 5, 1, 0), at('24866', 29, 0, 1, 5)),
    step(at('3958', leaves, 0, 10, 0)),
    step(at('3001', leaves, 1, 11, 1), at('3001', leaves, 1, 11, 3)),
    step(at('2423', leaves, 0, 11, 4, 1), at('2423', leaves, 5, 11, 0, 3)),
    step(at('6141', fruit, 0, 11, 1), at('6141', fruit, 5, 11, 3), at('6141', fruit, 2, 11, 0), at('6141', fruit, 3, 11, 5)),
    step(at('3031', leaves, 1, 14, 1)),
    step(at('3039', leaves, 1, 15, 1), at('3039', leaves, 3, 15, 1), at('3039', leaves, 1, 15, 3, 2), at('3039', leaves, 3, 15, 3, 2)),
    step(at('3043', leaves, 1, 18, 2), at('3043', leaves, 3, 18, 2)),
  ],
};

export const champignon: ModelDef = {
  id: 'champignon',
  name: 'Champignon',
  keywords: ['champignon', 'champignons', 'amanite', 'foret', 'lutin', 'cepe'],
  description: 'Un gros champignon à pois, son petit frère et quelques fleurs des bois.',
  slots: [
    { key: 'cap', label: 'Chapeau', default: 4, options: [4, 25, 14, 1, 320] },
    { key: 'dots', label: 'Pois', default: 15, options: [15, 14] },
    { key: 'stem', label: 'Pied', default: 15, options: [15, 19] },
  ],
  build: ({ cap, dots, stem }) => [
    step(at('3958', 10, 0, 0, 0)),
    step(at('3941', stem, 2, 1, 2), at('3941', stem, 2, 4, 2), at('3941', stem, 2, 7, 2)),
    step(at('3062b', stem, 5, 1, 0), at('4032a', cap, 4.5, 4, -0.5)),
    step(at('32607', 10, 0, 1, 0), at('33291', 14, 0, 1, 5), at('24866', 15, 5, 1, 5)),
    step(at('3958', cap, 0, 10, 0)),
    step(at('3039', cap, 1, 11, 1), at('3039', cap, 3, 11, 1), at('3039', cap, 1, 11, 3, 2), at('3039', cap, 3, 11, 3, 2)),
    step(
      at('6141', dots, 0, 11, 1), at('6141', dots, 0, 11, 4), at('6141', dots, 5, 11, 1),
      at('6141', dots, 5, 11, 4), at('6141', dots, 2, 11, 0), at('6141', dots, 3, 11, 5),
    ),
    step(at('3020', cap, 1, 14, 2)),
    step(at('3043', cap, 1, 15, 2), at('3043', cap, 3, 15, 2)),
  ],
};

export const cactus: ModelDef = {
  id: 'cactus',
  name: 'Cactus en pot',
  keywords: ['cactus', 'plante', 'plante grasse', 'desert', 'pot', 'succulente'],
  description: 'Un cactus à deux bras, fleuri au bout de chaque bras, dans son pot carré.',
  slots: [
    { key: 'plant', label: 'Cactus', default: 2, options: [2, 288, 10] },
    { key: 'flowers', label: 'Fleurs', default: 29, options: [29, 4, 14, 15, 25] },
    { key: 'pot', label: 'Pot', default: 484, options: [484, 15, 1, 72, 4, 14, 0, 19] },
  ],
  build: ({ plant, flowers, pot }) => [
    ...pot4(pot),
    step(at('3003', plant, 1, 8, 1)),
    // bras gauche : une brique 1×4 dépasse du tronc, puis monte
    step(at('3010', plant, -1, 11, 1), at('3004', plant, 1, 11, 2)),
    step(at('3005', plant, -1, 14, 1), at('3003', plant, 1, 14, 1)),
    step(at('3005', plant, -1, 17, 1), at('33291', flowers, -1, 20, 1)),
    // bras droit, plus haut
    step(at('3010', plant, 1, 17, 2), at('3004', plant, 1, 17, 1)),
    step(at('3005', plant, 4, 20, 2), at('3003', plant, 1, 20, 1)),
    step(at('3005', plant, 4, 23, 2), at('3003', plant, 1, 23, 1), at('24866', flowers, 4, 26, 2)),
    step(at('15068', plant, 1, 26, 1)),
  ],
};

export const bonhomme: ModelDef = {
  id: 'bonhomme-de-neige',
  name: 'Bonhomme de neige',
  keywords: ['bonhomme de neige', 'bonhomme', 'neige', 'hiver', 'froid', 'flocon', 'snowman'],
  description: 'Un bonhomme de neige avec haut-de-forme, écharpe et bras en bois, à côté d\'un petit sapin.',
  slots: [
    { key: 'scarf', label: 'Écharpe', default: 4, options: [4, 1, 2, 14, 29, 25] },
    { key: 'hat', label: 'Chapeau', default: 0, options: [0, 4, 1, 72] },
    { key: 'ground', label: 'Sol', default: 322, options: [322, 15, 1, 71] },
  ],
  build: ({ scarf, hat, ground }) => [
    step(at('3036', ground, 0, 0, 0)),
    // grosse boule
    step(at('3031', 15, 2, 1, 1)),
    step(at('3001', 15, 2, 2, 1), at('3001', 15, 2, 2, 3)),
    step(at('3039', 15, 2, 5, 1), at('3039', 15, 4, 5, 1), at('3039', 15, 2, 5, 3, 2), at('3039', 15, 4, 5, 3, 2)),
    // boule du milieu, bras et écharpe
    step(at('3941', 15, 3, 8, 2), at('3941', 15, 3, 11, 2)),
    step(at('3666', 70, 1, 14, 3), at('3023b', scarf, 3, 14, 2)),
    // tête et chapeau
    step(at('30367a', 15, 3, 15, 2)),
    step(at('4032a', hat, 3, 18, 2), at('87580', hat, 3, 19, 2), at('3062b', hat, 3.5, 20, 2.5)),
    step(at('4589', 2, 7, 1, 4), at('4589', 2, 7, 4, 4), at('6141', 15, 0, 1, 0), at('6141', 15, 1, 1, 0), at('6141', 15, 0, 1, 1)),
  ],
};

export const tournesol: ModelDef = {
  id: 'tournesol',
  name: 'Tournesol',
  keywords: ['tournesol', 'soleil', 'grande fleur', 'ete', 'champ', 'graines'],
  description: 'Un grand tournesol à feuilles, son cœur de graines tourné vers le ciel, dans son pot.',
  slots: [
    { key: 'petals', label: 'Pétales', default: 14, options: [14, 25, 4, 15] },
    { key: 'pot', label: 'Pot', default: 484, options: [484, 15, 1, 72, 4, 0, 19] },
  ],
  build: ({ petals, pot }) => [
    ...pot4(pot),
    step(at('3941', 2, 1, 8, 1)),
    step(at('3666', 2, -1, 11, 1), at('2423', 2, -1, 12, 1, 1), at('2423', 2, 4, 12, 1, 3)),
    step(at('3941', 2, 1, 12, 1), at('3941', 2, 1, 15, 1), at('3941', 2, 1, 18, 1)),
    step(at('3958', petals, -1, 21, -1)),
    step(at('3031', 70, 0, 22, 0)),
    step(at('4032a', 308, 1, 23, 1)),
  ],
};

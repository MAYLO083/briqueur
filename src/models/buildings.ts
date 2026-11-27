import { at, step, type ModelDef } from '../model.ts';

// Constructions : phare, tour de château, banc de parc.
// Repère : x et z en tenons, y en plaques (1 brique = 3), avant = côté z 0.

export const phare: ModelDef = {
  id: 'phare',
  name: 'Phare',
  keywords: ['phare', 'lumiere', 'mer', 'ocean', 'cote', 'bretagne', 'rocher', 'ile', 'balise'],
  description: 'Un phare rayé sur son île rocheuse, avec galerie, lanterne jaune et toit pointu.',
  slots: [
    { key: 'stripe', label: 'Rayures', default: 4, options: [4, 1, 2, 0, 14] },
    { key: 'water', label: 'Mer', default: 1, options: [1, 322, 272] },
  ],
  build: ({ stripe, water }) => [
    step(at('3958', water, 0, 0, 0)),
    step(at('3031', 72, 1, 1, 1), at('3005', 72, 0, 1, 4), at('3005', 71, 5, 1, 1), at('3062b', 71, 5, 1, 5)),
    step(at('3941', stripe, 2, 2, 2), at('3941', 15, 2, 5, 2)),
    step(at('3941', stripe, 2, 8, 2), at('3941', 15, 2, 11, 2)),
    step(at('3941', stripe, 2, 14, 2)),
    step(at('3031', 15, 1, 17, 1)),
    step(at('6141', 0, 1, 18, 1), at('6141', 0, 4, 18, 1), at('6141', 0, 1, 18, 4), at('6141', 0, 4, 18, 4)),
    step(at('3941', 46, 2, 18, 2)),
    step(at('87580', stripe, 2, 21, 2), at('4589', stripe, 2.5, 22, 2.5)),
  ],
};

export const chateau: ModelDef = {
  id: 'tour-chateau',
  name: 'Tour de château',
  keywords: ['chateau', 'tour', 'donjon', 'fort', 'forteresse', 'chevalier', 'moyen age', 'princesse', 'castle'],
  description: 'Un donjon en pierre avec porte voûtée, chemin de ronde crénelé et étendard.',
  slots: [
    { key: 'walls', label: 'Pierres', default: 71, options: [71, 19, 72, 15] },
    { key: 'ground', label: 'Terrain', default: 2, options: [2, 10, 288, 19] },
  ],
  build: ({ walls, ground }) => [
    step(at('3958', ground, 0, 0, 0)),
    step(at('3005', walls, 1, 1, 1), at('3005', walls, 4, 1, 1), at('3004', walls, 1, 1, 2, 1), at('3004', walls, 4, 1, 2, 1), at('3010', walls, 1, 1, 4)),
    step(at('3005', walls, 1, 4, 1), at('3005', walls, 4, 4, 1), at('3622', walls, 1, 4, 2, 1), at('3622', walls, 4, 4, 2, 1), at('3004', walls, 2, 4, 4)),
    step(at('3659', walls, 1, 7, 1), at('3004', walls, 1, 7, 2, 1), at('3004', walls, 4, 7, 2, 1), at('3010', walls, 1, 7, 4)),
    step(at('3010', walls, 1, 10, 1), at('3010', walls, 1, 10, 4), at('3004', walls, 1, 10, 2, 1), at('3004', walls, 4, 10, 2, 1)),
    step(at('3958', 72, 0, 13, 0)),
    step(at('3005', walls, 0, 14, 0), at('3004', walls, 2, 14, 0), at('3005', walls, 5, 14, 0)),
    step(at('3005', walls, 0, 14, 5), at('3004', walls, 2, 14, 5), at('3005', walls, 5, 14, 5)),
    step(at('3004', walls, 0, 14, 2, 1), at('3004', walls, 5, 14, 2, 1)),
    step(at('3062b', 70, 2, 14, 2), at('3062b', 70, 2, 17, 2), at('4589', 4, 2, 20, 2)),
    step(at('3005', 72, 0, 1, 0), at('32607', 10, 5, 1, 0), at('3062b', 71, 0, 1, 5), at('33291', 14, 5, 1, 5)),
  ],
};

export const banc: ModelDef = {
  id: 'banc-parc',
  name: 'Banc de parc',
  keywords: ['banc', 'parc', 'jardin public', 'square', 'lampadaire', 'reverbere', 'ville', 'rue'],
  description: 'Un banc en bois à accoudoirs, un lampadaire allumé et un massif fleuri.',
  slots: [
    { key: 'wood', label: 'Bois du banc', default: 70, options: [70, 4, 1, 2] },
    { key: 'ground', label: 'Pelouse', default: 2, options: [2, 10, 19] },
  ],
  build: ({ wood, ground }) => [
    step(at('3036', ground, 0, 0, 0)),
    step(at('2431', 19, 0, 1, 0), at('2431', 19, 4, 1, 0)),
    step(at('3004', 0, 1, 1, 2, 1), at('3004', 0, 6, 1, 2, 1)),
    step(at('3795', wood, 1, 4, 2)),
    step(at('3009', wood, 1, 5, 3), at('3005', 0, 1, 5, 2), at('3005', 0, 6, 5, 2)),
    step(at('2431', wood, 2, 5, 2), at('3070b', 0, 1, 8, 2), at('3070b', 0, 6, 8, 2)),
    step(at('2431', wood, 1, 8, 3), at('3069b', wood, 5, 8, 3)),
    step(at('3062b', 0, 7, 1, 5), at('3062b', 0, 7, 4, 5), at('3062b', 0, 7, 7, 5), at('3062b', 0, 7, 10, 5)),
    step(at('3062b', 46, 7, 13, 5), at('4032a', 0, 6.5, 16, 4.5)),
    step(at('32607', 10, 0, 1, 5, 2), at('33291', 4, 1, 1, 5), at('33291', 14, 0, 1, 4), at('24866', 15, 2, 1, 5)),
  ],
};

export const niche: ModelDef = {
  id: 'niche',
  name: 'Niche de chien',
  keywords: ['niche', 'chien', 'chiot', 'toutou', 'os', 'gamelle', 'jardin'],
  description: 'Une niche à porte voûtée et toit pointu, avec sa gamelle, un os et des fleurs.',
  slots: [
    { key: 'walls', label: 'Murs', default: 4, options: [4, 70, 1, 15, 14] },
    { key: 'roof', label: 'Toit', default: 72, options: [72, 0, 320, 70, 1] },
    { key: 'ground', label: 'Pelouse', default: 10, options: [10, 2, 19] },
  ],
  build: ({ walls, roof, ground }) => [
    step(at('3958', ground, 0, 0, 0)),
    step(at('3005', walls, 1, 1, 2), at('3005', walls, 4, 1, 2), at('3004', walls, 1, 1, 3, 1), at('3004', walls, 4, 1, 3, 1), at('3010', walls, 1, 1, 5)),
    step(at('3659', walls, 1, 4, 2), at('3004', walls, 1, 4, 3, 1), at('3004', walls, 4, 4, 3, 1), at('3010', walls, 1, 4, 5)),
    step(at('3039', roof, 1, 7, 2), at('3039', roof, 3, 7, 2), at('3039', roof, 1, 7, 4, 2), at('3039', roof, 3, 7, 4, 2)),
    step(at('3043', roof, 1, 10, 3), at('3043', roof, 3, 10, 3)),
    step(at('4032a', 1, 4, 1, 0), at('3069b', 15, 1, 1, 0)),
    step(at('32607', 10, 0, 1, 4, 1), at('33291', 14, 0, 1, 5), at('24866', 15, 5, 1, 5)),
  ],
};

export const tente: ModelDef = {
  id: 'tente',
  name: 'Tente de camping',
  keywords: ['tente', 'camping', 'camper', 'feu de camp', 'vacances', 'bivouac', 'scout', 'randonnee'],
  description: 'Une tente canadienne avec son sac de couchage, un feu de camp et deux bûches pour s\'asseoir.',
  slots: [
    { key: 'tent', label: 'Toile', default: 25, options: [25, 4, 1, 2, 14] },
    { key: 'bag', label: 'Sac de couchage', default: 1, options: [1, 4, 14, 2] },
    { key: 'ground', label: 'Sol', default: 2, options: [2, 10, 19] },
  ],
  build: ({ tent, bag, ground }) => [
    step(at('3036', ground, 0, 0, 0)),
    step(at('3020', bag, 2, 1, 1, 1)),
    step(at('3037', tent, 0, 1, 1, 1), at('3037', tent, 4, 1, 1, 3)),
    step(at('3037', tent, 1, 4, 1, 1), at('3037', tent, 3, 4, 1, 3)),
    step(at('3043', tent, 2, 7, 1, 1), at('3043', tent, 2, 7, 3, 1)),
    step(at('87580', 72, 6, 1, 1), at('4589', 36, 6.5, 2, 1.5)),
    step(at('3062b', 70, 6, 1, 4), at('3062b', 70, 7, 1, 4), at('32607', 10, 7, 1, 0), at('33291', 14, 0, 1, 5)),
  ],
};

export const puits: ModelDef = {
  id: 'puits',
  name: 'Puits',
  keywords: ['puits', 'puit', 'eau', 'seau', 'village', 'souhait', 'fontaine'],
  description: 'Un vieux puits en pierre avec son eau, son seau et un petit toit sur deux poteaux.',
  slots: [
    { key: 'stone', label: 'Pierres', default: 71, options: [71, 72, 19, 15] },
    { key: 'roof', label: 'Toit', default: 320, options: [320, 70, 4, 72] },
    { key: 'ground', label: 'Pelouse', default: 2, options: [2, 10, 19] },
  ],
  build: ({ stone, roof, ground }) => [
    step(at('3958', ground, 0, 0, 0)),
    step(at('3010', stone, 1, 1, 1), at('3010', stone, 1, 1, 4), at('3004', stone, 1, 1, 2, 1), at('3004', stone, 4, 1, 2, 1), at('3022', 1, 2, 1, 2)),
    step(at('3010', stone, 1, 4, 1, 1), at('3010', stone, 4, 4, 1, 1), at('3004', stone, 2, 4, 1), at('3004', stone, 2, 4, 4)),
    step(at('3062b', 70, 1, 7, 2), at('3062b', 70, 1, 7, 3), at('3062b', 70, 4, 7, 2), at('3062b', 70, 4, 7, 3), at('3062b', 72, 2, 7, 1)),
    step(at('3062b', 70, 1, 10, 2), at('3062b', 70, 1, 10, 3), at('3062b', 70, 4, 10, 2), at('3062b', 70, 4, 10, 3)),
    step(at('3710', 70, 1, 13, 2), at('3710', 70, 1, 13, 3)),
    step(at('3039', roof, 1, 14, 1), at('3039', roof, 3, 14, 1), at('3039', roof, 1, 14, 3, 2), at('3039', roof, 3, 14, 3, 2)),
    step(at('3043', roof, 1, 17, 2), at('3043', roof, 3, 17, 2)),
    step(at('33291', 4, 0, 1, 0), at('32607', 10, 5, 1, 5), at('24866', 14, 0, 1, 5)),
  ],
};

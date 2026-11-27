import { at, step, type ModelDef } from '../model.ts';
import { wheels, windowAt } from './common.ts';

// Véhicules : bateau, avion, camion, locomotive, hélicoptère.
// Repère : x et z en tenons, y en plaques (1 brique = 3), avant du véhicule = côté z 0.

export const bateau: ModelDef = {
  id: 'bateau',
  name: 'Bateau à moteur',
  keywords: ['bateau', 'navire', 'barque', 'vedette', 'yacht', 'hors-bord', 'mer', 'port', 'peche'],
  description: 'Une vedette avec cabine vitrée, poste de pilotage et coque à la proue relevée.',
  slots: [
    { key: 'hull', label: 'Coque', default: 15, options: [15, 4, 1, 0, 14] },
    { key: 'trim', label: 'Toit et bordures', default: 1, options: [1, 4, 0, 14, 15] },
  ],
  build: ({ hull, trim }) => [
    step(at('3035', hull, 0, 0, 0, 1)),
    step(at('3039', hull, 0, 1, 0), at('3039', hull, 2, 1, 0)),
    step(at('3009', hull, 0, 1, 2, 1), at('3009', hull, 3, 1, 2, 1), at('3004', hull, 1, 1, 7)),
    step(...windowAt(1, 1, 3, 15), at('3829c01', 0, 1, 1, 4, 2)),
    step(at('3004', 15, 1, 1, 6), at('3004', 15, 1, 4, 6)),
    step(at('2431', trim, 0, 4, 1), at('2431', trim, 0, 4, 2, 1), at('2431', trim, 3, 4, 2, 1)),
    step(at('3069b', trim, 0, 4, 6, 1), at('3069b', trim, 3, 4, 6, 1), at('3069b', trim, 1, 4, 7)),
    step(at('3020', trim, 1, 7, 3, 1), at('6141', 46, 1, 8, 3)),
  ],
};

export const avion: ModelDef = {
  id: 'avion',
  name: 'Avion de ligne',
  keywords: ['avion', 'aeroplane', 'appareil', 'aviation', 'jet', 'vol', 'voler', 'aeroport', 'ciel'],
  description: 'Un avion de ligne miniature : grande aile, deux moteurs, cockpit vitré et dérive.',
  slots: [
    { key: 'body', label: 'Fuselage', default: 15, options: [15, 1, 4, 14, 71] },
    { key: 'wing', label: 'Ailes', default: 1, options: [1, 4, 15, 14, 71] },
  ],
  build: ({ body, wing }) => [
    step(at('3034', body, 3, 0, 2, 1)),
    step(at('3039', body, 3, 1, 2), at('3001', body, 3, 1, 4, 1), at('3003', body, 3, 1, 8)),
    step(at('3035', wing, 0, 4, 4)),
    step(at('3941', 71, 0, 1, 5), at('3941', 71, 6, 1, 5)),
    step(at('3039', 47, 3, 4, 2)),
    step(at('3020', wing, 2, 4, 8), at('3004', body, 3, 5, 8, 1)),
    step(at('3040b', wing, 3, 8, 8), at('6141', 4, 0, 5, 4), at('6141', 2, 7, 5, 4)),
  ],
};

export const camion: ModelDef = {
  id: 'camion',
  name: 'Camion de livraison',
  keywords: ['camion', 'poids lourd', 'livraison', 'benne', 'camionnette', 'transport', 'vehicule', 'truck'],
  description: 'Un camion avec cabine vitrée, phares, volant et une benne remplie de caisses.',
  slots: [
    { key: 'cab', label: 'Cabine', default: 4, options: [4, 1, 14, 2, 15] },
    { key: 'cargo', label: 'Benne', default: 71, options: [71, 15, 14, 4, 1] },
  ],
  build: ({ cab, cargo }) => [
    // Châssis
    step(at('4600', 0, 1, 2, 1), at('4600', 0, 1, 2, 8)),
    step(at('3034', 72, 1, 3, 0, 1), at('3020', 72, 1, 3, 8, 1)),
    step(at('3020', 72, 1, 4, 0, 1), at('3034', 72, 1, 4, 4, 1)),
    step(at('3035', 72, 0, 5, 0, 1), at('3031', 72, 0, 5, 8)),
    step(...wheels(1, 3, 1, 71)),
    step(...wheels(1, 3, 8, 71)),
    // Cabine
    step(at('4070', cab, 0, 6, 0), at('3004', 0, 1, 6, 0), at('4070', cab, 3, 6, 0)),
    step(at('3010', cab, 0, 6, 1), at('3005', cab, 0, 6, 2), at('3005', cab, 3, 6, 2), at('3829c01', 0, 1, 6, 2, 2)),
    step(at('2431', cab, 0, 9, 0), ...windowAt(1, 9, 1, 15), at('3005', cab, 0, 9, 1), at('3005', cab, 3, 9, 1)),
    step(at('3010', cab, 0, 6, 3), at('3010', cab, 0, 9, 3), at('3005', cab, 0, 12, 1), at('3005', cab, 3, 12, 1)),
    step(at('3010', cab, 0, 12, 3), at('3031', cab, 0, 15, 0)),
    // Benne
    step(at('3009', cargo, 0, 6, 4, 1), at('3009', cargo, 3, 6, 4, 1), at('3004', cargo, 1, 6, 4)),
    step(at('3005', cargo, 0, 6, 10), at('3005', cargo, 3, 6, 10), at('3010', cargo, 0, 6, 11)),
    step(at('3003', 70, 1, 6, 6), at('3003', 19, 1, 6, 8)),
    step(at('3009', cargo, 0, 9, 5, 1), at('3009', cargo, 3, 9, 5, 1), at('3005', cargo, 0, 9, 4), at('3005', cargo, 3, 9, 4)),
    step(at('3004', cargo, 1, 9, 4), at('3010', cargo, 0, 9, 11)),
    step(
      at('2431', cargo, 0, 12, 4, 1), at('2431', cargo, 0, 12, 8, 1), at('2431', cargo, 3, 12, 4, 1), at('2431', cargo, 3, 12, 8, 1),
      at('3069b', cargo, 1, 12, 4), at('3069b', cargo, 1, 12, 11),
    ),
  ],
};

export const train: ModelDef = {
  id: 'locomotive',
  name: 'Locomotive à vapeur',
  keywords: ['train', 'locomotive', 'loco', 'vapeur', 'chemin de fer', 'rail', 'wagon', 'gare'],
  description: 'Une locomotive à vapeur avec cheminée, dôme doré, cabine vitrée et roues rouges.',
  slots: [
    { key: 'loco', label: 'Locomotive', default: 2, options: [2, 4, 1, 0] },
    { key: 'rims', label: 'Roues', default: 4, options: [4, 71, 14] },
  ],
  build: ({ loco, rims }) => [
    step(at('4600', 0, 1, 2, 1), at('4600', 0, 1, 2, 6)),
    step(at('3034', 0, 1, 3, 0, 1), at('3022', 0, 1, 3, 8)),
    step(at('3020', 0, 1, 4, 0, 1), at('3795', 0, 1, 4, 4, 1)),
    step(at('3035', 0, 0, 5, 0, 1), at('3020', 0, 0, 5, 8)),
    step(...wheels(1, 3, 1, rims), ...wheels(1, 3, 6, rims)),
    // Chaudière
    step(at('3001', loco, 0, 6, 0), at('3001', loco, 0, 6, 2), at('3001', loco, 0, 6, 4)),
    step(at('3010', loco, 0, 9, 0), at('3001', loco, 0, 9, 1), at('3001', loco, 0, 9, 3), at('3010', loco, 0, 9, 5)),
    step(at('3941', 0, 1, 12, 1), at('3941', 0, 1, 15, 1), at('30367a', 14, 1, 12, 3)),
    step(
      at('2431', loco, 0, 12, 0, 1), at('3069b', loco, 0, 12, 4, 1), at('2431', loco, 3, 12, 0, 1), at('3069b', loco, 3, 12, 4, 1),
      at('3069b', loco, 1, 12, 0), at('3069b', loco, 1, 12, 5),
    ),
    // Cabine
    step(at('3622', loco, 0, 6, 6, 1), at('3622', loco, 3, 6, 6, 1), at('3010', loco, 0, 6, 9)),
    step(...windowAt(0, 9, 6, loco, 1), ...windowAt(3, 9, 6, loco, 3)),
    step(at('3005', loco, 0, 9, 8), at('3005', loco, 3, 9, 8), at('3010', loco, 0, 9, 9)),
    step(at('3005', loco, 0, 12, 8), at('3005', loco, 3, 12, 8), at('3010', loco, 0, 12, 9)),
    step(at('3031', 0, 0, 15, 6)),
  ],
};

export const helico: ModelDef = {
  id: 'helicoptere',
  name: 'Hélicoptère',
  keywords: ['helicoptere', 'helico', 'helice', 'secours', 'sauvetage', 'vol', 'ciel'],
  description: 'Un hélicoptère sur patins, avec cockpit vitré, queue et grand rotor croisé.',
  slots: [
    { key: 'body', label: 'Carlingue', default: 4, options: [4, 1, 14, 15, 2] },
  ],
  build: ({ body }) => [
    step(at('3666', 0, 0, 0, 1, 1), at('3666', 0, 3, 0, 1, 1)),
    step(at('3062b', 0, 0, 1, 2), at('3062b', 0, 3, 1, 2), at('3062b', 0, 0, 1, 5), at('3062b', 0, 3, 1, 5)),
    step(at('3032', body, 0, 4, 1, 1)),
    step(at('3039', 47, 0, 5, 1), at('3039', 47, 2, 5, 1)),
    step(at('3001', body, 0, 5, 3), at('3001', body, 0, 5, 5)),
    step(at('3031', body, 0, 8, 3)),
    step(at('3034', body, 1, 9, 3, 1), at('3040b', body, 1, 10, 9)),
    step(at('3062b', 0, 1, 10, 4), at('3062b', 72, 1, 13, 4)),
    step(at('3460', 0, -2, 16, 4), at('3460', 0, 1, 17, 0, 1)),
  ],
};

export const bus: ModelDef = {
  id: 'autobus',
  name: 'Autobus',
  keywords: ['bus', 'autobus', 'autocar', 'car scolaire', 'ecole', 'transport', 'ville', 'arret'],
  description: 'Un autobus aux grandes vitres tout autour, avec phares, volant, sièges et toit clair.',
  slots: [
    { key: 'body', label: 'Carrosserie', default: 14, options: [14, 4, 1, 2, 15] },
    { key: 'roof', label: 'Toit', default: 15, options: [15, 71, 0, 14] },
  ],
  build: ({ body, roof }) => [
    // Châssis (10 tenons de long)
    step(at('4600', 0, 1, 2, 1), at('4600', 0, 1, 2, 6)),
    step(at('3034', 0, 1, 3, 0, 1), at('3022', 0, 1, 3, 8)),
    step(at('3020', 0, 1, 4, 0, 1), at('3795', 0, 1, 4, 4, 1)),
    step(at('3035', 72, 0, 5, 0, 1), at('3020', 72, 0, 5, 8)),
    step(...wheels(1, 3, 1, 71), ...wheels(1, 3, 6, 71)),
    // Bas de caisse, volant et sièges
    step(at('4070', body, 0, 6, 0), at('3004', 0, 1, 6, 0), at('4070', body, 3, 6, 0), at('3010', body, 0, 6, 9)),
    step(at('3009', body, 0, 6, 1, 1), at('3009', body, 3, 6, 1, 1), at('3004', body, 0, 6, 7, 1), at('3004', body, 3, 6, 7, 1)),
    step(at('3829c01', 0, 1, 6, 1, 2), at('3004', 72, 1, 6, 4), at('3004', 72, 1, 6, 6), at('3004', 72, 1, 6, 8)),
    // Vitres
    step(...windowAt(1, 9, 0, body), at('3005', body, 0, 9, 0), at('3005', body, 3, 9, 0), at('3005', body, 0, 12, 0), at('3005', body, 3, 12, 0)),
    step(...windowAt(0, 9, 1, body, 1), ...windowAt(0, 9, 3, body, 1), ...windowAt(0, 9, 5, body, 1), ...windowAt(0, 9, 7, body, 1)),
    step(...windowAt(3, 9, 1, body, 3), ...windowAt(3, 9, 3, body, 3), ...windowAt(3, 9, 5, body, 3), ...windowAt(3, 9, 7, body, 3)),
    step(at('3010', body, 0, 9, 9), at('3010', body, 0, 12, 9)),
    // Toit
    step(at('3035', roof, 0, 15, 0, 1), at('3020', roof, 0, 15, 8)),
  ],
};

export const tracteur: ModelDef = {
  id: 'tracteur',
  name: 'Tracteur',
  keywords: ['tracteur', 'ferme', 'agricole', 'agriculteur', 'champ', 'campagne', 'fermier', 'paysan'],
  description: 'Un tracteur de ferme : capot à phares, pot d\'échappement, cabine à arceaux et gyrophare.',
  slots: [
    { key: 'body', label: 'Carrosserie', default: 2, options: [2, 4, 14, 1] },
    { key: 'rims', label: 'Jantes', default: 14, options: [14, 4, 15, 71] },
    { key: 'roof', label: 'Toit', default: 15, options: [15, 0, 14, 4] },
  ],
  build: ({ body, rims, roof }) => [
    step(at('4600', 0, 1, 2, 1), at('4600', 0, 1, 2, 5)),
    step(at('3034', 72, 1, 3, 0, 1)),
    step(at('3034', 72, 1, 4, 0, 1), at('3035', body, 0, 5, 0, 1)),
    step(...wheels(1, 3, 1, rims), ...wheels(1, 3, 5, rims)),
    // Capot
    step(at('4070', body, 0, 6, 0), at('3004', 0, 1, 6, 0), at('4070', body, 3, 6, 0), at('3002', body, 0, 6, 1, 1), at('3002', body, 2, 6, 1, 1)),
    step(at('3031', body, 0, 9, 0)),
    step(at('3068b', body, 0, 10, 0), at('3068b', body, 0, 10, 2), at('3068b', body, 2, 10, 2), at('3069b', body, 2, 10, 0), at('3070b', body, 2, 10, 1)),
    step(at('3062b', 0, 3, 10, 1), at('3062b', 0, 3, 13, 1)),
    // Poste de conduite
    step(at('3010', body, 0, 6, 4, 1), at('3010', body, 3, 6, 4, 1), at('3829c01', 0, 1, 6, 4, 2)),
    step(at('3004', 0, 1, 6, 6), at('3004', 0, 1, 6, 7), at('3004', 0, 1, 9, 7)),
    // Arceaux et toit
    step(at('3062b', 0, 0, 9, 4), at('3062b', 0, 3, 9, 4), at('3062b', 0, 0, 9, 7), at('3062b', 0, 3, 9, 7)),
    step(at('3062b', 0, 0, 12, 4), at('3062b', 0, 3, 12, 4), at('3062b', 0, 0, 12, 7), at('3062b', 0, 3, 12, 7)),
    step(at('3031', roof, 0, 15, 4), at('87580', roof, 1, 16, 5), at('3062b', 46, 1.5, 17, 5.5)),
  ],
};

export const sousmarin: ModelDef = {
  id: 'sous-marin',
  name: 'Sous-marin',
  keywords: ['sous-marin', 'sous marin', 'submersible', 'mer', 'ocean', 'plongee', 'periscope'],
  description: 'Un petit sous-marin à la proue et la poupe arrondies, avec son kiosque et son périscope.',
  slots: [
    { key: 'sub', label: 'Coque', default: 14, options: [14, 4, 72, 15, 25] },
    { key: 'water', label: 'Mer', default: 1, options: [1, 322, 272] },
  ],
  build: ({ sub, water }) => [
    step(at('3036', water, 0, 0, 0, 1)),
    step(at('3032', sub, 1, 1, 1, 1)),
    step(at('3039', sub, 1, 2, 0), at('3039', sub, 3, 2, 0), at('3039', sub, 1, 2, 6, 2), at('3039', sub, 3, 2, 6, 2)),
    step(at('3001', sub, 1, 2, 2), at('3001', sub, 1, 2, 4)),
    step(at('3003', sub, 2, 5, 3)),
    step(
      at('3068b', sub, 1, 5, 1), at('3068b', sub, 3, 5, 1), at('3068b', sub, 1, 5, 5), at('3068b', sub, 3, 5, 5),
      at('3069b', sub, 1, 5, 3, 1), at('3069b', sub, 4, 5, 3, 1),
    ),
    step(at('3022', sub, 2, 8, 3), at('3062b', 71, 2, 9, 3), at('3062b', 71, 2, 12, 3)),
  ],
};

export const course: ModelDef = {
  id: 'voiture-de-course',
  name: 'Voiture de course',
  keywords: ['course', 'voiture de course', 'formule 1', 'f1', 'bolide', 'rallye', 'circuit', 'pilote', 'rapide'],
  description: 'Un bolide au nez plongeant, cockpit ouvert avec volant et grand aileron arrière.',
  slots: [
    { key: 'body', label: 'Carrosserie', default: 4, options: [4, 1, 14, 15, 25, 2] },
    { key: 'rims', label: 'Jantes', default: 71, options: [71, 15, 14, 4] },
  ],
  build: ({ body, rims }) => [
    step(at('4600', 0, 1, 2, 1), at('4600', 0, 1, 2, 5)),
    step(at('3034', 72, 1, 3, 0, 1)),
    step(at('3034', 72, 1, 4, 0, 1), at('3035', body, 0, 5, 0, 1)),
    step(...wheels(1, 3, 1, rims), ...wheels(1, 3, 5, rims)),
    step(at('3040b', body, 0, 6, 0), at('3039', body, 1, 6, 0), at('3040b', body, 3, 6, 0)),
    step(at('3004', body, 0, 6, 2, 1), at('3004', body, 3, 6, 2, 1), at('3004', body, 0, 6, 4, 1), at('3004', body, 3, 6, 4, 1)),
    step(at('3829c01', 0, 1, 6, 2, 2), at('3004', 0, 1, 6, 4), at('3004', 0, 1, 6, 5), at('3004', 0, 1, 9, 5)),
    step(at('3001', body, 0, 6, 6)),
    step(
      at('3069b', body, 0, 9, 2, 1), at('3069b', body, 3, 9, 2, 1), at('3069b', body, 0, 9, 4, 1), at('3069b', body, 3, 9, 4, 1),
      at('2431', body, 0, 9, 6), at('3069b', 72, 1, 9, 7),
    ),
    step(at('3005', 0, 0, 9, 7), at('3005', 0, 3, 9, 7)),
    step(at('3710', body, 0, 12, 7), at('2431', body, 0, 13, 7)),
  ],
};

export const montgolfiere: ModelDef = {
  id: 'montgolfiere',
  name: 'Montgolfière',
  keywords: ['montgolfiere', 'ballon', 'nacelle', 'vol', 'ciel', 'voyage', 'air'],
  description: 'Une montgolfière rayée prête à décoller : nacelle en osier, brûleur allumé et grand ballon.',
  slots: [
    { key: 'c1', label: 'Ballon', default: 4, options: [4, 1, 14, 2, 15, 25] },
    { key: 'c2', label: 'Rayures', default: 14, options: [14, 15, 4, 1, 25] },
    { key: 'ground', label: 'Pelouse', default: 10, options: [10, 2, 19] },
  ],
  build: ({ c1, c2, ground }) => [
    step(at('3958', ground, 0, 0, 0)),
    // Nacelle et brûleur
    step(at('3031', 70, 1, 1, 1)),
    step(at('3010', 70, 1, 2, 1), at('3010', 70, 1, 2, 4), at('3004', 70, 1, 2, 2, 1), at('3004', 70, 4, 2, 2, 1), at('3941', 72, 2, 2, 2)),
    step(at('87580', 72, 2, 5, 2), at('4589', 46, 2.5, 6, 2.5)),
    step(at('3062b', 0, 1, 5, 1), at('3062b', 0, 4, 5, 1), at('3062b', 0, 1, 5, 4), at('3062b', 0, 4, 5, 4)),
    step(at('3062b', 0, 1, 8, 1), at('3062b', 0, 4, 8, 1), at('3062b', 0, 1, 8, 4), at('3062b', 0, 4, 8, 4)),
    // Ballon
    step(at('3031', c1, 1, 11, 1)),
    step(
      at('3665a', c1, 1, 12, 0), at('3665a', c1, 2, 12, 0), at('3665a', c1, 3, 12, 0), at('3665a', c1, 4, 12, 0),
      at('3665a', c1, 1, 12, 4, 2), at('3665a', c1, 2, 12, 4, 2), at('3665a', c1, 3, 12, 4, 2), at('3665a', c1, 4, 12, 4, 2),
    ),
    step(at('3665a', c1, 0, 12, 2, 1), at('3665a', c1, 0, 12, 3, 1), at('3665a', c1, 4, 12, 2, 3), at('3665a', c1, 4, 12, 3, 3), at('3003', c1, 2, 12, 2)),
    step(at('3010', c2, 1, 15, 0), at('3010', c2, 1, 15, 1), at('3009', c2, 0, 15, 2), at('3009', c2, 0, 15, 3), at('3010', c2, 1, 15, 4), at('3010', c2, 1, 15, 5)),
    step(at('3010', c1, 0, 18, 1, 1), at('3010', c1, 1, 18, 1, 1), at('3009', c1, 2, 18, 0, 1), at('3009', c1, 3, 18, 0, 1), at('3010', c1, 4, 18, 1, 1), at('3010', c1, 5, 18, 1, 1)),
    step(at('3039', c2, 1, 21, 1), at('3039', c2, 3, 21, 1), at('3039', c2, 1, 21, 3, 2), at('3039', c2, 3, 21, 3, 2)),
    step(at('3043', c1, 1, 24, 2), at('3043', c1, 3, 24, 2)),
  ],
};

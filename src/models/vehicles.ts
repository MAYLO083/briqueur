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

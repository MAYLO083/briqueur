import type { ModelDef } from '../model.ts';
import { banc, chateau, phare } from './buildings.ts';
import { car } from './car.ts';
import { flower } from './flower.ts';
import { house } from './house.ts';
import { arbre, cactus, champignon, sapin } from './nature.ts';
import { canard, coeur, fusee, robot } from './objects.ts';
import { avion, bateau, camion, helico, train } from './vehicles.ts';

/** Catalogue, regroupé par thème (l'ordre est celui de l'accueil). */
export const THEMES: Array<{ name: string; models: ModelDef[] }> = [
  { name: 'Véhicules', models: [car, camion, train, bateau, avion, helico, fusee] },
  { name: 'Maisons et bâtiments', models: [house, chateau, phare, banc] },
  { name: 'Nature', models: [flower, arbre, sapin, champignon, cactus] },
  { name: 'Objets et animaux', models: [robot, canard, coeur] },
];

export const MODELS: ModelDef[] = THEMES.flatMap((t) => t.models);

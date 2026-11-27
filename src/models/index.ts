import type { ModelDef } from '../model.ts';
import { cochon, pingouin, tortue } from './animals.ts';
import { casque, citrouille, coeurGeant, pomme } from './big.ts';
import { banc, chateau, niche, phare, puits, tente } from './buildings.ts';
import { car } from './car.ts';
import { flower } from './flower.ts';
import { gateau, glace } from './food.ts';
import { house } from './house.ts';
import { arbre, bonhomme, cactus, champignon, sapin, tournesol } from './nature.ts';
import { canard, coeur, fusee, robot } from './objects.ts';
import { avion, bateau, bus, camion, course, helico, montgolfiere, sousmarin, tracteur, train } from './vehicles.ts';

/** Catalogue, regroupé par thème (l'ordre est celui de l'accueil). */
export const THEMES: Array<{ name: string; models: ModelDef[] }> = [
  { name: 'Grands modèles à exposer', models: [casque, coeurGeant, citrouille, pomme] },
  { name: 'Véhicules', models: [car, course, camion, bus, tracteur, train, bateau, sousmarin, avion, helico, montgolfiere, fusee] },
  { name: 'Maisons et bâtiments', models: [house, chateau, phare, puits, niche, tente, banc] },
  { name: 'Nature', models: [flower, tournesol, arbre, sapin, bonhomme, champignon, cactus] },
  { name: 'Animaux', models: [canard, tortue, pingouin, cochon] },
  { name: 'Objets et gourmandises', models: [robot, coeur, gateau, glace] },
];

export const MODELS: ModelDef[] = THEMES.flatMap((t) => t.models);

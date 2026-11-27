import { at, step, type ModelDef, type Step } from '../model.ts';
import { brickLayers, voxelSteps, type VoxelLayer } from './voxel.ts';

// Grands modèles et modèles moyens, générés à partir d'une forme (voir voxel.ts).
// Repère : x et z en tenons, y en plaques ; l'avant est du côté des z petits.

/** Mémorise le résultat d'une génération pour chaque combinaison de couleurs. */
function cached(build: (c: Record<string, number>) => Step[]): (c: Record<string, number>) => Step[] {
  const memo = new Map<string, Step[]>();
  return (c) => {
    const k = JSON.stringify(c);
    let s = memo.get(k);
    if (!s) { s = build(c); memo.set(k, s); }
    return s;
  };
}

const sq = (v: number) => v * v;

// ---------------------------------------------------------------------------
// Casque de moto intégral grandeur nature sur son support.

export const casque: ModelDef = {
  id: 'casque-moto',
  name: 'Casque de moto géant',
  keywords: ['casque', 'casque de moto', 'moto', 'motard', 'integral', 'pilote', 'course', 'motocross', 'helmet', 'grand modele', 'geant'],
  description: 'Un casque intégral presque grandeur nature, avec visière fumée, mentonnière, bande décorative et son support pour le poser droit. Un grand modèle à exposer.',
  slots: [
    { key: 'shell', label: 'Coque', default: 4, options: [4, 15, 0, 1, 14, 25, 2, 71, 272] },
    { key: 'stripe', label: 'Bande', default: 15, options: [15, 0, 14, 4, 1] },
    { key: 'visor', label: 'Visière', default: 40, options: [40, 47] },
    { key: 'stand', label: 'Support', default: 0, options: [0, 72, 15, 71] },
  ],
  generated: true,
  build: cached(({ shell, stripe, visor, stand }) => {
    const cx = 18, cz = 19;              // centre du modèle (en tenons)
    const A = 15.5, C = 17.5, T = 2;     // demi-largeur, demi-profondeur, épaisseur de la coque (tenons)
    const HC = 12, B = 18;               // hauteur de l'équateur et rayon du dôme (tenons)
    const Y0 = 27;                       // bas du casque, en plaques (le support est dessous)
    const TRIM = 0;
    // facteur de rayon selon la hauteur v (en tenons au-dessus du bas du casque ; 1 plaque = 0,4 tenon)
    const outerK = (v: number) => (v >= HC ? Math.sqrt(Math.max(0, 1 - sq((v - HC) / B))) : 1 - 0.18 * sq((HC - v) / HC));
    const innerK = (v: number) => (v >= HC ? Math.sqrt(Math.max(0, 1 - sq((v - HC) / (B - T)))) : outerK(v));
    const inEllipse = (px: number, pz: number, a: number, c: number) => a > 0 && c > 0 && sq(px / a) + sq(pz / c) <= 1;
    const standLayer = (k: number) => (x: number, z: number): number | null => {
      const px = x + 0.5 - cx, pz = z + 0.5 - cz;
      if (k <= 1) return Math.abs(px) < 13 && Math.abs(pz) < 14 ? stand : null;   // socle
      if (k <= 4) return Math.abs(px) < 4 && Math.abs(pz) < 4 ? stand : null;     // colonne
      const r = [[5.5, 6.5], [8, 9.5], [11.6, 13.2], [A * outerK(0.6), C * outerK(0.6)]][k - 5];
      return inEllipse(px, pz, r[0], r[1]) ? stand : null;                        // coupe évasée
    };
    const helmetLayer = (y: number, h: number) => (x: number, z: number): number | null => {
      const px = x + 0.5 - cx, pz = z + 0.5 - cz;
      const v = (y + h / 2 - Y0) * 0.4;
      const ko = outerK(v), ki = innerK(v);
      if (!inEllipse(px, pz, A * ko, C * ko)) return null;
      if (inEllipse(px, pz, (A - T) * ki, (C - T) * ki)) return null;
      if (y === Y0) return TRIM; // jonc caoutchouc en bas
      const theta = Math.abs(Math.atan2(px, -pz)); // 0 = face avant
      if (v > 10.8 && v < 18.6 && theta < 1.05) return visor;
      if (v > 4.8 && v < 6.6 && theta < 0.3) return 0; // aération de la mentonnière
      const band = Math.abs(px) < 1 || (Math.abs(px) > 2 && Math.abs(px) < 3);
      if (band && v > 3.6 && !(v < 18.6 && pz < 0)) return stripe;
      return shell;
    };
    const layers: VoxelLayer[] = [];
    for (let k = 0; k <= 8; k++) layers.push({ y: 3 * k, h: 3, color: standLayer(k) });
    let y = Y0;
    while ((y + 3 - Y0) * 0.4 <= HC) { layers.push({ y, h: 3, color: helmetLayer(y, 3) }); y += 3; } // bas : briques
    while ((y - Y0) * 0.4 < HC + B) { layers.push({ y, h: 1, color: helmetLayer(y, 1) }); y += 1; }   // dôme : plaques
    return voxelSteps({ x0: 0, x1: 36, z0: 0, z1: 38, cx, cz, perStep: 24, layers });
  }),
};

// ---------------------------------------------------------------------------
// Modèles moyens

export const pomme: ModelDef = {
  id: 'pomme-geante',
  name: 'Pomme géante',
  keywords: ['pomme', 'pomme geante', 'fruit', 'verger', 'apple', 'grand modele', 'geant'],
  description: 'Une grosse pomme toute ronde, creuse à l\'intérieur, avec sa queue et sa feuille.',
  slots: [
    { key: 'apple', label: 'Pomme', default: 4, options: [4, 2, 14, 27, 10] },
  ],
  generated: true,
  build: cached(({ apple }) => {
    const cx = 8, cz = 8, R = 7.5, T = 2;
    const layers = brickLayers(0, 11, (x, z, k) => {
      const px = x + 0.5 - cx, pz = z + 0.5 - cz, v = (k + 0.5) * 1.2 - 6.6; // centre de la sphère
      const d = Math.hypot(px, pz, v * 1.05);
      if (k === 0) return Math.hypot(px, pz) < 4.2 && Math.hypot(px, pz) > 2.2 ? apple : null; // assise
      return d <= R && d > R - T ? apple : null;
    });
    const steps = voxelSteps({ x0: 0, x1: 16, z0: 0, z1: 16, cx, cz, perStep: 20, layers });
    // queue et feuille, plantées sur le haut de la pomme
    const top = Math.max(...steps.flatMap((s) => s.add).filter((p) => p.box!.x0 <= 7 && p.box!.x1 > 7 && p.box!.z0 <= 7 && p.box!.z1 > 7).map((p) => p.box!.y1));
    steps.push(step(at('3062b', 70, 7, top, 7), at('2423', 2, 7, top + 3, 7, 3), at('3062b', 70, 7, top + 4, 7)));
    return steps;
  }),
};

export const citrouille: ModelDef = {
  id: 'citrouille',
  name: 'Citrouille d\'Halloween',
  keywords: ['citrouille', 'halloween', 'potiron', 'lanterne', 'courge', 'automne', 'pumpkin', 'grand modele'],
  description: 'Une citrouille à côtes au visage lumineux, avec sa tige : la décoration d\'Halloween.',
  slots: [
    { key: 'pumpkin', label: 'Citrouille', default: 25, options: [25, 191, 15, 14] },
    { key: 'face', label: 'Visage', default: 46, options: [46, 36, 0] },
  ],
  generated: true,
  build: cached(({ pumpkin, face }) => {
    const cx = 9, cz = 9;
    const layers = brickLayers(0, 9, (x, z, k) => {
      const px = x + 0.5 - cx, pz = z + 0.5 - cz, v = (k + 0.5) * 1.2 - 5.2;
      const th = Math.atan2(px, -pz);
      const R = 8.6 + 0.55 * Math.cos(8 * th); // côtes
      const d = Math.hypot(px, pz);
      if (Math.hypot(d / R, v / 5.8) > 1) return null;                   // extérieur
      if (Math.hypot(d / (R - 2), v / 3.9) < 1) return null;             // creux
      // visage lumineux (face avant)
      if (pz < 0) {
        const ax = Math.abs(px);
        if ((k === 5 && ax > 1.5 && ax < 4.5) || (k === 6 && ax > 2.4 && ax < 3.6)) return face; // yeux
        if (k === 4 && ax < 1) return face;                                                    // nez
        if (k === 2 && ax < 4.5) return face;                                                  // bouche
        if (k === 3 && ax > 2.5 && ax < 4.5) return face;
      }
      return pumpkin;
    });
    const steps = voxelSteps({ x0: 0, x1: 18, z0: 0, z1: 18, cx, cz, perStep: 20, layers });
    steps.push(step(at('3003', 288, 8, 27, 8), at('3062b', 288, 8, 30, 8), at('2423', 2, 9, 30, 8, 3)));
    return steps;
  }),
};

export const coeurGeant: ModelDef = {
  id: 'coeur-geant',
  name: 'Grand cœur 3D',
  keywords: ['coeur', 'grand coeur', 'coeur 3d', 'amour', 'saint valentin', 'love', 'cadeau', 'grand modele', 'geant'],
  description: 'Un cœur tout en volume, plein et bombé, sur un petit socle : un beau cadeau à construire.',
  slots: [
    { key: 'heart', label: 'Cœur', default: 4, options: [4, 29, 5, 26, 320, 15] },
    { key: 'base', label: 'Socle', default: 15, options: [15, 0, 19, 71] },
  ],
  generated: true,
  build: cached(({ heart, base }) => {
    const cx = 10, cz = 5;
    // équation du cœur : (x² + 9/4 z² + y² − 1)³ − x² y³ − 9/80 z² y³ ≤ 0 (y vertical)
    const inHeart = (X: number, Y: number, Z: number) => {
      const a = X * X + 2.25 * Z * Z + Y * Y - 1;
      return a * a * a - X * X * Y * Y * Y - 0.1125 * Z * Z * Y * Y * Y <= 0;
    };
    const S = 9; // demi-largeur du cœur en tenons
    const layers = brickLayers(0, 21, (x, z, k) => {
      const px = x + 0.5 - cx, pz = z + 0.5 - cz;
      if (k === 0) return Math.abs(px) < 3 && Math.abs(pz) < 2 ? base : null;  // socle
      if (k === 1) return Math.abs(px) < 2 && Math.abs(pz) < 2 ? base : null;
      if (k === 2) return Math.abs(px) < 1 && Math.abs(pz) < 1 ? heart : null; // pointe
      const y = ((k - 2.5) * 1.2) / S - 1.0;
      return inHeart(px / S, y, pz / S) || (k === 3 && Math.abs(px) < 1.5 && Math.abs(pz) < 1.5) ? heart : null;
    });
    return voxelSteps({ x0: 0, x1: 20, z0: 0, z1: 10, cx, cz, perStep: 20, layers });
  }),
};

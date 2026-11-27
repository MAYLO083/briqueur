import { part } from './parts.ts';

// Description d'un modèle : une suite d'étapes, chacune ajoutant quelques pièces.
// Coordonnées « grille » : x et z en tenons (coin de l'empreinte), y en plaques (dessous de la pièce),
// 1 brique = 3 plaques. Vue de face = côté -z (convention LDraw : l'avant regarde vers -z).

/** Matrice LDraw : rotation 3×3 (ligne par ligne) puis translation, en unités LDraw (1 tenon = 20). */
export type LMatrix = [number, number, number, number, number, number, number, number, number, number, number, number];

export interface Placement {
  part: string;
  color: number;
  m: LMatrix;
  /** volume occupé (grille), absent pour les pièces posées librement */
  box?: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
  /** pièce qui déborde (feuilles…) : sert d'appui mais n'entre pas dans le contrôle de collision */
  decor?: boolean;
}

export interface Step {
  add: Placement[];
  /** sous-ensemble à assembler à part (encadré dans la notice) */
  sub?: string;
}

export interface ColorSlot { key: string; label: string; default: number; options: number[] }

export interface ModelDef {
  id: string;
  name: string;
  /** mots-clés de recherche (sans accents) */
  keywords: string[];
  description: string;
  /** couleurs personnalisables */
  slots: ColorSlot[];
  build: (c: Record<string, number>) => Step[];
}

// Rotations d'un quart de tour autour de l'axe vertical (LDraw).
const ROT: Array<[number, number, number, number]> = [
  [1, 0, 0, 1], // a, c, g, i  -> x' = a x + c z ; z' = g x + i z
  [0, 1, -1, 0],
  [-1, 0, 0, -1],
  [0, -1, 1, 0],
];

/**
 * Pose une pièce : coin (x, z) de son empreinte en tenons, base à la hauteur y (en plaques),
 * rot = quarts de tour (0 à 3). Les empreintes tournées échangent largeur et profondeur.
 */
export function at(id: string, color: number, x: number, y: number, z: number, rot = 0): Placement {
  const p = part(id);
  const r = ((rot % 4) + 4) % 4;
  const [a, c, g, i] = ROT[r];
  const W = r % 2 ? p.d : p.w, D = r % 2 ? p.w : p.d;
  const cx = (x + W / 2) * 20, cz = (z + D / 2) * 20;
  const dz = p.dz ?? 0;
  const ox = cx + c * dz, oz = cz + i * dz;
  const oy = -(p.origin === 'top' ? y + p.h : y) * 8;
  return {
    part: id, color,
    m: [a, 0, c, 0, 1, 0, g, 0, i, ox, oy, oz],
    box: { x0: x, x1: x + W, y0: y, y1: y + p.h, z0: z, z1: z + D },
    decor: p.decor,
  };
}

/** Pièce posée librement (matrice LDraw complète), par exemple une roue sur son axe. */
export function free(id: string, color: number, m: LMatrix): Placement {
  return { part: id, color, m };
}

/** Matrice de rotation LDraw autour d'un axe + translation. */
export function lm(rot: 'x' | 'y' | 'z' | 'none', deg: number, x: number, y: number, z: number): LMatrix {
  const t = (deg * Math.PI) / 180, cs = Math.round(Math.cos(t) * 1e6) / 1e6, sn = Math.round(Math.sin(t) * 1e6) / 1e6;
  if (rot === 'y') return [cs, 0, sn, 0, 1, 0, -sn, 0, cs, x, y, z];
  if (rot === 'x') return [1, 0, 0, 0, cs, -sn, 0, sn, cs, x, y, z];
  if (rot === 'z') return [cs, -sn, 0, sn, cs, 0, 0, 0, 1, x, y, z];
  return [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
}

export const step = (...add: Placement[]): Step => ({ add });

// ---------------------------------------------------------------------------
// Vérification : pas de pièces qui se traversent, chaque pièce tient (tenon
// au-dessous ou au-dessus), tout le modèle forme un seul bloc.

export interface Problem { step: number; part: string; message: string }

const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0) > 1e-6;

export function validate(steps: Step[]): Problem[] {
  const problems: Problem[] = [];
  const all: Array<{ p: Placement; s: number }> = [];
  steps.forEach((st, s) => st.add.forEach((p) => all.push({ p, s })));
  const boxed = all.filter((e) => e.p.box);
  const ground = Math.min(...boxed.map((e) => e.p.box!.y0));
  // collisions
  for (let i = 0; i < boxed.length; i++)
    for (let j = i + 1; j < boxed.length; j++) {
      if (boxed[i].p.decor || boxed[j].p.decor) continue;
      const a = boxed[i].p.box!, b = boxed[j].p.box!;
      if (overlap(a.x0, a.x1, b.x0, b.x1) && overlap(a.y0, a.y1, b.y0, b.y1) && overlap(a.z0, a.z1, b.z0, b.z1))
        problems.push({ step: boxed[j].s + 1, part: boxed[j].p.part, message: `traverse ${boxed[i].p.part} (étape ${boxed[i].s + 1})` });
    }
  // tenue + bloc unique
  const parent = boxed.map((_, i) => i);
  const find = (k: number): number => (parent[k] === k ? k : (parent[k] = find(parent[k])));
  for (let i = 0; i < boxed.length; i++) {
    const a = boxed[i].p.box!;
    let held = a.y0 === ground;
    for (let j = 0; j < boxed.length; j++) {
      if (i === j) continue;
      const b = boxed[j].p.box!;
      const xz = overlap(a.x0, a.x1, b.x0, b.x1) && overlap(a.z0, a.z1, b.z0, b.z1);
      if (!xz) continue;
      const below = Math.abs(b.y1 - a.y0) < 1e-6 && !part(boxed[j].p.part).smooth;
      const above = Math.abs(a.y1 - b.y0) < 1e-6 && !part(boxed[i].p.part).smooth;
      if (below || above) { held = true; parent[find(i)] = find(j); }
    }
    if (!held) problems.push({ step: boxed[i].s + 1, part: boxed[i].p.part, message: 'ne repose sur rien' });
  }
  const roots = new Set(boxed.map((_, i) => find(i)));
  if (roots.size > 1) problems.push({ step: 0, part: '', message: `${roots.size} blocs séparés` });
  return problems;
}

/** Inventaire : pièces identiques regroupées (même référence, même couleur). */
export function inventory(placements: Placement[]): Array<{ part: string; color: number; qty: number }> {
  const m = new Map<string, { part: string; color: number; qty: number }>();
  for (const p of placements) {
    const k = `${p.part}|${p.color}`;
    const e = m.get(k);
    if (e) e.qty++;
    else m.set(k, { part: p.part, color: p.color, qty: 1 });
  }
  return [...m.values()];
}

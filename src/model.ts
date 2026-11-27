import { AVAILABILITY } from './data/availability.ts';
import { BOUNDS } from './data/bounds.ts';
import { part } from './parts.ts';

/** La pièce a-t-elle réellement été produite dans cette couleur ? (base Rebrickable) */
export function exists(id: string, color: number): boolean {
  return AVAILABILITY[id]?.colors.includes(color) ?? false;
}
/** Référence commerciale (Rebrickable / BrickLink) de la pièce. */
export const refOf = (id: string) => AVAILABILITY[id]?.rb ?? id;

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
  /** zone du dessus portant des tenons (null = aucun tenon ; absent = tout le dessus) */
  studs?: Rect | null;
  /** zone du dessous qui s'emboîte (absent = tout le dessous) */
  under?: Rect;
}

export interface Rect { x0: number; x1: number; z0: number; z1: number }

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
  /** modèle généré à partir d'une forme : n'utilise que des pièces existant dans chaque couleur */
  generated?: boolean;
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
  const full: Rect = { x0: x, x1: x + W, z0: z, z1: z + D };
  // rangées « arrière » (côté opposé à la pente) : rot 0 → +z, 1 → +x, 2 → -z, 3 → -x
  const back = (k: number): Rect =>
    r === 0 ? { ...full, z0: full.z1 - k } : r === 1 ? { ...full, x0: full.x1 - k } : r === 2 ? { ...full, z1: full.z0 + k } : { ...full, x1: full.x0 + k };
  return {
    part: id, color,
    m: [a, 0, c, 0, 1, 0, g, 0, i, ox, oy, oz],
    box: { x0: x, x1: x + W, y0: y, y1: y + p.h, z0: z, z1: z + D },
    decor: p.decor,
    studs: p.smooth ? null : p.studRows ? back(p.studRows) : undefined,
    under: p.bottomRows ? back(p.bottomRows) : undefined,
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

// Assemblages voulus qui s'interpénètrent : jante dans son pneu, roue enfilée sur le picot du porte-roues.
const MOUNTS: Record<string, string[]> = { '4624': ['3641', '4600'], '3641': ['4624', '4600'], '4600': ['4624', '3641'] };
const mounted = (a: Placement, b: Placement) => MOUNTS[a.part]?.includes(b.part) ?? false;

/**
 * Volume réellement occupé (en tenons / plaques) d'après la géométrie LDraw de la pièce.
 * Ce qui descend sous la base d'une pièce posée (tige d'une fleur plantée dans un tenon creux) est ignoré.
 */
export function realBox(p: Placement): NonNullable<Placement['box']> {
  const b = BOUNDS[p.part] ?? [-10, -4, -10, 10, 8, 10];
  const m = p.m;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const lx of [b[0], b[3]]) for (const ly of [b[1], b[4]]) for (const lz of [b[2], b[5]]) {
    const X = m[0] * lx + m[1] * ly + m[2] * lz + m[9];
    const Y = m[3] * lx + m[4] * ly + m[5] * lz + m[10];
    const Z = m[6] * lx + m[7] * ly + m[8] * lz + m[11];
    x0 = Math.min(x0, X / 20); x1 = Math.max(x1, X / 20);
    z0 = Math.min(z0, Z / 20); z1 = Math.max(z1, Z / 20);
    y0 = Math.min(y0, -Y / 8); y1 = Math.max(y1, -Y / 8);
  }
  if (p.box) y0 = Math.max(y0, p.box.y0);
  return { x0, x1, y0, y1, z0, z1 };
}

export function validate(steps: Step[]): Problem[] {
  const problems: Problem[] = [];
  const all: Array<{ p: Placement; s: number }> = [];
  steps.forEach((st, s) => st.add.forEach((p) => all.push({ p, s })));
  for (const { p, s } of all)
    if (!exists(p.part, p.color)) problems.push({ step: s + 1, part: p.part, message: `n'existe pas en couleur ${p.color}` });
  const boxed = all.filter((e) => e.p.box);
  const ground = Math.min(...boxed.map((e) => e.p.box!.y0));
  // collisions (grille de cases pour rester rapide avec des milliers de pièces)
  const cells = new Map<string, number[]>();
  const seen = new Set<number>();
  boxed.forEach((e, i) => {
    if (e.p.decor) return;
    const a = e.p.box!;
    for (let x = Math.floor(a.x0); x < Math.ceil(a.x1); x++)
      for (let z = Math.floor(a.z0); z < Math.ceil(a.z1); z++)
        for (let y = Math.floor(a.y0); y < Math.ceil(a.y1); y++) {
          const k = `${x},${y},${z}`;
          const list = cells.get(k);
          if (!list) { cells.set(k, [i]); continue; }
          for (const j of list) {
            const pair = j * 100000 + i;
            if (seen.has(pair)) continue;
            seen.add(pair);
            const b = boxed[j].p.box!;
            if (overlap(a.x0, a.x1, b.x0, b.x1) && overlap(a.y0, a.y1, b.y0, b.y1) && overlap(a.z0, a.z1, b.z0, b.z1))
              problems.push({ step: e.s + 1, part: e.p.part, message: `traverse ${boxed[j].p.part} (étape ${boxed[j].s + 1})` });
          }
          list.push(i);
        }
  });
  // collisions des pièces qui débordent de la grille (feuillages, fleurs, roues, volant) :
  // on prend leur vraie forme 3D (boîte englobante LDraw orientée par la matrice)
  const real = all.filter((e) => (e.p.decor || !e.p.box) && e.p.part !== '60601');
  for (const r of real) {
    const a = realBox(r.p);
    for (const o of all) {
      if (o === r || o.p.part === '60601' || mounted(r.p, o.p)) continue;
      if (real.includes(o) && real.indexOf(o) < real.indexOf(r)) continue; // paire déjà vue
      const b = o.p.decor || !o.p.box ? realBox(o.p) : o.p.box;
      // tolérances : 1 unité LDraw à l'horizontale, un demi-tenon de hauteur (les tenons s'emboîtent)
      if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.05 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.05
        && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.55)
        problems.push({ step: r.s + 1, part: r.p.part, message: `déborde dans ${o.p.part} (étape ${o.s + 1})` });
    }
  }
  // tenue + bloc unique : chaque pièce est comparée aux pièces dont le dessus touche son dessous
  const parent = boxed.map((_, i) => i);
  const find = (k: number): number => (parent[k] === k ? k : (parent[k] = find(parent[k])));
  // emboîtement : tenons de la pièce du dessous dans le dessous de la pièce du dessus
  const fits = (lower: Placement, upper: Placement) => {
    if (lower.studs === null) return false;
    const st = lower.studs ?? lower.box!, u = upper.under ?? upper.box!;
    return overlap(st.x0, st.x1, u.x0, u.x1) && overlap(st.z0, st.z1, u.z0, u.z1);
  };
  const byTop = new Map<number, number[]>();
  boxed.forEach((e, i) => {
    const k = Math.round(e.p.box!.y1 * 1000);
    (byTop.get(k) ?? byTop.set(k, []).get(k)!).push(i);
  });
  const held = boxed.map((e) => e.p.box!.y0 === ground);
  boxed.forEach((e, i) => {
    for (const j of byTop.get(Math.round(e.p.box!.y0 * 1000)) ?? []) {
      if (j === i || !fits(boxed[j].p, e.p)) continue;
      held[i] = held[j] = true;
      parent[find(i)] = find(j);
    }
  });
  boxed.forEach((e, i) => { if (!held[i]) problems.push({ step: e.s + 1, part: e.p.part, message: 'ne repose sur rien' }); });
  const roots = new Set(boxed.map((_, i) => find(i)));
  if (roots.size > 1) problems.push({ step: 0, part: '', message: `${roots.size} blocs séparés` });
  return problems;
}

/**
 * Couleurs réellement proposables pour chaque emplacement : une couleur n'est gardée que si
 * TOUTES les pièces concernées existent dans cette couleur (les autres emplacements gardant
 * leur couleur par défaut).
 */
const optionCache = new Map<string, Record<string, number[]>>();
export function slotOptions(m: ModelDef): Record<string, number[]> {
  let r = optionCache.get(m.id);
  if (r) return r;
  r = {};
  // modèles générés : le générateur ne prend que des pièces qui existent dans la couleur choisie
  // (vérifié couleur par couleur par tools/validate.ts), inutile de tout regénérer dans le téléphone
  if (m.generated) {
    for (const s of m.slots) r[s.key] = s.options;
    optionCache.set(m.id, r);
    return r;
  }
  const base = Object.fromEntries(m.slots.map((s) => [s.key, s.default]));
  for (const s of m.slots)
    r[s.key] = s.options.filter((c) => m.build({ ...base, [s.key]: c }).every((st) => st.add.every((p) => exists(p.part, p.color))));
  optionCache.set(m.id, r);
  return r;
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

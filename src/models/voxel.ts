import { at, exists, type Placement, type Step } from '../model.ts';

// Générateur pour les grands modèles : une forme décrite case par case (une couleur par case
// et par couche) est découpée en vraies briques ou plaques, couche après couche.
// - seules les pièces qui existent réellement dans la couleur de la case sont utilisées ;
// - on cherche les plus grandes pièces, en croisant les joints d'une couche à l'autre
//   (chaque pièce chevauche si possible plusieurs pièces du dessous) pour que l'ensemble tienne ;
// - le résultat passe ensuite par la vérification habituelle (tenue, collisions, un seul bloc).

/** [référence, longueur, largeur] : longueur ≥ largeur, en tenons. */
const BRICKS: Array<[string, number, number]> = [
  ['3001', 4, 2], ['3002', 3, 2], ['3003', 2, 2], ['3008', 8, 1], ['3009', 6, 1],
  ['3010', 4, 1], ['3622', 3, 1], ['3004', 2, 1], ['3005', 1, 1],
];
const PLATES: Array<[string, number, number]> = [
  ['3036', 8, 6], ['3958', 6, 6], ['3035', 8, 4], ['3032', 6, 4], ['3031', 4, 4], ['3034', 8, 2], ['3795', 6, 2],
  ['3020', 4, 2], ['3021', 3, 2], ['3022', 2, 2], ['3460', 8, 1], ['3666', 6, 1], ['3710', 4, 1], ['3023b', 2, 1], ['3024', 1, 1],
];

export interface VoxelLayer {
  /** hauteur du bas de la couche, en plaques */
  y: number;
  /** 3 = couche de briques, 1 = couche de plaques */
  h: 1 | 3;
  /** couleur de la case (x, z), ou null si vide */
  color: (x: number, z: number) => number | null;
}

export interface VoxelOptions {
  x0: number; x1: number; z0: number; z1: number;
  layers: VoxelLayer[];
  /** centre (pour l'ordre de pose en tournant autour du modèle) */
  cx: number; cz: number;
  /** nombre de pièces par étape de notice */
  perStep?: number;
}

/** Découpe la forme en pièces ; renvoie les étapes de la notice (une couche = une ou plusieurs étapes). */
export function voxelSteps(o: VoxelOptions): Step[] {
  const steps: Step[] = [];
  const perStep = o.perStep ?? 24;
  let below = new Map<string, number>(); // case -> numéro de la pièce dessous (couche précédente)
  let belowTop = -1;
  let counter = 0;
  const layersParts: Placement[][] = [];
  const grids = o.layers.map((layer) => {
    const grid = new Map<string, number>();
    for (let x = o.x0; x < o.x1; x++)
      for (let z = o.z0; z < o.z1; z++) {
        const c = layer.color(x, z);
        if (c !== null) grid.set(`${x},${z}`, c);
      }
    return grid;
  });
  // une case sans rien ni dessous ni dessus (haut d'un dôme au-dessus du creux) ne tiendrait pas :
  // on la double par-dessous, pour qu'une pièce la porte
  for (let k = grids.length - 1; k > 0; k--)
    grids[k].forEach((c, key) => {
      if (!grids[k - 1].has(key) && !grids[k + 1]?.has(key)) grids[k - 1].set(key, c);
    });
  o.layers.forEach((layer, li) => {
    const grid = grids[li];
    const owners = belowTop === layer.y ? below : new Map<string, number>();
    const ownerSize = new Map<number, number>();
    owners.forEach((v) => ownerSize.set(v, (ownerSize.get(v) ?? 0) + 1));
    const filled = new Map<string, number>();
    const parts: Placement[] = [];
    const catalog = layer.h === 3 ? BRICKS : PLATES;
    const alongX = li % 2 === 0; // orientation préférée, alternée d'une couche à l'autre
    const order: Array<[number, number]> = [];
    if (alongX) { for (let z = o.z0; z < o.z1; z++) for (let x = o.x0; x < o.x1; x++) order.push([x, z]); }
    else { for (let x = o.x0; x < o.x1; x++) for (let z = o.z0; z < o.z1; z++) order.push([x, z]); }
    for (const [x, z] of order) {
      const key = `${x},${z}`;
      const c = grid.get(key);
      if (c === undefined || filled.has(key)) continue;
      let best: { id: string; W: number; D: number; rot: number; score: number } | null = null;
      for (const [id, L, S] of catalog) {
        if (!exists(id, c)) continue;
        const orients: Array<[number, number, number]> = L === S ? [[L, S, 0]] : [[L, S, 0], [S, L, 1]];
        for (const [W, D, rot] of orients) {
          let ok = true;
          const under = new Set<number>();
          for (let dx = 0; dx < W && ok; dx++)
            for (let dz = 0; dz < D && ok; dz++) {
              const k = `${x + dx},${z + dz}`;
              if (grid.get(k) !== c || filled.has(k)) ok = false;
              const ow = owners.get(k);
              if (ow !== undefined) under.add(ow);
            }
          if (!ok) continue;
          // même empreinte exacte qu'une pièce du dessous = joints alignés, à éviter
          const same = under.size === 1 && [...under].every((u) => ownerSize.get(u) === W * D);
          // bord de la pièce posé pile sur un joint de la couche du dessous : la construction se fendrait là
          let aligned = 0;
          if (owners.size) {
            const seam = (len: number, inside: (i: number) => string, outside: (i: number) => string) => {
              for (let i = 0; i < len; i++) {
                const a = owners.get(inside(i)), b = owners.get(outside(i));
                if (a === undefined || b === undefined || a === b) return false;
              }
              return true;
            };
            if (seam(D, (i) => `${x + W - 1},${z + i}`, (i) => `${x + W},${z + i}`)) aligned++;
            if (seam(D, (i) => `${x},${z + i}`, (i) => `${x - 1},${z + i}`)) aligned++;
            if (seam(W, (i) => `${x + i},${z + D - 1}`, (i) => `${x + i},${z + D}`)) aligned++;
            if (seam(W, (i) => `${x + i},${z}`, (i) => `${x + i},${z - 1}`)) aligned++;
          }
          const longX = W >= D;
          const score = W * D * 4 + (under.size - 1) * 6 - (same && W * D > 1 ? 30 : 0) - aligned * 25 + (W !== D && longX === alongX ? 1 : 0);
          if (!best || score > best.score) best = { id, W, D, rot, score };
        }
      }
      if (!best) continue; // aucune pièce n'existe dans cette couleur (n'arrive pas : la brique 1×1 existe partout)
      const n = counter++;
      for (let dx = 0; dx < best.W; dx++) for (let dz = 0; dz < best.D; dz++) filled.set(`${x + dx},${z + dz}`, n);
      parts.push(at(best.id, c, x, layer.y, z, best.rot));
    }
    below = filled;
    belowTop = layer.y + layer.h;
    layersParts.push(parts);
  });
  // Les quelques pièces qui ne toucheraient le reste par aucun tenon (petits îlots aux endroits
  // les plus fins de la forme) sont retirées : tout le modèle doit former un seul bloc.
  const flat = layersParts.flat();
  const par = flat.map((_, i) => i);
  const find = (k: number): number => (par[k] === k ? k : (par[k] = find(par[k])));
  const byTop = new Map<number, number[]>();
  flat.forEach((p, i) => (byTop.get(p.box!.y1) ?? byTop.set(p.box!.y1, []).get(p.box!.y1)!).push(i));
  const ov = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0) > 1e-6;
  flat.forEach((p, i) => {
    const a = p.box!;
    for (const j of byTop.get(a.y0) ?? []) {
      const b = flat[j].box!;
      if (ov(a.x0, a.x1, b.x0, b.x1) && ov(a.z0, a.z1, b.z0, b.z1)) par[find(i)] = find(j);
    }
  });
  const size = new Map<number, number>();
  flat.forEach((_, i) => size.set(find(i), (size.get(find(i)) ?? 0) + 1));
  let main = -1;
  size.forEach((n, r) => { if (main < 0 || n > size.get(main)!) main = r; });
  const keep = new Set(flat.filter((_, i) => find(i) === main || size.get(find(i))! > 8));
  layersParts.forEach((all) => {
    const parts = all.filter((p) => keep.has(p));
    // ordre de pose : en tournant autour du centre, puis découpage en étapes de taille égale
    const ang = (p: Placement) => {
      const b = p.box!;
      return Math.atan2((b.x0 + b.x1) / 2 - o.cx, -((b.z0 + b.z1) / 2 - o.cz));
    };
    parts.sort((a, b) => ang(a) - ang(b));
    const n = Math.max(1, Math.ceil(parts.length / perStep));
    for (let k = 0; k < n; k++) {
      const chunk = parts.slice(Math.round((k * parts.length) / n), Math.round(((k + 1) * parts.length) / n));
      if (chunk.length) steps.push({ add: chunk });
    }
  });
  return steps;
}

/** Couches de briques empilées à partir de y0 (en plaques). */
export const brickLayers = (y0: number, count: number, color: (x: number, z: number, layer: number) => number | null): VoxelLayer[] =>
  Array.from({ length: count }, (_, k) => ({ y: y0 + 3 * k, h: 3 as const, color: (x: number, z: number) => color(x, z, k) }));

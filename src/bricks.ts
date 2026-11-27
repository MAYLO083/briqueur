import type { PalGrid } from './voxel';

// Transforme la grille de voxels en vraies pièces (briques ou plaques standard),
// couche par couche, en cherchant à croiser les joints entre couches pour que
// le modèle tienne une fois monté.

export type Unit = 'brick' | 'plate';

export interface Brick {
  id: number;
  x: number; y: number; z: number;
  /** largeur (axe x) et profondeur (axe z), en tenons */
  w: number; d: number;
  /** index dans PALETTE */
  color: number;
}

/** Hauteur d'une unité, en largeur de tenon (8 mm) : brique 9,6 mm, plaque 3,2 mm. */
export const UNIT_HEIGHT: Record<Unit, number> = { brick: 1.2, plate: 0.4 };

const SIZES: Array<[number, number]> = [
  [1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8],
];

// Références des pièces (numéros de moule utilisés par Rebrickable / BrickLink).
const PART_IDS: Record<Unit, Record<string, string>> = {
  brick: {
    '1x1': '3005', '1x2': '3004', '1x3': '3622', '1x4': '3010', '1x6': '3009', '1x8': '3008',
    '2x2': '3003', '2x3': '3002', '2x4': '3001', '2x6': '2456', '2x8': '3007',
  },
  plate: {
    '1x1': '3024', '1x2': '3023', '1x3': '3623', '1x4': '3710', '1x6': '3666', '1x8': '3460',
    '2x2': '3022', '2x3': '3021', '2x4': '3020', '2x6': '3795', '2x8': '3034',
  },
};

export const sizeKey = (b: { w: number; d: number }) => `${Math.min(b.w, b.d)}x${Math.max(b.w, b.d)}`;
export const partId = (unit: Unit, b: { w: number; d: number }) => PART_IDS[unit][sizeKey(b)];
export const partName = (unit: Unit, b: { w: number; d: number }) =>
  `${unit === 'brick' ? 'Brique' : 'Plaque'} ${sizeKey(b)}`;

const CANDIDATES: Array<[number, number]> = [];
for (const [a, b] of SIZES) {
  CANDIDATES.push([a, b]);
  if (a !== b) CANDIDATES.push([b, a]);
}

export interface BuildResult {
  layers: Brick[][];
  bricks: Brick[];
  /** nombre de blocs séparés (1 = tout tient ensemble) */
  components: number;
  /** pièces qui ne sont pas reliées au bloc principal */
  loose: number;
}

export function buildBricks(g: PalGrid): BuildResult {
  const { nx, ny, nz, data } = g;
  const n = nx * nz;
  const bricks: Brick[] = [];
  const layers: Brick[][] = [];
  let below = new Int32Array(n).fill(-1);

  const parent: number[] = [];
  const find = (a: number): number => {
    while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; }
    return a;
  };
  const union = (a: number, b: number) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };

  for (let y = 0; y < ny; y++) {
    const cur = new Int32Array(n).fill(-1);
    const layer: Brick[] = [];
    const base = y * nz * nx;
    for (let z = 0; z < nz; z++) {
      for (let x = 0; x < nx; x++) {
        const c = data[base + z * nx + x];
        if (c < 0 || cur[z * nx + x] >= 0) continue;
        let best = -Infinity, bw = 1, bd = 1;
        for (const [w, d] of CANDIDATES) {
          if (x + w > nx || z + d > nz) continue;
          let ok = true;
          for (let dz = 0; dz < d && ok; dz++)
            for (let dx = 0; dx < w; dx++) {
              const j = (z + dz) * nx + x + dx;
              if (cur[j] >= 0 || data[base + j] !== c) { ok = false; break; }
            }
          if (!ok) continue;
          let score = w * d;
          if (y > 0) {
            // Bonus quand la pièce chevauche plusieurs pièces de la couche du dessous (solidité).
            const seen: number[] = [];
            for (let dz = 0; dz < d; dz++)
              for (let dx = 0; dx < w; dx++) {
                const o = below[(z + dz) * nx + x + dx];
                if (o >= 0 && !seen.includes(o)) seen.push(o);
              }
            if (seen.length >= 2) score += 1.5 * (seen.length - 1);
            // Gros bonus quand la pièce relie des blocs encore séparés.
            const roots: number[] = [];
            for (const o of seen) { const r = find(o); if (!roots.includes(r)) roots.push(r); }
            if (roots.length >= 2) score += 4 * (roots.length - 1);
            if (seen.length === 1) {
              const b = bricks[seen[0]];
              if (b.x === x && b.z === z && b.w === w && b.d === d) score -= 1; // joints alignés
            }
          }
          // Alterner l'orientation d'une couche à l'autre.
          if (w !== d && (w > d) === (y % 2 === 0)) score += 0.25;
          if (score > best) { best = score; bw = w; bd = d; }
        }
        const id = bricks.length;
        const b: Brick = { id, x, y, z, w: bw, d: bd, color: c };
        bricks.push(b);
        layer.push(b);
        parent.push(id);
        for (let dz = 0; dz < bd; dz++)
          for (let dx = 0; dx < bw; dx++) {
            const j = (z + dz) * nx + x + dx;
            cur[j] = id;
            if (below[j] >= 0) union(id, below[j]);
          }
      }
    }
    layers.push(layer);
    below = cur;
  }

  repair(layers, nx, nz);
  const a = analyze(layers, nx, nz);
  const all: Brick[] = [];
  for (const layer of layers) {
    layer.sort((p, q) => p.z - q.z || p.x - q.x);
    for (const b of layer) { b.id = all.length; all.push(b); }
  }
  return { layers, bricks: all, components: a.components, loose: a.loose };
}

// --- Solidité : analyse des blocs et réparation des pièces isolées

interface Analysis {
  all: Brick[];
  index: Map<Brick, number>;
  owners: Int32Array[];
  find: (i: number) => number;
  mainRoot: number;
  components: number;
  loose: number;
}

function analyze(layers: Brick[][], nx: number, nz: number): Analysis {
  const all = layers.flat();
  const index = new Map<Brick, number>();
  all.forEach((b, i) => index.set(b, i));
  const parent = new Int32Array(all.length);
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  const find = (a: number): number => {
    while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; }
    return a;
  };
  const owners: Int32Array[] = [];
  let prev: Int32Array | null = null;
  for (const layer of layers) {
    const own = new Int32Array(nx * nz).fill(-1);
    for (const b of layer) {
      const id = index.get(b)!;
      for (let dz = 0; dz < b.d; dz++)
        for (let dx = 0; dx < b.w; dx++) {
          const j = (b.z + dz) * nx + b.x + dx;
          own[j] = id;
          if (prev && prev[j] >= 0) { const ra = find(id), rb = find(prev[j]); if (ra !== rb) parent[ra] = rb; }
        }
    }
    owners.push(own);
    prev = own;
  }
  const sizes = new Map<number, number>();
  for (let i = 0; i < all.length; i++) { const r = find(i); sizes.set(r, (sizes.get(r) ?? 0) + 1); }
  let mainRoot = -1, main = 0;
  for (const [r, s] of sizes) if (s > main) { main = s; mainRoot = r; }
  return { all, index, owners, find, mainRoot, components: sizes.size, loose: all.length - main };
}

type Rect = { x: number; z: number; w: number; d: number };

/** Redécoupages possibles de deux pièces voisines, avec une pièce qui chevauche les deux. */
function retileOptions(b: Brick, n: Brick): Rect[][] {
  const x0 = Math.min(b.x, n.x), z0 = Math.min(b.z, n.z);
  const x1 = Math.max(b.x + b.w, n.x + n.w), z1 = Math.max(b.z + b.d, n.z + n.d);
  const W = x1 - x0, D = z1 - z0;
  const cell = new Uint8Array(W * D); // 1 = b, 2 = n
  const mark = (r: Brick, v: number) => {
    for (let dz = 0; dz < r.d; dz++) for (let dx = 0; dx < r.w; dx++) cell[(r.z - z0 + dz) * W + r.x - x0 + dx] = v;
  };
  mark(b, 1); mark(n, 2);
  const out: Rect[][] = [];
  for (const [w, d] of CANDIDATES) {
    for (let rz = 0; rz + d <= D; rz++)
      for (let rx = 0; rx + w <= W; rx++) {
        let ok = true, hasB = false, hasN = false;
        for (let dz = 0; dz < d && ok; dz++)
          for (let dx = 0; dx < w; dx++) {
            const v = cell[(rz + dz) * W + rx + dx];
            if (!v) { ok = false; break; }
            if (v === 1) hasB = true; else hasN = true;
          }
        if (!ok || !hasB || !hasN) continue;
        // le reste est découpé avec les plus grandes pièces possibles
        const used = new Uint8Array(W * D);
        for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) used[(rz + dz) * W + rx + dx] = 1;
        const tiling: Rect[] = [{ x: x0 + rx, z: z0 + rz, w, d }];
        for (let z = 0; z < D; z++)
          for (let x = 0; x < W; x++) {
            if (!cell[z * W + x] || used[z * W + x]) continue;
            let bw = 1, bd = 1;
            for (const [cw, cd] of CANDIDATES) {
              if (cw * cd <= bw * bd || x + cw > W || z + cd > D) continue;
              let fit = true;
              for (let dz = 0; dz < cd && fit; dz++)
                for (let dx = 0; dx < cw; dx++) {
                  const j = (z + dz) * W + x + dx;
                  if (!cell[j] || used[j]) { fit = false; break; }
                }
              if (fit) { bw = cw; bd = cd; }
            }
            for (let dz = 0; dz < bd; dz++) for (let dx = 0; dx < bw; dx++) used[(z + dz) * W + x + dx] = 1;
            tiling.push({ x: x0 + x, z: z0 + z, w: bw, d: bd });
          }
        out.push(tiling);
      }
  }
  // d'abord la plus grande pièce de liaison, puis le moins de pièces
  return out.sort((p, q) => q[0].w * q[0].d - p[0].w * p[0].d || p.length - q.length);
}

/** Essaie de rattacher au bloc principal les pièces qui ne tiennent pas. */
function repair(layers: Brick[][], nx: number, nz: number) {
  let a = analyze(layers, nx, nz);
  const tried = new Set<string>();
  let budget = 400;
  outer: while (a.loose > 0 && budget > 0) {
    for (const b of a.all) {
      if (a.find(a.index.get(b)!) === a.mainRoot) continue;
      const own = a.owners[b.y];
      const neigh = new Set<number>();
      const self = a.index.get(b)!;
      for (let dz = -1; dz <= b.d; dz++)
        for (let dx = -1; dx <= b.w; dx++) {
          if ((dz === -1 || dz === b.d) === (dx === -1 || dx === b.w)) continue; // bords, sans les coins
          const X = b.x + dx, Z = b.z + dz;
          if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue;
          const o = own[Z * nx + X];
          if (o >= 0 && o !== self) neigh.add(o);
        }
      for (const nid of neigh) {
        const n = a.all[nid];
        if (n.color !== b.color) continue;
        const key = `${b.y}:${b.x},${b.z},${b.w},${b.d}|${n.x},${n.z},${n.w},${n.d}`;
        if (tried.has(key)) continue;
        tried.add(key);
        for (const tiling of retileOptions(b, n).slice(0, 4)) {
          if (--budget <= 0) break outer;
          const old = layers[b.y];
          layers[b.y] = old.filter((q) => q !== b && q !== n)
            .concat(tiling.map((r) => ({ id: -1, y: b.y, color: b.color, ...r })));
          const a2 = analyze(layers, nx, nz);
          if (a2.loose < a.loose) { a = a2; continue outer; }
          layers[b.y] = old;
        }
      }
    }
    break;
  }
}

export interface PartLine { part: string; name: string; color: number; qty: number; key: string; }

export function partsList(unit: Unit, bricks: Brick[]): PartLine[] {
  const m = new Map<string, PartLine>();
  for (const b of bricks) {
    const key = `${sizeKey(b)}|${b.color}`;
    const l = m.get(key);
    if (l) l.qty++;
    else m.set(key, { part: partId(unit, b), name: partName(unit, b), color: b.color, qty: 1, key });
  }
  return [...m.values()].sort((a, b) => b.qty - a.qty);
}

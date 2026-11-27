import { nearestColor } from './palette';

// Grille de voxels : un voxel = un emplacement de brique 1x1 (ou de plaque 1x1).
// Index : (y * nz + z) * nx + x   -> y = couche (de bas en haut), z = profondeur (avant = z max).

/** Grille de couleurs RGB : 0 = vide, sinon FILLED | rgb. */
export interface RGBGrid { nx: number; ny: number; nz: number; data: Uint32Array; }
/** Grille de couleurs de palette : -1 = vide, sinon index dans PALETTE. */
export interface PalGrid { nx: number; ny: number; nz: number; data: Int16Array; }

export const FILLED = 0x1000000;
export const pack = (r: number, g: number, b: number) => FILLED | ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);

export function makeGrid(nx: number, ny: number, nz: number): RGBGrid {
  return { nx, ny, nz, data: new Uint32Array(nx * ny * nz) };
}

const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** Voxels vides atteignables depuis l'extérieur de la grille (connexité 6). */
export function exterior(nx: number, ny: number, nz: number, occ: (i: number) => boolean): Uint8Array {
  const n = nx * ny * nz;
  const ext = new Uint8Array(n);
  const q = new Int32Array(n);
  let h = 0, t = 0;
  const push = (i: number) => { if (!ext[i] && !occ(i)) { ext[i] = 1; q[t++] = i; } };
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++)
        if (x === 0 || y === 0 || z === 0 || x === nx - 1 || y === ny - 1 || z === nz - 1)
          push((y * nz + z) * nx + x);
  while (h < t) {
    const i = q[h++];
    const x = i % nx, r = (i - x) / nx, z = r % nz, y = (r - z) / nz;
    for (const [dx, dy, dz] of DIRS) {
      const X = x + dx, Y = y + dy, Z = z + dz;
      if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
      push((Y * nz + Z) * nx + X);
    }
  }
  return ext;
}

/** Donne une couleur aux voxels pleins sans couleur (`needs`), en propageant celle des voisins. */
export function propagateColors(g: RGBGrid, needs: Uint8Array): void {
  const { nx, ny, nz, data } = g;
  const n = data.length;
  const q = new Int32Array(n);
  let h = 0, t = 0;
  for (let i = 0; i < n; i++) if (data[i] && !needs[i]) q[t++] = i;
  while (h < t) {
    const i = q[h++];
    const x = i % nx, r = (i - x) / nx, z = r % nz, y = (r - z) / nz;
    for (const [dx, dy, dz] of DIRS) {
      const X = x + dx, Y = y + dy, Z = z + dz;
      if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
      const j = (Y * nz + Z) * nx + X;
      if (needs[j] && !data[j]) { data[j] = data[i]; q[t++] = j; }
    }
  }
  // Voxels isolés jamais atteints : gris par défaut.
  for (let i = 0; i < n; i++) if (needs[i] && !data[i]) data[i] = pack(160, 165, 169);
}

/** Remplit l'intérieur fermé d'une surface (modèles 3D importés). */
export function solidify(g: RGBGrid): void {
  const ext = exterior(g.nx, g.ny, g.nz, (i) => g.data[i] !== 0);
  const needs = new Uint8Array(g.data.length);
  for (let i = 0; i < g.data.length; i++) if (!g.data[i] && !ext[i]) needs[i] = 1;
  propagateColors(g, needs);
}

/** Évide l'objet : ne garde qu'une coque de `thickness` voxels d'épaisseur. */
export function hollow(g: RGBGrid, thickness: number): void {
  const { nx, ny, nz, data } = g;
  const n = data.length;
  const ext = exterior(nx, ny, nz, (i) => data[i] !== 0);
  const dist = new Uint16Array(n);
  const q = new Int32Array(n);
  let h = 0, t = 0;
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const i = (y * nz + z) * nx + x;
        if (!data[i]) continue;
        let surf = x === 0 || y === 0 || z === 0 || x === nx - 1 || y === ny - 1 || z === nz - 1;
        if (!surf)
          for (const [dx, dy, dz] of DIRS)
            if (ext[((y + dy) * nz + (z + dz)) * nx + (x + dx)]) { surf = true; break; }
        if (surf) { dist[i] = 1; q[t++] = i; }
      }
  while (h < t) {
    const i = q[h++];
    const x = i % nx, r = (i - x) / nx, z = r % nz, y = (r - z) / nz;
    for (const [dx, dy, dz] of DIRS) {
      const X = x + dx, Y = y + dy, Z = z + dz;
      if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
      const j = (Y * nz + Z) * nx + X;
      if (data[j] && !dist[j]) { dist[j] = dist[i] + 1; q[t++] = j; }
    }
  }
  for (let i = 0; i < n; i++) if (data[i] && dist[i] > thickness) data[i] = 0;
}

/** Recadre la grille sur les voxels pleins. */
export function crop(g: RGBGrid): RGBGrid {
  const { nx, ny, nz, data } = g;
  let x0 = nx, y0 = ny, z0 = nz, x1 = -1, y1 = -1, z1 = -1;
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++)
        if (data[(y * nz + z) * nx + x]) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
          if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
  if (x1 < 0) return makeGrid(1, 1, 1);
  const out = makeGrid(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
  for (let y = y0; y <= y1; y++)
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++)
        out.data[((y - y0) * out.nz + (z - z0)) * out.nx + (x - x0)] = data[(y * nz + z) * nx + x];
  return out;
}

/** Ramène chaque voxel à la couleur de brique la plus proche. */
export function quantize(g: RGBGrid, allowed: number[], lightWeight = 1): PalGrid {
  const out = new Int16Array(g.data.length).fill(-1);
  const cache = new Map<number, number>();
  for (let i = 0; i < g.data.length; i++) {
    const v = g.data[i];
    if (!v) continue;
    let c = cache.get(v);
    if (c === undefined) {
      c = nearestColor((v >> 16) & 255, (v >> 8) & 255, v & 255, allowed, lightWeight);
      cache.set(v, c);
    }
    out[i] = c;
  }
  return { nx: g.nx, ny: g.ny, nz: g.nz, data: out };
}

/**
 * Nettoyage des couleurs : un voxel visible isolé (couleur quasi absente autour de lui)
 * prend la couleur majoritaire de ses voisins visibles. Les voxels cachés prennent la
 * couleur majoritaire de leurs voisins pour permettre des briques plus grandes.
 */
export function smoothColors(g: PalGrid): void {
  const { nx, ny, nz, data } = g;
  const ext = exterior(nx, ny, nz, (i) => data[i] >= 0);
  const vis = new Uint8Array(data.length);
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const i = (y * nz + z) * nx + x;
        if (data[i] < 0) continue;
        let v = x === 0 || y === 0 || z === 0 || x === nx - 1 || y === ny - 1 || z === nz - 1;
        if (!v)
          for (const [dx, dy, dz] of DIRS)
            if (ext[((y + dy) * nz + (z + dz)) * nx + (x + dx)]) { v = true; break; }
        vis[i] = v ? 1 : 0;
      }
  const src = data.slice();
  const counts = new Int16Array(64);
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const i = (y * nz + z) * nx + x;
        const own = src[i];
        if (own < 0) continue;
        counts.fill(0);
        const wantVisible = vis[i] === 1;
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++)
            for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy && !dz) continue;
              const X = x + dx, Y = y + dy, Z = z + dz;
              if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
              const j = (Y * nz + Z) * nx + X;
              if (src[j] < 0) continue;
              if (wantVisible && !vis[j]) continue;
              counts[src[j]]++;
            }
        let best = own, bc = 0;
        for (let c = 0; c < counts.length; c++) if (counts[c] > bc) { bc = counts[c]; best = c; }
        if (best === own) continue;
        if (wantVisible) {
          if (counts[own] <= 1 && bc >= 4) data[i] = best;
        } else if (bc > counts[own]) {
          data[i] = best;
        }
      }
}

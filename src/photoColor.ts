import { allowedColors, nearestColor } from './palette';
import { computeMask, loadPhoto } from './silhouette';
import { exterior, makeGrid, pack, propagateColors, type RGBGrid } from './voxel';

// Colorie une forme 3D sans couleurs (sortie "forme seule" d'une IA) avec la photo :
// 1. on cherche de quel côté la forme ressemble le plus à la silhouette de la photo ;
// 2. on projette la photo sur la face avant ;
// 3. les faces cachées prennent les couleurs des bords les plus proches.

export interface Cutout {
  w: number; h: number;
  pix: Uint8ClampedArray;
  mask: Uint8Array;
  minR: number; maxR: number; minC: number; maxC: number;
}

/** Image détourée (fond transparent) ou, à défaut, détourage maison sur fond uni. */
export async function loadCutout(transparent: Blob | null, original: Blob): Promise<Cutout | null> {
  if (transparent) {
    const bmp = await createImageBitmap(transparent);
    const k = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const pix = ctx.getImageData(0, 0, w, h).data;
    const mask = new Uint8Array(w * h);
    let minR = h, maxR = -1, minC = w, maxC = -1, n = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (pix[i * 4 + 3] < 128) continue;
        mask[i] = 1; n++;
        if (y < minR) minR = y; if (y > maxR) maxR = y;
        if (x < minC) minC = x; if (x > maxC) maxC = x;
      }
    // une image sans transparence ne sert à rien ici
    if (n > 50 && n < w * h * 0.98) return { w, h, pix, mask, minR, maxR, minC, maxC };
  }
  const v = await loadPhoto(new File([original], 'photo.png'), 512);
  computeMask(v, 18);
  if (!v.mask || v.area < 50) return null;
  return { w: v.w, h: v.h, pix: v.pix, mask: v.mask, minR: v.minR, maxR: v.maxR, minC: v.minC, maxC: v.maxC };
}

/** Rotation d'un quart de tour autour de l'axe vertical. */
function rotateQuarter(g: RGBGrid): RGBGrid {
  const out = makeGrid(g.nz, g.ny, g.nx);
  for (let y = 0; y < g.ny; y++)
    for (let z = 0; z < g.nz; z++)
      for (let x = 0; x < g.nx; x++)
        out.data[(y * out.nz + (g.nx - 1 - x)) * out.nx + z] = g.data[(y * g.nz + z) * g.nx + x];
  return out;
}

interface Box { x0: number; x1: number; y0: number; y1: number; }

function frontSilhouette(g: RGBGrid): { sil: Uint8Array; box: Box } {
  const sil = new Uint8Array(g.nx * g.ny);
  const box: Box = { x0: g.nx, x1: -1, y0: g.ny, y1: -1 };
  for (let y = 0; y < g.ny; y++)
    for (let x = 0; x < g.nx; x++)
      for (let z = 0; z < g.nz; z++)
        if (g.data[(y * g.nz + z) * g.nx + x]) {
          sil[y * g.nx + x] = 1;
          if (x < box.x0) box.x0 = x; if (x > box.x1) box.x1 = x;
          if (y < box.y0) box.y0 = y; if (y > box.y1) box.y1 = y;
          break;
        }
  return { sil, box };
}

/** Ressemblance entre la silhouette de face de la grille et celle de la photo (0 à 1). */
function silhouetteScore(g: RGBGrid, unitH: number, c: Cutout): number {
  const { sil, box } = frontSilhouette(g);
  if (box.x1 < 0) return -1;
  const S = 48;
  let inter = 0, uni = 0;
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const u = (i + 0.5) / S, v = (j + 0.5) / S; // v = 0 en haut
      const gx = Math.floor(box.x0 + u * (box.x1 + 1 - box.x0));
      const gy = Math.floor(box.y1 + 1 - v * (box.y1 + 1 - box.y0));
      const a = sil[Math.min(box.y1, gy) * g.nx + gx] === 1;
      const px = Math.floor(c.minC + u * (c.maxC + 1 - c.minC));
      const py = Math.floor(c.minR + v * (c.maxR + 1 - c.minR));
      const b = c.mask[py * c.w + px] === 1;
      if (a && b) inter++;
      if (a || b) uni++;
    }
  const arG = (box.x1 + 1 - box.x0) / ((box.y1 + 1 - box.y0) * unitH);
  const arP = (c.maxC + 1 - c.minC) / (c.maxR + 1 - c.minR);
  return inter / Math.max(1, uni) - 0.5 * Math.abs(Math.log(arG / arP));
}

export function projectPhotoColors(src: RGBGrid, unitH: number, c: Cutout, autoOrient = true): RGBGrid {
  // 1. orientation : la face dont la silhouette ressemble le plus à la photo devient l'avant (+z)
  let best = src, bestScore = silhouetteScore(src, unitH, c), g = src;
  for (let k = 1; k < (autoOrient ? 4 : 1); k++) {
    g = rotateQuarter(g);
    const s = silhouetteScore(g, unitH, c);
    if (s > bestScore + 0.01) { bestScore = s; best = g; }
  }
  g = best;
  const { nx, ny, nz, data } = g;
  const { box } = frontSilhouette(g);
  // Les couleurs sont prélevées un peu à l'intérieur de l'objet : le bord du détourage
  // contient souvent quelques pixels du fond.
  const er = Math.max(2, Math.round(Math.min(c.maxC - c.minC, c.maxR - c.minR) * 0.015));
  const inner = new Uint8Array(c.w * c.h);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (!c.mask[y * c.w + x]) continue;
      let ok = true;
      for (let k = -er; k <= er && ok; k++) {
        const X = x + k, Y = y + k;
        if (X < 0 || X >= c.w || !c.mask[y * c.w + X]) ok = false;
        else if (Y < 0 || Y >= c.h || !c.mask[Y * c.w + x]) ok = false;
      }
      inner[y * c.w + x] = ok ? 1 : 0;
    }
  const colored = new Uint8Array(data.length);
  const out = makeGrid(nx, ny, nz);
  // exposition automatique : les zones les plus claires de l'objet approchent du blanc
  const hist = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < c.w * c.h; i++)
    if (c.mask[i]) { hist[Math.max(c.pix[i * 4], c.pix[i * 4 + 1], c.pix[i * 4 + 2])]++; total++; }
  let acc = 0, p98 = 255;
  for (let k = 255; k >= 0; k--) { acc += hist[k]; if (acc >= total * 0.02) { p98 = k; break; } }
  const gain = Math.min(1.6, Math.max(1, 240 / Math.max(1, p98)));
  const lit = (v: number) => Math.min(255, Math.round(v * gain));
  // 2. projection de la photo sur le premier voxel rencontré depuis l'avant
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++) {
      let zf = -1;
      for (let z = nz - 1; z >= 0; z--) if (data[(y * nz + z) * nx + x]) { zf = z; break; }
      if (zf < 0) continue;
      const u = (x + 0.5 - box.x0) / (box.x1 + 1 - box.x0);
      const v = (box.y1 + 1 - (y + 0.5)) / (box.y1 + 1 - box.y0);
      const pc = Math.floor(c.minC + u * (c.maxC + 1 - c.minC));
      const pr = Math.floor(c.minR + v * (c.maxR + 1 - c.minR));
      let r = 0, gg = 0, b = 0, n = 0;
      for (let rad = 1; rad <= 4 + 2 * er && !n; rad++)
        for (let oy = -rad; oy <= rad; oy++)
          for (let ox = -rad; ox <= rad; ox++) {
            const cc = pc + ox, rr = pr + oy;
            if (cc < 0 || rr < 0 || cc >= c.w || rr >= c.h || !inner[rr * c.w + cc]) continue;
            const p = (rr * c.w + cc) * 4;
            r += c.pix[p]; gg += c.pix[p + 1]; b += c.pix[p + 2]; n++;
          }
      if (!n) continue;
      const i = (y * nz + zf) * nx + x;
      out.data[i] = pack(lit(r / n), lit(gg / n), lit(b / n));
      colored[i] = 1;
    }
  // 3. les autres voxels de surface prennent la couleur de la surface colorée la plus proche
  const ext = exterior(nx, ny, nz, (i) => data[i] !== 0);
  const surf = new Uint8Array(data.length);
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const i = (y * nz + z) * nx + x;
        if (!data[i]) continue;
        const edge = x === 0 || y === 0 || z === 0 || x === nx - 1 || y === ny - 1 || z === nz - 1 ||
          ext[i - 1] || ext[i + 1] || ext[i - nx] || ext[i + nx] || ext[i - nx * nz] || ext[i + nx * nz];
        if (edge) surf[i] = 1;
      }
  //    Seules les couleurs dominantes de la face visible (> 25 %) se propagent vers l'arrière :
  //    une bande, un logo ou une visière restent à l'avant.
  const allowed = allowedColors('all');
  const bcache = new Map<number, number>();
  const bucket = (v: number) => {
    let b = bcache.get(v);
    if (b === undefined) { b = nearestColor((v >> 16) & 255, (v >> 8) & 255, v & 255, allowed, 0.35); bcache.set(v, b); }
    return b;
  };
  const freq = new Map<number, number>();
  let nCol = 0;
  for (let i = 0; i < data.length; i++) if (colored[i]) { const b = bucket(out.data[i]); freq.set(b, (freq.get(b) ?? 0) + 1); nCol++; }
  let domBucket = -1, domN = 0;
  for (const [b, n] of freq) if (n > domN) { domN = n; domBucket = b; }
  let dr = 0, dg = 0, db = 0, dn = 0;
  for (let i = 0; i < data.length; i++)
    if (colored[i] && bucket(out.data[i]) === domBucket) { const v = out.data[i]; dr += (v >> 16) & 255; dg += (v >> 8) & 255; db += v & 255; dn++; }
  const dominant = dn ? pack(Math.round(dr / dn), Math.round(dg / dn), Math.round(db / dn)) : 0;
  const spread = new Uint32Array(data.length);
  for (let i = 0; i < data.length; i++)
    if (colored[i]) spread[i] = (freq.get(bucket(out.data[i])) ?? 0) >= nCol * 0.25 || !dominant ? out.data[i] : dominant;
  const q = new Int32Array(data.length);
  let h = 0, t = 0;
  for (let i = 0; i < data.length; i++) if (colored[i]) q[t++] = i;
  while (h < t) {
    const i = q[h++];
    const x = i % nx, rz = (i - x) / nx, z = rz % nz, y = (rz - z) / nz;
    for (let dy = -1; dy <= 1; dy++)
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, Z = z + dz;
          if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
          const j = (Y * nz + Z) * nx + X;
          if (surf[j] && !out.data[j]) { out.data[j] = spread[i]; spread[j] = spread[i]; q[t++] = j; }
        }
  }
  // 4. intérieur et voxels isolés
  const needs = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) if (data[i] && !out.data[i]) needs[i] = 1;
  propagateColors(out, needs);
  return out;
}

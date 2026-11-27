import { rgbToLab } from './color';
import { exterior, makeGrid, pack, propagateColors, type RGBGrid } from './voxel';

// Reconstruction 3D sans IA, par silhouettes ("sculpture de voxels") :
// l'objet est photographié tout autour, sur fond uni, à angles réguliers.
// On part d'un bloc plein et chaque photo retire ce qui sort de la silhouette.
// Les couleurs sont ensuite projetées depuis les photos qui voient chaque face.

export interface PhotoView {
  name: string;
  w: number; h: number;
  pix: Uint8ClampedArray;
  lab: Float32Array;
  mask: Uint8Array | null;
  minR: number; maxR: number; minC: number; maxC: number;
  cx: number; area: number;
}

export async function loadPhoto(file: File, maxDim = 480): Promise<PhotoView> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const pix = ctx.getImageData(0, 0, w, h).data;
  const lab = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const L = rgbToLab(pix[i * 4], pix[i * 4 + 1], pix[i * 4 + 2]);
    lab[i * 3] = L[0]; lab[i * 3 + 1] = L[1]; lab[i * 3 + 2] = L[2];
  }
  return { name: file.name, w, h, pix, lab, mask: null, minR: 0, maxR: 0, minC: 0, maxC: 0, cx: 0, area: 0 };
}

function median(values: number[]): number {
  values.sort((a, b) => a - b);
  return values[values.length >> 1];
}

/** Détoure l'objet : tout ce qui diffère assez de la couleur du fond (mesurée sur les bords). */
export function computeMask(v: PhotoView, tolerance: number): void {
  const { w, h, lab } = v;
  const ring = Math.max(2, Math.round(Math.min(w, h) * 0.015));
  const Ls: number[] = [], As: number[] = [], Bs: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (x >= ring && y >= ring && x < w - ring && y < h - ring) continue;
      const i = (y * w + x) * 3;
      Ls.push(lab[i]); As.push(lab[i + 1]); Bs.push(lab[i + 2]);
    }
  const bl = median(Ls), ba = median(As), bb = median(Bs);
  const n = w * h;
  const fg = new Uint8Array(n);
  const t2 = tolerance * tolerance;
  for (let i = 0; i < n; i++) {
    // la luminosité compte moitié moins (ombres douces sur le fond)
    const dl = (lab[i * 3] - bl) * 0.5, da = lab[i * 3 + 1] - ba, db = lab[i * 3 + 2] - bb;
    fg[i] = dl * dl + da * da + db * db > t2 ? 1 : 0;
  }
  // ouverture morphologique légère (enlève le bruit d'un pixel)
  const er = new Uint8Array(n);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      er[i] = fg[i] & fg[i - 1] & fg[i + 1] & fg[i - w] & fg[i + w];
    }
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      fg[i] = er[i] | er[i - 1] | er[i + 1] | er[i - w] | er[i + w];
    }
  // plus grande composante connexe
  const label = new Int32Array(n).fill(-1);
  const q = new Int32Array(n);
  let bestLabel = -1, bestSize = 0, cur = 0;
  for (let s = 0; s < n; s++) {
    if (!fg[s] || label[s] >= 0) continue;
    let hd = 0, tl = 0;
    q[tl++] = s; label[s] = cur;
    while (hd < tl) {
      const i = q[hd++], x = i % w, y = (i - x) / w;
      if (x > 0 && fg[i - 1] && label[i - 1] < 0) { label[i - 1] = cur; q[tl++] = i - 1; }
      if (x < w - 1 && fg[i + 1] && label[i + 1] < 0) { label[i + 1] = cur; q[tl++] = i + 1; }
      if (y > 0 && fg[i - w] && label[i - w] < 0) { label[i - w] = cur; q[tl++] = i - w; }
      if (y < h - 1 && fg[i + w] && label[i + w] < 0) { label[i + w] = cur; q[tl++] = i + w; }
    }
    if (tl > bestSize) { bestSize = tl; bestLabel = cur; }
    cur++;
  }
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = label[i] === bestLabel && bestLabel >= 0 ? 1 : 0;
  // bouchage des trous (fond non relié au bord de l'image)
  const outside = new Uint8Array(n);
  let hd = 0, tl = 0;
  const seed = (i: number) => { if (!mask[i] && !outside[i]) { outside[i] = 1; q[tl++] = i; } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (hd < tl) {
    const i = q[hd++], x = i % w, y = (i - x) / w;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (y > 0) seed(i - w);
    if (y < h - 1) seed(i + w);
  }
  let minR = h, maxR = -1, minC = w, maxC = -1, sx = 0, area = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!outside[i]) mask[i] = 1;
      if (!mask[i]) continue;
      area++; sx += x + 0.5;
      if (y < minR) minR = y; if (y > maxR) maxR = y;
      if (x < minC) minC = x; if (x > maxC) maxC = x;
    }
  Object.assign(v, { mask, minR, maxR, minC, maxC, area, cx: area ? sx / area : w / 2 });
}

/** Aperçu : photo assombrie hors de l'objet, contour de la silhouette en orange. */
export function drawMaskPreview(v: PhotoView, cv: HTMLCanvasElement): void {
  cv.width = v.w; cv.height = v.h;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(v.w, v.h);
  const m = v.mask;
  for (let i = 0; i < v.w * v.h; i++) {
    const inside = !m || m[i];
    const edge = m && m[i] && (m[i - 1] === 0 || m[i + 1] === 0 || m[i - v.w] === 0 || m[i + v.w] === 0);
    if (edge) { img.data[i * 4] = 255; img.data[i * 4 + 1] = 122; img.data[i * 4 + 2] = 0; }
    else {
      const k = inside ? 1 : 0.25;
      img.data[i * 4] = v.pix[i * 4] * k; img.data[i * 4 + 1] = v.pix[i * 4 + 1] * k; img.data[i * 4 + 2] = v.pix[i * 4 + 2] * k;
    }
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

export interface CarveOptions { studs: number; unitH: number; direction: 'auto' | 1 | -1; brightness: number; }

/**
 * Exposition automatique : les photos sont souvent sous-exposées (ombres, éclairage
 * d'intérieur). On éclaircit pour que les zones les plus claires de l'objet
 * approchent du blanc, sans dépasser un gain de 1,6.
 */
function autoGain(views: PhotoView[]): number {
  const hist = new Uint32Array(256);
  let total = 0;
  for (const v of views) {
    if (!v.mask) continue;
    for (let i = 0; i < v.w * v.h; i++) {
      if (!v.mask[i]) continue;
      hist[Math.max(v.pix[i * 4], v.pix[i * 4 + 1], v.pix[i * 4 + 2])]++;
      total++;
    }
  }
  let acc = 0, p98 = 255;
  for (let k = 255; k >= 0; k--) { acc += hist[k]; if (acc >= total * 0.02) { p98 = k; break; } }
  return Math.min(1.6, Math.max(1, 240 / Math.max(1, p98)));
}

export interface CarveResult { grid: RGBGrid; direction: 1 | -1; }

/**
 * Reconstruction. En mode 'auto', le sens de rotation est détecté :
 * on essaie les deux et on garde celui où les photos s'accordent le mieux
 * sur la couleur de chaque point de la surface.
 */
export function carve(views: PhotoView[], o: CarveOptions): CarveResult {
  const N = views.length;
  if (N < 3) throw new Error('Il faut au moins 3 photos (idéalement 8 à 16).');
  for (const v of views) if (!v.mask || v.area < 50) throw new Error(`Objet non détecté sur « ${v.name} ». Ajuste la détection du fond.`);
  const gain = autoGain(views) * o.brightness;
  if (o.direction !== 'auto') return { grid: carveOnce(views, o, o.direction, gain).grid, direction: o.direction };
  const a = carveOnce(views, o, 1, gain), b = carveOnce(views, o, -1, gain);
  return a.inconsistency <= b.inconsistency ? { grid: a.grid, direction: 1 } : { grid: b.grid, direction: -1 };
}

function carveOnce(views: PhotoView[], o: CarveOptions, sign: 1 | -1, gain: number): { grid: RGBGrid; inconsistency: number } {
  const N = views.length;
  let incSum = 0, incN = 0;
  const cosT = views.map((_, i) => Math.cos((sign * 2 * Math.PI * i) / N));
  const sinT = views.map((_, i) => Math.sin((sign * 2 * Math.PI * i) / N));
  const H = views.map((v) => v.maxR - v.minR + 1); // hauteur de l'objet en pixels
  const bottom = views.map((v) => v.maxR + 1);
  // Axe de rotation : moyenne des centres des silhouettes (vues régulièrement espacées).
  const axis = views.reduce((a, v) => a + v.cx, 0) / N;
  let R = 0;
  views.forEach((v, k) => {
    R = Math.max(R, Math.abs(v.minC - axis) / H[k], Math.abs(v.maxC + 1 - axis) / H[k]);
  });
  const studs = o.studs;
  const s = (2 * R) / studs;
  const ny = Math.max(1, Math.round(1 / (s * o.unitH)));
  const sv = 1 / ny;
  const nx = studs, nz = studs;
  const grid = makeGrid(nx, ny, nz);
  const occ = new Uint8Array(nx * ny * nz);

  // lignes de pixel de chaque couche, pour chaque vue
  const rows = views.map((v, k) => {
    const r = new Int32Array(ny);
    for (let iy = 0; iy < ny; iy++) r[iy] = Math.floor(bottom[k] - (iy + 0.5) * sv * H[k]);
    return r;
  });
  const cols = new Int32Array(N);
  for (let iz = 0; iz < nz; iz++) {
    const Z = -R + (iz + 0.5) * s;
    for (let ix = 0; ix < nx; ix++) {
      const X = -R + (ix + 0.5) * s;
      let out = false;
      for (let k = 0; k < N; k++) {
        cols[k] = Math.floor(axis + (X * cosT[k] + Z * sinT[k]) * H[k]);
        if (cols[k] < 0 || cols[k] >= views[k].w) { out = true; break; }
      }
      if (out) continue;
      for (let iy = 0; iy < ny; iy++) {
        let inside = true;
        for (let k = 0; k < N; k++) {
          const r = rows[k][iy], v = views[k];
          if (r < 0 || r >= v.h || !v.mask![r * v.w + cols[k]]) { inside = false; break; }
        }
        if (inside) occ[(iy * nz + iz) * nx + ix] = 1;
      }
    }
  }

  // Couleurs : chaque voxel de surface est vu par les photos tournées vers lui.
  const ext = exterior(nx, ny, nz, (i) => occ[i] === 1);
  const needs = new Uint8Array(occ.length);
  const samples = new Float32Array(N * 4);
  const at = (x: number, y: number, z: number) =>
    x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : occ[(y * nz + z) * nx + x];
  for (let iy = 0; iy < ny; iy++)
    for (let iz = 0; iz < nz; iz++)
      for (let ix = 0; ix < nx; ix++) {
        const i = (iy * nz + iz) * nx + ix;
        if (!occ[i]) continue;
        needs[i] = 1;
        let nxv = 0, nzv = 0, ny_ = 0, surf = false;
        const test = (dx: number, dy: number, dz: number) => {
          const X = ix + dx, Y = iy + dy, Z = iz + dz;
          const empty = X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz || ext[(Y * nz + Z) * nx + X] === 1;
          if (empty) { nxv += dx; ny_ += dy; nzv += dz; surf = true; }
        };
        test(1, 0, 0); test(-1, 0, 0); test(0, 1, 0); test(0, -1, 0); test(0, 0, 1); test(0, 0, -1);
        if (!surf) continue;
        const nl = Math.hypot(nxv, ny_, nzv) || 1;
        const X = -R + (ix + 0.5) * s, Z = -R + (iz + 0.5) * s, Y = (iy + 0.5) * sv;
        let sr = 0, sg = 0, sb = 0, sw = 0, sq = 0, views_ = 0;
        for (let k = 0; k < N; k++) {
          const dx = -sinT[k], dz = cosT[k]; // direction vers l'appareil photo
          const wgt = (nxv * dx + nzv * dz) / nl;
          if (wgt < 0.2) continue;
          let visible = true;
          for (let t = 1; t < nx + nz; t += 0.7) {
            const px = Math.round(ix + dx * t), pz = Math.round(iz + dz * t);
            if (px < 0 || pz < 0 || px >= nx || pz >= nz) break;
            if ((px !== ix || pz !== iz) && at(px, iy, pz)) { visible = false; break; }
          }
          if (!visible) continue;
          const v = views[k];
          const c = Math.floor(axis + (X * cosT[k] + Z * sinT[k]) * H[k]);
          const r = Math.floor(bottom[k] - Y * H[k]);
          let ar = 0, ag = 0, ab = 0, an = 0;
          for (let oy = -1; oy <= 1; oy++)
            for (let ox = -1; ox <= 1; ox++) {
              const cc = c + ox, rr = r + oy;
              if (cc < 0 || rr < 0 || cc >= v.w || rr >= v.h || !v.mask![rr * v.w + cc]) continue;
              const p = (rr * v.w + cc) * 4;
              ar += v.pix[p]; ag += v.pix[p + 1]; ab += v.pix[p + 2]; an++;
            }
          if (!an) continue;
          const ww = wgt * wgt * wgt;
          const mr = ar / an, mg = ag / an, mb = ab / an;
          sr += mr * ww; sg += mg * ww; sb += mb * ww; sw += ww;
          sq += (mr * mr + mg * mg + mb * mb) * ww;
          samples[views_ * 4] = mr; samples[views_ * 4 + 1] = mg; samples[views_ * 4 + 2] = mb; samples[views_ * 4 + 3] = wgt;
          views_++;
        }
        if (views_ >= 2) {
          // écart des couleurs vues par les différentes photos pour ce point
          const m2 = (sr * sr + sg * sg + sb * sb) / (sw * sw);
          incSum += Math.max(0, sq / sw - m2);
          incN++;
        }
        if (views_ > 0) {
          // L'ombre ne fait qu'assombrir : on garde les vues où le point est le mieux éclairé
          // (parmi celles qui le voient bien de face).
          let maxLum = 0;
          for (let s = 0; s < views_; s++) {
            if (samples[s * 4 + 3] < 0.35 && views_ > 1) continue;
            maxLum = Math.max(maxLum, 0.3 * samples[s * 4] + 0.59 * samples[s * 4 + 1] + 0.11 * samples[s * 4 + 2]);
          }
          let cr = 0, cg = 0, cb = 0, cw = 0;
          for (let s = 0; s < views_; s++) {
            const lum = 0.3 * samples[s * 4] + 0.59 * samples[s * 4 + 1] + 0.11 * samples[s * 4 + 2];
            if (lum < maxLum * 0.88) continue;
            const w = samples[s * 4 + 3];
            cr += samples[s * 4] * w; cg += samples[s * 4 + 1] * w; cb += samples[s * 4 + 2] * w; cw += w;
          }
          if (cw === 0) { cr = sr; cg = sg; cb = sb; cw = sw; }
          const k = gain / cw;
          grid.data[i] = pack(Math.min(255, Math.round(cr * k)), Math.min(255, Math.round(cg * k)), Math.min(255, Math.round(cb * k)));
          needs[i] = 0;
        }
      }
  for (let i = 0; i < occ.length; i++) if (occ[i] && needs[i]) grid.data[i] = 0;
  // les voxels non vus (dessus, intérieur) prennent la couleur de leurs voisins
  const fill = new Uint8Array(occ.length);
  for (let i = 0; i < occ.length; i++) if (occ[i] && !grid.data[i]) fill[i] = 1;
  propagateColors(grid, fill);
  return { grid, inconsistency: incN ? incSum / incN : Infinity };
}

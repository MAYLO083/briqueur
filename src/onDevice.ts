import { env, pipeline, RawImage } from '@huggingface/transformers';
import type { Cutout } from './photoColor';
import { makeGrid, pack, type RGBGrid } from './voxel';

// IA embarquée : tout tourne dans le navigateur (iPhone compris), gratuitement et sans
// limite. Deux petits modèles open source, hébergés avec l'application :
//  - ISNet (détourage de l'objet, ~42 Mo)
//  - Depth Anything V2 Small (relief de la photo, ~26 Mo)
// Le volume est reconstruit à partir du relief de la face visible ; l'arrière est
// déduit par symétrie avant/arrière.

env.localModelPath = new URL('models/', document.baseURI).href;
env.allowLocalModels = true;
env.allowRemoteModels = true; // secours : téléchargement depuis Hugging Face (fichiers, sans quota)

const SEG_MODEL = 'onnx-community/ISNet-ONNX';
const DEPTH_MODEL = 'onnx-community/depth-anything-v2-small';

type Report = (msg: string) => void;
type AnyPipe = (input: unknown) => Promise<unknown>;
let segPipe: Promise<AnyPipe> | null = null;
let depthPipe: Promise<AnyPipe> | null = null;

function progress(label: string, report: Report) {
  const files = new Map<string, [number, number]>();
  return (p: { status: string; file?: string; loaded?: number; total?: number }) => {
    if (p.status !== 'progress' || !p.file || !p.total) return;
    files.set(p.file, [p.loaded ?? 0, p.total]);
    let l = 0, t = 0;
    for (const [a, b] of files.values()) { l += a; t += b; }
    if (t > 1e6) report(`${label} : téléchargement ${Math.round((100 * l) / t)} % (${Math.round(t / 1e6)} Mo, une seule fois)`);
  };
}

async function load(task: 'background-removal' | 'depth-estimation', model: string, label: string, report: Report): Promise<AnyPipe> {
  const opts = { dtype: 'q8' as const, progress_callback: progress(label, report) };
  // WebGPU (carte graphique du téléphone) si possible, sinon processeur (WASM).
  if ('gpu' in navigator) {
    try {
      return (await pipeline(task, model, { ...opts, device: 'webgpu' })) as unknown as AnyPipe;
    } catch (err) {
      console.warn(`${label} : WebGPU indisponible, passage au processeur`, err);
    }
  }
  return (await pipeline(task, model, { ...opts, device: 'wasm' })) as unknown as AnyPipe;
}

/** Réduit la photo pour accélérer le calcul. */
async function prepare(photo: Blob, maxDim: number): Promise<{ canvas: HTMLCanvasElement; img: RawImage }> {
  const bmp = await createImageBitmap(photo);
  const k = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(bmp.width * k));
  cv.height = Math.max(1, Math.round(bmp.height * k));
  cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close();
  return { canvas: cv, img: RawImage.fromCanvas(cv) };
}

export interface Analysis {
  cutout: Cutout;
  /** disparité (plus grand = plus proche), une valeur par pixel */
  depth: Float32Array;
}

/** Détourage + relief de la photo, entièrement sur l'appareil. */
export async function analyzePhoto(photo: Blob, report: Report): Promise<Analysis> {
  const t0 = performance.now();
  report('Préparation de la photo…');
  const { canvas, img } = await prepare(photo, 640);
  const w = canvas.width, h = canvas.height;

  segPipe ??= load('background-removal', SEG_MODEL, 'IA de détourage', report);
  depthPipe ??= load('depth-estimation', DEPTH_MODEL, 'IA de relief', report);
  let seg: AnyPipe, dep: AnyPipe;
  try {
    [seg, dep] = await Promise.all([segPipe, depthPipe]);
  } catch (err) {
    segPipe = depthPipe = null;
    throw err;
  }

  report("Détourage de l'objet…");
  const cut = (await seg(img)) as RawImage;
  report('Calcul du relief…');
  const dres = (await dep(img)) as { predicted_depth: { data: Float32Array; dims: number[] } };

  // masque (canal alpha du détourage, ramené à la taille de la photo)
  const alpha = alphaAt(cut, w, h);
  const mask = cleanMask(alpha, w, h);
  const pix = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  let minR = h, maxR = -1, minC = w, maxC = -1, area = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (mask[y * w + x]) {
        area++;
        if (y < minR) minR = y; if (y > maxR) maxR = y;
        if (x < minC) minC = x; if (x > maxC) maxC = x;
      }
  if (area < 100) throw new Error("Aucun objet détecté sur la photo. Essaie avec l'objet bien en entier et plus grand dans l'image.");

  const pd = dres.predicted_depth;
  const [dh, dw] = pd.dims.slice(-2);
  const depth = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      depth[y * w + x] = pd.data[Math.min(dh - 1, Math.floor((y * dh) / h)) * dw + Math.min(dw - 1, Math.floor((x * dw) / w))];

  console.info(`Analyse sur l'appareil : ${Math.round(performance.now() - t0)} ms`);
  return { cutout: { w, h, pix, mask, minR, maxR, minC, maxC }, depth };
}

function alphaAt(img: RawImage, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h);
  const ch = img.channels;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = Math.min(img.width - 1, Math.floor((x * img.width) / w));
      const sy = Math.min(img.height - 1, Math.floor((y * img.height) / h));
      out[y * w + x] = ch === 4 ? img.data[(sy * img.width + sx) * 4 + 3] : img.data[(sy * img.width + sx) * ch];
    }
  return out;
}

/** Seuil, plus grande composante, petits trous bouchés. */
function cleanMask(alpha: Uint8Array, w: number, h: number): Uint8Array {
  const n = w * h;
  const fg = new Uint8Array(n);
  for (let i = 0; i < n; i++) fg[i] = alpha[i] > 127 ? 1 : 0;
  const label = new Int32Array(n).fill(-1);
  const q = new Int32Array(n);
  let best = -1, bestSize = 0, cur = 0;
  for (let s = 0; s < n; s++) {
    if (!fg[s] || label[s] >= 0) continue;
    let hd = 0, tl = 0;
    q[tl++] = s; label[s] = cur;
    while (hd < tl) {
      const i = q[hd++], x = i % w;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb) if (j >= 0 && j < n && fg[j] && label[j] < 0) { label[j] = cur; q[tl++] = j; }
    }
    if (tl > bestSize) { bestSize = tl; best = cur; }
    cur++;
  }
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = label[i] === best && best >= 0 ? 1 : 0;
  // trous de moins de 2 % de la surface : bouchés (reflets, petits détails mal détourés)
  const seen = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (mask[s] || seen[s]) continue;
    let hd = 0, tl = 0, border = false;
    q[tl++] = s; seen[s] = 1;
    while (hd < tl) {
      const i = q[hd++], x = i % w, y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb) if (j >= 0 && j < n && !mask[j] && !seen[j]) { seen[j] = 1; q[tl++] = j; }
    }
    if (!border && tl < bestSize * 0.02) for (let k = 0; k < tl; k++) mask[q[k]] = 1;
  }
  return mask;
}

/** Distance (en pixels) de chaque pixel de l'objet au bord de la silhouette. */
function distanceToEdge(mask: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e9;
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = mask[i] ? INF : 0;
  const A = 1, B = Math.SQRT2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      let v = d[i];
      v = Math.min(v, x > 0 ? d[i - 1] + A : A, y > 0 ? d[i - w] + A : A);
      v = Math.min(v, x > 0 && y > 0 ? d[i - w - 1] + B : B, x < w - 1 && y > 0 ? d[i - w + 1] + B : B);
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      let v = d[i];
      v = Math.min(v, x < w - 1 ? d[i + 1] + A : A, y < h - 1 ? d[i + w] + A : A);
      v = Math.min(v, x < w - 1 && y < h - 1 ? d[i + w + 1] + B : B, x > 0 && y < h - 1 ? d[i + w - 1] + B : B);
      d[i] = v;
    }
  return d;
}

export interface VolumeOptions { studs: number; unitH: number; thickness: number; }

/**
 * Volume 3D : en chaque point de la silhouette, la demi-épaisseur vient du relief
 * estimé par l'IA (mélangé à un léger arrondi depuis les bords), puis l'objet est
 * rendu symétrique avant/arrière. Grille vide de couleur : les couleurs sont
 * ensuite projetées depuis la photo.
 */
export function buildVolume(a: Analysis, o: VolumeOptions): RGBGrid {
  const { cutout: c, depth } = a;
  const { w, h, mask } = c;
  const W = c.maxC + 1 - c.minC, H = c.maxR + 1 - c.minR;

  // relief normalisé (5e - 95e centiles) sur l'objet, lissé
  const vals: number[] = [];
  for (let i = 0; i < w * h; i++) if (mask[i]) vals.push(depth[i]);
  vals.sort((p, q) => p - q);
  const lo = vals[Math.floor(vals.length * 0.05)], hi = vals[Math.floor(vals.length * 0.95)];
  const span = Math.max(1e-6, hi - lo);
  const rel = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) if (mask[i]) rel[i] = Math.min(1, Math.max(0, (depth[i] - lo) / span));
  const blurred = boxBlur(rel, mask, w, h, Math.max(1, Math.round(Math.min(W, H) / 60)));

  const dist = distanceToEdge(mask, w, h);
  let dmax = 1;
  for (let i = 0; i < w * h; i++) if (dist[i] > dmax) dmax = dist[i];

  // demi-épaisseur en pixels : relief IA (70 %) + arrondi des bords (30 %)
  const half = new Float32Array(w * h);
  let hmax = 0;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i]) continue;
    const t = Math.min(1, dist[i] / dmax);
    const round = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
    const v = o.thickness * dmax * (0.7 * blurred[i] + 0.3 * round);
    half[i] = v;
    if (v > hmax) hmax = v;
  }

  const s = W / o.studs; // pixels par tenon
  const sv = s * o.unitH;
  const nx = o.studs, ny = Math.max(1, Math.round(H / sv));
  const nz = Math.max(1, 2 * Math.ceil(hmax / s) + 1);
  const g = makeGrid(nx, ny, nz);
  const WHITE = pack(200, 200, 200);
  for (let iy = 0; iy < ny; iy++) {
    const py = Math.min(h - 1, Math.floor(c.maxR + 1 - (iy + 0.5) * (H / ny)));
    for (let ix = 0; ix < nx; ix++) {
      const px = Math.min(w - 1, Math.floor(c.minC + (ix + 0.5) * s));
      const i = py * w + px;
      if (!mask[i]) continue;
      const hv = Math.max(half[i], s * 0.5); // au moins une épaisseur de pièce
      for (let iz = 0; iz < nz; iz++) {
        const zc = (iz + 0.5 - nz / 2) * s;
        if (Math.abs(zc) <= hv) g.data[(iy * nz + iz) * nx + ix] = WHITE;
      }
    }
  }
  return g;
}

function boxBlur(src: Float32Array, mask: Uint8Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) { const X = x + k; if (X >= 0 && X < w && mask[y * w + X]) { s += src[y * w + X]; n++; } }
      tmp[y * w + x] = n ? s / n : 0;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let k = -r; k <= r; k++) { const Y = y + k; if (Y >= 0 && Y < h && mask[Y * w + x]) { s += tmp[Y * w + x]; n++; } }
      out[y * w + x] = n ? s / n : 0;
    }
  return out;
}

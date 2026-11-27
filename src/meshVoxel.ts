import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { linearToSrgb } from './color';
import { makeGrid, pack, type RGBGrid } from './voxel';

// Import d'un modèle 3D (scan Polycam/Scaniverse, fichier Sketchfab, etc.)
// et conversion en voxels colorés.

export function parseGltf(data: ArrayBuffer | string): Promise<THREE.Object3D> {
  return new Promise((res, rej) => new GLTFLoader().parse(data, '', (g) => res(g.scene), rej));
}

export async function loadModelFile(file: File): Promise<THREE.Object3D> {
  const ext = file.name.split('.').pop()!.toLowerCase();
  if (ext === 'glb') return parseGltf(await file.arrayBuffer());
  if (ext === 'gltf') return parseGltf(await file.text());
  if (ext === 'obj') return new OBJLoader().parse(await file.text());
  if (ext === 'stl' || ext === 'ply') {
    const buf = await file.arrayBuffer();
    const geo = ext === 'stl' ? new STLLoader().parse(buf) : new PLYLoader().parse(buf);
    const vc = !!geo.attributes.color;
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: vc ? 0xffffff : 0xb0b0b0, vertexColors: vc }));
  }
  throw new Error(`Format .${ext} non pris en charge (utilise .glb, .gltf, .obj, .stl ou .ply)`);
}

interface TexData { data: Uint8ClampedArray; w: number; h: number; flipY: boolean; }

function textureData(tex: THREE.Texture, cache: Map<THREE.Texture, TexData | null>): TexData | null {
  if (cache.has(tex)) return cache.get(tex)!;
  let out: TexData | null = null;
  try {
    const img = tex.image as CanvasImageSource & { width: number; height: number };
    if (img && img.width && img.height) {
      const k = Math.min(1, 1024 / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, w, h);
      out = { data: ctx.getImageData(0, 0, w, h).data, w, h, flipY: tex.flipY };
    }
  } catch { out = null; }
  cache.set(tex, out);
  return out;
}

export interface MeshVoxelOptions { studs: number; unitH: number; upAxis: 'y' | 'z'; rotation: number; }

export function voxelizeObject(root: THREE.Object3D, o: MeshVoxelOptions): RGBGrid {
  root.updateMatrixWorld(true);
  const pre = new THREE.Matrix4();
  if (o.upAxis === 'z') pre.makeRotationX(-Math.PI / 2);
  const rot = new THREE.Matrix4().makeRotationY((o.rotation * Math.PI) / 180);
  const fix = rot.multiply(pre);

  // 1) Sommets transformés + boîte englobante
  const meshes: Array<{ mesh: THREE.Mesh; pos: Float32Array }> = [];
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
    const m = fix.clone().multiply(mesh.matrixWorld);
    const p = mesh.geometry.attributes.position;
    const pos = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      box.expandByPoint(v);
    }
    meshes.push({ mesh, pos });
  });
  if (!meshes.length || box.isEmpty()) throw new Error('Aucune géométrie trouvée dans le fichier.');

  const size = box.getSize(new THREE.Vector3());
  const s = Math.max(size.x, size.z) / o.studs || 1;
  const sv = s * o.unitH;
  const nx = Math.max(1, Math.ceil(size.x / s - 1e-6));
  const nz = Math.max(1, Math.ceil(size.z / s - 1e-6));
  const ny = Math.max(1, Math.ceil(size.y / sv - 1e-6));
  const N = nx * ny * nz;
  const sum = new Float32Array(N * 3);
  const cnt = new Uint32Array(N);
  const texCache = new Map<THREE.Texture, TexData | null>();
  const tmp = new THREE.Color();

  // 2) Échantillonnage des triangles
  for (const { mesh, pos } of meshes) {
    const geo = mesh.geometry;
    const index = geo.index;
    const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
    const col = geo.attributes.color as THREE.BufferAttribute | undefined;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const total = index ? index.count : pos.length / 3;
    const groups = geo.groups.length ? geo.groups : [{ start: 0, count: total, materialIndex: 0 }];
    for (const grp of groups) {
      const mat = (mats[grp.materialIndex ?? 0] ?? mats[0]) as THREE.MeshStandardMaterial;
      if (mat && mat.visible === false) continue;
      let mr = 1, mg = 1, mb = 1;
      if (mat?.color) { mat.color.getRGB(tmp, THREE.SRGBColorSpace); mr = tmp.r; mg = tmp.g; mb = tmp.b; }
      const tex = mat?.map && uv ? textureData(mat.map, texCache) : null;
      const useVC = !!(col && (mat?.vertexColors ?? true));
      const end = Math.min(total, grp.start + grp.count);
      for (let t = grp.start; t + 2 < end; t += 3) {
        const ia = index ? index.getX(t) : t, ib = index ? index.getX(t + 1) : t + 1, ic = index ? index.getX(t + 2) : t + 2;
        // coordonnées en unités de voxels
        const ax = (pos[ia * 3] - box.min.x) / s, ay = (pos[ia * 3 + 1] - box.min.y) / sv, az = (pos[ia * 3 + 2] - box.min.z) / s;
        const bx = (pos[ib * 3] - box.min.x) / s, by = (pos[ib * 3 + 1] - box.min.y) / sv, bz = (pos[ib * 3 + 2] - box.min.z) / s;
        const cx = (pos[ic * 3] - box.min.x) / s, cy = (pos[ic * 3 + 1] - box.min.y) / sv, cz = (pos[ic * 3 + 2] - box.min.z) / s;
        const L = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - bx, cy - by, cz - bz), Math.hypot(ax - cx, ay - cy, az - cz));
        const n = Math.max(1, Math.ceil(L * 2));
        for (let i = 0; i <= n; i++) {
          for (let j = 0; j <= n - i; j++) {
            const wa = i / n, wb = j / n, wc = 1 - wa - wb;
            const X = Math.min(nx - 1, Math.max(0, Math.floor(wa * ax + wb * bx + wc * cx)));
            const Y = Math.min(ny - 1, Math.max(0, Math.floor(wa * ay + wb * by + wc * cy)));
            const Z = Math.min(nz - 1, Math.max(0, Math.floor(wa * az + wb * bz + wc * cz)));
            let r = mr, g = mg, b = mb;
            if (useVC) {
              r *= linearToSrgb(wa * col!.getX(ia) + wb * col!.getX(ib) + wc * col!.getX(ic));
              g *= linearToSrgb(wa * col!.getY(ia) + wb * col!.getY(ib) + wc * col!.getY(ic));
              b *= linearToSrgb(wa * col!.getZ(ia) + wb * col!.getZ(ib) + wc * col!.getZ(ic));
            }
            if (tex) {
              let u = wa * uv!.getX(ia) + wb * uv!.getX(ib) + wc * uv!.getX(ic);
              let w = wa * uv!.getY(ia) + wb * uv!.getY(ib) + wc * uv!.getY(ic);
              u -= Math.floor(u); w -= Math.floor(w);
              const px = Math.min(tex.w - 1, Math.floor(u * tex.w));
              const py = Math.min(tex.h - 1, Math.floor((tex.flipY ? 1 - w : w) * tex.h));
              const k = (py * tex.w + px) * 4;
              r *= tex.data[k] / 255; g *= tex.data[k + 1] / 255; b *= tex.data[k + 2] / 255;
            }
            const vi = (Y * nz + Z) * nx + X;
            sum[vi * 3] += r; sum[vi * 3 + 1] += g; sum[vi * 3 + 2] += b;
            cnt[vi]++;
          }
        }
      }
    }
  }

  const grid = makeGrid(nx, ny, nz);
  for (let i = 0; i < N; i++) {
    if (!cnt[i]) continue;
    const k = 255 / cnt[i];
    grid.data[i] = pack(Math.round(sum[i * 3] * k), Math.round(sum[i * 3 + 1] * k), Math.round(sum[i * 3 + 2] * k));
  }
  return grid;
}

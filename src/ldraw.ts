import * as THREE from 'three';
import { LDrawLoader } from 'three/addons/loaders/LDrawLoader.js';
import { LDrawConditionalLineMaterial } from 'three/addons/materials/LDrawConditionalLineMaterial.js';
import type { Placement } from './model.ts';

// Pièces 3D réelles (bibliothèque LDraw), chargées à la demande et mises en cache.

const BASE = new URL('ldraw/', document.baseURI).href;
let loaderP: Promise<LDrawLoader> | null = null;
const packed = new Map<string, Promise<string>>();
const groups = new Map<string, Promise<THREE.Group>>();

function getLoader(): Promise<LDrawLoader> {
  loaderP ??= (async () => {
    const l = new LDrawLoader();
    l.setConditionalLineMaterial(LDrawConditionalLineMaterial);
    l.smoothNormals = true;
    l.setPartsLibraryPath(BASE);
    await l.preloadMaterials(`${BASE}LDConfig.ldr`);
    return l;
  })();
  return loaderP;
}

function packedText(id: string): Promise<string> {
  let p = packed.get(id);
  if (!p) {
    p = fetch(`${BASE}parts/${id.toLowerCase()}.mpd`)
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => {
        if (!t.startsWith('0 FILE')) { packed.delete(id); throw new Error(`Pièce ${id} introuvable`); }
        return t;
      });
    packed.set(id, p);
  }
  return p;
}

/** Une pièce dans une couleur, en coordonnées LDraw (y vers le bas). */
export function partGroup(id: string, color: number): Promise<THREE.Group> {
  const key = `${id}|${color}`;
  let g = groups.get(key);
  if (!g) {
    g = (async () => {
      const [l, text] = await Promise.all([getLoader(), packedText(id)]);
      const main = `0 FILE main_${key.replace('|', '_')}.ldr\n1 ${color} 0 0 0 1 0 0 0 1 0 0 0 1 ${id.toLowerCase()}.dat\n\n${text}`;
      return new Promise<THREE.Group>((res, rej) => l.parse(main, res, rej));
    })();
    groups.set(key, g);
  }
  return g;
}

/** Au-delà de ce nombre de pièces, on n'affiche pas les traits de contour (illisibles et coûteux). */
export const BIG_MODEL = 600;
export function hideLines(o: THREE.Object3D): void {
  o.traverse((c) => { if ((c as THREE.LineSegments).isLineSegments) c.visible = false; });
}

const tmp = new THREE.Matrix4();
/** Copie de la pièce placée selon sa matrice LDraw. */
export async function placeObject(p: Placement): Promise<THREE.Object3D> {
  const g = (await partGroup(p.part, p.color)).clone();
  const m = p.m;
  tmp.set(m[0], m[1], m[2], m[9], m[3], m[4], m[5], m[10], m[6], m[7], m[8], m[11], 0, 0, 0, 1);
  g.applyMatrix4(tmp);
  g.userData.placement = p;
  return g;
}

/** Préchargement (pour afficher les étapes sans attente). */
export function preload(placements: Placement[]): Promise<unknown> {
  const keys = new Set(placements.map((p) => `${p.part}|${p.color}`));
  return Promise.all([...keys].map((k) => { const [id, c] = k.split('|'); return partGroup(id, Number(c)); }));
}

// ---------------------------------------------------------------------------
// Vignettes des pièces (comme dans les notices) : petit rendu 3D en image.

let thumbRenderer: THREE.WebGLRenderer | null = null;
const thumbs = new Map<string, Promise<string>>();

/** Rendu d'objets (coordonnées LDraw) en image PNG transparente, vue avant-gauche plongeante. */
function renderImage(objects: THREE.Object3D[], w: number, h: number): string {
  thumbRenderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const r = thumbRenderer;
  r.setPixelRatio(1);
  r.setSize(w, h, false);
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a96a8, 2.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-1, 2.2, 1.6);
  scene.add(sun);
  const holder = new THREE.Group();
  holder.rotation.x = Math.PI; // LDraw : y vers le bas, avant vers -z
  for (const o of objects) holder.add(o);
  scene.add(holder);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const c = box.getCenter(new THREE.Vector3());
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  const cam = new THREE.PerspectiveCamera(24, w / h, 1, 1e5);
  const fov = (cam.fov * Math.PI) / 180;
  const fit = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * cam.aspect));
  const dist = (radius * 1.05) / Math.sin(fit / 2);
  cam.position.copy(c).addScaledVector(new THREE.Vector3(-1, 0.85, 1.3).normalize(), dist);
  cam.near = dist / 50; cam.far = dist * 10;
  cam.updateProjectionMatrix();
  cam.lookAt(c);
  r.render(scene, cam);
  return r.domElement.toDataURL('image/png');
}

export function partThumb(id: string, color: number, size = 160): Promise<string> {
  const key = `${id}|${color}|${size}`;
  let t = thumbs.get(key);
  if (!t) {
    t = partGroup(id, color).then((g) => renderImage([g.clone()], size, size));
    thumbs.set(key, t);
  }
  return t;
}

/** Image d'un modèle complet (vignette du catalogue). */
export async function modelImage(placements: Placement[], w = 480, h = 360): Promise<string> {
  const objs = await Promise.all(placements.map((p) => placeObject(p)));
  if (placements.length > BIG_MODEL) objs.forEach(hideLines);
  return renderImage(objs, w, h);
}

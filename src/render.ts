import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Brick } from './bricks';
import { PALETTE } from './palette';

// Aperçu 3D : chaque pièce est dessinée à ses vraies proportions
// (1 tenon = 8 mm de large, brique = 9,6 mm, plaque = 3,2 mm de haut).

const STUD_R = 0.3, STUD_H = 0.18;

interface Batch { mesh: THREE.InstancedMesh; offsets: number[]; colors: THREE.Color[]; }

export class Viewer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
  readonly controls: OrbitControls;
  private root = new THREE.Group();
  private batches: Batch[] = [];
  private coveredStuds: Array<Array<[number, number, number, number]>> = [];
  private layerExtras = new THREE.Group();
  private material = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0 });
  private studGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 14);
  private sun: THREE.DirectionalLight;
  private ground: THREE.Mesh;
  private layers: Brick[][] = [];
  private nx = 0; private nz = 0; private unitH = 1.2;

  constructor(private el: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(this.renderer.domElement);
    this.scene.background = new THREE.Color(0xeef1f5);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6));
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.sun, this.sun.target);
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0xdfe3ea, roughness: 1 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground, this.root, this.layerExtras);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = () => { this.controls.update(); this.renderer.render(this.scene, this.camera); requestAnimationFrame(loop); };
    loop();
  }

  private resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private clear() {
    for (const b of this.batches) { b.mesh.geometry !== this.studGeo && b.mesh.geometry.dispose(); b.mesh.dispose(); }
    this.batches = [];
    this.root.clear();
    this.clearExtras();
  }

  private clearExtras() {
    this.layerExtras.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry && m.geometry !== this.studGeo) m.geometry.dispose();
      if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
    });
    this.layerExtras.clear();
  }

  private pos(b: Brick, out: THREE.Vector3) {
    return out.set(b.x + b.w / 2 - this.nx / 2, b.y * this.unitH + this.unitH / 2, b.z + b.d / 2 - this.nz / 2);
  }

  setBuild(layers: Brick[][], nx: number, nz: number, unitH: number) {
    this.clear();
    this.layers = layers; this.nx = nx; this.nz = nz; this.unitH = unitH;
    const L = layers.length;
    const occ = layers.map((layer) => {
      const o = new Uint8Array(nx * nz);
      for (const b of layer) for (let dz = 0; dz < b.d; dz++) for (let dx = 0; dx < b.w; dx++) o[(b.z + dz) * nx + b.x + dx] = 1;
      return o;
    });
    // regroupement des pièces par dimension, dans l'ordre des couches
    const groups = new Map<string, Brick[]>();
    for (const layer of layers) for (const b of layer) {
      const k = `${b.w}x${b.d}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(b);
    }
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    const makeBatch = (geo: THREE.BufferGeometry, items: Array<{ y: number; m: THREE.Matrix4; c: THREE.Color }>) => {
      const mesh = new THREE.InstancedMesh(geo, this.material, Math.max(1, items.length));
      mesh.castShadow = true; mesh.receiveShadow = true;
      const offsets = new Array(L + 1).fill(0);
      items.forEach((it, i) => { mesh.setMatrixAt(i, it.m); mesh.setColorAt(i, it.c); });
      let j = 0;
      for (let l = 0; l <= L; l++) { while (j < items.length && items[j].y < l) j++; offsets[l] = j; }
      mesh.count = items.length;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.batches.push({ mesh, offsets, colors: items.map((it) => it.c) });
    };
    const colorOf = (c: number) => new THREE.Color().setRGB(PALETTE[c].rgb[0] / 255, PALETTE[c].rgb[1] / 255, PALETTE[c].rgb[2] / 255, THREE.SRGBColorSpace);
    for (const [k, list] of groups) {
      const [w, d] = k.split('x').map(Number);
      const geo = new THREE.BoxGeometry(w - 0.04, unitH - 0.02, d - 0.04);
      makeBatch(geo, list.map((b) => ({ y: b.y, m: new THREE.Matrix4().setPosition(this.pos(b, v)), c: colorOf(b.color) })));
    }
    // tenons visibles (non recouverts par la couche du dessus)
    const studs: Array<{ y: number; m: THREE.Matrix4; c: THREE.Color }> = [];
    this.coveredStuds = layers.map(() => []);
    for (let y = 0; y < L; y++) for (const b of layers[y]) {
      const c = colorOf(b.color);
      for (let dz = 0; dz < b.d; dz++) for (let dx = 0; dx < b.w; dx++) {
        const X = b.x + dx + 0.5 - nx / 2, Y = (y + 1) * unitH + STUD_H / 2 - 0.01, Z = b.z + dz + 0.5 - nz / 2;
        const covered = y + 1 < L && occ[y + 1][(b.z + dz) * nx + b.x + dx];
        if (covered) this.coveredStuds[y].push([X, Y, Z, b.color]);
        else studs.push({ y, m: m4.clone().setPosition(X, Y, Z), c });
      }
    }
    makeBatch(this.studGeo, studs);
    // lumière, sol et caméra adaptés à la taille du modèle
    const height = L * unitH;
    const size = Math.max(nx, nz, height);
    this.ground.scale.setScalar(size * 1.6);
    this.sun.position.set(size * 0.8, height + size * 1.2, size * 1.0);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -size * 1.2; sc.right = sc.top = size * 1.2; sc.near = 0.1; sc.far = size * 5;
    sc.updateProjectionMatrix();
    this.controls.target.set(0, height / 2, 0);
    this.camera.position.set(size * 0.7, height / 2 + size * 0.6, size * 1.85);
    this.camera.far = size * 20;
    this.camera.updateProjectionMatrix();
    this.showLayer(null);
  }

  /** null = modèle complet ; sinon couches 0..layer, la couche courante mise en avant. */
  showLayer(layer: number | null) {
    this.clearExtras();
    const L = this.layers.length;
    for (const b of this.batches) {
      const upto = layer === null ? b.offsets[L] : b.offsets[layer + 1];
      const from = layer === null ? 0 : b.offsets[layer];
      b.mesh.count = upto;
      const tmp = new THREE.Color(), white = new THREE.Color(1, 1, 1);
      for (let i = 0; i < upto; i++) {
        if (i < from) b.mesh.setColorAt(i, tmp.copy(b.colors[i]).lerp(white, 0.6));
        else b.mesh.setColorAt(i, b.colors[i]);
      }
      if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true;
    }
    if (layer === null || !this.layers[layer]) return;
    // tenons de la couche courante qui seront recouverts plus tard
    const cs = this.coveredStuds[layer];
    if (cs.length) {
      const mesh = new THREE.InstancedMesh(this.studGeo, this.material, cs.length);
      const m = new THREE.Matrix4(), c = new THREE.Color();
      cs.forEach(([x, y, z, col], i) => {
        mesh.setMatrixAt(i, m.setPosition(x, y, z));
        const p = PALETTE[col].rgb;
        mesh.setColorAt(i, c.setRGB(p[0] / 255, p[1] / 255, p[2] / 255, THREE.SRGBColorSpace));
      });
      mesh.castShadow = true;
      this.layerExtras.add(mesh);
    }
    // contour orange des pièces à poser
    const pts: number[] = [];
    const v = new THREE.Vector3();
    for (const b of this.layers[layer]) {
      this.pos(b, v);
      const x0 = v.x - b.w / 2 + 0.02, x1 = v.x + b.w / 2 - 0.02, z0 = v.z - b.d / 2 + 0.02, z1 = v.z + b.d / 2 - 0.02;
      const y0 = v.y - this.unitH / 2 + 0.01, y1 = v.y + this.unitH / 2 - 0.01;
      const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (let i = 0; i < 4; i++) {
        const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
        pts.push(ax, y1, az, bx, y1, bz, ax, y0, az, bx, y0, bz, ax, y0, az, ax, y1, az);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.layerExtras.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xff7a00 })));
  }

  snapshot(): string { return this.renderer.domElement.toDataURL('image/png'); }
}

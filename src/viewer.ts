import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BIG_MODEL, hideLines, partGroup, placeObject } from './ldraw.ts';
import type { Placement, Step } from './model.ts';

// Vue 3D d'une notice : toutes les pièces jusqu'à l'étape en cours ;
// les pièces de l'étape arrivent par le haut et se posent à leur place.

const VIEW_DIR = new THREE.Vector3(-1, 0.85, 1.3).normalize(); // avant-gauche, vue plongeante

export class StepViewer {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 1, 50000);
  private controls: OrbitControls;
  private holder = new THREE.Group();
  private objects: THREE.Object3D[][] = [];
  private shown = -1;
  private anim: Array<{ o: THREE.Object3D; y: number; t0: number; delay: number }> = [];
  private disposed = false;
  private token = 0;
  /** grands modèles : pièces des étapes terminées dessinées en lots (une copie GPU par référence et couleur) */
  private batches: Array<{ mesh: THREE.InstancedMesh; steps: number[] }> = [];

  constructor(private el: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.setClearColor(0x000000, 0);
    el.appendChild(this.renderer.domElement);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a96a8, 2.3));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-300, 800, 600);
    this.scene.add(sun);
    this.holder.rotation.x = Math.PI; // LDraw : y vers le bas, avant vers -z
    this.scene.add(this.holder);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = (t: number) => {
      if (this.disposed) return;
      this.animate(t);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.objects.length) this.frame(false);
  }

  /** Charge toutes les pièces du modèle (cachées), puis cadre la caméra sur le modèle fini. */
  async setModel(steps: Step[]): Promise<void> {
    const token = ++this.token;
    this.holder.clear();
    this.objects = [];
    this.shown = -1;
    const objs = await Promise.all(steps.map((s) => Promise.all(s.add.map((p: Placement) => placeObject(p)))));
    if (token !== this.token) return;
    this.objects = objs;
    this.batches = [];
    if (objs.flat().length > BIG_MODEL) {
      objs.flat().forEach(hideLines);
      await this.buildBatches(steps);
      if (token !== this.token) return;
    }
    for (const list of objs) for (const o of list) { o.visible = false; this.holder.add(o); }
    this.frame(true);
  }

  /** Regroupe les pièces identiques (même référence, même couleur) en un seul objet instancié. */
  private async buildBatches(steps: Step[]) {
    const groups = new Map<string, Array<{ p: Placement; s: number }>>();
    steps.forEach((st, s) => st.add.forEach((p) => {
      const k = `${p.part}|${p.color}`;
      (groups.get(k) ?? groups.set(k, []).get(k)!).push({ p, s });
    }));
    const pm = new THREE.Matrix4(), im = new THREE.Matrix4();
    for (const [key, list] of groups) {
      const [id, color] = key.split('|');
      const tpl = await partGroup(id, Number(color));
      tpl.updateMatrixWorld(true);
      tpl.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (!mesh.isMesh) return;
        const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
        list.forEach(({ p }, i) => {
          const m = p.m;
          pm.set(m[0], m[1], m[2], m[9], m[3], m[4], m[5], m[10], m[6], m[7], m[8], m[11], 0, 0, 0, 1);
          inst.setMatrixAt(i, im.multiplyMatrices(pm, mesh.matrixWorld));
        });
        inst.count = 0;
        inst.frustumCulled = false;
        this.holder.add(inst);
        this.batches.push({ mesh: inst, steps: list.map((e) => e.s) }); // déjà dans l'ordre des étapes
      });
    }
  }

  private fly: { p0: THREE.Vector3; p1: THREE.Vector3; c0: THREE.Vector3; c1: THREE.Vector3; t0: number } | null = null;

  /** Cadre la caméra sur ce qui est construit (comme les notices, qui zooment au début). */
  private frame(reset: boolean, smooth = false) {
    this.holder.updateMatrixWorld(true);
    const all = new THREE.Box3(), vis = new THREE.Box3();
    this.objects.forEach((list, s) => list.forEach((o) => {
      all.expandByObject(o);
      if (s <= this.shown) vis.expandByObject(o);
    }));
    const full = all.getBoundingSphere(new THREE.Sphere());
    const box = vis.isEmpty() ? all : vis;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, full.radius * 0.45);
    const c = box.getCenter(new THREE.Vector3());
    const fov = (this.camera.fov * Math.PI) / 180;
    const fit = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * this.camera.aspect));
    const dist = (radius * 1.15) / Math.sin(fit / 2);
    const dir = reset ? VIEW_DIR.clone() : this.camera.position.clone().sub(this.controls.target).normalize();
    const pos = c.clone().addScaledVector(dir, dist);
    const fullDist = (full.radius * 1.15) / Math.sin(fit / 2);
    this.camera.near = fullDist / 60;
    this.camera.far = fullDist * 10;
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = dist * 0.35;
    this.controls.maxDistance = fullDist * 2.5;
    if (smooth) {
      this.fly = { p0: this.camera.position.clone(), p1: pos, c0: this.controls.target.clone(), c1: c, t0: performance.now() };
    } else {
      this.fly = null;
      this.controls.target.copy(c);
      this.camera.position.copy(pos);
    }
  }

  private applyVisibility() {
    if (this.batches.length) {
      // étapes terminées : en lots ; étape en cours : pièces séparées (pour l'animation)
      this.objects.forEach((list, s) => list.forEach((o) => { o.visible = s === this.shown; }));
      for (const b of this.batches) {
        let n = 0;
        while (n < b.steps.length && b.steps[n] < this.shown) n++;
        b.mesh.count = n;
      }
      return;
    }
    this.objects.forEach((list, s) => list.forEach((o) => { o.visible = s <= this.shown; }));
  }

  /** Affiche jusqu'à l'étape `index` (-1 = rien, Infinity = modèle complet). */
  showStep(index: number, animate = true) {
    const prev = this.shown;
    this.shown = Math.min(index, this.objects.length - 1);
    this.anim = [];
    this.objects.forEach((list) => list.forEach((o) => {
      const p = o.userData.placement as Placement;
      o.position.y = p.m[10]; // position finale
    }));
    this.applyVisibility();
    this.frame(prev < 0, prev >= 0);
    if (animate && this.shown >= 0 && this.shown === prev + 1) {
      const now = performance.now();
      this.objects[this.shown].forEach((o, k) => {
        this.anim.push({ o, y: (o.userData.placement as Placement).m[10], t0: now, delay: k * 90 });
        o.position.y -= 120; // au-dessus (y LDraw vers le bas)
      });
    }
  }

  private animate(t: number) {
    if (this.fly) {
      const k = Math.min(1, (t - this.fly.t0) / 550);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.camera.position.lerpVectors(this.fly.p0, this.fly.p1, e);
      this.controls.target.lerpVectors(this.fly.c0, this.fly.c1, e);
      if (k >= 1) this.fly = null;
    }
    if (!this.anim.length) return;
    let done = true;
    for (const a of this.anim) {
      const k = Math.min(1, Math.max(0, (t - a.t0 - a.delay) / 380));
      const e = 1 - Math.pow(1 - k, 3);
      a.o.position.y = a.y - 120 * (1 - e);
      if (k < 1) done = false;
    }
    if (done) this.anim = [];
  }

  resetView() { this.frame(true); }

  /** Image du modèle (étape affichée), pour une vignette. */
  snapshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  dispose() {
    this.disposed = true;
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

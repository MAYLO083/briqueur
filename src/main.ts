import type * as THREE from 'three';
import { buildBricks, partsList, UNIT_HEIGHT, type BuildResult, type Unit } from './bricks';
import { demoHelmet } from './demo';
import { photoTo3D, PROVIDERS } from './ai3d';
import { loadCutout, projectPhotoColors, type Cutout } from './photoColor';
import { analyzePhoto, buildVolume, type Analysis } from './onDevice';
import { loadModelFile, parseGltf, voxelizeObject } from './meshVoxel';
import { allowedColors, PALETTE } from './palette';
import { drawPlan } from './plan';
import { Viewer } from './render';
import { carve, computeMask, drawMaskPreview, loadPhoto, type PhotoView } from './silhouette';
import { crop, hollow, quantize, smoothColors, solidify, type PalGrid, type RGBGrid } from './voxel';

type Source =
  | { kind: 'demo' }
  | { kind: 'photos'; views: PhotoView[] }
  | { kind: 'model'; obj: THREE.Object3D; name: string; cutout?: Cutout }
  | { kind: 'single'; analysis: Analysis };

/** Le modèle a-t-il ses propres couleurs (texture, couleurs de sommets ou matériaux variés) ? */
function hasOwnColors(obj: THREE.Object3D): boolean {
  let found = false;
  const colors = new Set<string>();
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (m.geometry.attributes.color) found = true;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      const sm = mat as THREE.MeshStandardMaterial;
      if (sm.map) found = true;
      if (sm.color) colors.add(sm.color.getHexString());
    }
  });
  return found || colors.size > 1;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const viewer = new Viewer($('viewer'));
let source: Source | null = null;
let result: (BuildResult & { unit: Unit; grid: PalGrid }) | null = null;

const status = (msg: string, error = false) => {
  const el = $('status');
  el.textContent = msg;
  el.classList.toggle('error', error);
};
const tick = () => new Promise((r) => setTimeout(r, 30));
const setSource = (s: Source | null, label?: string) => {
  source = s;
  $<HTMLButtonElement>('generate').disabled = !s;
  $('orient').classList.toggle('hidden', s?.kind !== 'model');
  if (label) status(label);
};

// --- onglets de source
document.querySelectorAll<HTMLButtonElement>('.tabs .tab').forEach((t) =>
  t.addEventListener('click', () => {
    document.querySelectorAll('.tabs .tab').forEach((x) => x.classList.toggle('active', x === t));
    document.querySelectorAll<HTMLElement>('.pane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== t.dataset.tab));
  }),
);

$('loadDemo').addEventListener('click', () => { setSource({ kind: 'demo' }, 'Casque de démo prêt.'); generate(); });

// --- 1 photo + IA
let aiPhoto: File | null = null;
const providerSel = $<HTMLSelectElement>('aiProvider');
providerSel.innerHTML = `<option value="auto">Automatique (la meilleure disponible)</option>` +
  PROVIDERS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
const updateAiNote = () => {
  const p = PROVIDERS.find((x) => x.id === providerSel.value);
  $('aiNote').textContent = p ? p.note : "Essaie TRELLIS 2, puis Hunyuan3D 2, puis Stable Fast 3D si l'une est saturée.";
};
providerSel.addEventListener('change', updateAiNote);
updateAiNote();
const tokenInput = $<HTMLInputElement>('hfToken');
try { tokenInput.value = localStorage.getItem('briqueur.hfToken') ?? ''; } catch { /* stockage indisponible */ }
tokenInput.addEventListener('change', () => {
  try { localStorage.setItem('briqueur.hfToken', tokenInput.value.trim()); } catch { /* stockage indisponible */ }
});
const onAiPhoto = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const f = input.files?.[0];
  input.value = '';
  if (!f) return;
  aiPhoto = f;
  const img = $<HTMLImageElement>('aiPreview');
  if (img.src) URL.revokeObjectURL(img.src);
  img.src = URL.createObjectURL(f);
  img.classList.remove('hidden');
  $<HTMLButtonElement>('aiRun').disabled = false;
  status('Photo prête. Clique sur « Créer le modèle 3D avec l\'IA ».');
};
$('aiCamera').addEventListener('change', onAiPhoto);
$('aiLibrary').addEventListener('change', onAiPhoto);
const aiMode = $<HTMLSelectElement>('aiMode');
const updateAiMode = () => {
  const device = aiMode.value === 'device';
  $('deviceOpts').classList.toggle('hidden', !device);
  $('cloudOpts').classList.toggle('hidden', device);
  $('aiPrivacy').textContent = device
    ? "La photo ne quitte pas ton appareil. Conseil : l'objet entier, bien éclairé, photographié de face ou de trois quarts."
    : "La photo est envoyée à Hugging Face uniquement pour le calcul. Conseil : l'objet entier, bien éclairé, sur un fond simple.";
};
aiMode.addEventListener('change', updateAiMode);
updateAiMode();
$('thick').addEventListener('change', () => { if (source?.kind === 'single') generate(); });

$('aiRun').addEventListener('click', async () => {
  if (!aiPhoto) return;
  const btn = $<HTMLButtonElement>('aiRun');
  btn.disabled = true;
  $<HTMLButtonElement>('generate').disabled = true;
  try {
    const t0 = performance.now();
    if (aiMode.value === 'device') {
      const analysis = await analyzePhoto(aiPhoto, (m) => status(m));
      setSource({ kind: 'single', analysis }, `Photo analysée sur ton appareil en ${Math.round((performance.now() - t0) / 1000)} s.`);
      await generate();
      return;
    }
    const { glb, provider, cutout } = await photoTo3D(aiPhoto, providerSel.value, tokenInput.value.trim(), (m) => status(m));
    const obj = await parseGltf(glb);
    let cut: Cutout | undefined;
    if (!hasOwnColors(obj)) {
      status('Application des couleurs de la photo…');
      cut = (await loadCutout(cutout, aiPhoto)) ?? undefined;
    }
    $<HTMLSelectElement>('upAxis').value = 'y';
    $<HTMLSelectElement>('rotation').value = '0';
    setSource({ kind: 'model', obj, name: `IA (${provider.name})`, cutout: cut },
      `Modèle 3D créé par ${provider.name} en ${Math.round((performance.now() - t0) / 1000)} s.`);
    await generate();
  } catch (err) {
    console.error(err);
    status((err as Error).message, true);
  } finally {
    btn.disabled = !aiPhoto;
    $<HTMLButtonElement>('generate').disabled = !source;
  }
});

// --- photos 360°
let photos: PhotoView[] = [];
const refreshMasks = () => {
  const tol = Number($<HTMLInputElement>('tol').value);
  const box = $('thumbs');
  box.innerHTML = '';
  photos.forEach((v, i) => {
    computeMask(v, tol);
    const fig = document.createElement('figure');
    const cv = document.createElement('canvas');
    drawMaskPreview(v, cv);
    const cap = document.createElement('figcaption');
    cap.textContent = `${i + 1} · ${Math.round((360 * i) / photos.length)}°`;
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '×';
    del.title = 'Retirer cette photo';
    del.addEventListener('click', () => { photos.splice(i, 1); refreshMasks(); updatePhotoSource(); });
    fig.append(cv, cap, del);
    box.append(fig);
  });
};
const updatePhotoSource = () => {
  const n = photos.length;
  $('photoCount').textContent = n === 0 ? 'Aucune photo' : n < 3 ? `${n} photo(s) — il en faut au moins 3` : `${n} photos${n < 8 ? ' (8 à 16 donnent un meilleur résultat)' : ''}`;
  $('photoClear').classList.toggle('hidden', n === 0);
  if (n >= 3) setSource({ kind: 'photos', views: photos }, `${n} photos prêtes. Vérifie que le contour orange suit bien l'objet.`);
  else setSource(null, n ? 'Ajoute encore des photos (au moins 3).' : '');
};
const addPhotos = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const files = [...(input.files ?? [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  input.value = ''; // permet de rajouter la même photo / de relancer l'appareil photo
  if (!files.length) return;
  status(`Lecture de ${files.length} photo(s)…`);
  try {
    for (const f of files) photos.push(await loadPhoto(f));
    refreshMasks();
    updatePhotoSource();
  } catch (err) {
    status(`Impossible de lire les photos : ${(err as Error).message}`, true);
  }
};
$('photoInput').addEventListener('change', addPhotos);
$('photoCamera').addEventListener('change', addPhotos);
$('photoClear').addEventListener('click', () => { photos = []; refreshMasks(); updatePhotoSource(); });
let tolTimer = 0;
$('tol').addEventListener('input', () => {
  clearTimeout(tolTimer);
  tolTimer = window.setTimeout(() => photos.length && refreshMasks(), 120);
});

// --- modèle 3D
$<HTMLInputElement>('modelInput').addEventListener('change', async (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  status(`Lecture de ${f.name}…`);
  try {
    const obj = await loadModelFile(f);
    $('modelName').textContent = f.name;
    setSource({ kind: 'model', obj, name: f.name }, `${f.name} chargé.`);
  } catch (err) {
    status(`Impossible de lire le fichier : ${(err as Error).message}`, true);
  }
});

// --- réglages
$('studs').addEventListener('input', () => { $('studsOut').textContent = $<HTMLInputElement>('studs').value; });
$('generate').addEventListener('click', () => generate());

async function generate() {
  if (!source) return;
  const studs = Number($<HTMLInputElement>('studs').value);
  const unit = $<HTMLSelectElement>('unit').value as Unit;
  const thickness = Number($<HTMLSelectElement>('fill').value);
  const colorMode = $<HTMLSelectElement>('colors').value as 'all' | 'common';
  const unitH = UNIT_HEIGHT[unit];
  const btn = $<HTMLButtonElement>('generate');
  btn.disabled = true;
  try {
    status('Analyse de la forme…');
    await tick();
    const t0 = performance.now();
    let g: RGBGrid;
    let note = '';
    if (source.kind === 'demo') g = demoHelmet(studs, unitH);
    else if (source.kind === 'single') {
      g = buildVolume(source.analysis, { studs, unitH, thickness: Number($<HTMLInputElement>('thick').value) });
      g = projectPhotoColors(g, unitH, source.analysis.cutout, false);
    }
    else if (source.kind === 'photos') {
      const dirSel = $<HTMLSelectElement>('direction').value;
      const res = carve(source.views, { studs, unitH, direction: dirSel === 'auto' ? 'auto' : (Number(dirSel) as 1 | -1), brightness: Number($<HTMLInputElement>('bright').value) });
      g = res.grid;
      note = dirSel === 'auto' ? ` Sens de rotation détecté : sens ${res.direction === 1 ? 1 : 2}.` : '';
    }
    else { g = voxelizeObject(source.obj, { studs, unitH, upAxis: $<HTMLSelectElement>('upAxis').value as 'y' | 'z', rotation: Number($<HTMLSelectElement>('rotation').value) });
      solidify(g);
      if (source.cutout) g = projectPhotoColors(g, unitH, source.cutout);
    }
    if (thickness > 0) hollow(g, thickness);
    g = crop(g);
    status('Choix des couleurs et des pièces…');
    await tick();
    // Photos et scans : l'éclairage assombrit certaines faces, on tolère donc l'écart de luminosité.
    const pg = quantize(g, allowedColors(colorMode), source.kind === 'demo' ? 1 : 0.35);
    if ($<HTMLInputElement>('smooth').checked) smoothColors(pg);
    const r = buildBricks(pg);
    if (!r.bricks.length) throw new Error('Aucune pièce générée.');
    result = { ...r, unit, grid: pg };
    viewer.setBuild(r.layers, pg.nx, pg.nz, unitH);
    $('empty').classList.add('hidden');
    showResult();
    // Sur téléphone, la vue 3D est sous les réglages : on y descend.
    if (window.innerWidth < 860) $('viewer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    status(`Terminé en ${((performance.now() - t0) / 1000).toFixed(1)} s.${note}`);
  } catch (err) {
    console.error(err);
    status((err as Error).message, true);
  } finally {
    btn.disabled = !source;
  }
}

function partsTable(lines: ReturnType<typeof partsList>) {
  const rows = lines.map((l) => {
    const c = PALETTE[l.color];
    return `<tr><td><span class="sw" style="background:#${c.hex}"></span>${l.name}</td><td>${c.name}</td><td class="ref">${l.part} · coul. ${c.id}</td><td class="n">×${l.qty}</td></tr>`;
  });
  return `<table><thead><tr><th>Pièce</th><th>Couleur</th><th>Réf.</th><th class="n">Qté</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function showResult() {
  if (!result) return;
  const { layers, bricks, unit, grid, loose, components } = result;
  const h = unit === 'brick' ? 0.96 : 0.32;
  const colors = new Set(bricks.map((b) => b.color)).size;
  const solid = components === 1
    ? '<span class="ok">✔ Toutes les pièces tiennent ensemble.</span>'
    : `<span class="warn">⚠ ${loose} pièce(s) ne sont pas reliées au reste (${components} blocs séparés). Il faudra les coller ou les fixer autrement.</span>`;
  $('stats').innerHTML = `
    <div><b>${bricks.length}</b> pièces · <b>${colors}</b> couleurs · <b>${layers.length}</b> couches</div>
    <div>Taille réelle : <b>${(grid.nx * 0.8).toFixed(1)} × ${(grid.nz * 0.8).toFixed(1)} × ${(layers.length * h).toFixed(1)} cm</b> (L × P × H)</div>
    <div>${solid}</div>`;
  $('statsCard').classList.remove('hidden');
  $('steps').classList.remove('hidden');
  $('allParts').innerHTML = `<h3 style="margin:0 0 6px;font-size:14px">Toutes les pièces</h3>${partsTable(partsList(unit, bricks))}`;
  const slider = $<HTMLInputElement>('layer');
  slider.max = String(layers.length);
  slider.value = '1';
  setMode(stepMode);
}

let stepMode = false;
function setMode(steps: boolean) {
  stepMode = steps;
  $('modeAll').classList.toggle('active', !steps);
  $('modeSteps').classList.toggle('active', steps);
  $('layerCtl').classList.toggle('hidden', !steps);
  $('stepBody').classList.toggle('hidden', !steps);
  $('allBody').classList.toggle('hidden', steps);
  if (steps) showLayer(); else viewer.showLayer(null);
}

function showLayer() {
  if (!result) return;
  const L = Number($<HTMLInputElement>('layer').value) - 1;
  const layer = result.layers[L];
  viewer.showLayer(L);
  $('layerLabel').textContent = `Couche ${L + 1} / ${result.layers.length} · ${layer.length} pièce(s)`;
  const maxW = Math.min(460, $('steps').clientWidth - 300);
  drawPlan($<HTMLCanvasElement>('plan'), layer, L > 0 ? result.layers[L - 1] : null, result.grid.nx, result.grid.nz, Math.max(200, maxW));
  $('layerParts').innerHTML = partsTable(partsList(result.unit, layer));
}

$('modeAll').addEventListener('click', () => setMode(false));
$('modeSteps').addEventListener('click', () => setMode(true));
$('layer').addEventListener('input', showLayer);
const step = (d: number) => {
  const s = $<HTMLInputElement>('layer');
  s.value = String(Math.min(Number(s.max), Math.max(1, Number(s.value) + d)));
  showLayer();
};
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
document.addEventListener('keydown', (e) => {
  if (!stepMode || (e.target as HTMLElement).tagName === 'INPUT') return;
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});

$('exportCsv').addEventListener('click', () => {
  if (!result) return;
  const lines = partsList(result.unit, result.bricks);
  const csv = 'Part,Color,Quantity\n' + lines.map((l) => `${l.part},${PALETTE[l.color].id},${l.qty}`).join('\n') + '\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'pieces-briqueur.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  // Copie aussi dans le presse-papiers (utile quand le téléchargement est bloqué).
  navigator.clipboard?.writeText(csv).then(
    () => status('Liste téléchargée et copiée dans le presse-papiers (format Rebrickable).'),
    () => status('Liste téléchargée (format Rebrickable).'),
  );
});

// Accès pour les tests automatisés.
(window as unknown as Record<string, unknown>).__briqueur = {
  viewer,
  get result() { return result; },
  async usePhotos(files: File[]) {
    photos = [];
    for (const f of files) photos.push(await loadPhoto(f));
    refreshMasks();
    updatePhotoSource();
    await generate();
  },
  async useShapeWithPhoto(model: File, photo: File) {
    const obj = await loadModelFile(model);
    const cut = (await loadCutout(null, photo)) ?? undefined;
    setSource({ kind: 'model', obj, name: model.name, cutout: cut });
    await generate();
    return { hasCutout: !!cut, ownColors: hasOwnColors(obj) };
  },
  setAiPhoto(f: File) {
    const dt = new DataTransfer();
    dt.items.add(f);
    const input = $<HTMLInputElement>('aiLibrary');
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
  },
  demo: () => { setSource({ kind: 'demo' }); return generate(); },
};

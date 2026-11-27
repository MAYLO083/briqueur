import type * as THREE from 'three';
import { buildBricks, partsList, UNIT_HEIGHT, type BuildResult, type Unit } from './bricks';
import { demoHelmet } from './demo';
import { loadModelFile, voxelizeObject } from './meshVoxel';
import { allowedColors, PALETTE } from './palette';
import { drawPlan } from './plan';
import { Viewer } from './render';
import { carve, computeMask, drawMaskPreview, loadPhoto, type PhotoView } from './silhouette';
import { crop, hollow, quantize, smoothColors, solidify, type PalGrid, type RGBGrid } from './voxel';

type Source =
  | { kind: 'demo' }
  | { kind: 'photos'; views: PhotoView[] }
  | { kind: 'model'; obj: THREE.Object3D; name: string };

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

// --- photos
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
    fig.append(cv, cap);
    box.append(fig);
  });
};
$<HTMLInputElement>('photoInput').addEventListener('change', async (e) => {
  const files = [...((e.target as HTMLInputElement).files ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  if (!files.length) return;
  status(`Lecture de ${files.length} photo(s)…`);
  try {
    photos = [];
    for (const f of files) photos.push(await loadPhoto(f));
    refreshMasks();
    setSource({ kind: 'photos', views: photos }, `${photos.length} photos chargées. Vérifie que le contour orange suit bien l'objet.`);
  } catch (err) {
    status(`Impossible de lire les photos : ${(err as Error).message}`, true);
  }
});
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
    else if (source.kind === 'photos') {
      const dirSel = $<HTMLSelectElement>('direction').value;
      const res = carve(source.views, { studs, unitH, direction: dirSel === 'auto' ? 'auto' : (Number(dirSel) as 1 | -1), brightness: Number($<HTMLInputElement>('bright').value) });
      g = res.grid;
      note = dirSel === 'auto' ? ` Sens de rotation détecté : sens ${res.direction === 1 ? 1 : 2}.` : '';
    }
    else { g = voxelizeObject(source.obj, { studs, unitH, upAxis: $<HTMLSelectElement>('upAxis').value as 'y' | 'z', rotation: Number($<HTMLSelectElement>('rotation').value) }); solidify(g); }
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
    setSource({ kind: 'photos', views: photos });
    await generate();
  },
  demo: () => { setSource({ kind: 'demo' }); return generate(); },
};

// Outil de développement : lit la bibliothèque LDraw (https://library.ldraw.org, CC BY 4.0).
//   node tools/ldraw.mjs info 3001 3039 ...   -> titre + boîte englobante (unités LDraw)
//   node tools/ldraw.mjs pack 3001 3039 ...   -> public/ldraw/parts/<id>.mpd (pièce + dépendances)
//   node tools/ldraw.mjs find texte           -> cherche des pièces par titre
// Variable d'environnement LDRAW_DIR = dossier "ldraw" de la bibliothèque.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIB = process.env.LDRAW_DIR;
if (!LIB) { console.error('LDRAW_DIR manquant'); process.exit(1); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'ldraw');

const norm = (n) => n.trim().replace(/\\/g, '/').toLowerCase();
const cache = new Map();
function resolve(name) {
  const n = norm(name);
  for (const d of ['parts', 'p', 'models']) {
    const p = join(LIB, d, n);
    if (existsSync(p)) return p;
  }
  return null;
}
function read(name) {
  const n = norm(name);
  if (cache.has(n)) return cache.get(n);
  const p = resolve(n);
  const text = p ? readFileSync(p, 'utf8') : null;
  cache.set(n, text);
  return text;
}

const mul = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[9],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2] + m[10],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2] + m[11],
];
// m = [a b c d e f g h i x y z] (rotation ligne par ligne + translation)
const compose = (A, B) => {
  const r = new Array(12);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  const t = mul(A, [B[9], B[10], B[11]]);
  r[9] = t[0]; r[10] = t[1]; r[11] = t[2];
  return r;
};
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

function bbox(name, m = ID, box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }, depth = 0) {
  const text = read(name);
  if (!text || depth > 30) return box;
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim().split(/\s+/);
    const type = t[0];
    if (type === '1') {
      const v = t.slice(2, 14).map(Number);
      const child = [v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], v[0], v[1], v[2]];
      bbox(t.slice(14).join(' '), compose(m, child), box, depth + 1);
    } else if (type === '3' || type === '4') {
      const n = type === '3' ? 3 : 4;
      for (let k = 0; k < n; k++) {
        const p = mul(m, t.slice(2 + k * 3, 5 + k * 3).map(Number));
        for (let a = 0; a < 3; a++) { box.min[a] = Math.min(box.min[a], p[a]); box.max[a] = Math.max(box.max[a], p[a]); }
      }
    }
  }
  return box;
}

function deps(name, set = new Set()) {
  const n = norm(name);
  if (set.has(n)) return set;
  const text = read(n);
  if (!text) { console.warn('  introuvable :', n); return set; }
  set.add(n);
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim().split(/\s+/);
    if (t[0] === '1') deps(t.slice(14).join(' '), set);
  }
  return set;
}

const title = (id) => (read(`${id}.dat`) ?? '').split(/\r?\n/)[0].replace(/^0\s*/, '');
const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'info') {
  for (const id of args) {
    const b = bbox(`${id}.dat`);
    const r = (x) => Math.round(x * 10) / 10;
    console.log(`${id.padEnd(10)} ${title(id).padEnd(52)} x[${r(b.min[0])},${r(b.max[0])}] y[${r(b.min[1])},${r(b.max[1])}] z[${r(b.min[2])},${r(b.max[2])}]`);
  }
} else if (cmd === 'bounds') {
  // boîte englobante réelle de chaque pièce empaquetée -> src/data/bounds.ts (contrôle des collisions)
  const ids = readdirSync(join(OUT, 'parts')).filter((f) => f.endsWith('.mpd')).map((f) => f.slice(0, -4)).sort();
  const r = (x) => Math.round(x * 10) / 10;
  const rows = ids.map((id) => {
    const b = bbox(`${id}.dat`);
    return `  '${id}': [${[...b.min, ...b.max].map(r).join(', ')}],`;
  });
  writeFileSync(join(ROOT, 'src', 'data', 'bounds.ts'),
    `// Généré par tools/ldraw.mjs bounds : boîte englobante réelle de chaque pièce (unités LDraw,\n// repère de la pièce) : [xmin, ymin, zmin, xmax, ymax, zmax].\nexport const BOUNDS: Record<string, number[]> = {\n${rows.join('\n')}\n};\n`);
  console.log(`${ids.length} pièces mesurées`);
} else if (cmd === 'pack') {
  mkdirSync(join(OUT, 'parts'), { recursive: true });
  for (const id of args) {
    const set = deps(`${id}.dat`);
    const files = [...set];
    // noms attendus par le LDrawLoader de three.js : s/… -> parts/s/…, 48/… -> p/48/…
    const embedName = (f) => (f.startsWith('s/') ? `parts/${f}` : f.startsWith('48/') ? `p/${f}` : f);
    const out = files.map((f) => `0 FILE ${embedName(f)}\n${read(f).replace(/\r\n/g, '\n').trim()}\n`).join('\n');
    writeFileSync(join(OUT, 'parts', `${id.toLowerCase()}.mpd`), out);
    console.log(`${id}: ${files.length} fichiers, ${(out.length / 1024).toFixed(0)} Ko`);
  }
  copyFileSync(join(LIB, 'LDConfig.ldr'), join(OUT, 'LDConfig.ldr'));
} else if (cmd === 'find') {
  const q = args.join(' ').toLowerCase();
  for (const f of readdirSync(join(LIB, 'parts'))) {
    if (!f.endsWith('.dat')) continue;
    const t = readFileSync(join(LIB, 'parts', f), 'utf8').split(/\r?\n/)[0];
    if (t.toLowerCase().includes(q) && !t.includes('~Moved') && !t.includes('_')) console.log(f.padEnd(14), t);
  }
}

// Outil : pour chaque pièce du catalogue, les couleurs dans lesquelles elle a VRAIMENT été produite.
// Source : base publique Rebrickable (https://rebrickable.com/downloads/) — elements.csv
// (pièces vendues avec un numéro d'élément) et inventory_parts.csv (pièces présentes dans des sets).
//   RB_DIR=<dossier des csv> node tools/availability.mjs   -> écrit src/data/availability.ts
import { createReadStream, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RB = process.env.RB_DIR;
if (!RB) { console.error('RB_DIR manquant'); process.exit(1); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// pièces du catalogue et couleurs utilisées par l'appli
const partIds = [...readFileSync(join(ROOT, 'src/parts.ts'), 'utf8').matchAll(/P\('([0-9a-z]+)'/g)].map((m) => m[1]);
const colorCodes = [...readFileSync(join(ROOT, 'src/colors.ts'), 'utf8').matchAll(/code: (\d+), name: '([^']+)'/g)].map((m) => [Number(m[1]), m[2]]);

const rbParts = new Set();
for (const line of readFileSync(join(RB, 'parts.csv'), 'utf8').split('\n').slice(1)) rbParts.add(line.split(',')[0]);
const rbColors = new Map();
for (const line of readFileSync(join(RB, 'colors.csv'), 'utf8').split('\n').slice(1)) {
  const [id, name] = line.split(',');
  if (id) rbColors.set(Number(id), name);
}

// référence Rebrickable correspondant à la référence LDraw
const SPECIAL = { '3023b': '3023', '3040b': '3040', '3665a': '3665', '4032a': '4032', '30367a': '30367', '3044b': '3044', '60601': '60601' };
const rbOf = {};
for (const id of partIds) {
  const cands = [SPECIAL[id], id, id.replace(/[a-z]$/, ''), id.replace(/c\d\d$/, '')].filter(Boolean);
  rbOf[id] = cands.find((c) => rbParts.has(c)) ?? null;
  if (!rbOf[id]) console.warn('⚠ pas de référence Rebrickable pour', id);
}
const wanted = new Map(Object.entries(rbOf).filter(([, rb]) => rb).map(([id, rb]) => [rb, id]));

// combinaisons pièce × couleur : nombre de sets + présence d'un numéro d'élément
const sets = new Map(), elements = new Set();
async function scan(file, onRow) {
  const rl = createInterface({ input: createReadStream(join(RB, file)) });
  let first = true;
  for await (const line of rl) { if (first) { first = false; continue; } onRow(line.split(',')); }
}
await scan('elements.csv', ([, part, color]) => { if (wanted.has(part)) elements.add(`${part}|${color}`); });
await scan('inventory_parts.csv', ([, part, color, , spare]) => {
  if (!wanted.has(part) || spare === 'True') return;
  const k = `${part}|${color}`;
  sets.set(k, (sets.get(k) ?? 0) + 1);
});

// une couleur est retenue si la pièce existe avec un numéro d'élément ou dans au moins 2 sets
const out = {};
for (const id of partIds) {
  const rb = rbOf[id];
  const colors = rb ? colorCodes.map(([c]) => c).filter((c) => elements.has(`${rb}|${c}`) || (sets.get(`${rb}|${c}`) ?? 0) >= 2) : [];
  out[id] = { rb, colors };
}
// contrôle des noms de couleurs (codes LDraw = codes Rebrickable pour ces couleurs)
for (const [c, nm] of colorCodes) console.log(`couleur ${String(c).padStart(3)} ${nm.padEnd(18)} = Rebrickable « ${rbColors.get(c)} »`);
mkdirSync(join(ROOT, 'src/data'), { recursive: true });
writeFileSync(join(ROOT, 'src/data/availability.ts'),
  `// Généré par tools/availability.mjs à partir de la base Rebrickable — ne pas modifier à la main.\n` +
  `// Pour chaque pièce : référence Rebrickable et couleurs (codes) dans lesquelles elle a réellement été produite.\n` +
  `export const AVAILABILITY: Record<string, { rb: string | null; colors: number[] }> = ${JSON.stringify(out, null, 0).replace(/\},"/g, '},\n  "')};\n`);
for (const id of partIds) console.log(`${id.padEnd(9)} -> ${String(out[id].rb).padEnd(9)} ${out[id].colors.length} couleurs`);

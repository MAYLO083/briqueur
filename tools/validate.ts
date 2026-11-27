// Vérifie tous les modèles : chaque pièce existe vraiment dans sa couleur (base Rebrickable),
// aucune pièce n'en traverse une autre, tout est emboîté, un seul bloc ; et pour chaque couleur
// proposée au choix, le modèle reste entièrement réalisable.
// node tools/validate.ts [-v]
import { MODELS } from '../src/models/index.ts';
import { validate, inventory, slotOptions } from '../src/model.ts';

const verbose = process.argv.includes('-v');
let bad = 0, total = 0;
const ids = new Set<string>();
for (const m of MODELS) {
  if (ids.has(m.id)) { console.log(`✗ identifiant en double : ${m.id}`); bad++; }
  ids.add(m.id);
  const c = Object.fromEntries(m.slots.map((s) => [s.key, s.default]));
  const steps = m.build(c);
  const all = steps.flatMap((s) => s.add);
  total += all.length;
  const problems = validate(steps);
  const opts = slotOptions(m);
  const notes: string[] = [];
  for (const s of m.slots) {
    const dropped = s.options.filter((o) => !opts[s.key].includes(o));
    if (dropped.length && verbose) notes.push(`${s.label} : couleurs retirées ${dropped.join(', ')}`);
    if (opts[s.key].length < 2) problems.push({ step: 0, part: '', message: `« ${s.label} » : moins de 2 couleurs réalisables` });
    // chaque couleur proposée doit aussi donner un modèle valide
    for (const o of opts[s.key]) {
      const p = validate(m.build({ ...c, [s.key]: o }));
      if (p.length) problems.push({ step: 0, part: '', message: `${s.label} en ${o} : ${p[0].message}` });
    }
  }
  const status = problems.length ? `${problems.length} problème(s)` : 'OK';
  console.log(`${problems.length ? '✗' : '✓'} ${m.name.padEnd(28)} ${String(all.length).padStart(3)} pièces, ${String(steps.length).padStart(2)} étapes, ${String(inventory(all).length).padStart(2)} références — ${status}`);
  for (const p of problems) console.log(`     étape ${p.step} ${p.part} : ${p.message}`);
  for (const n of notes) console.log(`     ${n}`);
  bad += problems.length;
}
console.log(`\n${MODELS.length} modèles, ${total} pièces au total — ${bad ? bad + ' problème(s)' : 'tout est réalisable'}`);
process.exit(bad ? 1 : 0);

// Vérifie tous les modèles : collisions, pièces qui ne tiennent pas, blocs séparés.
// node tools/validate.ts
import { MODELS } from '../src/models/index.ts';
import { validate, inventory } from '../src/model.ts';
let bad = 0;
for (const m of MODELS) {
  const c = Object.fromEntries(m.slots.map((s) => [s.key, s.default]));
  const steps = m.build(c);
  const all = steps.flatMap((s) => s.add);
  const problems = validate(steps);
  console.log(`${m.name} : ${all.length} pièces, ${steps.length} étapes, ${inventory(all).length} références — ${problems.length ? problems.length + ' problème(s)' : 'OK'}`);
  for (const p of problems) console.log(`   étape ${p.step} ${p.part} : ${p.message}`);
  bad += problems.length;
}
process.exit(bad ? 1 : 0);

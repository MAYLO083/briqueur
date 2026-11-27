// node tools/colors-of.ts <ref>... : couleurs réellement produites de chaque pièce.
import { AVAILABILITY } from '../src/data/availability.ts';
for (const id of process.argv.slice(2)) console.log(id.padEnd(8), AVAILABILITY[id]?.colors.join(' ') ?? '—');

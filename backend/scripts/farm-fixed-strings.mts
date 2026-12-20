import { writeFileSync } from 'node:fs';
import { SIGNS, FLOCK_KINDS, HOUSES, PHOTO_NOTE, WITHDRAWAL_NOTE, HUMAN_NOTE, ASK_VET_DEFAULT, STOP_WARNING, STOP_STEPS, STOP_ASK_VET } from '../src/lib/poultryCheck.ts';
import { FORMULARY, TREATMENT_NOTE, VIRAL_NOTE, LAYER_NOTE } from '../src/lib/poultryFormulary.ts';
// Lists every fixed English sentence the server can send (signs, notes, medicine text) so the app can translate them by exact text.
// Run: cd backend && npx tsx scripts/farm-fixed-strings.mts <out.json>
const out = new Set<string>();
const add = (...s: (string | undefined)[]) => s.forEach((x) => x && out.add(x));
SIGNS.forEach((s) => add(s.label)); FLOCK_KINDS.forEach((s) => add(s.label)); HOUSES.forEach((s) => add(s.label));
add(PHOTO_NOTE, WITHDRAWAL_NOTE, HUMAN_NOTE, ASK_VET_DEFAULT, STOP_WARNING, ...STOP_STEPS, ...STOP_ASK_VET, TREATMENT_NOTE, VIRAL_NOTE, LAYER_NOTE);
FORMULARY.forEach((f) => add(f.group, f.how, f.days, f.withdrawal, ...f.cautions));
const list = [...out];
writeFileSync(process.argv[2] ?? 'fixed.en.json', JSON.stringify(list, null, 1));
console.log(list.length, 'fixed strings');

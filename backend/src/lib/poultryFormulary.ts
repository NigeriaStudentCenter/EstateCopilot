// Poultry Care: the list of medicines the app may name. The AI model NEVER names a medicine or a dose. It only picks the cause
// (a key from CAUSE_KEYS); the CODE then looks the causes up here and attaches the text below. Every entry says "ask a vet
// before use", is withheld for suspected notifiable disease (STOP), and is withheld for hens laying eggs for sale where the
// medicine is not meant for them.
//
// VET REVIEW: every dose, duration and withdrawal line below is a first draft taken from public references (US FDA labels,
// published trials, a European label, product sheets). Labels differ by product, strength and country, so every entry also
// tells the farmer to follow the product label and the vet. A veterinarian must confirm this file before FARM_CARE_MODE is
// set to "live" (see FARM_FORMULARY_REVIEWED in config/env.ts).

export const CAUSE_KEYS = [
  'COCCIDIOSIS', 'NEWCASTLE', 'GUMBORO', 'AVIAN_FLU', 'FOWL_POX', 'MAREK', 'PULLORUM', 'FOWL_CHOLERA', 'CORYZA', 'CRD', 'IB',
  'WORMS', 'MITES_LICE', 'HEAT_STRESS', 'FEED_WATER', 'OTHER',
] as const;
export type CauseKey = (typeof CAUSE_KEYS)[number];

// Diseases caused by a virus: no medicine kills the virus. A vet may treat a second infection, so the app names nothing for these.
export const VIRAL: CauseKey[] = ['NEWCASTLE', 'GUMBORO', 'AVIAN_FLU', 'FOWL_POX', 'MAREK', 'IB'];
export const NOTIFIABLE: CauseKey[] = ['NEWCASTLE', 'AVIAN_FLU'];

export interface FormularyEntry {
  id: string;
  name: string; // generic name, then a few common trade names farmers see on the shelf
  group: string;
  keys: CauseKey[];
  how: string; // dose line
  days: string;
  withdrawal: string;
  layer: 'NO' | 'ASK'; // NO = not for hens laying eggs for sale; ASK = only if the vet and the label allow it
  restricted?: boolean; // critically important antibiotic: vet only
  cautions: string[];
}

export const FORMULARY: FormularyEntry[] = [
  {
    id: 'amprolium', name: 'Amprolium (for example Amprol)', group: 'Coccidiosis medicine', keys: ['COCCIDIOSIS'],
    how: 'In the drinking water at 0.012% (about 120 mg of amprolium in each litre). For a severe outbreak labels allow 0.024%. Follow the product label because powders and solutions have different strengths.',
    days: '3 to 5 days. Many labels then give a lower level (0.006%) for 1 to 2 more weeks.',
    withdrawal: 'Use the withdrawal time on the label. Some labels do not allow it for hens that lay eggs for sale.',
    layer: 'ASK', cautions: ['Make fresh medicated water every day and take away any other water.'],
  },
  {
    id: 'toltrazuril', name: 'Toltrazuril (for example Baycox)', group: 'Coccidiosis medicine', keys: ['COCCIDIOSIS'],
    how: '7 mg for each kilogram of bird weight, once a day, in the drinking water. Many labels write it as 25 mg in each litre for 8 hours a day. Follow the label.',
    days: '2 days in a row.',
    withdrawal: 'Use the withdrawal time on the label (meat). It is not for hens that lay eggs for sale.',
    layer: 'NO', cautions: ['A vet may repeat it after 2 to 3 weeks if the house is still wet and dirty.'],
  },
  {
    id: 'oxytetracycline', name: 'Oxytetracycline (for example Oxytet, Terramycin)', group: 'Antibiotic', keys: ['CRD', 'FOWL_CHOLERA', 'CORYZA', 'PULLORUM'],
    how: 'In the drinking water. Product sheets give about 50 mg for each kilogram of bird weight each day, but powders range from 20% to 40% and the amount of powder in each litre changes with the strength, so use the label of the product you bought.',
    days: '3 to 5 days.',
    withdrawal: 'Use the withdrawal time on the label before you sell meat. Most labels do not allow it for hens that lay eggs for sale.',
    layer: 'NO', cautions: ['An antibiotic does not work on a virus.', 'Do not use it for longer than the label says. Leftover powder does not go back in the water or the feed.'],
  },
  {
    id: 'tylosin', name: 'Tylosin (for example Tylan)', group: 'Antibiotic', keys: ['CRD', 'CORYZA'],
    how: 'In the drinking water at the rate on the product label. US labels use about 225 to 530 mg of tylosin in each litre, depending on the disease and the product.',
    days: '3 to 5 days.',
    withdrawal: 'Use the withdrawal time on the label before you sell meat or eggs.',
    layer: 'ASK', cautions: ['An antibiotic does not work on a virus.'],
  },
  {
    id: 'enrofloxacin', name: 'Enrofloxacin (for example Baytril)', group: 'Strong antibiotic. Vets only', keys: ['FOWL_CHOLERA', 'PULLORUM', 'CRD'], restricted: true,
    how: 'Vets use about 10 mg for each kilogram of bird weight each day in the drinking water (about 50 mg in each litre). Only a vet should decide this one, and the dose comes from the product label.',
    days: '3 to 5 days.',
    withdrawal: 'Use the withdrawal time on the label. It is not for hens that lay eggs for sale.',
    layer: 'NO', cautions: ['This is a critically important medicine for people. Use it only when a vet says so, after the other medicines have failed or a test shows it is needed.'],
  },
  {
    id: 'fenbendazole', name: 'Fenbendazole (for example Panacur)', group: 'Dewormer', keys: ['WORMS'],
    how: '10 mg for each kilogram of bird weight as one dose by mouth, or 5 mg for each kilogram each day in the drinking water. Follow the product label.',
    days: 'One dose, or 5 days in the water.',
    withdrawal: 'One European poultry label allows eggs at once and meat after 6 days. Other products differ, so use your product label.',
    layer: 'ASK', cautions: ['Deworm the whole flock and clean the house and the ground, or the worms come back.'],
  },
  {
    id: 'levamisole', name: 'Levamisole', group: 'Dewormer', keys: ['WORMS'],
    how: '28 mg for each kilogram of bird weight as one dose. It is easy to overdose, so weigh the birds and follow the label.',
    days: 'One dose.',
    withdrawal: 'Use the withdrawal time on the label. It is not for hens that lay eggs for sale.',
    layer: 'NO', cautions: ['Do not give it to sick, very weak or very young birds.'],
  },
  {
    id: 'poultry-insecticide', name: 'Permethrin or cypermethrin spray made for poultry', group: 'Mite and lice treatment', keys: ['MITES_LICE'],
    how: 'Mix and spray exactly as the product label says. Spray the birds, the perches, the nest boxes, the cracks in the walls and the floor. Use only a product that says it is for poultry houses.',
    days: 'Repeat after 7 to 10 days, as the label says, to catch the new mites that hatch.',
    withdrawal: 'Use the withdrawal time on the label. Keep feed and water covered while you spray.',
    layer: 'ASK', cautions: ['Wear gloves and a mask when you spray. Keep children and animals away until it dries.'],
  },
  {
    id: 'electrolytes', name: 'Electrolytes with vitamin C (poultry powder)', group: 'Support', keys: ['HEAT_STRESS', 'FEED_WATER', 'CRD', 'COCCIDIOSIS', 'PULLORUM', 'CORYZA', 'FOWL_CHOLERA', 'NEWCASTLE', 'GUMBORO', 'AVIAN_FLU', 'FOWL_POX', 'MAREK', 'IB', 'OTHER'],
    how: 'In the drinking water as the product label says. It helps birds that are weak, hot or have had diarrhoea. It does not cure a disease.',
    days: '3 to 5 days, or as the label says.',
    withdrawal: 'No waiting time for a normal product, but read the label.',
    layer: 'ASK', cautions: ['Give it in clean water, in the cool part of the day.'],
  },
];

export interface Treatment {
  id: string;
  name: string;
  group: string;
  forCauses: string[];
  how: string | null; // null when the dose is withheld (hens laying, or formulary not reviewed)
  days: string | null;
  withdrawal: string;
  restricted: boolean;
  cautions: string[];
  withheldBecause?: 'LAYING' | 'NOT_REVIEWED';
}

export const TREATMENT_NOTE = 'This is information, not a prescription. Ask a veterinary doctor before you use any medicine here. Read the label of the product you buy, because strengths differ, and follow the waiting time before you sell or eat meat or eggs.';
export const VIRAL_NOTE = 'No medicine kills a virus. For this kind of disease, prevention (vaccination, clean house, keeping other birds away) is what works. A vet may give an antibiotic for a second infection.';
export const LAYER_NOTE = 'Your hens are laying eggs. Do not give any medicine marked "not for laying hens", and ask the vet before you give anything else. Do not sell eggs while a waiting time is running.';

// Only broilers and turkeys are known not to lay eggs for sale. An unknown kind is treated as possibly laying (the safer way round).
export const mayBeLaying = (kind?: string) => !(kind === 'BROILER' || kind === 'TURKEY');

export interface TreatmentContext { kind?: string; reviewed: boolean; live: boolean }

// The causes the model chose (key + likelihood) decide what the app can name. Nothing here comes from the model's own text.
export function treatmentsFor(causes: { key: CauseKey; name: string; likelihood: string }[], ctx: TreatmentContext): { treatments: Treatment[]; viral: boolean } {
  const picked = causes.filter((c) => c.likelihood !== 'LESS_LIKELY');
  const viral = picked.some((c) => VIRAL.includes(c.key));
  const out: Treatment[] = [];
  const laying = mayBeLaying(ctx.kind);
  for (const f of FORMULARY) {
    const hits = picked.filter((c) => f.keys.includes(c.key));
    if (hits.length === 0) continue;
    // supportive products go only after a real cause, never alone against a viral disease headline
    const withheld: Treatment['withheldBecause'] | undefined = f.layer === 'NO' && laying ? 'LAYING' : ctx.live && !ctx.reviewed ? 'NOT_REVIEWED' : undefined;
    out.push({
      id: f.id, name: f.name, group: f.group, forCauses: [...new Set(hits.map((h) => h.name))], how: withheld ? null : f.how, days: withheld ? null : f.days,
      withdrawal: f.withdrawal, restricted: !!f.restricted, cautions: f.cautions, withheldBecause: withheld,
    });
  }
  // keep it short: specific medicines first, support last, at most 5
  const rank = (t: Treatment) => (t.group === 'Support' ? 2 : t.restricted ? 1 : 0);
  return { treatments: out.sort((a, b) => rank(a) - rank(b)).slice(0, 5), viral };
}

// The only medicine names that may appear in a free-text field written by the model: none. Names in FORMULARY are added by code.
export const BANNED = ['chloramphenicol', 'furazolidone', 'nitrofurantoin', 'nitrofuran', 'metronidazole', 'colistin', 'dexamethasone', 'oxytocin'];

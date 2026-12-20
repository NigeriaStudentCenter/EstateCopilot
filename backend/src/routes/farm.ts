import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { NIGERIA_STATES, stateByName } from '../lib/nigeriaStates.js';
import { putPrivateDoc } from '../lib/blobStorage.js';
import { normalizePhone, issueOtp, checkOtp, consumeOtp } from '../services/artisanAuth.js';
import { createSupplyRequest, getSupplyRequest, getCatalogue, supplyConfigured, externalRefFor, type SupplyItem } from '../lib/supplyClient.js';
import { hasDrugOrDose } from '../lib/poultryCheck.js';
import { SIGNS, SIGN_IDS, FLOCK_KINDS, HOUSES, runFarmCheck, FarmCheckUnavailable, type FarmContext, type FarmResult, type SignId } from '../lib/poultryCheck.js';

// Poultry Care: the farmer app's API. Switched by FARM_CARE_MODE (off | beta | live). Prisma only: with MOCK_MODE on, the data
// routes answer 503 (the rules engine itself still has a mock, see lib/poultryCheck.ts).
export const farmRouter = Router();

const MAX_PHOTOS = 3;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif']);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.storage.maxImageBytes, files: MAX_PHOTOS } });
const LANGS = ['en', 'ha', 'yo', 'ig', 'pcm'] as const;
const last10 = (p: string) => p.replace(/\D/g, '').slice(-10);
const ALL_LGAS = new Set(NIGERIA_STATES.flatMap((s) => s.lgas));
export const VET_SERVICES = ['POULTRY', 'LIVESTOCK', 'PETS', 'LAB', 'FARM_VISITS'] as const;

// ---- switches and tokens ----------------------------------------------------------------------------
const farmOpenFor = (phone?: string) => env.farm.mode === 'live' || (env.farm.mode === 'beta' && !!phone && env.farm.betaPhones.map(last10).includes(last10(phone)));
const needsDb = (_req: Request, res: Response, next: NextFunction) => (env.mockMode ? res.status(503).json({ error: 'Poultry Care needs the database (not available in mock mode).' }) : next());

export interface FarmerAuthedRequest extends Request { farmer?: { farmerId: string; phone: string } }
export const signFarmerToken = (p: { farmerId: string; phone: string }) => jwt.sign({ ...p, role: 'farmer' }, env.artisanAuth.jwtSecret, { expiresIn: '60d' });
function requireFarmer(req: FarmerAuthedRequest, res: Response, next: NextFunction) {
  if (env.farm.mode === 'off') return res.sendStatus(404);
  const h = req.get('authorization');
  const token = h?.startsWith('Bearer ') ? h.slice(7) : undefined;
  if (!token) return res.status(401).json({ error: 'Sign in required' });
  try {
    const p = jwt.verify(token, env.artisanAuth.jwtSecret) as { farmerId?: string; phone?: string; role?: string };
    if (p.role !== 'farmer' || !p.farmerId || !p.phone) return res.status(401).json({ error: 'Invalid or expired session' }); // an artisan or landlord token is not a farmer token
    if (!farmOpenFor(p.phone)) return res.status(403).json({ error: 'Poultry Care is being tested with a small group and will open soon.' });
    req.farmer = { farmerId: p.farmerId, phone: p.phone };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}

const whenAge = (hatchedOn: Date | null) => (hatchedOn ? Math.max(0, Math.floor((Date.now() - hatchedOn.getTime()) / (7 * 86400000))) : null);
const flockView = (f: { id: string; name: string; kind: string; birds: number; hatchedOn: Date | null; house: string | null; createdAt: Date }) => ({ id: f.id, name: f.name, kind: f.kind, birds: f.birds, hatchedOn: f.hatchedOn?.toISOString().slice(0, 10) ?? null, ageWeeks: whenAge(f.hatchedOn), house: f.house, createdAt: f.createdAt.toISOString() });
const farmerView = (f: { id: string; phone: string; name: string; state: string; lga: string; language: string }) => ({ id: f.id, phone: f.phone, name: f.name, state: f.state, lga: f.lga, language: f.language });

// ---- public metadata ---------------------------------------------------------------------------------
farmRouter.get('/farm-meta', (_req, res) => {
  if (env.farm.mode === 'off') return res.sendStatus(404);
  res.json({ mode: env.farm.mode, signs: SIGNS, kinds: FLOCK_KINDS, houses: HOUSES, languages: LANGS, services: VET_SERVICES, maxPhotos: MAX_PHOTOS, dailyLimit: env.farm.dailyLimit, states: NIGERIA_STATES.map((s) => ({ name: s.name, slug: s.slug, lgas: s.lgas })) });
});

// ---- farmer sign-in: phone + WhatsApp code -----------------------------------------------------------
farmRouter.post('/farm-auth/otp/request', needsDb, async (req, res) => {
  const p = z.object({ phone: z.string().min(7) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Enter a valid phone number' });
  const phone = normalizePhone(p.data.phone);
  if (env.farm.mode === 'off') return res.sendStatus(404);
  if (!farmOpenFor(phone)) return res.status(403).json({ error: 'Poultry Care is being tested with a small group and will open soon.' });
  const r = await issueOtp(phone);
  if (!r.ok) return res.status(r.status).json({ error: r.error });
  res.json({ sent: true, ...(r.devOtp ? { devOtp: r.devOtp } : {}) });
});

const verifySchema = z.object({ phone: z.string().min(7), code: z.string().length(6), name: z.string().trim().min(2).max(80).optional(), state: z.string().optional(), lga: z.string().optional(), language: z.enum(LANGS).optional() });
farmRouter.post('/farm-auth/otp/verify', needsDb, async (req, res) => {
  const p = verifySchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Check the phone number and the 6-digit code.' });
  const phone = normalizePhone(p.data.phone);
  if (env.farm.mode === 'off') return res.sendStatus(404);
  if (!farmOpenFor(phone)) return res.status(403).json({ error: 'Poultry Care is being tested with a small group and will open soon.' });
  if (!(await checkOtp(phone, p.data.code))) return res.status(401).json({ error: 'Invalid or expired code' });
  const existing = await prisma.farmer.findUnique({ where: { phone } });
  if (existing) {
    await consumeOtp(phone);
    await prisma.farmer.update({ where: { id: existing.id }, data: { lastActiveAt: new Date() } });
    return res.json({ token: signFarmerToken({ farmerId: existing.id, phone }), isNew: false, farmer: farmerView(existing) });
  }
  const st = stateByName(p.data.state);
  const lga = p.data.lga && ALL_LGAS.has(p.data.lga) ? p.data.lga : st?.lgas[0];
  if (!p.data.name || !st || !lga) return res.status(422).json({ error: 'New account needs your name, state and LGA', needsProfile: true });
  const created = await prisma.farmer.create({ data: { phone, name: p.data.name, state: st.name, lga, language: p.data.language ?? 'en' } });
  await consumeOtp(phone);
  res.status(201).json({ token: signFarmerToken({ farmerId: created.id, phone }), isNew: true, farmer: farmerView(created) });
});

// ---- profile -----------------------------------------------------------------------------------------
farmRouter.get('/farm/me', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const f = await prisma.farmer.findUnique({ where: { id: req.farmer!.farmerId } });
  if (!f) return res.status(404).json({ error: 'Account not found' });
  res.json(farmerView(f));
});
farmRouter.patch('/farm/me', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const p = z.object({ name: z.string().trim().min(2).max(80).optional(), state: z.string().optional(), lga: z.string().optional(), language: z.enum(LANGS).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Check your details.' });
  const data: Prisma.FarmerUpdateInput = {};
  if (p.data.name) data.name = p.data.name;
  if (p.data.language) data.language = p.data.language;
  if (p.data.state) {
    const st = stateByName(p.data.state);
    if (!st) return res.status(400).json({ error: 'Unknown state.' });
    data.state = st.name;
    data.lga = p.data.lga && st.lgas.includes(p.data.lga) ? p.data.lga : st.lgas[0];
  } else if (p.data.lga) {
    if (!ALL_LGAS.has(p.data.lga)) return res.status(400).json({ error: 'Unknown LGA.' });
    data.lga = p.data.lga;
  }
  const f = await prisma.farmer.update({ where: { id: req.farmer!.farmerId }, data });
  res.json(farmerView(f));
});

// ---- flocks ------------------------------------------------------------------------------------------
const flockSchema = z.object({
  name: z.string().trim().min(1).max(60),
  kind: z.enum(FLOCK_KINDS.map((k) => k.id) as [string, ...string[]]),
  birds: z.number().int().min(1).max(500000),
  hatchedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  house: z.enum(HOUSES.map((h) => h.id) as [string, ...string[]]).nullable().optional(),
});
const parseHatched = (s?: string | null) => (s ? new Date(`${s}T00:00:00Z`) : null);
farmRouter.get('/farm/flocks', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const rows = await prisma.flock.findMany({ where: { farmerId: req.farmer!.farmerId, archivedAt: null }, orderBy: { createdAt: 'desc' } });
  res.json(rows.map(flockView));
});
farmRouter.post('/farm/flocks', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const p = flockSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Check the flock details: name, kind and number of birds.' });
  if ((await prisma.flock.count({ where: { farmerId: req.farmer!.farmerId, archivedAt: null } })) >= 30) return res.status(400).json({ error: 'You can keep up to 30 flocks. Archive one first.' });
  const f = await prisma.flock.create({ data: { farmerId: req.farmer!.farmerId, name: p.data.name, kind: p.data.kind, birds: p.data.birds, hatchedOn: parseHatched(p.data.hatchedOn), house: p.data.house ?? null } });
  res.status(201).json(flockView(f));
});
farmRouter.patch('/farm/flocks/:id', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const p = flockSchema.partial().safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Check the flock details.' });
  const own = await prisma.flock.findFirst({ where: { id: req.params.id, farmerId: req.farmer!.farmerId, archivedAt: null } });
  if (!own) return res.status(404).json({ error: 'Flock not found' });
  const f = await prisma.flock.update({ where: { id: own.id }, data: { ...(p.data.name ? { name: p.data.name } : {}), ...(p.data.kind ? { kind: p.data.kind } : {}), ...(p.data.birds ? { birds: p.data.birds } : {}), ...(p.data.hatchedOn !== undefined ? { hatchedOn: parseHatched(p.data.hatchedOn) } : {}), ...(p.data.house !== undefined ? { house: p.data.house } : {}) } });
  res.json(flockView(f));
});
farmRouter.delete('/farm/flocks/:id', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const r = await prisma.flock.updateMany({ where: { id: req.params.id, farmerId: req.farmer!.farmerId, archivedAt: null }, data: { archivedAt: new Date() } });
  if (r.count === 0) return res.status(404).json({ error: 'Flock not found' });
  res.json({ archived: true });
});

// ---- health checks -----------------------------------------------------------------------------------
const cardOf = (c: { id: string; flockId: string | null; createdAt: Date; outcome: string; confidence: string; level: string; result: unknown }) => {
  const r = c.result as FarmResult;
  return { id: c.id, flockId: c.flockId, createdAt: c.createdAt.toISOString(), outcome: c.outcome, confidence: c.confidence, level: c.level, urgency: r.urgency, summary: r.summary, top: r.possibleCauses?.[0]?.name ?? null };
};
const fullOf = (c: Parameters<typeof cardOf>[0] & { note: string | null; signs: string[]; sick: number | null; dead24h: number | null; photoKeys: string[] }) => ({ ...cardOf(c), note: c.note, signs: c.signs, sick: c.sick, dead24h: c.dead24h, photoCount: c.photoKeys.length, result: c.result as FarmResult });

const int = (v: unknown, max: number) => { if (v === undefined || v === null || v === '') return undefined; const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= max ? n : NaN; };
farmRouter.post('/farm/checks', requireFarmer, needsDb, (req, res, next) => {
  upload.array('images', MAX_PHOTOS)(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'That photo is too large. Take it again or pick a smaller one.' : `Up to ${MAX_PHOTOS} photos.` });
    if (err) return next(err);
    next();
  });
}, async (req: FarmerAuthedRequest, res: Response) => {
  const farmerId = req.farmer!.farmerId;
  const farmer = await prisma.farmer.findUnique({ where: { id: farmerId } });
  if (!farmer) return res.status(404).json({ error: 'Account not found' });
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.some((f) => !ALLOWED_MIME.has(f.mimetype))) return res.status(400).json({ error: 'Only JPEG, PNG, WebP, HEIC or AVIF photos are allowed.' });
  let signs: SignId[] = [];
  try {
    const raw = typeof req.body?.signs === 'string' ? JSON.parse(req.body.signs) : req.body?.signs ?? [];
    const arr = Array.isArray(raw) ? raw : [];
    signs = [...new Set(arr.map(String))].filter((s): s is SignId => (SIGN_IDS as string[]).includes(s));
  } catch { return res.status(400).json({ error: 'Check the signs and try again.' }); }
  if (files.length === 0 && signs.length === 0) return res.status(400).json({ error: 'Add a photo or tick at least one sign you see.' });
  const sick = int(req.body?.sick, 500000), dead24h = int(req.body?.dead24h, 500000), ageOverride = int(req.body?.ageWeeks, 300), birdsOverride = int(req.body?.birds, 500000);
  if ([sick, dead24h, ageOverride, birdsOverride].some((v) => Number.isNaN(v))) return res.status(400).json({ error: 'Check the numbers you entered.' });
  const vaccinated = ['YES', 'NO', 'UNSURE'].includes(req.body?.vaccinated) ? (req.body.vaccinated as 'YES' | 'NO' | 'UNSURE') : undefined;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : '';
  let flock = null;
  if (req.body?.flockId) {
    flock = await prisma.flock.findFirst({ where: { id: String(req.body.flockId), farmerId, archivedAt: null } });
    if (!flock) return res.status(404).json({ error: 'Flock not found' });
  }
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  if ((await prisma.farmCheck.count({ where: { farmerId, createdAt: { gte: since } } })) >= env.farm.dailyLimit) return res.status(429).json({ error: `You have used today's ${env.farm.dailyLimit} checks. Try again tomorrow, or call a vet if birds are dying.` });

  let jpegs: Buffer[];
  try {
    jpegs = await Promise.all(files.map((f) => sharp(f.buffer).rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer())); // re-encoding strips EXIF (GPS)
  } catch { return res.status(400).json({ error: "We couldn't read one of the photos. Try taking it again." }); }

  const ctx: FarmContext = {
    kind: flock?.kind ?? (FLOCK_KINDS.some((k) => k.id === req.body?.kind) ? String(req.body.kind) : undefined), birds: birdsOverride ?? flock?.birds, ageWeeks: ageOverride ?? (flock ? whenAge(flock.hatchedOn) ?? undefined : undefined), house: flock?.house ?? undefined,
    signs, sick, dead24h, vaccinated, note, language: farmer.language, location: `${farmer.lga}, ${farmer.state}`, imageCount: jpegs.length,
  };
  let out: Awaited<ReturnType<typeof runFarmCheck>>;
  try {
    out = await runFarmCheck({ images: jpegs.map((b) => ({ base64: b.toString('base64'), mediaType: 'image/jpeg' as const })), ctx });
  } catch (e) {
    if (!(e instanceof FarmCheckUnavailable)) console.error('[farm] unexpected', e);
    return res.status(503).json({ error: "The check couldn't run right now. If birds are dying, call a vet now. Otherwise try again in a moment." });
  }
  const photoKeys = await Promise.all(jpegs.map((b) => putPrivateDoc(b, 'jpg', 'image/jpeg')));
  const row = await prisma.farmCheck.create({ data: { farmerId, flockId: flock?.id ?? null, note: note || null, signs, sick: sick ?? null, dead24h: dead24h ?? null, photoKeys, outcome: out.result.outcome, confidence: out.result.confidence, level: out.result.level, result: out.result as unknown as Prisma.InputJsonValue, model: out.model } });
  res.status(201).json(fullOf(row));
});
farmRouter.get('/farm/checks', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const flockId = typeof req.query.flockId === 'string' ? req.query.flockId : undefined;
  const rows = await prisma.farmCheck.findMany({ where: { farmerId: req.farmer!.farmerId, ...(flockId ? { flockId } : {}) }, orderBy: { createdAt: 'desc' }, take: 40 });
  res.json(rows.map(cardOf));
});
farmRouter.get('/farm/checks/:id', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const c = await prisma.farmCheck.findFirst({ where: { id: req.params.id, farmerId: req.farmer!.farmerId } });
  if (!c) return res.status(404).json({ error: 'Check not found' });
  res.json(fullOf(c));
});

// ---- vets near the farmer ----------------------------------------------------------------------------
const vetView = (v: { id: string; name: string; clinic: string | null; licenceNo: string; state: string; lga: string; town: string | null; address: string | null; phone: string; whatsapp: string | null; services: string[]; emergency: boolean; verifiedAt: Date | null }) =>
  ({ id: v.id, name: v.name, clinic: v.clinic, licenceNo: v.licenceNo, state: v.state, lga: v.lga, town: v.town, address: v.address, phone: v.phone, whatsapp: v.whatsapp, services: v.services, emergency: v.emergency, verifiedAt: v.verifiedAt?.toISOString() ?? null });
const officeView = (o: { id: string; state: string; name: string; phone: string | null; email: string | null; address: string | null; verifiedAt: Date | null }) => ({ id: o.id, state: o.state, name: o.name, phone: o.phone, email: o.email, address: o.address, verified: !!o.verifiedAt });

farmRouter.get('/farm/vets', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const farmer = await prisma.farmer.findUnique({ where: { id: req.farmer!.farmerId } });
  if (!farmer) return res.status(404).json({ error: 'Account not found' });
  const st = stateByName(typeof req.query.state === 'string' ? req.query.state : farmer.state) ?? stateByName(farmer.state)!;
  const lga = typeof req.query.lga === 'string' ? req.query.lga : farmer.lga;
  const vets = await prisma.vet.findMany({ where: { state: st.name, status: 'ACTIVE' } });
  // same area first, then emergency vets, then the rest
  vets.sort((a, b) => Number(b.lga === lga) - Number(a.lga === lga) || Number(b.emergency) - Number(a.emergency) || a.name.localeCompare(b.name));
  const offices = await prisma.stateVetOffice.findMany({ where: { state: st.name, verifiedAt: { not: null } } });
  res.json({ state: st.name, lga, vets: vets.map(vetView), offices: offices.map(officeView), note: vets.length === 0 ? 'No verified vets in this state yet. Ask at your nearest veterinary clinic or the state veterinary office.' : undefined });
});
farmRouter.post('/farm/vets/:id/contact', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const p = z.object({ channel: z.enum(['CALL', 'WHATSAPP']) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Unknown channel.' });
  const v = await prisma.vet.findFirst({ where: { id: req.params.id, status: 'ACTIVE' } });
  if (!v) return res.status(404).json({ error: 'Vet not found' });
  await prisma.vetContact.create({ data: { vetId: v.id, farmerId: req.farmer!.farmerId, channel: p.data.channel } });
  res.json({ ok: true });
});


// ---- feed, equipment and hygiene supplies: nearby suppliers quote through Kolo (trade POULTRY) -------------
// Medicines and vaccines are never on this list: they come from a vet or a registered veterinary pharmacy.
const FALLBACK_SUPPLIES = [
  { id: 'pty-feed-chick', name: 'Chick mash / broiler starter feed', group: 'Feed', unit: 'bag' }, { id: 'pty-feed-grower', name: 'Grower feed', group: 'Feed', unit: 'bag' },
  { id: 'pty-feed-finisher', name: 'Broiler finisher feed', group: 'Feed', unit: 'bag' }, { id: 'pty-feed-layer', name: 'Layer mash (laying hens)', group: 'Feed', unit: 'bag' },
  { id: 'pty-maize', name: 'Maize (dry, clean, for feed)', group: 'Feed ingredients', unit: 'bag' }, { id: 'pty-soya', name: 'Soya bean meal', group: 'Feed ingredients', unit: 'bag' },
  { id: 'pty-limestone', name: 'Limestone / oyster shell', group: 'Feed ingredients', unit: 'bag' }, { id: 'pty-premix', name: 'Poultry vitamin and mineral premix (feed grade)', group: 'Feed ingredients', unit: 'bag' },
  { id: 'pty-drinker-chick', name: 'Chick drinker', group: 'Drinkers & feeders', unit: 'piece' }, { id: 'pty-drinker-bell', name: 'Hanging bell drinker', group: 'Drinkers & feeders', unit: 'piece' },
  { id: 'pty-feeder-tube', name: 'Hanging tube feeder', group: 'Drinkers & feeders', unit: 'piece' }, { id: 'pty-brooder-lamp', name: 'Infrared heat lamp bulb', group: 'Brooding', unit: 'piece' },
  { id: 'pty-litter-shavings', name: 'Wood shavings for litter', group: 'Litter & housing', unit: 'bag' }, { id: 'pty-egg-tray', name: 'Egg tray (30 eggs)', group: 'Litter & housing', unit: 'piece' },
  { id: 'pty-disinfectant', name: 'House disinfectant', group: 'Hygiene & biosecurity', unit: 'bottle' }, { id: 'pty-footbath', name: 'Footbath tray', group: 'Hygiene & biosecurity', unit: 'piece' },
  { id: 'pty-gloves', name: 'Disposable and rubber gloves', group: 'Hygiene & biosecurity', unit: 'pack' }, { id: 'pty-facemask', name: 'Face mask', group: 'Hygiene & biosecurity', unit: 'pack' },
];
const MED_WORDS = /\b(antibiotics?|vaccines?|vaccination|de-?wormers?|drugs?|medicines?|injection|tablets?|oxytetracycline|tetracycline|tylosin|enrofloxacin|amprolium|toltrazuril|levamisole|fenbendazole|albendazole|ivermectin|colistin)\b/i;
const supplyItemSchema = z.object({ name: z.string().trim().min(1).max(100), spec: z.string().trim().max(120).optional(), qty: z.number().int().min(1).max(5000), unit: z.string().trim().max(20).optional(), catalogueId: z.string().max(60).optional() })
  .refine((i) => !MED_WORDS.test(`${i.name} ${i.spec ?? ''}`) && !hasDrugOrDose(i.name), { message: 'Medicines and vaccines are not sold here. Ask your vet or a registered veterinary pharmacy.' });
const supplyBodySchema = z.object({ items: z.array(supplyItemSchema).min(1).max(15), note: z.string().trim().max(200).optional() });

farmRouter.get('/farm/supplies/catalogue', requireFarmer, needsDb, async (_req, res) => {
  const live = await getCatalogue('POULTRY');
  res.json({ items: live.length ? live : FALLBACK_SUPPLIES, source: live.length ? 'kolo' : 'fallback', note: 'Feed, equipment and cleaning supplies only. Medicines and vaccines come from a vet or a registered veterinary pharmacy.' });
});

farmRouter.post('/farm/supplies/request', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const p = supplyBodySchema.safeParse(req.body ?? {});
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message.startsWith('Medicines') ? p.error.issues[0].message : 'Check the list: 1 to 15 items, each with a name and a quantity.' });
  const farmer = await prisma.farmer.findUnique({ where: { id: req.farmer!.farmerId } });
  if (!farmer) return res.status(404).json({ error: 'Account not found' });
  const items: SupplyItem[] = p.data.items;
  const row = await prisma.farmSupplyRequest.create({ data: { farmerId: farmer.id, items: items as unknown as Prisma.InputJsonValue } });
  let supply: { requestId: string; suppliersAlerted: number; escalated: boolean } | null = null;
  if (supplyConfigured()) {
    try {
      const created = await createSupplyRequest({ trade: 'POULTRY', externalRef: externalRefFor(row.id, items), requesterName: farmer.name, requesterPhone: farmer.phone, state: farmer.state, lga: farmer.lga, jobSummary: `Poultry farm supplies${p.data.note ? `: ${p.data.note}` : ''}`.slice(0, 400), items });
      supply = { requestId: created.id, suppliersAlerted: created.suppliersAlerted, escalated: created.escalated };
      await prisma.farmSupplyRequest.update({ where: { id: row.id }, data: { supplyRequestId: created.id } });
    } catch (e) {
      console.warn('[farm] supply request not created', e instanceof Error ? e.message : e);
    }
  }
  const lines = items.map((i, n) => `${n + 1}. ${i.name}${i.spec ? ` (${i.spec})` : ''} x ${i.qty}${i.unit ? ` ${i.unit}` : ''}`);
  const message = `*Poultry supplies request - EstateCopilot*\nFrom: ${farmer.name} (${farmer.phone})\nLocation: ${farmer.lga}, ${farmer.state}\n\nNeeded:\n${lines.join('\n')}${p.data.note ? `\n\nNote: ${p.data.note}` : ''}\n\nPlease reply with price, what is in stock and how fast you can deliver. Thank you.`;
  const to = env.diagnose.tradeDeskWhatsapp;
  res.status(201).json({ id: row.id, message, whatsappUrl: `https://wa.me/${to}?text=${encodeURIComponent(message)}`, supply });
});

farmRouter.get('/farm/supplies', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const rows = await prisma.farmSupplyRequest.findMany({ where: { farmerId: req.farmer!.farmerId }, orderBy: { createdAt: 'desc' }, take: 20 });
  res.json(rows.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), items: r.items, hasSuppliers: !!r.supplyRequestId })));
});

// The quotes suppliers have sent for one request. The farmer calls or messages the supplier directly (no payment through the app yet).
farmRouter.get('/farm/supplies/:id', requireFarmer, needsDb, async (req: FarmerAuthedRequest, res) => {
  const r = await prisma.farmSupplyRequest.findFirst({ where: { id: req.params.id, farmerId: req.farmer!.farmerId } });
  if (!r) return res.status(404).json({ error: 'Request not found' });
  if (!r.supplyRequestId || !supplyConfigured()) return res.json({ id: r.id, items: r.items, createdAt: r.createdAt.toISOString(), status: 'DESK', quotes: [] });
  try {
    const v = await getSupplyRequest(r.supplyRequestId);
    res.json({ id: r.id, items: v.items, createdAt: r.createdAt.toISOString(), status: v.status, expiresAt: v.expiresAt, suppliersAlerted: v.suppliersAlerted, quotes: v.quotes.map((q) => ({ id: q.id, totalKobo: q.totalKobo, itemsTotalKobo: q.itemsTotalKobo, deliveryFeeKobo: q.deliveryFeeKobo, etaMinutes: q.etaMinutes, complete: q.complete, validUntil: q.validUntil, note: q.note, lines: q.lines, supplier: q.supplier })) });
  } catch {
    res.json({ id: r.id, items: r.items, createdAt: r.createdAt.toISOString(), status: 'UNAVAILABLE', quotes: [] });
  }
});

// ---- vets register themselves (open even while the farmer app is off, unless FARM_VET_SIGNUP=false) ------
const vetGate = (_req: Request, res: Response, next: NextFunction) => (env.farm.vetSignup ? next() : res.sendStatus(404));
farmRouter.post('/farm-vets/otp/request', vetGate, needsDb, async (req, res) => {
  const p = z.object({ phone: z.string().min(7) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Enter a valid phone number' });
  const r = await issueOtp(normalizePhone(p.data.phone));
  if (!r.ok) return res.status(r.status).json({ error: r.error });
  res.json({ sent: true, ...(r.devOtp ? { devOtp: r.devOtp } : {}) });
});
const vetSchema = z.object({
  phone: z.string().min(7), code: z.string().length(6),
  name: z.string().trim().min(2).max(100), clinic: z.string().trim().max(120).optional(),
  licenceNo: z.string().trim().min(3).max(40),
  state: z.string(), lga: z.string(), town: z.string().trim().max(80).optional(), address: z.string().trim().max(200).optional(),
  whatsapp: z.string().trim().max(20).optional(),
  services: z.array(z.enum(VET_SERVICES)).min(1).max(5),
  emergency: z.boolean().optional(),
});
farmRouter.post('/farm-vets/register', vetGate, needsDb, async (req, res) => {
  const p = vetSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Check your details. Your name, licence number, state, area and at least one service are needed.' });
  const phone = normalizePhone(p.data.phone);
  if (!(await checkOtp(phone, p.data.code))) return res.status(401).json({ error: 'Invalid or expired code' });
  const st = stateByName(p.data.state);
  if (!st || !st.lgas.includes(p.data.lga)) return res.status(400).json({ error: 'Choose your state and local government area from the list.' });
  const data = { name: p.data.name, clinic: p.data.clinic ?? null, licenceNo: p.data.licenceNo, state: st.name, lga: p.data.lga, town: p.data.town ?? null, address: p.data.address ?? null, whatsapp: p.data.whatsapp ? normalizePhone(p.data.whatsapp) : null, services: p.data.services, emergency: p.data.emergency ?? false };
  const existing = await prisma.vet.findUnique({ where: { phone } });
  let status = 'PENDING';
  if (existing) {
    // Staff checked a licence number and a place. Changing either sends the profile back for checking; a suspension cannot be undone by re-registering.
    const sensitive = existing.licenceNo !== data.licenceNo || existing.state !== data.state || existing.name !== data.name;
    status = existing.status === 'SUSPENDED' ? 'SUSPENDED' : existing.status === 'ACTIVE' && !sensitive ? 'ACTIVE' : 'PENDING';
    await prisma.vet.update({ where: { id: existing.id }, data: { ...data, status, ...(status === 'PENDING' ? { verifiedAt: null } : {}) } });
  } else {
    await prisma.vet.create({ data: { phone, ...data } });
  }
  await consumeOtp(phone);
  res.status(existing ? 200 : 201).json({ status, message: status === 'ACTIVE' ? 'Your details are updated.' : status === 'SUSPENDED' ? 'Your listing is suspended. Contact us.' : 'Thank you. We will check your Veterinary Council licence and then show you to farmers near you.' });
});

// ---- staff (x-admin-key) -----------------------------------------------------------------------------
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!env.admin.apiKey) return res.sendStatus(404);
  if (req.get('x-admin-key') !== env.admin.apiKey) return res.status(401).json({ error: 'Bad admin key' });
  next();
}
farmRouter.use('/admin/farm', requireAdmin, needsDb);
farmRouter.get('/admin/farm/vets', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : undefined;
  const rows = await prisma.vet.findMany({ where: status ? { status } : {}, orderBy: { submittedAt: 'desc' }, take: 200 });
  res.json(rows.map((v) => ({ ...vetView(v), status: v.status, staffNote: v.staffNote, submittedAt: v.submittedAt.toISOString() })));
});
farmRouter.patch('/admin/farm/vets/:id', async (req, res) => {
  const p = z.object({ status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED']).optional(), staffNote: z.string().max(500).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Bad request' });
  const v = await prisma.vet.findUnique({ where: { id: req.params.id } });
  if (!v) return res.status(404).json({ error: 'Vet not found' });
  const upd = await prisma.vet.update({ where: { id: v.id }, data: { ...(p.data.staffNote !== undefined ? { staffNote: p.data.staffNote } : {}), ...(p.data.status ? { status: p.data.status, verifiedAt: p.data.status === 'ACTIVE' ? new Date() : null } : {}) } });
  res.json({ ...vetView(upd), status: upd.status, staffNote: upd.staffNote });
});
const officeSchema = z.object({ state: z.string(), name: z.string().trim().min(2).max(120), phone: z.string().max(30).optional(), email: z.string().max(120).optional(), address: z.string().max(200).optional(), source: z.string().max(200).optional(), verified: z.boolean().optional() });
farmRouter.put('/admin/farm/state-offices', async (req, res) => {
  const p = officeSchema.safeParse(req.body);
  const st = p.success ? stateByName(p.data.state) : null;
  if (!p.success || !st) return res.status(400).json({ error: 'Bad request: a known state and an office name are needed.' });
  const d = { phone: p.data.phone ?? null, email: p.data.email ?? null, address: p.data.address ?? null, source: p.data.source ?? null, verifiedAt: p.data.verified ? new Date() : null };
  const o = await prisma.stateVetOffice.upsert({ where: { state_name: { state: st.name, name: p.data.name } }, create: { state: st.name, name: p.data.name, ...d }, update: d });
  res.json(officeView(o));
});
farmRouter.delete('/admin/farm/state-offices/:id', async (req, res) => {
  await prisma.stateVetOffice.deleteMany({ where: { id: req.params.id } });
  res.json({ deleted: true });
});
farmRouter.get('/admin/farm/state-offices', async (_req, res) => {
  res.json((await prisma.stateVetOffice.findMany({ orderBy: [{ state: 'asc' }, { name: 'asc' }] })).map(officeView));
});

import { getToken, clearToken } from './auth';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) { super(message); this.status = status; this.body = body; }
}

async function request<T>(path: string, options: RequestInit = {}, extraHeaders: Record<string, string> = {}): Promise<T> {
  const token = getToken();
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { ...(isForm ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extraHeaders, ...(options.headers as Record<string, string> | undefined) },
  });
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  if (!res.ok) {
    if (res.status === 401 && token && !extraHeaders['x-admin-key']) clearToken();
    const err = (body as { error?: unknown } | null)?.error;
    throw new ApiError(res.status, typeof err === 'string' ? err : `Request failed (${res.status})`, body);
  }
  return body as T;
}

// ---- types ----
export type Lang = 'en' | 'ha' | 'yo' | 'ig' | 'pcm';
export interface Farmer { id: string; phone: string; name: string; state: string; lga: string; language: Lang }
export interface StateDef { name: string; slug: string; lgas: string[] }
export interface Meta { mode: string; signs: { id: string; label: string }[]; kinds: { id: string; label: string }[]; houses: { id: string; label: string }[]; languages: Lang[]; services: string[]; maxPhotos: number; dailyLimit: number; states: StateDef[] }
export interface Flock { id: string; name: string; kind: string; birds: number; hatchedOn: string | null; ageWeeks: number | null; house: string | null; createdAt: string }
export interface Treatment { id: string; name: string; group: string; forCauses: string[]; how: string | null; days: string | null; withdrawal: string; restricted: boolean; cautions: string[]; withheldBecause?: 'LAYING' | 'NOT_REVIEWED' }
export interface Cause { key: string; name: string; likelihood: 'LIKELY' | 'POSSIBLE' | 'LESS_LIKELY'; why: string; howToTellApart?: string }
export interface FarmResult {
  outcome: 'DIAGNOSED' | 'NEEDS_MORE_INFO' | 'NOT_POULTRY'; summary: string; summaryPidgin?: string; confidence: 'LOW' | 'MEDIUM' | 'HIGH'; urgency: 'URGENT' | 'SOON' | 'ROUTINE'; level: 'NORMAL' | 'CAUTION' | 'STOP';
  vetNow: boolean; signsSeen: string[]; possibleCauses: Cause[]; nowSteps: string[]; askVet: string[]; supplies: { name: string; note?: string }[]; biosecurity: string[]; photoRequests: string[];
  triggers: { code: string; text: string }[]; report: boolean; notes: string[]; treatments: Treatment[]; viral: boolean;
}
export interface CheckCard { id: string; flockId: string | null; createdAt: string; outcome: string; confidence: string; level: string; urgency: string; summary: string; top: string | null }
export interface Check extends CheckCard { note: string | null; signs: string[]; sick: number | null; dead24h: number | null; photoCount: number; result: FarmResult }
export interface Vet { id: string; name: string; clinic: string | null; licenceNo: string; state: string; lga: string; town: string | null; address: string | null; phone: string; whatsapp: string | null; services: string[]; emergency: boolean; verifiedAt: string | null }
export interface Office { id: string; state: string; name: string; phone: string | null; email: string | null; address: string | null; verified: boolean }
export interface VetsResponse { state: string; lga: string; vets: Vet[]; offices: Office[]; note?: string }
export interface CatalogueItem { id: string; name: string; group: string; unit: string; specs?: string[] }
export interface SupplyItem { name: string; spec?: string; qty: number; unit?: string; catalogueId?: string }
export interface Quote { id: string; totalKobo: number; itemsTotalKobo: number; deliveryFeeKobo: number; etaMinutes: number; complete: boolean; validUntil: string; note: string | null; lines: { index: number; available: boolean; unitPriceKobo?: number; note?: string }[]; supplier: { id: string; name: string; area: string; rating: number | null; ratingCount: number; contactPhone?: string; address?: string } }
export interface SupplyView { id: string; items: SupplyItem[]; createdAt: string; status: string; expiresAt?: string; suppliersAlerted?: number; quotes: Quote[] }
export interface StaffVet extends Vet { status: string; staffNote: string | null; submittedAt: string }

const json = (b: unknown) => JSON.stringify(b);
export const api = {
  meta: () => request<Meta>('/farm-meta'),
  requestOtp: (phone: string) => request<{ sent: boolean; devOtp?: string }>('/farm-auth/otp/request', { method: 'POST', body: json({ phone }) }),
  verifyOtp: (b: { phone: string; code: string; name?: string; state?: string; lga?: string; language?: Lang }) => request<{ token: string; isNew: boolean; farmer: Farmer }>('/farm-auth/otp/verify', { method: 'POST', body: json(b) }),
  me: () => request<Farmer>('/farm/me'),
  updateMe: (b: Partial<Pick<Farmer, 'name' | 'state' | 'lga' | 'language'>>) => request<Farmer>('/farm/me', { method: 'PATCH', body: json(b) }),
  flocks: () => request<Flock[]>('/farm/flocks'),
  addFlock: (b: { name: string; kind: string; birds: number; hatchedOn?: string | null; house?: string | null }) => request<Flock>('/farm/flocks', { method: 'POST', body: json(b) }),
  updateFlock: (id: string, b: Partial<{ name: string; kind: string; birds: number; hatchedOn: string | null; house: string | null }>) => request<Flock>(`/farm/flocks/${id}`, { method: 'PATCH', body: json(b) }),
  archiveFlock: (id: string) => request<{ archived: boolean }>(`/farm/flocks/${id}`, { method: 'DELETE' }),
  checks: (flockId?: string) => request<CheckCard[]>(`/farm/checks${flockId ? `?flockId=${flockId}` : ''}`),
  check: (id: string) => request<Check>(`/farm/checks/${id}`),
  runCheck: (form: FormData) => request<Check>('/farm/checks', { method: 'POST', body: form }),
  vets: (state?: string, lga?: string) => request<VetsResponse>(`/farm/vets${state ? `?state=${encodeURIComponent(state)}${lga ? `&lga=${encodeURIComponent(lga)}` : ''}` : ''}`),
  vetContact: (id: string, channel: 'CALL' | 'WHATSAPP') => request<{ ok: boolean }>(`/farm/vets/${id}/contact`, { method: 'POST', body: json({ channel }) }),
  catalogue: () => request<{ items: CatalogueItem[]; source: string; note: string }>('/farm/supplies/catalogue'),
  requestSupplies: (b: { items: SupplyItem[]; note?: string }) => request<{ id: string; message: string; whatsappUrl: string; supply: { requestId: string; suppliersAlerted: number } | null }>('/farm/supplies/request', { method: 'POST', body: json(b) }),
  supplyRequests: () => request<{ id: string; createdAt: string; items: SupplyItem[]; hasSuppliers: boolean }[]>('/farm/supplies'),
  supplyRequest: (id: string) => request<SupplyView>(`/farm/supplies/${id}`),
  // vets sign up (public)
  vetOtp: (phone: string) => request<{ sent: boolean; devOtp?: string }>('/farm-vets/otp/request', { method: 'POST', body: json({ phone }) }),
  vetRegister: (b: Record<string, unknown>) => request<{ status: string; message: string }>('/farm-vets/register', { method: 'POST', body: json(b) }),
  // staff (admin key typed by staff, kept in memory only)
  staffVets: (key: string, status?: string) => request<StaffVet[]>(`/admin/farm/vets${status ? `?status=${status}` : ''}`, {}, { 'x-admin-key': key }),
  staffVetSet: (key: string, id: string, b: { status?: string; staffNote?: string }) => request<StaffVet>(`/admin/farm/vets/${id}`, { method: 'PATCH', body: json(b) }, { 'x-admin-key': key }),
  staffOffices: (key: string) => request<Office[]>('/admin/farm/state-offices', {}, { 'x-admin-key': key }),
  staffOfficeSet: (key: string, b: { state: string; name: string; phone?: string; email?: string; address?: string; source?: string; verified?: boolean }) => request<Office>('/admin/farm/state-offices', { method: 'PUT', body: json(b) }, { 'x-admin-key': key }),
  staffOfficeDelete: (key: string, id: string) => request<{ deleted: boolean }>(`/admin/farm/state-offices/${id}`, { method: 'DELETE' }, { 'x-admin-key': key }),
};

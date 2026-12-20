import React from 'react';
import { api, ApiError, type Meta, type Office, type StaffVet } from '../lib/api';
import { useI18n } from '../i18n';
import { Button, Card, Err, Field, Screen, input, telHref } from '../lib/ui';

// For Estate Copilot staff. The staff key is typed in and kept in memory only (never saved).
export default function Staff({ meta }: { meta: Meta | null }) {
  const { t } = useI18n();
  const [key, setKey] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [filter, setFilter] = React.useState<'PENDING' | ''>('PENDING');
  const [vets, setVets] = React.useState<StaffVet[]>([]);
  const [offices, setOffices] = React.useState<Office[]>([]);
  const [err, setErr] = React.useState<string | null>(null);
  const [o, setO] = React.useState({ state: '', name: '', phone: '', email: '', address: '', source: '', verified: false });

  const load = React.useCallback(async (k: string, f: string) => {
    setErr(null);
    try { setVets(await api.staffVets(k, f || undefined)); setOffices(await api.staffOffices(k)); setOpen(true); }
    catch (x) { setOpen(false); setErr(x instanceof ApiError ? x.message : 'Failed'); }
  }, []);
  async function setStatus(v: StaffVet, status: string) { try { await api.staffVetSet(key, v.id, { status }); await load(key, filter); } catch (x) { setErr(x instanceof ApiError ? x.message : 'Failed'); } }
  async function saveOffice(e: React.FormEvent) {
    e.preventDefault();
    try { await api.staffOfficeSet(key, { state: o.state, name: o.name, phone: o.phone || undefined, email: o.email || undefined, address: o.address || undefined, source: o.source || undefined, verified: o.verified }); setO({ ...o, name: '', phone: '', email: '', address: '', source: '' }); await load(key, filter); }
    catch (x) { setErr(x instanceof ApiError ? x.message : 'Failed'); }
  }

  return (
    <Screen title={t('staff.title')}>
      <Err text={err} />
      {!open ? (
        <form onSubmit={(e) => { e.preventDefault(); void load(key, filter); }} className="space-y-3">
          <Field label={t('staff.key')}><input className={input} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></Field>
          <Button type="submit">{t('staff.open')}</Button>
        </form>
      ) : (
        <>
          <div className="mb-3 flex gap-2">{(['PENDING', ''] as const).map((f) => <button key={f || 'all'} onClick={() => { setFilter(f); void load(key, f); }} className={`min-h-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${filter === f ? 'border-leaf-500 bg-leaf-500 text-white' : 'border-black/15 bg-white'}`}>{f ? t('staff.pending') : t('staff.all')}</button>)}</div>
          <div className="mb-6 space-y-3">{vets.map((v) => (
            <Card key={v.id} className="p-4 text-sm">
              <p className="text-base font-bold">{v.name} <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs">{v.status}</span></p>
              <p>{v.clinic}</p><p>VCN: <b>{v.licenceNo}</b></p><p>{[v.town, v.lga, v.state].filter(Boolean).join(', ')}</p><p><a className="underline" href={telHref(v.phone)}>{v.phone}</a></p><p className="text-[#5f6f63]">{v.services.join(', ')}</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Button onClick={() => void setStatus(v, 'ACTIVE')} disabled={v.status === 'ACTIVE'}>{t('staff.approve').split(':')[0]}</Button>
                <Button variant="ghost" onClick={() => void setStatus(v, 'REJECTED')}>{t('staff.reject')}</Button>
                <Button variant="danger" onClick={() => void setStatus(v, 'SUSPENDED')}>{t('staff.suspend')}</Button>
              </div>
              <p className="mt-2 text-xs text-[#7d8a80]">{t('staff.approve')}</p>
            </Card>
          ))}</div>
          <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('staff.offices')}</h2>
          <p className="mb-3 text-xs text-[#7d8a80]">{t('staff.officeHint')}</p>
          <div className="mb-3 space-y-2">{offices.map((x) => <Card key={x.id} className="p-3 text-sm"><b>{x.state}: {x.name}</b> {x.verified ? '✓' : ''}<br />{x.phone} {x.email}</Card>)}</div>
          <form onSubmit={saveOffice} className="space-y-3">
            <Field label={t('vets.state')}><select className={input} required value={o.state} onChange={(e) => setO({ ...o, state: e.target.value })}><option value="">{t('common.select')}</option>{meta?.states.map((s) => <option key={s.slug}>{s.name}</option>)}</select></Field>
            <Field label="Office name"><input className={input} required value={o.name} onChange={(e) => setO({ ...o, name: e.target.value })} /></Field>
            <Field label="Phone"><input className={input} value={o.phone} onChange={(e) => setO({ ...o, phone: e.target.value })} /></Field>
            <Field label="Email"><input className={input} value={o.email} onChange={(e) => setO({ ...o, email: e.target.value })} /></Field>
            <Field label="Address"><input className={input} value={o.address} onChange={(e) => setO({ ...o, address: e.target.value })} /></Field>
            <Field label="Source (call, letter, website)"><input className={input} value={o.source} onChange={(e) => setO({ ...o, source: e.target.value })} /></Field>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={o.verified} onChange={(e) => setO({ ...o, verified: e.target.checked })} />{t('staff.verified')}</label>
            <Button type="submit">{t('staff.addOffice')}</Button>
          </form>
        </>
      )}
    </Screen>
  );
}

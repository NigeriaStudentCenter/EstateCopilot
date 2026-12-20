import React from 'react';
import { api, ApiError, type Meta } from '../lib/api';
import { useI18n } from '../i18n';
import { Button, Chip, Err, Field, Screen, input } from '../lib/ui';

export default function VetSignup({ meta, onDone }: { meta: Meta | null; onDone: () => void }) {
  const { t } = useI18n();
  const [step, setStep] = React.useState<'phone' | 'form' | 'done'>('phone');
  const [phone, setPhone] = React.useState('');
  const [devOtp, setDevOtp] = React.useState<string>();
  const [f, setF] = React.useState({ code: '', name: '', clinic: '', licenceNo: '', state: '', lga: '', town: '', address: '', whatsapp: '', emergency: false });
  const [services, setServices] = React.useState<string[]>(['POULTRY']);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState('');
  const set = (k: keyof typeof f, v: string | boolean) => setF((cur) => ({ ...cur, [k]: v }));
  const lgas = meta?.states.find((s) => s.name === f.state)?.lgas ?? [];

  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try { const r = await api.vetOtp(phone.trim()); setDevOtp(r.devOtp); setStep('form'); }
    catch (x) { setErr(x instanceof ApiError ? (x.status === 404 ? t('vs.closed') : x.message) : t('common.error')); }
    finally { setBusy(false); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const r = await api.vetRegister({ phone: phone.trim(), code: f.code, name: f.name.trim(), clinic: f.clinic.trim() || undefined, licenceNo: f.licenceNo.trim(), state: f.state, lga: f.lga, town: f.town.trim() || undefined, address: f.address.trim() || undefined, whatsapp: f.whatsapp.trim() || undefined, services, emergency: f.emergency });
      setMsg(r.message); setStep('done');
    } catch (x) { setErr(x instanceof ApiError ? x.message : t('common.error')); }
    finally { setBusy(false); }
  }

  return (
    <Screen title={t('vs.title')} back={() => { window.location.hash = '#/home'; }}>
      <p className="mb-4 text-sm text-[#5f6f63]">{t('vs.intro')}</p>
      <Err text={err} />
      {step === 'phone' && (
        <form onSubmit={send} className="space-y-4">
          <Field label={t('vs.phone')}><input className={input} inputMode="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 000 0000" /></Field>
          <Button type="submit" disabled={busy}>{t('vs.send')}</Button>
        </form>
      )}
      {step === 'form' && (
        <form onSubmit={submit} className="space-y-4">
          <Field label={t('vs.code')} hint={devOtp ? t('login.yourCode', { code: devOtp }) : t('login.codeSent', { phone })}><input className={`${input} text-center tracking-[0.4em]`} inputMode="numeric" maxLength={6} required value={f.code} onChange={(e) => set('code', e.target.value.replace(/\D/g, ''))} /></Field>
          <Field label={t('vs.name')}><input className={input} required value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label={`${t('vs.clinic')} (${t('common.optional')})`}><input className={input} value={f.clinic} onChange={(e) => set('clinic', e.target.value)} /></Field>
          <Field label={t('vs.licence')} hint={t('vs.licenceHint')}><input className={input} required value={f.licenceNo} onChange={(e) => set('licenceNo', e.target.value)} /></Field>
          <Field label={t('vs.state')}><select className={input} required value={f.state} onChange={(e) => { set('state', e.target.value); set('lga', ''); }}><option value="">{t('common.select')}</option>{meta?.states.map((s) => <option key={s.slug} value={s.name}>{s.name}</option>)}</select></Field>
          <Field label={t('vs.lga')}><select className={input} required disabled={!lgas.length} value={f.lga} onChange={(e) => set('lga', e.target.value)}><option value="">{t('common.select')}</option>{lgas.map((l) => <option key={l} value={l}>{l}</option>)}</select></Field>
          <Field label={`${t('vs.town')} (${t('common.optional')})`}><input className={input} value={f.town} onChange={(e) => set('town', e.target.value)} /></Field>
          <Field label={`${t('vs.address')} (${t('common.optional')})`}><input className={input} value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
          <Field label={`${t('vs.whatsapp')} (${t('common.optional')})`}><input className={input} inputMode="tel" value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} /></Field>
          <div><span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#5f6f63]">{t('vs.services')}</span><div className="flex flex-wrap gap-2">{(meta?.services ?? ['POULTRY']).map((s) => <Chip key={s} on={services.includes(s)} onClick={() => setServices((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))}>{t(`svc.${s}` as 'svc.POULTRY')}</Chip>)}</div></div>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.emergency} onChange={(e) => set('emergency', e.target.checked)} />{t('vs.emergency')}</label>
          <Button type="submit" disabled={busy || services.length === 0 || f.code.length !== 6}>{t('vs.submit')}</Button>
        </form>
      )}
      {step === 'done' && <div className="rounded-2xl border border-leaf-100 bg-leaf-50 p-4"><p className="font-bold">{t('vs.doneTitle')}</p><p className="mt-1 text-sm">{msg}</p><Button className="mt-4" onClick={onDone}>{t('common.close')}</Button></div>}
    </Screen>
  );
}

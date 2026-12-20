import React from 'react';
import { api, ApiError, type Lang, type Meta } from '../lib/api';
import { setToken } from '../lib/auth';
import { useI18n } from '../i18n';
import { Button, Err, Field, input } from '../lib/ui';

const LANGS: Lang[] = ['en', 'ha', 'yo', 'ig', 'pcm'];

export default function Login({ meta, onDone }: { meta: Meta | null; onDone: () => void }) {
  const { t, lang, setLang } = useI18n();
  const [step, setStep] = React.useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = React.useState('');
  const [code, setCode] = React.useState('');
  const [devOtp, setDevOtp] = React.useState<string>();
  const [needProfile, setNeedProfile] = React.useState(false);
  const [name, setName] = React.useState('');
  const [stateName, setStateName] = React.useState('');
  const [lga, setLga] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const lgas = meta?.states.find((s) => s.name === stateName)?.lgas ?? [];

  async function sendCode(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try { const r = await api.requestOtp(phone.trim()); setDevOtp(r.devOtp); setStep('code'); }
    catch (err) { setError(err instanceof ApiError ? (err.status === 403 ? t('login.closed') : err.message) : t('common.error')); }
    finally { setBusy(false); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const r = await api.verifyOtp({ phone: phone.trim(), code: code.trim(), language: lang, ...(needProfile ? { name: name.trim(), state: stateName, lga } : {}) });
      setToken(r.token); onDone();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) { setNeedProfile(true); setError(t('login.newHere')); }
      else setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center px-6 py-8">
      <div className="mb-6 text-center">
        <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="mx-auto mb-3 h-16 w-16 rounded-2xl" />
        <h1 className="text-2xl font-extrabold">{t('login.title')}</h1>
        <p className="mt-1 text-sm text-[#5f6f63]">{t('app.tagline')}</p>
      </div>
      <div className="mb-4 flex flex-wrap justify-center gap-2" role="group" aria-label={t('login.language')}>
        {LANGS.map((l) => <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} className={`min-h-0 rounded-full border px-3 py-1.5 text-sm font-medium ${lang === l ? 'border-leaf-500 bg-leaf-500 text-white' : 'border-black/15 bg-white'}`}>{t(`lang.${l}` as 'lang.en')}</button>)}
      </div>
      <Err text={error} />
      {step === 'phone' ? (
        <form onSubmit={sendCode} className="space-y-4">
          <Field label={t('login.phone')} hint={t('login.phoneHint')}>
            <input className={input} inputMode="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 000 0000" />
          </Field>
          <Button type="submit" disabled={busy}>{busy ? t('login.sending') : t('login.sendCode')}</Button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <Field label={t('login.code')} hint={devOtp ? t('login.yourCode', { code: devOtp }) : t('login.codeSent', { phone })}>
            <input className={`${input} text-center text-lg tracking-[0.5em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
          </Field>
          {needProfile && (
            <>
              <Field label={t('login.name')}><input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('login.namePh')} required /></Field>
              <Field label={t('login.state')}>
                <select className={input} value={stateName} onChange={(e) => { setStateName(e.target.value); setLga(''); }} required>
                  <option value="">{t('common.select')}</option>
                  {meta?.states.map((s) => <option key={s.slug} value={s.name}>{s.name}</option>)}
                </select>
              </Field>
              <Field label={t('login.lga')}>
                <select className={input} value={lga} onChange={(e) => setLga(e.target.value)} required disabled={!lgas.length}>
                  <option value="">{t('common.select')}</option>
                  {lgas.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </Field>
            </>
          )}
          <Button type="submit" disabled={busy || code.length !== 6 || (needProfile && (!name || !stateName || !lga))}>{busy ? t('login.checking') : needProfile ? t('login.create') : t('login.continue')}</Button>
          <button type="button" onClick={() => { setStep('phone'); setNeedProfile(false); setError(null); }} className="w-full py-2 text-center text-xs text-[#7d8a80]">{t('login.change')}</button>
        </form>
      )}
      <a href="#/vet-signup" className="mt-8 block text-center text-sm font-semibold text-leaf-600 underline">{t('login.vet')}</a>
      <p className="mt-6 text-center text-xs text-[#7d8a80]">{t('disclaimer')}</p>
    </div>
  );
}

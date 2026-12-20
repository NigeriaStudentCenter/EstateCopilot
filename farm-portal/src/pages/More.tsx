import React from 'react';
import type { Ctx } from '../App';
import { api, ApiError, type Lang } from '../lib/api';
import { useI18n } from '../i18n';
import { Button, Card, Err, Field, Screen, input } from '../lib/ui';

const LANGS: Lang[] = ['en', 'ha', 'yo', 'ig', 'pcm'];
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

export default function More({ ctx }: { ctx: Ctx }) {
  const { t, lang, setLang } = useI18n();
  const [name, setName] = React.useState(ctx.me.name);
  const [state, setState] = React.useState(ctx.me.state);
  const [lga, setLga] = React.useState(ctx.me.lga);
  const [err, setErr] = React.useState<string | null>(null);
  const lgas = ctx.meta.states.find((s) => s.name === state)?.lgas ?? [];
  async function save(patch: Parameters<typeof api.updateMe>[0]) {
    setErr(null);
    try { await api.updateMe(patch); ctx.flash(t('common.saved')); ctx.reload(); } catch (x) { setErr(x instanceof ApiError ? x.message : t('common.error')); }
  }
  return (
    <Screen title={t('more.title')}>
      <Err text={err} />
      <Card className="mb-4 space-y-4 p-4">
        <Field label={t('more.language')}>
          <select className={input} value={lang} onChange={(e) => { const l = e.target.value as Lang; setLang(l); void save({ language: l }); }}>{LANGS.map((l) => <option key={l} value={l}>{t(`lang.${l}` as 'lang.en')}</option>)}</select>
        </Field>
        <Field label={t('more.name')}><input className={input} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim().length >= 2 && name !== ctx.me.name && void save({ name: name.trim() })} /></Field>
        <Field label={t('more.state')}><select className={input} value={state} onChange={(e) => { setState(e.target.value); const l = ctx.meta.states.find((s) => s.name === e.target.value)?.lgas[0] ?? ''; setLga(l); void save({ state: e.target.value, lga: l }); }}>{ctx.meta.states.map((s) => <option key={s.slug} value={s.name}>{s.name}</option>)}</select></Field>
        <Field label={t('more.lga')}><select className={input} value={lga} onChange={(e) => { setLga(e.target.value); void save({ lga: e.target.value }); }}>{lgas.map((l) => <option key={l} value={l}>{l}</option>)}</select></Field>
        <p className="text-sm text-[#5f6f63]">{t('more.phone')}: {ctx.me.phone}</p>
      </Card>
      {isIos() && <p className="mb-4 rounded-xl bg-black/5 p-3 text-sm">{t('more.install')}</p>}
      <div className="mb-4 space-y-2">
        <Button variant="ghost" onClick={() => ctx.go('flocks')}>{t('flock.title')}</Button>
        <Button variant="ghost" onClick={() => ctx.go('history')}>{t('history.title')}</Button>
        <Button variant="ghost" onClick={() => ctx.go('guide')}>{t('guide.title')}</Button>
        <Button variant="ghost" onClick={ctx.signOut}>{t('more.signOut')}</Button>
      </div>
      <Card className="p-4 text-sm"><h2 className="mb-1 font-bold">{t('more.about')}</h2><p>{t('more.aboutBody')}</p></Card>
    </Screen>
  );
}

import React from 'react';
import type { Ctx } from '../App';
import { api, ApiError, type Flock } from '../lib/api';
import { useI18n } from '../i18n';
import { Button, Card, Err, Field, Screen, input } from '../lib/ui';

export default function Flocks({ ctx }: { ctx: Ctx }) {
  const { t, tf } = useI18n();
  const [flocks, setFlocks] = React.useState<Flock[] | null>(null);
  const [edit, setEdit] = React.useState<Partial<Flock> | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const load = () => api.flocks().then(setFlocks).catch(() => setFlocks([]));
  React.useEffect(() => { void load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!edit) return; setErr(null);
    const body = { name: (edit.name ?? '').trim(), kind: edit.kind ?? 'BROILER', birds: Number(edit.birds), hatchedOn: edit.hatchedOn || null, house: edit.house || null };
    try { if (edit.id) await api.updateFlock(edit.id, body); else await api.addFlock(body); setEdit(null); ctx.flash(t('common.saved')); await load(); }
    catch (x) { setErr(x instanceof ApiError ? x.message : t('common.error')); }
  }
  async function archive() {
    if (!edit?.id || !window.confirm(t('flock.confirmArchive'))) return;
    try { await api.archiveFlock(edit.id); setEdit(null); await load(); } catch (x) { setErr(x instanceof ApiError ? x.message : t('common.error')); }
  }
  const kindLabel = (id: string) => tf(ctx.meta.kinds.find((k) => k.id === id)?.label ?? id);

  if (edit) return (
    <Screen title={edit.id ? t('flock.edit') : t('flock.add')} back={() => setEdit(null)}>
      <Err text={err} />
      <form onSubmit={save} className="space-y-4">
        <Field label={t('flock.name')}><input className={input} value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder={t('flock.namePh')} required /></Field>
        <Field label={t('flock.kind')}><select className={input} value={edit.kind ?? 'BROILER'} onChange={(e) => setEdit({ ...edit, kind: e.target.value })}>{ctx.meta.kinds.map((k) => <option key={k.id} value={k.id}>{tf(k.label)}</option>)}</select></Field>
        <Field label={t('flock.birds')}><input className={input} inputMode="numeric" type="number" min={1} max={500000} value={edit.birds ?? ''} onChange={(e) => setEdit({ ...edit, birds: Number(e.target.value) })} required /></Field>
        <Field label={t('flock.hatched')}><input className={input} type="date" max={new Date().toISOString().slice(0, 10)} value={edit.hatchedOn ?? ''} onChange={(e) => setEdit({ ...edit, hatchedOn: e.target.value })} /></Field>
        <Field label={t('flock.house')}><select className={input} value={edit.house ?? ''} onChange={(e) => setEdit({ ...edit, house: e.target.value })}><option value="">{t('common.select')}</option>{ctx.meta.houses.map((h) => <option key={h.id} value={h.id}>{tf(h.label)}</option>)}</select></Field>
        <Button type="submit">{t('common.save')}</Button>
        {edit.id && <Button type="button" variant="ghost" onClick={archive}>{t('flock.archive')}</Button>}
      </form>
    </Screen>
  );
  return (
    <Screen title={t('flock.title')} back={() => ctx.go('home')}>
      <Err text={err} />
      <div className="mb-4 space-y-2">
        {flocks === null ? <p className="text-sm">{t('common.loading')}</p> : flocks.length === 0 ? <p className="text-sm text-[#5f6f63]">{t('flock.empty')}</p> : flocks.map((f) => (
          <button key={f.id} onClick={() => setEdit(f)} className="block w-full text-left"><Card className="flex items-center justify-between p-3 text-sm"><span><b>{f.name}</b><br /><span className="text-[#5f6f63]">{kindLabel(f.kind)}</span></span><span className="text-right">{f.birds} {t('common.birds')}<br /><span className="text-[#5f6f63]">{f.ageWeeks != null ? t('common.weeksOld', { n: f.ageWeeks }) : ''}</span></span></Card></button>
        ))}
      </div>
      <Button onClick={() => setEdit({ kind: 'BROILER' })}>{t('flock.add')}</Button>
    </Screen>
  );
}

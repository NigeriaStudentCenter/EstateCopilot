import React from 'react';
import type { Ctx } from '../App';
import { api, ApiError, type Flock } from '../lib/api';
import { compressImage } from '../lib/compressImage';
import { useI18n } from '../i18n';
import { Button, Chip, Err, Field, Screen, input } from '../lib/ui';

export default function Check({ ctx }: { ctx: Ctx }) {
  const { t, tf } = useI18n();
  const [flocks, setFlocks] = React.useState<Flock[]>([]);
  const [flockId, setFlockId] = React.useState('');
  const [kind, setKind] = React.useState('');
  const [birds, setBirds] = React.useState('');
  const [age, setAge] = React.useState('');
  const [files, setFiles] = React.useState<{ file: File; url: string }[]>([]);
  const [signs, setSigns] = React.useState<string[]>([]);
  const [sick, setSick] = React.useState('');
  const [dead, setDead] = React.useState('');
  const [vacc, setVacc] = React.useState('');
  const [note, setNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => { api.flocks().then((f) => { setFlocks(f); if (f.length === 1) setFlockId(f[0].id); }).catch(() => {}); }, []);
  React.useEffect(() => () => files.forEach((f) => URL.revokeObjectURL(f.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function addPhotos(list: FileList | null) {
    if (!list) return;
    const room = ctx.meta.maxPhotos - files.length;
    const picked = await Promise.all(Array.from(list).slice(0, room).map(compressImage));
    setFiles((cur) => [...cur, ...picked.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    if (fileRef.current) fileRef.current.value = '';
  }
  const toggle = (id: string) => setSigns((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function run(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (files.length === 0 && signs.length === 0) { setErr(t('check.need')); return; }
    setBusy(true);
    const f = new FormData();
    files.forEach((x) => f.append('images', x.file));
    f.append('signs', JSON.stringify(signs));
    if (flockId) f.append('flockId', flockId); else { if (kind) f.append('kind', kind); if (birds) f.append('birds', birds); if (age) f.append('ageWeeks', age); }
    if (sick) f.append('sick', sick);
    if (dead) f.append('dead24h', dead);
    if (vacc) f.append('vaccinated', vacc);
    if (note.trim()) f.append('note', note.trim());
    try { const c = await api.runCheck(f); ctx.go(`result/${c.id}`); }
    catch (x) { setErr(x instanceof ApiError ? (x.status === 429 ? t('check.limit') : x.message) : t('common.error')); }
    finally { setBusy(false); }
  }

  if (busy) return (
    <Screen title={t('check.title')}>
      <div className="mt-10 text-center"><div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-leaf-100 border-t-leaf-500" /><p className="font-semibold">{t('check.running')}</p><p className="text-sm text-[#5f6f63]">{t('check.runningHint')}</p></div>
    </Screen>
  );
  return (
    <Screen title={t('check.title')}>
      <button type="button" onClick={() => ctx.go('vets')} className="mb-4 w-full rounded-xl border border-yolk-100 bg-yolk-50 p-3 text-left text-sm text-yolk-700">{t('check.emergency')} <b className="underline">{t('home.vets')} →</b></button>
      <Err text={err} />
      <form onSubmit={run} className="space-y-5">
        <Field label={t('check.flock')}>
          <select className={input} value={flockId} onChange={(e) => setFlockId(e.target.value)}>
            <option value="">{t('check.noFlock')}</option>
            {flocks.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.birds})</option>)}
          </select>
        </Field>
        {!flockId && (
          <div className="grid grid-cols-1 gap-3">
            <Field label={t('check.kind')}><select className={input} value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{t('common.select')}</option>{ctx.meta.kinds.map((k) => <option key={k.id} value={k.id}>{tf(k.label)}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('check.birds')}><input className={input} inputMode="numeric" value={birds} onChange={(e) => setBirds(e.target.value.replace(/\D/g, ''))} /></Field>
              <Field label={t('check.age')}><input className={input} inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, ''))} /></Field>
            </div>
          </div>
        )}

        <div>
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5f6f63]">{t('check.photos')}</span>
          <p className="mb-2 text-xs text-[#7d8a80]">{t('check.photosHint', { n: ctx.meta.maxPhotos })}</p>
          <div className="flex flex-wrap gap-2">
            {files.map((x, i) => (
              <div key={x.url} className="relative h-24 w-24 overflow-hidden rounded-xl border border-black/10">
                <img src={x.url} alt="" className="h-full w-full object-cover" />
                <button type="button" aria-label={t('common.remove')} onClick={() => { URL.revokeObjectURL(x.url); setFiles(files.filter((_, j) => j !== i)); }} className="absolute right-1 top-1 grid h-7 min-h-0 w-7 place-items-center rounded-full bg-black/60 text-white">×</button>
              </div>
            ))}
            {files.length < ctx.meta.maxPhotos && (
              <button type="button" onClick={() => fileRef.current?.click()} className="grid h-24 w-24 place-items-center rounded-xl border-2 border-dashed border-leaf-500 text-center text-xs font-semibold text-leaf-600"><span><span className="block text-2xl" aria-hidden>📷</span>{t('check.addPhoto')}</span></button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void addPhotos(e.target.files)} />
        </div>

        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#5f6f63]">{t('check.signs')}</span>
          <div className="flex flex-wrap gap-2">{ctx.meta.signs.map((s) => <Chip key={s.id} on={signs.includes(s.id)} onClick={() => toggle(s.id)}>{tf(s.label)}</Chip>)}</div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('check.sick')}><input className={input} inputMode="numeric" value={sick} onChange={(e) => setSick(e.target.value.replace(/\D/g, ''))} /></Field>
          <Field label={t('check.dead')}><input className={input} inputMode="numeric" value={dead} onChange={(e) => setDead(e.target.value.replace(/\D/g, ''))} /></Field>
        </div>
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#5f6f63]">{t('check.vaccinated')}</span>
          <div className="flex gap-2">{(['YES', 'NO', 'UNSURE'] as const).map((v) => <Chip key={v} on={vacc === v} onClick={() => setVacc(vacc === v ? '' : v)}>{t(v === 'YES' ? 'common.yes' : v === 'NO' ? 'common.no' : 'common.unsure')}</Chip>)}</div>
        </div>
        <Field label={`${t('check.note')} (${t('common.optional')})`}><textarea className={input} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('check.notePh')} /></Field>
        <Button type="submit">{t('check.run')}</Button>
        <p className="text-xs text-[#7d8a80]">{t('disclaimer')}</p>
      </form>
    </Screen>
  );
}

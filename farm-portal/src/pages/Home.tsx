import React from 'react';
import type { Ctx } from '../App';
import { api, type CheckCard, type Flock } from '../lib/api';
import { useI18n } from '../i18n';
import { Card } from '../lib/ui';

export default function Home({ ctx }: { ctx: Ctx }) {
  const { t, tf } = useI18n();
  const [flocks, setFlocks] = React.useState<Flock[]>([]);
  const [checks, setChecks] = React.useState<CheckCard[]>([]);
  React.useEffect(() => { api.flocks().then(setFlocks).catch(() => {}); api.checks().then(setChecks).catch(() => {}); }, []);
  const last = checks[0];
  const stopRecent = last && last.level === 'STOP' && Date.now() - new Date(last.createdAt).getTime() < 3 * 86400000;
  const kindLabel = (id: string) => tf(ctx.meta.kinds.find((k) => k.id === id)?.label ?? id);

  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">{t('home.hello', { name: ctx.me.name.split(' ')[0] })}</h1>
      {stopRecent && (
        <button onClick={() => ctx.go(`result/${last.id}`)} className="mb-3 w-full rounded-2xl border border-alarm-100 bg-alarm-50 p-4 text-left text-sm text-alarm-700">
          <b>{t('home.stopLast')}</b> <span className="underline">{t('home.openLast')}</span>
        </button>
      )}
      <button onClick={() => ctx.go('check')} className="mb-3 flex w-full items-center gap-4 rounded-2xl bg-leaf-500 p-5 text-left text-white active:bg-leaf-600">
        <span className="text-4xl" aria-hidden>📷</span>
        <span><span className="block text-lg font-extrabold">{t('home.check')}</span><span className="block text-sm opacity-90">{t('home.checkSub')}</span></span>
      </button>
      <button onClick={() => ctx.go('vets')} className="mb-5 w-full rounded-2xl border border-yolk-100 bg-yolk-50 p-4 text-left">
        <span className="block font-bold text-yolk-700">{t('home.emergency')}</span><span className="text-sm text-yolk-700">{t('home.emergencySub')} →</span>
      </button>

      <div className="mb-5 grid grid-cols-3 gap-2 text-center text-sm font-semibold">
        {[['vets', '🩺', t('home.vets')], ['supplies', '🛒', t('home.supplies')], ['guide', '📖', t('home.guide')]].map(([to, ic, label]) => (
          <button key={to} onClick={() => ctx.go(to)} className="rounded-2xl border border-black/10 bg-white px-1 py-3"><span className="block text-2xl" aria-hidden>{ic}</span><span className="block text-xs leading-tight">{label}</span></button>
        ))}
      </div>

      <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('home.flocks')}</h2><button onClick={() => ctx.go('flocks')} className="min-h-0 text-sm font-semibold text-leaf-600">{flocks.length ? t('common.edit') : t('home.addFlock')}</button></div>
      {flocks.length === 0 ? <Card className="mb-5 p-4 text-sm text-[#5f6f63]">{t('home.noFlocks')}</Card> : (
        <div className="mb-5 space-y-2">{flocks.map((f) => (
          <Card key={f.id} className="flex items-center justify-between p-3 text-sm"><span><b>{f.name}</b><br /><span className="text-[#5f6f63]">{kindLabel(f.kind)}</span></span><span className="text-right">{f.birds} {t('common.birds')}<br /><span className="text-[#5f6f63]">{f.ageWeeks != null ? t('common.weeksOld', { n: f.ageWeeks }) : ''}</span></span></Card>
        ))}</div>
      )}

      <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('home.recent')}</h2>{checks.length > 0 && <button onClick={() => ctx.go('history')} className="min-h-0 text-sm font-semibold text-leaf-600">{t('home.history')}</button>}</div>
      {checks.length === 0 ? <p className="text-sm text-[#5f6f63]">{t('home.noChecks')}</p> : <CheckList checks={checks.slice(0, 3)} go={ctx.go} />}
      <p className="mt-6 text-xs text-[#7d8a80]">{t('disclaimer')}</p>
    </div>
  );
}

export function CheckList({ checks, go }: { checks: CheckCard[]; go: (h: string) => void }) {
  const { tf } = useI18n();
  const dot = (l: string) => (l === 'STOP' ? 'bg-alarm-600' : l === 'CAUTION' ? 'bg-yolk-500' : 'bg-leaf-500');
  return (
    <div className="space-y-2">{checks.map((c) => (
      <button key={c.id} onClick={() => go(`result/${c.id}`)} className="flex w-full items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 text-left text-sm">
        <span className={`h-3 w-3 shrink-0 rounded-full ${dot(c.level)}`} />
        <span className="min-w-0 flex-1"><b className="block truncate">{c.top ?? tf(c.summary)}</b><span className="block truncate text-[#5f6f63]">{tf(c.summary)}</span></span>
        <span className="shrink-0 text-xs text-[#7d8a80]">{new Date(c.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</span>
      </button>
    ))}</div>
  );
}

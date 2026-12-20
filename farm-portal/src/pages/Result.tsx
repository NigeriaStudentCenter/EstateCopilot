import React from 'react';
import type { Ctx } from '../App';
import { api, type Check, type Treatment, type VetsResponse } from '../lib/api';
import { useI18n } from '../i18n';
import { Button, Card, Screen, telHref, waHref } from '../lib/ui';

const badge = (u: string) => (u === 'URGENT' ? 'bg-alarm-600 text-white' : u === 'SOON' ? 'bg-yolk-500 text-white' : 'bg-leaf-100 text-leaf-700');

export default function Result({ ctx, id }: { ctx: Ctx; id?: string }) {
  const { t, tf, lang } = useI18n();
  const [c, setC] = React.useState<Check | null>(null);
  const [vets, setVets] = React.useState<VetsResponse | null>(null);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => { if (id) api.check(id).then(setC).catch(() => setFailed(true)); }, [id]);
  const stop = c?.result.level === 'STOP';
  React.useEffect(() => { if (c && (stop || c.result.vetNow)) api.vets().then(setVets).catch(() => {}); }, [c, stop]);

  if (failed) return <Screen title={t('result.title')} back={() => ctx.go('home')}><p className="text-sm">{t('common.error')}</p></Screen>;
  if (!c) return <Screen title={t('result.title')}><p className="text-sm">{t('common.loading')}</p></Screen>;
  const r = c.result;
  const summary = lang === 'pcm' && r.summaryPidgin ? r.summaryPidgin : r.summary;
  const trig = (x: { code: string; text: string }) => {
    if (x.code === 'HEAVY_DEATHS' && c.dead24h != null) return t('trig.HEAVY_DEATHS', { dead: c.dead24h, ofFlock: '' });
    if (x.code === 'SUDDEN_DEATHS' || x.code === 'NERVOUS_AND_BREATHING') return t(`trig.${x.code}` as 'trig.SUDDEN_DEATHS');
    const sign = ctx.meta.signs.find((s) => s.id === x.code);
    return sign ? tf(sign.label) : tf(x.text);
  };
  const callBox = vets && (
    <Card className="mb-4 p-4">
      {vets.vets.slice(0, 2).map((v) => (
        <div key={v.id} className="mb-3 border-b border-black/10 pb-3 last:mb-0 last:border-0 last:pb-0">
          <p className="font-bold">{v.name}{v.clinic ? `, ${v.clinic}` : ''}</p><p className="mb-2 text-xs text-[#5f6f63]">{v.lga}, {v.state}{v.emergency ? ` · ${t('vets.emergency')}` : ''}</p>
          <div className="grid grid-cols-2 gap-2"><a href={telHref(v.phone)} onClick={() => void api.vetContact(v.id, 'CALL').catch(() => {})} className="rounded-xl bg-leaf-500 py-2.5 text-center text-sm font-semibold text-white">{t('common.call')}</a><a href={waHref(v.whatsapp || v.phone)} onClick={() => void api.vetContact(v.id, 'WHATSAPP').catch(() => {})} className="rounded-xl bg-[#25D366] py-2.5 text-center text-sm font-semibold text-white">{t('common.whatsapp')}</a></div>
        </div>
      ))}
      {vets.vets.length === 0 && <p className="mb-2 text-sm">{t('vets.empty')} {t('vets.emptyHelp')}</p>}
      {stop && vets.offices.map((o) => (
        <div key={o.id} className="mt-3 rounded-xl bg-alarm-50 p-3 text-sm text-alarm-700"><p className="font-bold">{t('result.report')}: {o.name}</p>{o.phone && <a href={telHref(o.phone)} className="font-semibold underline">{o.phone}</a>}{o.email && <p>{o.email}</p>}</div>
      ))}
      <button onClick={() => ctx.go('vets')} className="mt-2 min-h-0 w-full text-center text-sm font-semibold text-leaf-600">{t('result.callVet')} →</button>
    </Card>
  );
  const sec = (title: string, body: React.ReactNode) => <section className="mb-5"><h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{title}</h2>{body}</section>;
  const list = (items: string[], ordered = false) => { const L = ordered ? 'ol' : 'ul'; return <L className={`space-y-2 pl-5 text-[15px] ${ordered ? 'list-decimal' : 'list-disc'}`}>{items.map((s, i) => <li key={i}>{tf(s)}</li>)}</L>; };

  return (
    <Screen title={t('result.title')} back={() => ctx.go('home')}>
      {stop ? (
        <div className="mb-4 rounded-2xl bg-alarm-600 p-4 text-white"><p className="text-xl font-extrabold">{t('result.stop')}</p><p className="mt-2 text-sm">{tf(r.notes[0])}</p></div>
      ) : (
        <div className="mb-3 flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${badge(r.urgency)}`}>{t(r.urgency === 'URGENT' ? 'result.urgent' : r.urgency === 'SOON' ? 'result.soon' : 'result.routine')}</span><span className="rounded-full bg-black/5 px-3 py-1 text-xs font-semibold">{t(`result.conf.${r.confidence}` as 'result.conf.LOW')}</span></div>
      )}
      {r.outcome === 'NOT_POULTRY' && <p className="mb-4 text-[15px]">{t('result.notPoultry')}</p>}
      {r.outcome !== 'NOT_POULTRY' && <p className="mb-4 text-[17px] font-semibold leading-snug">{summary}</p>}
      {!stop && r.vetNow && <div className="mb-4 rounded-xl border border-yolk-100 bg-yolk-50 p-3 text-sm font-semibold text-yolk-700">{t('result.vetNow')}</div>}
      {r.triggers.length > 0 && sec(t('result.reasons'), <ul className="list-disc space-y-1 pl-5 text-[15px]">{r.triggers.map((x) => <li key={x.code}>{trig(x)}</li>)}</ul>)}
      {(stop || r.vetNow) && callBox}
      {r.nowSteps.length > 0 && sec(t('result.doNow'), list(r.nowSteps, true))}
      {r.outcome === 'NEEDS_MORE_INFO' && r.photoRequests.length > 0 && sec(t('result.moreInfo'), <>{list(r.photoRequests)}<Button className="mt-3" onClick={() => ctx.go('check')}>{t('result.again')}</Button></>)}
      {r.possibleCauses.length > 0 && sec(t('result.causes'), (
        <div className="space-y-2">{r.possibleCauses.map((p, i) => (
          <Card key={i} className="p-3 text-sm"><p className="flex items-center justify-between gap-2"><b className="text-[15px]">{p.name}</b><span className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-semibold">{t(`result.likely.${p.likelihood}` as 'result.likely.LIKELY')}</span></p><p className="mt-1">{p.why}</p>{p.howToTellApart && <p className="mt-1 text-[#5f6f63]"><b>{t('result.tellApart')}:</b> {p.howToTellApart}</p>}</Card>
        ))}</div>
      ))}
      {r.treatments.length > 0 && sec(t('result.treatments'), (
        <>
          <div className="mb-2 rounded-xl border border-yolk-100 bg-yolk-50 p-3 text-sm font-semibold text-yolk-700">{t('treat.infoOnly')}</div>
          {r.viral && <p className="mb-2 text-sm">{t('treat.viral')}</p>}
          <div className="space-y-2">{r.treatments.map((x) => <TreatmentCard key={x.id} x={x} />)}</div>
        </>
      ))}
      {r.askVet.length > 0 && sec(t('result.askVet'), list(r.askVet))}
      {r.supplies.length > 0 && sec(t('result.supplies'), <>{list(r.supplies.map((s) => s.name))}<Button className="mt-3" variant="ghost" onClick={() => ctx.go('supplies')}>{t('result.orderSupplies')}</Button></>)}
      {r.biosecurity.length > 0 && sec(t('result.biosecurity'), list(r.biosecurity))}
      {r.notes.length > 0 && sec(t('result.notes'), <ul className="list-disc space-y-2 pl-5 text-sm">{r.notes.slice(stop ? 1 : 0).map((n, i) => <li key={i}>{tf(n)}</li>)}</ul>)}
      <p className="mb-3 text-xs text-[#7d8a80]">{t('result.when', { when: new Date(c.createdAt).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}</p>
      <Button onClick={() => ctx.go('check')}>{t('result.again')}</Button>
    </Screen>
  );
}

function TreatmentCard({ x }: { x: Treatment }) {
  const { t, tf } = useI18n();
  return (
    <Card className="p-3 text-sm">
      <p className="flex flex-wrap items-center gap-2"><b className="text-[15px]">{x.name}</b><span className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-semibold">{tf(x.group)}</span>{x.restricted && <span className="rounded-full bg-alarm-50 px-2 py-0.5 text-xs font-semibold text-alarm-700">{t('treat.restricted')}</span>}</p>
      <p className="mt-1 text-[#5f6f63]">{t('treat.for')}: {x.forCauses.join(', ')}</p>
      {x.how ? (
        <dl className="mt-2 space-y-1">
          <div><dt className="inline font-semibold">{t('treat.how')}: </dt><dd className="inline">{tf(x.how)}</dd></div>
          {x.days && <div><dt className="inline font-semibold">{t('treat.days')}: </dt><dd className="inline">{tf(x.days)}</dd></div>}
          <div><dt className="inline font-semibold">{t('treat.wait')}: </dt><dd className="inline">{tf(x.withdrawal)}</dd></div>
        </dl>
      ) : <p className="mt-2 font-semibold text-yolk-700">{t(x.withheldBecause === 'LAYING' ? 'treat.withheld.LAYING' : 'treat.withheld.NOT_REVIEWED')}</p>}
      {x.cautions.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-[#5f6f63]">{x.cautions.map((c, i) => <li key={i}>{tf(c)}</li>)}</ul>}
    </Card>
  );
}

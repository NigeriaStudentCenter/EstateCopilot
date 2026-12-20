import React from 'react';
import type { Ctx } from '../App';
import { api, ApiError, type CatalogueItem, type SupplyItem, type SupplyView } from '../lib/api';
import { useI18n } from '../i18n';
import { Button, Card, Err, Field, Screen, input, naira, telHref, waHref } from '../lib/ui';

export default function Supplies({ ctx, id }: { ctx: Ctx; id?: string }) {
  return id ? <Quotes ctx={ctx} id={id} /> : <Request ctx={ctx} />;
}

function Request({ ctx }: { ctx: Ctx }) {
  const { t } = useI18n();
  const [cat, setCat] = React.useState<CatalogueItem[]>([]);
  const [q, setQ] = React.useState('');
  const [list, setList] = React.useState<(SupplyItem & { key: string })[]>([]);
  const [note, setNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState<{ id: string; whatsappUrl: string; alerted: number | null } | null>(null);
  const [mine, setMine] = React.useState<{ id: string; createdAt: string; items: SupplyItem[] }[]>([]);
  React.useEffect(() => { api.catalogue().then((r) => setCat(r.items)).catch(() => {}); api.supplyRequests().then(setMine).catch(() => {}); }, []);

  const shown = cat.filter((c) => !q.trim() || `${c.name} ${c.group}`.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = [...new Set(shown.map((c) => c.group))];
  const add = (c: CatalogueItem) => setList((cur) => (cur.some((x) => x.catalogueId === c.id) ? cur : [...cur, { key: c.id, name: c.name, qty: 1, unit: c.unit, catalogueId: c.id }]));
  async function send() {
    setBusy(true); setErr(null);
    try {
      const r = await api.requestSupplies({ items: list.map(({ key: _k, ...i }) => i), note: note.trim() || undefined });
      setSent({ id: r.id, whatsappUrl: r.whatsappUrl, alerted: r.supply?.suppliersAlerted ?? null }); setList([]); setNote('');
      api.supplyRequests().then(setMine).catch(() => {});
    } catch (x) { setErr(x instanceof ApiError ? x.message : t('common.error')); }
    finally { setBusy(false); }
  }

  if (sent) return (
    <Screen title={t('sup.sentTitle')}>
      <Card className="mb-4 p-4 text-sm">{sent.alerted != null ? <p className="font-semibold">{t('sup.alerted', { n: sent.alerted })}</p> : null}<p className="mt-1">{t('sup.sentDesk')}</p></Card>
      <div className="space-y-3"><a href={sent.whatsappUrl} target="_blank" rel="noreferrer" className="block rounded-xl bg-[#25D366] py-3 text-center font-semibold text-white">{t('sup.whatsapp')}</a><Button onClick={() => ctx.go(`supplies/${sent.id}`)}>{t('sup.quotes')}</Button><Button variant="ghost" onClick={() => setSent(null)}>{t('common.back')}</Button></div>
    </Screen>
  );
  return (
    <Screen title={t('sup.title')}>
      <p className="mb-4 text-sm text-[#5f6f63]">{t('sup.intro')}</p>
      <Err text={err} />
      {list.length > 0 && (
        <Card className="mb-4 p-3">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('sup.yourList')}</h2>
          <div className="space-y-2">{list.map((it) => (
            <div key={it.key} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1">{it.name}</span>
              <input aria-label={t('sup.qty')} className="w-20 rounded-lg border border-black/15 px-2 py-2 text-center" inputMode="numeric" value={it.qty} onChange={(e) => setList((cur) => cur.map((x) => (x.key === it.key ? { ...x, qty: Math.max(1, Math.min(5000, Number(e.target.value.replace(/\D/g, '')) || 1)) } : x)))} />
              <span className="w-10 text-xs text-[#5f6f63]">{it.unit}</span>
              <button aria-label={t('common.remove')} className="min-h-0 px-2 text-lg" onClick={() => setList((cur) => cur.filter((x) => x.key !== it.key))}>×</button></div>
          ))}</div>
          <div className="mt-3"><Field label={t('sup.note')}><input className={input} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
          <Button className="mt-3" onClick={send} disabled={busy || list.length > 15}>{busy ? t('sup.sending') : t('sup.send')}</Button>
        </Card>
      )}
      <input className={`${input} mb-3`} placeholder={t('sup.search')} value={q} onChange={(e) => setQ(e.target.value)} />
      {groups.map((g) => (
        <section key={g} className="mb-4"><h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{g}</h2>
          <div className="space-y-1.5">{shown.filter((c) => c.group === g).map((c) => (
            <button key={c.id} onClick={() => add(c)} className="flex w-full items-center justify-between rounded-xl border border-black/10 bg-white px-3 py-2.5 text-left text-sm"><span>{c.name}</span><span className="ml-2 shrink-0 rounded-full bg-leaf-50 px-2.5 py-1 text-xs font-bold text-leaf-700">+ {t('sup.add')}</span></button>
          ))}</div></section>
      ))}
      {mine.length > 0 && <section className="mb-5"><h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('sup.mine')}</h2><div className="space-y-2">{mine.map((m) => (
        <button key={m.id} onClick={() => ctx.go(`supplies/${m.id}`)} className="flex w-full items-center justify-between rounded-xl border border-black/10 bg-white p-3 text-left text-sm"><span className="min-w-0 truncate">{m.items.map((i) => i.name).join(', ')}</span><span className="ml-2 shrink-0 text-xs text-[#7d8a80]">{new Date(m.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</span></button>
      ))}</div></section>}
      <section className="mb-4 rounded-2xl bg-leaf-50 p-4 text-sm"><h2 className="mb-2 font-bold">{t('sup.tipsTitle')}</h2><ul className="list-disc space-y-1.5 pl-5">{(['sup.t1', 'sup.t2', 'sup.t3', 'sup.t4', 'sup.t5'] as const).map((k) => <li key={k}>{t(k)}</li>)}</ul></section>
    </Screen>
  );
}

function Quotes({ ctx, id }: { ctx: Ctx; id: string }) {
  const { t } = useI18n();
  const [v, setV] = React.useState<SupplyView | null>(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => { api.supplyRequest(id).then(setV).catch(() => setFailed(true)); }, [id]);
  React.useEffect(() => { load(); }, [load]);
  return (
    <Screen title={t('sup.quotes')} back={() => ctx.go('supplies')}>
      {failed ? <p className="text-sm">{t('common.error')}</p> : !v ? <p className="text-sm">{t('common.loading')}</p> : (
        <>
          <Card className="mb-4 p-3 text-sm"><ul className="list-disc pl-5">{v.items.map((i, n) => <li key={n}>{i.name} × {i.qty}{i.unit ? ` ${i.unit}` : ''}</li>)}</ul></Card>
          {v.quotes.length === 0 ? <p className="mb-4 text-sm text-[#5f6f63]">{t('sup.noQuotes')}</p> : <div className="mb-4 space-y-3">{v.quotes.map((q) => (
            <Card key={q.id} className="p-4 text-sm">
              <p className="text-base font-bold">{q.supplier.name}</p><p className="text-[#5f6f63]">{q.supplier.area}{q.supplier.rating ? ` · ★ ${q.supplier.rating.toFixed(1)} (${q.supplier.ratingCount})` : ''}</p>
              <p className="mt-2 text-xl font-extrabold">{naira(q.totalKobo)}</p>
              <p className="text-[#5f6f63]">{t('sup.delivery')} {naira(q.deliveryFeeKobo)} · {t('sup.eta', { n: q.etaMinutes })}{!q.complete ? ` · ${t('sup.partial')}` : ''}</p>
              {q.note && <p className="mt-1">{q.note}</p>}
              {q.supplier.contactPhone && <div className="mt-3 grid grid-cols-2 gap-2"><a href={telHref(q.supplier.contactPhone)} className="rounded-xl bg-leaf-500 py-2.5 text-center font-semibold text-white">{t('sup.callSupplier')}</a><a href={waHref(q.supplier.contactPhone)} className="rounded-xl bg-[#25D366] py-2.5 text-center font-semibold text-white">{t('common.whatsapp')}</a></div>}
            </Card>
          ))}</div>}
          <p className="mb-4 text-xs text-[#7d8a80]">{t('sup.payNote')}</p>
          <Button variant="ghost" onClick={load}>{t('sup.refresh')}</Button>
        </>
      )}
    </Screen>
  );
}

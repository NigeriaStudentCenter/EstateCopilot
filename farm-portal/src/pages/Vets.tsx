import React from 'react';
import type { Ctx } from '../App';
import { api, type Vet, type VetsResponse } from '../lib/api';
import { useI18n } from '../i18n';
import { Card, Field, Screen, input, telHref, waHref } from '../lib/ui';

export default function Vets({ ctx }: { ctx: Ctx }) {
  const { t } = useI18n();
  const [state, setState] = React.useState(ctx.me.state);
  const [lga, setLga] = React.useState(ctx.me.lga);
  const [data, setData] = React.useState<VetsResponse | null>(null);
  const lgas = ctx.meta.states.find((s) => s.name === state)?.lgas ?? [];
  React.useEffect(() => { setData(null); api.vets(state, lga).then(setData).catch(() => setData({ state, lga, vets: [], offices: [] })); }, [state, lga]);

  const same = data?.vets.filter((v) => v.lga === lga) ?? [];
  const other = data?.vets.filter((v) => v.lga !== lga) ?? [];
  return (
    <Screen title={t('vets.title')}>
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Field label={t('vets.state')}><select className={input} value={state} onChange={(e) => { const s = ctx.meta.states.find((x) => x.name === e.target.value); setState(e.target.value); setLga(s?.lgas[0] ?? ''); }}>{ctx.meta.states.map((s) => <option key={s.slug} value={s.name}>{s.name}</option>)}</select></Field>
        <Field label={t('vets.lga')}><select className={input} value={lga} onChange={(e) => setLga(e.target.value)}>{lgas.map((l) => <option key={l} value={l}>{l}</option>)}</select></Field>
      </div>
      {data === null ? <p className="text-sm">{t('common.loading')}</p> : (
        <>
          {data.vets.length === 0 && <Card className="mb-4 p-4 text-sm"><p className="font-semibold">{t('vets.empty')}</p><p className="mt-1 text-[#5f6f63]">{t('vets.emptyHelp')}</p></Card>}
          {same.length > 0 && <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('vets.same')}</h2>}
          <div className="mb-4 space-y-3">{same.map((v) => <VetCard key={v.id} v={v} />)}</div>
          {other.length > 0 && <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('vets.other', { state })}</h2>}
          <div className="mb-5 space-y-3">{other.map((v) => <VetCard key={v.id} v={v} />)}</div>
          <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-[#5f6f63]">{t('vets.offices')}</h2>
          <p className="mb-2 text-sm text-[#5f6f63]">{t('vets.officesHint')}</p>
          {data.offices.length === 0 ? <Card className="mb-5 p-3 text-sm">{t('vets.noOffice')}</Card> : <div className="mb-5 space-y-2">{data.offices.map((o) => (
            <Card key={o.id} className="p-3 text-sm"><p className="font-bold">{o.name}</p>{o.address && <p className="text-[#5f6f63]">{o.address}</p>}<div className="mt-2 flex flex-wrap gap-3">{o.phone && <a className="font-semibold text-leaf-600 underline" href={telHref(o.phone)}>{o.phone}</a>}{o.email && <span>{o.email}</span>}</div></Card>
          ))}</div>}
        </>
      )}
      <a href="#/vet-signup" className="block pb-4 text-center text-sm font-semibold text-leaf-600 underline">{t('vets.signup')}</a>
    </Screen>
  );
}

function VetCard({ v }: { v: Vet }) {
  const { t } = useI18n();
  return (
    <Card className="p-4 text-sm">
      <p className="text-base font-bold">{v.name}</p>{v.clinic && <p>{v.clinic}</p>}
      <p className="text-[#5f6f63]">{[v.town, v.lga, v.state].filter(Boolean).join(', ')}</p>
      {v.address && <p className="text-[#5f6f63]">{v.address}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">{v.services.map((s) => <span key={s} className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-semibold">{t(`svc.${s}` as 'svc.POULTRY')}</span>)}{v.emergency && <span className="rounded-full bg-alarm-50 px-2 py-0.5 text-xs font-semibold text-alarm-700">{t('vets.emergency')}</span>}</div>
      <p className="mt-2 text-xs text-[#7d8a80]">✓ {t('vets.verified')} · {t('vets.licence')} {v.licenceNo}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={telHref(v.phone)} onClick={() => void api.vetContact(v.id, 'CALL').catch(() => {})} className="rounded-xl bg-leaf-500 py-3 text-center font-semibold text-white">{t('common.call')}</a>
        <a href={waHref(v.whatsapp || v.phone)} onClick={() => void api.vetContact(v.id, 'WHATSAPP').catch(() => {})} className="rounded-xl bg-[#25D366] py-3 text-center font-semibold text-white">{t('common.whatsapp')}</a>
      </div>
    </Card>
  );
}

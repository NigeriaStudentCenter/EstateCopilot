import type { Ctx } from '../App';
import { useI18n } from '../i18n';
import type { Key } from '../i18n/en';
import { Screen } from '../lib/ui';

const SECTIONS: [Key, Key][] = [['guide.feed', 'guide.feedBody'], ['guide.water', 'guide.waterBody'], ['guide.brood', 'guide.broodBody'], ['guide.space', 'guide.spaceBody'], ['guide.litter', 'guide.litterBody'], ['guide.bio', 'guide.bioBody'], ['guide.vacc', 'guide.vaccBody'], ['guide.records', 'guide.recordsBody'], ['guide.callVet', 'guide.callVetBody']];

export default function Guide({ ctx }: { ctx: Ctx }) {
  const { t } = useI18n();
  return (
    <Screen title={t('guide.title')} back={() => ctx.go('home')}>
      <p className="mb-4 text-sm text-[#5f6f63]">{t('guide.note')}</p>
      <div className="space-y-2">{SECTIONS.map(([h, b]) => (
        <details key={h} className="rounded-2xl border border-black/10 bg-white p-4"><summary className="cursor-pointer text-[15px] font-bold">{t(h)}</summary><p className="mt-2 text-[15px] leading-relaxed">{t(b)}</p></details>
      ))}</div>
      <p className="mt-6 text-xs text-[#7d8a80]">{t('disclaimer')}</p>
    </Screen>
  );
}

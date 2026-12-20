import React from 'react';
import type { Ctx } from '../App';
import { api, type CheckCard } from '../lib/api';
import { useI18n } from '../i18n';
import { Screen } from '../lib/ui';
import { CheckList } from './Home';

export default function History({ ctx }: { ctx: Ctx }) {
  const { t } = useI18n();
  const [checks, setChecks] = React.useState<CheckCard[] | null>(null);
  React.useEffect(() => { api.checks().then(setChecks).catch(() => setChecks([])); }, []);
  return (
    <Screen title={t('history.title')} back={() => ctx.go('home')}>
      {checks === null ? <p className="text-sm">{t('common.loading')}</p> : checks.length === 0 ? <p className="text-sm text-[#5f6f63]">{t('history.empty')}</p> : <CheckList checks={checks} go={ctx.go} />}
    </Screen>
  );
}

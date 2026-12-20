import React from 'react';
import { api, type Farmer, type Meta } from './lib/api';
import { clearToken, getToken } from './lib/auth';
import { useI18n } from './i18n';
import { Toast } from './lib/ui';
import Login from './pages/Login';
import Home from './pages/Home';
import Check from './pages/Check';
import Result from './pages/Result';
import History from './pages/History';
import Flocks from './pages/Flocks';
import Vets from './pages/Vets';
import VetSignup from './pages/VetSignup';
import Supplies from './pages/Supplies';
import Guide from './pages/Guide';
import More from './pages/More';
import Staff from './pages/Staff';

// Tiny hash router: #/home, #/check, #/result/<id>, #/history, #/flocks, #/vets, #/supplies[/<id>], #/guide, #/more, #/vet-signup, #/staff
function useHash(): [string[], (h: string) => void] {
  const read = () => (window.location.hash.replace(/^#\/?/, '').split('?')[0] || 'home').split('/');
  const [parts, setParts] = React.useState<string[]>(read);
  React.useEffect(() => { const f = () => setParts(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return [parts, (h) => { window.location.hash = `#/${h}`; }];
}

export interface Ctx { me: Farmer; meta: Meta; go: (h: string) => void; flash: (t: string) => void; reload: () => void; signOut: () => void }

export default function App() {
  const { t, setLang } = useI18n();
  const [parts, go] = useHash();
  const [me, setMe] = React.useState<Farmer | null>(null);
  const [meta, setMeta] = React.useState<Meta | null>(null);
  const [booting, setBooting] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);
  const flash = (x: string) => { setToast(x); setTimeout(() => setToast(null), 2600); };

  const load = React.useCallback(async () => {
    try { setMeta(await api.meta()); } catch { /* shown by Login */ }
    if (getToken()) { try { const f = await api.me(); setMe(f); setLang(f.language); } catch { setMe(null); } }
    setBooting(false);
  }, [setLang]);
  React.useEffect(() => { void load(); }, [load]);

  const signOut = () => { clearToken(); setMe(null); go('home'); };
  const page = parts[0];

  if (page === 'vet-signup') return <div className="mx-auto max-w-md pb-10"><VetSignup meta={meta} onDone={() => go(me ? 'home' : 'home')} /></div>;
  if (page === 'staff') return <div className="mx-auto max-w-md pb-10"><Staff meta={meta} /></div>;
  if (booting) return <div className="grid min-h-screen place-items-center text-sm text-[#5f6f63]">{t('common.loading')}</div>;
  if (!me || !meta) return <div className="mx-auto max-w-md"><Login meta={meta} onDone={() => { setBooting(true); void load(); }} /></div>;

  const ctx: Ctx = { me, meta, go, flash, reload: () => void load(), signOut };
  const tabs: { id: string; label: string; icon: string; match: string[] }[] = [
    { id: 'home', label: t('nav.home'), icon: '🏠', match: ['home', 'flocks', 'history', 'guide'] },
    { id: 'check', label: t('nav.check'), icon: '📷', match: ['check', 'result'] },
    { id: 'vets', label: t('nav.vets'), icon: '🩺', match: ['vets'] },
    { id: 'supplies', label: t('nav.supplies'), icon: '🛒', match: ['supplies'] },
    { id: 'more', label: t('nav.more'), icon: '⋯', match: ['more'] },
  ];
  return (
    <div className="mx-auto min-h-screen max-w-md pb-28">
      {page === 'check' ? <Check ctx={ctx} />
        : page === 'result' ? <Result ctx={ctx} id={parts[1]} />
        : page === 'history' ? <History ctx={ctx} />
        : page === 'flocks' ? <Flocks ctx={ctx} />
        : page === 'vets' ? <Vets ctx={ctx} />
        : page === 'supplies' ? <Supplies ctx={ctx} id={parts[1]} />
        : page === 'guide' ? <Guide ctx={ctx} />
        : page === 'more' ? <More ctx={ctx} />
        : <Home ctx={ctx} />}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md">
          {tabs.map((x) => {
            const on = x.match.includes(page);
            return (
              <button key={x.id} onClick={() => go(x.id)} aria-current={on ? 'page' : undefined} className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold ${on ? 'text-leaf-600' : 'text-[#6d7a70]'}`}>
                <span className="text-lg leading-none" aria-hidden>{x.icon}</span>{x.label}
              </button>
            );
          })}
        </div>
      </nav>
      <Toast text={toast} />
    </div>
  );
}

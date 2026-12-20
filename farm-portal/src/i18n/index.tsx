import React from 'react';
import { en, type Key } from './en';
import { getLang, setLangPref } from '../lib/auth';
import type { Lang } from '../lib/api';

// t(key) = interface text, by key. tf(text) = fixed English sentences that come from the server (signs, steps, medicine notes):
// looked up by their exact English text, and shown as written when there is no translation.
type Pack = { ui?: Record<string, string>; fixed?: Record<string, string> };
const loaders: Record<Exclude<Lang, 'en'>, () => Promise<{ default: Pack }>> = {
  ha: () => import('./ha.json'),
  yo: () => import('./yo.json'),
  ig: () => import('./ig.json'),
  pcm: () => import('./pcm.json'),
};

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string; tf: (s: string) => string }
const I18n = React.createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (k) => en[k], tf: (s) => s });
export const useI18n = () => React.useContext(I18n);

const fill = (s: string, vars?: Record<string, string | number>) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>(() => (['en', 'ha', 'yo', 'ig', 'pcm'].includes(getLang()) ? (getLang() as Lang) : 'en'));
  const [pack, setPack] = React.useState<Pack>({});
  React.useEffect(() => {
    document.documentElement.lang = lang === 'pcm' ? 'pcm' : lang;
    if (lang === 'en') { setPack({}); return; }
    let live = true;
    loaders[lang]().then((m) => { if (live) setPack(m.default); }).catch(() => { if (live) setPack({}); });
    return () => { live = false; };
  }, [lang]);
  const setLang = React.useCallback((l: Lang) => { setLangPref(l); setLangState(l); }, []);
  const value = React.useMemo<Ctx>(() => ({
    lang, setLang,
    t: (k, vars) => fill(pack.ui?.[k] || en[k], vars),
    tf: (s) => pack.fixed?.[s] || s,
  }), [lang, pack, setLang]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

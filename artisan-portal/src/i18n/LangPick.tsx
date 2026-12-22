import { LANGS, lang, setLang } from './core';

export function LangPick() {
  return (
    <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-full border border-black/15 bg-white px-2 py-1 text-xs font-medium text-[#42504a]">
      {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select>
  );
}

export const DraftNote = () => (lang ? <p className="mx-4 mb-2 text-[11px] leading-snug text-[#8a948d]">These translations are drafts. Check safety warnings against the English.</p> : null);

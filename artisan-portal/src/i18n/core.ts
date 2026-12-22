// Screen words in Hausa, Yoruba and Igbo. The app's own code stays in English: text is swapped as it is drawn
// (see jsx-runtime.ts), so what is typed, stored and sent to the server never changes.
import safetyKeys from './safety.json';

export const LANGS = [['', 'English'], ['ha', 'Hausa'], ['yo', 'Yorùbá'], ['ig', 'Igbo']] as const;
const KEY = 'ec-artisan-lang';
const LOADERS: Record<string, () => Promise<{ default: Record<string, string> }>> = { ha: () => import('./ha.json'), yo: () => import('./yo.json'), ig: () => import('./ig.json') };

export let lang = '';
let words: Record<string, string> | null = null;
let patterns: { re: RegExp; key: string; order: number[] }[] = [];
const safety = new Set<string>(safetyKeys);
const cache = new Map<string, string>();

export const active = () => words !== null;

function chosen(): string {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q !== null) window.localStorage.setItem(KEY, q in LOADERS ? q : '');
    return window.localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function setLang(next: string) {
  try {
    window.localStorage.setItem(KEY, next);
  } catch { /* private window: the choice lasts until the page closes */ }
  const url = new URL(window.location.href);
  url.searchParams.delete('lang');
  window.location.replace(url.toString());
}

export function use(code: string, dictionary: Record<string, string>) {
  lang = code;
  words = dictionary;
  cache.clear();
  patterns = Object.keys(dictionary)
    .filter((k) => /\{\d\}/.test(k))
    .sort((a, b) => b.replace(/\{\d\}/g, '').length - a.replace(/\{\d\}/g, '').length)
    .map((key) => {
      const order: number[] = [];
      const source = key.split(/(\{\d\})/).map((part) => {
        const hole = /^\{(\d)\}$/.exec(part);
        if (!hole) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        order.push(Number(hole[1]));
        return '([\\s\\S]+?)';
      }).join('');
      return { re: new RegExp(`^${source}$`), key, order };
    });
}

export async function loadLang() {
  const code = chosen();
  if (!LOADERS[code]) return;
  try {
    use(code, (await LOADERS[code]()).default);
    document.documentElement.lang = code;
  } catch { /* no signal and not yet saved on the phone: stay in English */ }
}

const fill = (template: string, values: string[]) => template.replace(/\{(\d)\}/g, (_, n) => values[Number(n)] ?? '');

function lookup(text: string): string | null {
  if (!words) return null;
  if (Object.prototype.hasOwnProperty.call(words, text)) {
    return safety.has(text) ? `${words[text]} (${text})` : words[text];
  }
  for (const p of patterns) {
    const m = p.re.exec(text);
    if (!m) continue;
    const raw: string[] = [];
    p.order.forEach((n, i) => { raw[n] = m[i + 1]; });
    const said = fill(words[p.key], raw.map((v) => (Object.prototype.hasOwnProperty.call(words, v) ? words![v] : v)));
    return safety.has(p.key) ? `${said} (${text})` : said;
  }
  return null;
}

/** The chosen language's words for a piece of screen text, or the text unchanged. Spaces at either end are kept. */
export function tr(text: string): string {
  if (!words) return text;
  const hit = cache.get(text);
  if (hit !== undefined) return hit;
  const core = text.replace(/\s+/g, ' ').trim();
  const said = core ? lookup(core) : null;
  const out = said === null ? text : (/^\s/.test(text) ? ' ' : '') + said + (/\s$/.test(text) ? ' ' : '');
  if (cache.size < 3000) cache.set(text, out);
  return out;
}

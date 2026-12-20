const KEY = 'pc_farm_token';
const LANG = 'pc_farm_lang';
export function getToken(): string | null { try { return localStorage.getItem(KEY); } catch { return null; } }
export function setToken(t: string): void { try { localStorage.setItem(KEY, t); } catch { /* private mode */ } }
export function clearToken(): void {
  try { localStorage.removeItem(KEY); Object.keys(localStorage).filter((k) => k.startsWith('pc_farm_check_')).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
}
export function getLang(): string { try { return localStorage.getItem(LANG) || 'en'; } catch { return 'en'; } }
export function setLangPref(l: string): void { try { localStorage.setItem(LANG, l); } catch { /* ignore */ } }

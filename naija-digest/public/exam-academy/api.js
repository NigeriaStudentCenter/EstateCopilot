/* Talking to the academy's server, and who is signed in. */
(() => {
'use strict';
const BASE = ['localhost', '127.0.0.1'].includes(location.hostname) ? '/api/x/' : 'https://func-exam-academy.azurewebsites.net/api/x/';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let catalog = null;
const API = {
  get token(){ return read('xa.token') || ''; },
  get me(){ return read('xa.me'); },
  async call(action, body = {}){
    let res, data;
    try {
      res = await fetch(BASE + action, {method: 'POST', headers: {'Content-Type': 'application/json', ...(API.token ? {Authorization: 'Bearer ' + API.token} : {})}, body: JSON.stringify(body)});
      data = await res.json();
    } catch { throw Object.assign(new Error('The academy server could not be reached. Check your connection and try again.'), {code: 'OFFLINE'}); }
    if (!res.ok){
      if (data.code === 'SIGNIN') API.signOut();
      throw Object.assign(new Error(data.message || 'Something went wrong. Please try again.'), {code: data.code, status: res.status});
    }
    if (data.me) write('xa.me', data.me);
    if (data.token) write('xa.token', data.token);
    return data;
  },
  signOut(){ write('xa.token', null); write('xa.me', null); },
  async refresh(){ if (API.token) await API.call('me').catch(() => {}); return API.me; },
  media: (file, pass, download) => BASE.replace(/x\/$/, 'media/') + file + '?pass=' + encodeURIComponent(pass || '') + (download ? '&dl=1' : ''),
  /* true when nothing is being charged for, or this person has paid. Pages that work without the server stay open if it is down. */
  async open(){
    try { if (!(await API.catalog()).paywall) return true; } catch { return true; }
    return !!(await API.refresh())?.full;
  },
  catalog(){ return catalog ||= API.call('catalog').catch(e => { catalog = null; throw e; }); }
};
window.API = API;

/* the daily streak, kept on this device for people who have not signed in */
const dayKey = d => d.toLocaleDateString('en-CA');
window.Streak = {
  mark(){
    const s = read('xa.streak') || {n: 0, best: 0}, today = dayKey(new Date()), y = dayKey(new Date(Date.now() - 86400000));
    if (s.last !== today){ s.n = s.last === y ? s.n + 1 : 1; s.last = today; s.best = Math.max(s.n, s.best || 0); write('xa.streak', s); }
  },
  now(){
    const me = API.me, s = read('xa.streak') || {n: 0, best: 0}, y = dayKey(new Date(Date.now() - 86400000));
    const local = s.last === dayKey(new Date()) || s.last === y ? s.n : 0;
    return {n: Math.max(local, me?.streak || 0), best: Math.max(s.best || 0, me?.best || 0), today: s.last === dayKey(new Date()) || !!me?.today};
  }
};

/* mark a finished set: kept on this device, and sent to the server when signed in */
window.saveResult = async ({kind, label, score, answers, topics, right, of}) => {
  if (answers.some(a => a[1] != null) || kind === 'lab') Streak.mark();
  const list = read('xa.sittings') || [];
  list.unshift({when: Date.now(), kind, label, score, right, of, topics});
  write('xa.sittings', list.slice(0, 100));
  if (!API.token) return null;
  try { const r = await API.call('submit', {kind, label, score, answers}); API.refresh(); return r; } catch { return null; }
};
})();

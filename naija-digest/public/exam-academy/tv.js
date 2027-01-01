/* The classroom screen: shows a number, the teacher types it, and the screen follows the lesson. Also carries NSA TV. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const NSA_TV = 'https://func-rni-newsagent.azurewebsites.net/api/tv';
let screen = JSON.parse(sessionStorage.getItem('xa.tv') || 'null'), session = '', view = 'lesson', played = 0, run = '';

const show = html => Slide.put($('#screen'), html);
const footer = html => { $('#joinline').hidden = !html; if (html) Slide.put($('#joinline'), html); };
const site = new URL('.', location.href).href.replace(/^https?:\/\//, '');

async function tick(){
  if (view === 'nsa'){ footer(''); show(`<iframe class="yt" src="${NSA_TV}" title="NSA TV" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`); return; }
  try {
    if (!screen){ screen = await API.call('tvNew'); sessionStorage.setItem('xa.tv', JSON.stringify(screen)); }
    session = (await API.call('tvGet', screen)).session;
    if (!session){ footer(''); show(`<div class="slide center"><p>On your phone or laptop, open the lesson and type this screen number</p><p class="tvcode">${screen.tv.replace(/(\d{3})/, '$1 ')}</p><p class="small">Teachers: sign in at ${site}#teach</p></div>`); $('#status').textContent = 'Ready'; return; }
    const s = await API.call('liveGet', {code: session, ...screen});
    $('#status').textContent = `${s.title} · ${s.step + 1} of ${s.total}`;
    footer(`Answer on your phone: <b>${site}#join/${s.code}</b> · lesson number <b>${s.code}</b>`);
    if (s.youtube) show(Slide.youtube(s.youtube));
    else {
      show(Slide(s.slide, {reveal: s.reveal}));
      if (run !== s.run + s.step){ run = s.run + s.step; played = 0; }
      const video = $('#screen video');
      if (video && s.play > played){ played = s.play; video.currentTime = video.ended ? 0 : video.currentTime; video.play().catch(() => {}); }
    }
  } catch (e) {
    if (e.code === 'GONE'){ screen = null; sessionStorage.removeItem('xa.tv'); return; }
    if (e.code !== 'ENDED') $('#status').textContent = e.message;
  }
}
let started = false, timer;
async function loop(){ clearTimeout(timer); await tick(); timer = setTimeout(loop, session ? 2000 : 4000); }
document.addEventListener('click', e => {
  const v = e.target.closest('[data-view]');
  if (e.target.id === 'begin'){ started = true; navigator.wakeLock?.request('screen').catch(() => {}); loop(); }
  else if (v){ view = v.dataset.view; started = true; $('#screen').dataset.html = ''; loop(); }
  else if (e.target.id === 'full') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
});
/* a television remote sends arrow keys: move between the buttons */
document.addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  const all = [...document.querySelectorAll('button:not([disabled])')];
  if (!all.length) return;
  const i = all.indexOf(document.activeElement), d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
  all[(i + d + all.length) % all.length].focus(); e.preventDefault();
});
$('#begin').focus();
})();

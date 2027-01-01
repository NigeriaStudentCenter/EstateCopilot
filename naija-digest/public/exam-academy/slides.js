/* One slide of a live lesson, drawn the same way for the teacher, the students and the classroom screen. */
(() => {
'use strict';
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
window.Slide = (s, {reveal = false, pick = null, choose = false, answer = null} = {}) => {
  const right = reveal ? s.answer : answer;
  if (s.type === 'title') return `<div class="slide center"><h1>${e(s.title)}</h1>${(s.lines || []).map(l => `<p>${e(l)}</p>`).join('')}</div>`;
  if (s.type === 'text') return `<div class="slide"><h2>${e(s.title)}</h2><ul>${s.lines.map(l => `<li>${e(l)}</li>`).join('')}</ul></div>`;
  if (s.type === 'card') return `<div class="slide center"><h2>${e(s.title)}</h2><p class="front">${e(s.front)}</p>${reveal ? `<p class="back">${e(s.back)}</p>` : ''}</div>`;
  if (s.type === 'video') return `<div class="slide"><h2>${e(s.title)}</h2>${s.pass ? `<video controls playsinline preload="auto" src="${e(API.media(s.file, s.pass))}"></video>` : '<p>Watch the class screen.</p>'}</div>`;
  if (s.type === 'youtube') return `<div class="slide"><h2>${e(s.title)}</h2>${Slide.youtube(s.id)}</div>`;
  return `<div class="slide"><p class="kicker">${e(s.title)}</p><h2>${e(s.q)}</h2>${s.svg ? `<div class="pic">${s.svg}</div>` : ''}
    <div class="opts">${s.options.map((o, i) => `<button type="button" data-pick="${i}" class="${right === i ? 'right' : reveal && pick === i ? 'wrong' : ''} ${pick === i ? 'mine' : ''}" ${choose && !reveal && pick == null ? '' : 'disabled'}><b>${'ABCD'[i]}.</b> ${e(o)}</button>`).join('')}</div>
    ${reveal && s.why ? `<p class="why"><b>Why:</b> ${e(s.why)}</p>` : ''}</div>`;
};
Slide.youtube = id => /^[\w-]{11}$/.test(id) ? `<iframe class="yt" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="Live video" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>` : '';
/* replace the contents only when they change, so a playing video is not restarted by each refresh */
Slide.put = (box, html) => { if (box.dataset.html !== html){ box.dataset.html = html; box.innerHTML = html; return true; } return false; };
})();

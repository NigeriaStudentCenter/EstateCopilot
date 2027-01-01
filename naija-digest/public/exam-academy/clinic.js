/* The weekly live clinic: students watch here and send questions; the owner sets the link and reads them. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const when = t => new Date(t).toLocaleString('en-GB', {timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true});
const day = t => new Date(t).toLocaleDateString('en-GB', {timeZone: 'Africa/Lagos', day: 'numeric', month: 'long'});
/* a date box wants Nigeria time written out, which is an hour ahead of UTC all year */
const box = t => new Date(t + 3600000).toISOString().slice(0, 16);
const player = (video, title) => `<iframe class="yt" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}?rel=0&playsinline=1" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;

pages.clinic = async el => {
  el.innerHTML = band(head('Weekly live clinic', 'One moment.'), 'deep');
  let c;
  try { await API.refresh(); c = await API.call('clinic'); } catch (e) { el.innerHTML = band(head('Weekly live clinic', esc(e.message)), 'deep'); return; }

  const intro = `<h1>Weekly live clinic</h1><p>With Dr. John Aikeremiokha. Next class: <b id="next">${when(c.at)}</b>, Nigeria time.</p>`;
  if (!c.open){
    el.innerHTML = band(intro, 'deep') + band(`<h2>For enrolled students</h2><p>Enrolled students watch the class here, send questions while it runs and catch up with replays.</p>
      <div class="row">${API.me ? '<a class="btn" href="#enrol">Enrol</a>' : '<a class="btn" href="#account">Sign in</a><a class="btn alt" href="#enrol">Enrol</a>'}</div>`);
    return;
  }

  el.innerHTML = band(intro + '<div id="stage" aria-live="polite"></div>', 'deep')
    + (c.owner ? band(`<h2>Your class controls</h2>
        <form id="set"><label>Next class (Nigeria time)<input type="datetime-local" name="time" value="${box(c.at)}" required></label>
        <label>YouTube link of the unlisted stream<input type="text" name="link" placeholder="Paste the link, or leave empty to change only the time"></label>
        <label>Class title<input type="text" name="title" maxlength="90" placeholder="Week 1: Spot the hidden limit"></label>
        <div class="row"><button type="submit">Save</button><button type="button" class="alt" id="end">End class and keep the replay</button></div>
        <p class="why" id="said" hidden aria-live="polite"></p></form>
        <h2 class="gap">Questions from students</h2><div id="inbox" aria-live="polite"></div>`, 'soft')
      : band(`<h2>Ask a question</h2><form id="ask"><label>Only your teacher sees it<textarea name="text" rows="3" maxlength="300" required></textarea></label>
        <button type="submit">Send</button><p class="why no" id="oops" hidden aria-live="polite"></p></form><div id="mine" aria-live="polite"></div>`, 'soft'))
    + band('<h2>Replays</h2><div id="replays"></div>');

  let shown = null;
  function paint(){
    $('#next', el).textContent = when(c.at);
    /* the player is only rebuilt when the video changes, so a class is never restarted under a student */
    if (shown !== c.video){
      shown = c.video;
      $('#stage', el).innerHTML = c.video ? `<h2>${esc(c.title)}</h2>${player(c.video, c.title)}` : '<p class="gap">The class is not on yet. Keep this page open and it will appear here.</p>';
    }
    $('#replays', el).innerHTML = c.replays.length ? `<div class="grid">${c.replays.map(r => `<div class="tile"><h3>${esc(r.title)}</h3><p>${day(r.at)}</p><div class="row"><button type="button" data-play="${esc(r.video)}">Watch</button>${c.owner ? `<button type="button" class="alt" data-drop="${esc(r.video)}">Remove</button>` : ''}</div></div>`).join('')}</div><div id="replay" class="gap"></div>` : '<p>Past classes appear here.</p>';
    if ($('#mine', el)) $('#mine', el).innerHTML = c.mine.length ? `<h3 class="gap">Your questions</h3><ul>${c.mine.map(q => `<li>${esc(q.text)}${q.done ? ' <b>(answered)</b>' : ''}</li>`).join('')}</ul>` : '';
  }
  async function load(){
    const next = await API.call('clinic');
    const same = JSON.stringify(next.replays) === JSON.stringify(c.replays);
    const playing = same && $('#replay', el)?.innerHTML;
    c = next; paint();
    if (playing) $('#replay', el).innerHTML = playing;
  }
  async function inbox(){
    const {questions} = await API.call('clinicQuestions');
    $('#inbox', el).innerHTML = questions.length ? questions.map(q => `<div class="row gap"><button type="button" class="${q.done ? '' : 'alt'}" data-done="${esc(q.id)}">${q.done ? 'Answered' : 'Mark answered'}</button><p style="margin:0;flex:1 1 220px"><b>${esc(q.name)}:</b> ${esc(q.text)}</p></div>`).join('') : '<p>No questions yet.</p>';
  }
  paint();
  if (c.owner) await inbox().catch(() => {});

  const say = text => { const p = $('#said', el); if (p){ p.textContent = text; p.hidden = false; } };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    try {
      if (b.dataset.play){ $('#replay', el).innerHTML = player(b.dataset.play, 'Class replay'); }
      else if (b.dataset.done){ await API.call('clinicAnswered', {id: b.dataset.done}); await inbox(); }
      else if (b.dataset.drop && confirm('Remove this replay from the academy? The video stays on YouTube.')){ await API.call('clinicSet', {drop: b.dataset.drop}); await load(); }
      else if (b.id === 'end' && confirm('End the class? The video moves to Replays and today’s questions are deleted.')){ await API.call('clinicSet', {end: true}); await load(); await inbox(); say('Class ended. It is now under Replays.'); }
    } catch (err) { say(err.message); }
  });
  if ($('#set', el)) $('#set', el).onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try { await API.call('clinicSet', {time: f.get('time'), link: f.get('link'), title: f.get('title')}); e.target.elements.link.value = ''; await load(); say('Saved.'); }
    catch (err) { say(err.message); }
  };
  if ($('#ask', el)) $('#ask', el).onsubmit = async e => {
    e.preventDefault();
    const form = e.target, button = $('button', form), oops = $('#oops', el);
    button.disabled = true; oops.hidden = true;
    try { await API.call('clinicAsk', {text: form.elements.text.value}); form.reset(); await load(); }
    catch (err) { oops.textContent = err.message; oops.hidden = false; }
    button.disabled = false;
  };

  /* look again now and then: sooner for the owner, who is waiting for questions */
  let alive = true, timer;
  const again = async () => {
    if (!alive) return;
    try { if (!document.hidden){ if (c.owner) await inbox(); else await load(); } } catch {}
    if (alive) timer = setTimeout(again, c.owner ? 8000 : 25000);
  };
  timer = setTimeout(again, 8000);
  return () => { alive = false; clearTimeout(timer); };
};
})();

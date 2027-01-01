/* The weekly live clinic: students watch here and send questions; the owner sets the link and reads them. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const when = t => new Date(t).toLocaleString('en-GB', {timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true});
const day = t => new Date(t).toLocaleDateString('en-GB', {timeZone: 'Africa/Lagos', day: 'numeric', month: 'long'});
/* a date box wants Nigeria time written out, which is an hour ahead of UTC all year */
const box = t => new Date(t + 3600000).toISOString().slice(0, 16);
const player = (video, title) => `<iframe class="yt" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}?rel=0&playsinline=1" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;

/* students speaking in class: most are under 18, so a parent's yes comes first and the owner records it */
const first = name => String(name).trim().split(/\s+/)[0];
const whatsapp = (r) => {
  let n = r.parent.phone.replace(/\D/g, '');
  if (/^0\d{10}$/.test(n)) n = '234' + n.slice(1);
  const text = `Hello ${r.parent.name}. This is Dr. John Aikeremiokha of Exam Academy. ${first(r.name)} has asked to speak in our online Saturday classes, starting with "${r.topic}". ${first(r.name)} would be heard live, and it would stay in the class recording, which the other live-lesson students can watch. May ${first(r.name)} take part? Please reply NO, YES (voice only) or YES WITH CAMERA. You can change your mind at any time.`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};
function speakerHtml(r){
  const act = (label, kind, alt = '') => `<button type="button" class="${alt}" data-speak="${kind}" data-id="${esc(r.id)}" data-who="${esc(r.parent?.name || '')}">${label}</button>`;
  return `<div class="tile"><h3>${esc(r.name)}${r.picked ? ' · picked' : ''}</h3><p><b>${esc(r.topic)}:</b> ${esc(r.point)}</p>`
    + (r.consent
      ? `<p>${esc(r.consent.from)} gave permission on ${day(r.consent.at)}: <b>${r.consent.camera ? 'voice and camera' : 'voice only'}</b>.</p><div class="row">${r.picked ? act('Unpick', 'unpick', 'alt') : act('Pick for this class', 'pick')}${act('Withdraw permission', 'withdraw', 'alt')}</div>`
      : r.parent ? `<p>Parent: ${esc(r.parent.name)}, ${esc(r.parent.phone)}. No permission yet.</p><div class="row"><a class="btn" href="${esc(whatsapp(r))}" target="_blank" rel="noopener">Ask on WhatsApp</a>${act('Parent said yes: voice only', 'voice', 'alt')}${act('Parent said yes: with camera', 'camera', 'alt')}</div>` : '<p>No parent on record.</p>')
    + '</div>';
}
function studentHtml(c){
  const camera = c.consent?.camera;
  if (c.join) return `<p><b>You are picked to speak.</b> Before you join:</p><ol><li>Put your headphones on.</li><li>Type your first name only.</li><li>${camera ? 'Your parent agreed to voice and camera.' : 'Choose <b>Join with voice only</b>.'}</li><li>Wait. Nobody hears you until Dr. John brings you on.</li></ol>
    <div class="row"><a class="btn" id="join" href="${esc(c.join)}" target="_blank" rel="noopener noreferrer">Join the studio</a></div><p class="why">Do not send this link to anyone.</p>`;
  const news = !c.speak ? '' : c.speak.picked ? '<p class="why"><b>You are picked.</b> Keep this page open. The join button appears here during the class.</p>'
    : c.consent ? '<p class="why">Your request is in. Dr. John picks up to three speakers for each class.</p>'
    : '<p class="why">Your request is in. Dr. John will message your parent on WhatsApp to ask their permission.</p>';
  return news + `<form id="want"><label>Topic<input type="text" name="topic" maxlength="90" required value="${esc(c.speak?.topic || '')}"></label>
    <label>What you want to say about it<textarea name="point" rows="2" maxlength="200" required>${esc(c.speak?.point || '')}</textarea></label>`
    + (c.consent ? '' : `<label>Your parent’s name<input type="text" name="parent" maxlength="60"${c.parent ? ' placeholder="Already given. Fill in only to change it."' : ' required'}></label>
    <label>Your parent’s WhatsApp number<input type="text" inputmode="tel" autocomplete="off" name="phone" maxlength="20"${c.parent ? '' : ' required'}></label>`)
    + `<div class="row"><button type="submit">${c.speak ? 'Update my request' : 'I want to speak'}</button>${c.speak ? '<button type="button" class="alt" id="unask">Withdraw</button>' : ''}</div><p class="why no" id="sorry" hidden aria-live="polite"></p></form>
    <p>Speaking is your choice. If you speak, your voice is in the class recording, which the other live-lesson students can watch.</p>`;
}

pages.clinic = async el => {
  el.innerHTML = band(head('Weekly live clinic', 'One moment.'), 'deep');
  let c;
  try { await API.refresh(); c = await API.call('clinic'); } catch (e) { el.innerHTML = band(head('Weekly live clinic', esc(e.message)), 'deep'); return; }

  const intro = `<h1>Weekly live clinic</h1><p>With Dr. John Aikeremiokha. Next class: <b id="next">${when(c.at)}</b>, Nigeria time.</p>`;
  if (!c.open){
    const price = await API.catalog().then(k => '₦' + k.livePrice.toLocaleString('en-GB') + ' a month. ', () => '');
    el.innerHTML = band(intro, 'deep') + band(`<h2>Live lessons with Dr. John</h2><p>${price}Academy students who have paid for the month watch the class here, send questions while it runs and catch up with replays.</p>
      <div class="row">${API.me ? '<a class="btn" href="#enrol">Enrol</a>' : '<a class="btn" href="#account">Sign in</a><a class="btn alt" href="#enrol">Enrol</a>'}</div>`);
    return;
  }

  el.innerHTML = band(intro + '<div id="stage" aria-live="polite"></div>', 'deep')
    + (c.owner ? band(`<h2>Your class controls</h2>
        <form id="set"><label>Next class (Nigeria time)<input type="datetime-local" name="time" value="${box(c.at)}" required></label>
        <label>YouTube link of the unlisted stream<input type="text" name="link" placeholder="Paste the link, or leave empty to change only the time"></label>
        <label>Class title<input type="text" name="title" maxlength="90" placeholder="Week 1: Spot the hidden limit"></label>
        <label>Studio class link, so picked students can speak<input type="text" name="join" placeholder="In Presenter Studio, copy the class link"></label><p class="why" id="joinset"></p>
        <div class="row"><button type="submit">Save</button><button type="button" class="alt" id="end">End class and keep the replay</button></div>
        <p class="why" id="said" hidden aria-live="polite"></p></form>
        <h2 class="gap">Students who want to speak</h2><div id="speakers" aria-live="polite"></div>
        <h2 class="gap">Questions from students</h2><div id="inbox" aria-live="polite"></div>`, 'soft')
      : band(`<h2>Ask a question</h2><form id="ask"><label>Only your teacher sees it<textarea name="text" rows="3" maxlength="300" required></textarea></label>
        <button type="submit">Send</button><p class="why no" id="oops" hidden aria-live="polite"></p></form><div id="mine" aria-live="polite"></div>`, 'soft') + band('<h2>Speak in class</h2><div id="speak" aria-live="polite"></div>'))
    + band('<h2>Replays</h2><div id="replays"></div>');

  let shown = null, mineNow = null;
  function paint(){
    $('#next', el).textContent = when(c.at);
    if ($('#joinset', el)){ $('#joinset', el).hidden = !c.join; $('#joinset', el).textContent = 'A class link is set. Ending the class clears it.'; }
    /* redrawn only when something changed, so a half-typed request is not wiped */
    const now = JSON.stringify([c.speak, c.consent, c.parent, c.join]);
    if ($('#speak', el) && mineNow !== now){ mineNow = now; $('#speak', el).innerHTML = studentHtml(c); }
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
  async function speakers(){
    const {requests} = await API.call('speakList');
    const html = requests.length ? `<div class="grid">${requests.map(speakerHtml).join('')}</div>` : '<p>Nobody yet.</p>';
    if ($('#speakers', el).dataset.now !== html){ $('#speakers', el).dataset.now = html; $('#speakers', el).innerHTML = html; }
  }
  paint();
  if (c.owner) await Promise.all([inbox(), speakers()]).catch(() => {});

  const say = text => { const p = $('#said', el); if (p){ p.textContent = text; p.hidden = false; } };
  el.addEventListener('submit', async e => {
    if (e.target.id !== 'want') return;
    e.preventDefault();
    const f = new FormData(e.target), button = $('button[type=submit]', e.target), sorry = $('#sorry', e.target);
    button.disabled = true; sorry.hidden = true;
    try { await API.call('speakAsk', {topic: f.get('topic'), point: f.get('point'), parent: f.get('parent'), phone: f.get('phone')}); mineNow = null; await load(); }
    catch (err) { sorry.textContent = err.message; sorry.hidden = false; button.disabled = false; }
  });
  el.addEventListener('click', async e => {
    /* the class is heard through the studio once a speaker joins, so the video here stops or it would echo */
    if (e.target.closest('#join')){ $('#stage', el).innerHTML = '<p class="gap">The video is off while you are in the studio. <button type="button" class="alt" id="again">Show it again</button></p>'; return; }
    const b = e.target.closest('button');
    if (!b) return;
    try {
      if (b.id === 'again'){ shown = null; paint(); }
      else if (b.id === 'unask'){ await API.call('speakCancel'); mineNow = null; await load(); }
      else if (b.dataset.speak){
        const kind = b.dataset.speak, id = b.dataset.id;
        if (kind === 'voice' || kind === 'camera'){ if (!confirm(`Record that ${b.dataset.who} gave permission for ${kind === 'camera' ? 'voice and camera' : 'voice only'}? Only do this after you have heard it from them.`)) return; await API.call('speakConsent', {id, given: true, camera: kind === 'camera'}); }
        else if (kind === 'withdraw'){ if (!confirm('Withdraw this permission?')) return; await API.call('speakConsent', {id, given: false}); }
        else await API.call('speakPick', {id, picked: kind === 'pick'});
        await speakers();
      }
      else if (b.dataset.play){ $('#replay', el).innerHTML = player(b.dataset.play, 'Class replay'); }
      else if (b.dataset.done){ await API.call('clinicAnswered', {id: b.dataset.done}); await inbox(); }
      else if (b.dataset.drop && confirm('Remove this replay from the academy? The video stays on YouTube.')){ await API.call('clinicSet', {drop: b.dataset.drop}); await load(); }
      else if (b.id === 'end' && confirm('End the class? The video moves to Replays and today’s questions are deleted.')){ await API.call('clinicSet', {end: true}); await load(); await inbox(); await speakers(); say('Class ended. It is now under Replays.'); }
    } catch (err) { say(err.message); }
  });
  if ($('#set', el)) $('#set', el).onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try { await API.call('clinicSet', {time: f.get('time'), link: f.get('link'), title: f.get('title'), join: f.get('join')}); e.target.elements.link.value = e.target.elements.join.value = ''; await load(); say('Saved.'); }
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
    try { if (!document.hidden){ if (c.owner){ await inbox(); await speakers(); } else await load(); } } catch {}
    if (alive) timer = setTimeout(again, c.owner ? 8000 : 25000);
  };
  timer = setTimeout(again, 8000);
  return () => { alive = false; clearTimeout(timer); };
};
})();

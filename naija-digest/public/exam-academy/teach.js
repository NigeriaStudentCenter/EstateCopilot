/* Teachers run lessons; students follow on their own phones. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const say = (el, e) => { el.textContent = e.message || e; el.hidden = false; };
const tvUrl = () => new URL('tv.html', location.href.split('#')[0]).href;
const joinUrl = code => location.href.split('#')[0] + '#join/' + code;
/* call again every few seconds for as long as the page is open */
const every = (ms, fn) => { let alive = true, t; const go = async () => { if (!alive) return; await fn(); if (alive) t = setTimeout(go, document.hidden ? ms * 4 : ms); }; go(); return () => { alive = false; clearTimeout(t); }; };
const day = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'});

async function teacher(el){
  if (!API.token){ window.SignIn(el, 'teacher'); return null; }
  const me = await API.refresh();
  if (!me){ window.SignIn(el, 'teacher'); return null; }
  if (me.role === 'student'){ el.innerHTML = band(head('Teachers', 'You are signed in with a student account. Sign out, then register as a teacher with a different email.') + '<a class="btn" href="#account">My account</a>'); return null; }
  if (me.status !== 'ok'){ el.innerHTML = band(head('Waiting for approval', `Thank you, ${esc(me.name)}. The academy checks each new teacher before they can run a class. Come back once you have been approved.`) + '<button type="button" id="again">Check again</button>'); $('#again', el).onclick = () => window.XARefresh(); return null; }
  return me;
}

pages.teach = async el => {
  el.innerHTML = band(head('Teacher dashboard', 'Loading…'));
  const me = await teacher(el);
  if (!me) return;
  el.innerHTML = band(head('Teacher dashboard', `Welcome, ${esc(me.name)}. Run a lesson on the classroom screen while your students answer on their phones.`) + `<div class="row"><a class="btn alt" href="tv.html" target="_blank" rel="noopener">Open the classroom screen (TV)</a><a class="btn alt" href="#account">My account</a></div>`, 'deep')
    + band(`<h2>Start a live lesson</h2><form id="start"><div class="two-eq"><label>Lesson type<select name="kind"><option value="week">Weekly lesson</option><option value="topic">Subject topic</option><option value="own">My own lesson</option></select></label><label>Lesson<select name="ref" required></select></label></div>
      <label style="max-width:420px">Class (optional)<select name="classCode"><option value="">Anyone with the code</option></select></label><button type="submit">Start the lesson</button><p class="why no" hidden></p></form>`)
    + band(`<h2>My classes</h2><form id="newclass" class="row"><input type="text" name="name" placeholder="New class, e.g. SS3 Science A" maxlength="60" aria-label="Class name" style="max-width:320px" required><button type="submit">Create class</button></form><p class="why no" id="cerr" hidden></p><div id="classes" class="gap">Loading…</div>`, 'soft')
    + band(`<h2>My own lessons</h2><div id="lessons">Loading…</div><details id="builder" class="gap"><summary>Write a new lesson</summary><form id="lesson"><input type="hidden" name="id"><label>Title<input type="text" name="title" maxlength="90" required></label>
      <label>Slides<textarea name="text" rows="12" required placeholder="## Photosynthesis&#10;- Plants make food from carbon dioxide and water&#10;- They need light and chlorophyll&#10;? Which gas is released? | Oxygen | Nitrogen | Hydrogen | Carbon dioxide | Light splits water&#10;= Green pigment | Chlorophyll&#10;video: https://youtu.be/your-video"></textarea></label>
      <p class="small"><b>##</b> starts a slide · lines under it are points · <b>?</b> question | right answer | wrong | wrong | wrong | reason · <b>=</b> flashcard front | back · <b>video:</b> a YouTube link</p><button type="submit">Save lesson</button><p class="why" hidden></p></form></details>`)
    + (me.role === 'admin' ? band(`<h2>Academy owner</h2><h3>Teachers</h3><div id="teachers">Loading…</div>
      <h3 class="gap">Give a student free access</h3><form id="gift" class="row"><select name="plan" aria-label="What to give" onchange="this.form.days.value = this.value === 'month' ? 30 : 365" style="max-width:200px"><option value="year">Materials</option><option value="month">Live lessons</option></select><input type="email" name="email" placeholder="Student’s email" required aria-label="Student email" style="max-width:300px"><input type="text" name="days" value="365" aria-label="Days" style="max-width:100px"><button type="submit">Give access</button></form><p class="why" id="gmsg" hidden></p>
      <h3 class="gap">Forgotten password</h3><form id="reset" class="row"><input type="email" name="email" placeholder="Account email" required aria-label="Account email" style="max-width:300px"><button type="submit">Make a new password</button></form><p class="why" id="rmsg" hidden></p>`, 'soft') : '');

  const form = $('#start', el);
  let catalog = null, own = [], classes = [];
  const fill = () => {
    const kind = form.kind.value;
    form.ref.innerHTML = kind === 'week' ? LESSONS.map(l => `<option value="${l.n}">${l.n ? `Week ${l.n}: ` : ''}${esc(l.title)}</option>`).join('')
      : kind === 'topic' ? (catalog?.subjects || []).map(s => `<optgroup label="${esc(s.name)}">${s.topics.map(t => `<option value="${s.id}/${t.id}">${esc(t.name)}</option>`).join('')}</optgroup>`).join('')
      : own.map(l => `<option value="${l.id}">${esc(l.title)}</option>`).join('') || '<option value="">Write a lesson below first</option>';
  };
  form.kind.onchange = fill; fill();
  form.onsubmit = async ev => {
    ev.preventDefault();
    const err = $('.why', form); err.hidden = true;
    try { const r = await API.call('liveStart', {kind: form.kind.value, ref: form.ref.value, classCode: form.classCode.value}); location.hash = 'live/' + r.code; } catch (e) { say(err, e); }
  };
  API.catalog().then(c => { catalog = c; fill(); }).catch(() => {});

  async function loadClasses(){
    try {
      classes = (await API.call('classList')).classes.filter(c => c.mine);
      form.classCode.innerHTML = '<option value="">Anyone with the code</option>' + classes.map(c => `<option value="${c.code}">${esc(c.name)}</option>`).join('');
      $('#classes', el).innerHTML = classes.length ? `<div class="grid">${classes.map(c => `<div class="tile"><h3>${esc(c.name)}</h3><p>Join code <b class="code">${c.code}</b> · ${c.students} student${c.students === 1 ? '' : 's'}</p>${c.live ? `<p><a class="btn" href="#live/${c.live}">Back to the live lesson</a></p>` : ''}<small><a href="#class/${c.code}">Open class</a></small></div>`).join('')}</div>` : '<p>Create a class, then give students its join code.</p>';
    } catch (e) { $('#classes', el).textContent = e.message; }
  }
  $('#newclass', el).onsubmit = async ev => {
    ev.preventDefault();
    const err = $('#cerr', el); err.hidden = true;
    try { await API.call('classCreate', {name: ev.target.name.value}); ev.target.reset(); await loadClasses(); } catch (e) { say(err, e); }
  };

  async function loadLessons(){
    try {
      own = (await API.call('lessonList')).lessons;
      $('#lessons', el).innerHTML = own.length ? `<ul>${own.map(l => `<li><b>${esc(l.title)}</b> <button type="button" class="alt mini" data-edit="${l.id}">Edit</button> <button type="button" class="alt mini" data-del="${l.id}">Delete</button></li>`).join('')}</ul>` : '<p>None yet. Write one, or run a weekly lesson or a topic above.</p>';
      $$('[data-edit]', el).forEach(b => b.onclick = () => { const l = own.find(x => x.id === b.dataset.edit), f = $('#lesson', el); f.id.value = l.id; f.title.value = l.title; f.elements.text.value = l.text; $('#builder', el).open = true; f.title.focus(); });
      $$('[data-del]', el).forEach(b => b.onclick = async () => { if (b.textContent === 'Delete'){ b.textContent = 'Press again to delete'; return; } await API.call('lessonDelete', {id: b.dataset.del}); loadLessons(); });
      fill();
    } catch (e) { $('#lessons', el).textContent = e.message; }
  }
  const lesson = $('#lesson', el);
  lesson.querySelector('[name=id]').value = '';
  lesson.onsubmit = async ev => {
    ev.preventDefault();
    const note = $('.why', lesson);
    try { const d = Object.fromEntries(new FormData(lesson)); const r = await API.call('lessonSave', d); note.className = 'why'; note.textContent = `Saved: ${r.slides} slide${r.slides === 1 ? '' : 's'}.`; note.hidden = false; lesson.reset(); lesson.querySelector('[name=id]').value = ''; loadLessons(); }
    catch (e) { note.className = 'why no'; say(note, e); }
  };
  loadClasses(); loadLessons();

  if (me.role !== 'admin') return;
  async function loadTeachers(){
    try {
      const {teachers} = await API.call('adminTeachers');
      $('#teachers', el).innerHTML = teachers.length ? `<div class="scroll"><table><tr><th>Name</th><th>School</th><th>Email</th><th>Status</th><th></th></tr>${teachers.map(t => `<tr><td>${esc(t.name)}</td><td>${esc(t.school)}</td><td>${esc(t.email)}</td><td><span class="tag ${t.status === 'ok' ? 'ok' : ''}">${t.status === 'ok' ? 'Approved' : t.status === 'pending' ? 'Waiting' : 'Blocked'}</span></td><td>${t.status === 'ok' ? `<button type="button" class="alt mini" data-id="${t.id}" data-s="blocked">Block</button>` : `<button type="button" class="mini" data-id="${t.id}" data-s="ok">Approve</button>`}</td></tr>`).join('')}</table></div>` : '<p>No teachers have registered yet.</p>';
      $$('[data-id]', el).forEach(b => b.onclick = async () => { await API.call('adminDecide', {uid: b.dataset.id, status: b.dataset.s}); loadTeachers(); });
    } catch (e) { $('#teachers', el).textContent = e.message; }
  }
  loadTeachers();
  const owner = (id, out, action, done) => $(id, el).onsubmit = async ev => {
    ev.preventDefault();
    const note = $(out, el);
    try { const r = await API.call(action, Object.fromEntries(new FormData(ev.target))); note.className = 'why'; note.textContent = done(r); } catch (e) { note.className = 'why no'; note.textContent = e.message; }
    note.hidden = false;
  };
  owner('#gift', '#gmsg', 'adminAccess', r => { const what = r.plan === 'month' ? 'live lessons' : 'the materials'; return r.until ? `${r.name} has ${what} until ${new Date(r.until).toLocaleDateString('en-GB')}.` : `${r.name}’s access to ${what} is removed.`; });
  owner('#reset', '#rmsg', 'adminReset', r => `New password for ${r.name}: ${r.password} — give it to them and ask them to change it.`);
};

pages.class = async (el, code) => {
  el.innerHTML = band(head('Class', 'Loading…'));
  if (!await teacher(el)) return;
  let data, catalog;
  try { [data, catalog] = await Promise.all([API.call('classGet', {code}), API.catalog()]); }
  catch (e) { el.innerHTML = band(head('Class', esc(e.message))); return; }
  el.innerHTML = band(`<p><a href="#teach">Teacher dashboard</a></p><h1>${esc(data.name)}</h1><p>Students join at <b>Account → My classes</b> with the code <b class="code">${data.code}</b></p>`, 'deep')
    + band(`<h2>Students</h2>${data.students.length ? `<div class="scroll"><table><tr><th>Name</th><th>Streak</th><th>Points this week</th><th>Last work</th><th>Recent mocks</th><th>Weak topics</th><th></th></tr>${data.students.map(s => `<tr><td>${esc(s.name)}</td><td>${s.streak}</td><td>${s.points}</td><td>${s.last ? `${esc(s.last.label)} · ${esc(s.last.score)} · ${day(s.last.when)}` : 'Nothing yet'}</td><td>${s.mocks.map(m => esc(m.score)).join('<br>') || '–'}</td><td>${s.weak.map(w => `${esc(w.topic)} (${w.percent}%)`).join('<br>') || '–'}</td><td><button type="button" class="alt mini" data-rm="${s.id}">Remove</button></td></tr>`).join('')}</table></div>` : '<p>No students yet.</p>'}`)
    + band(`<h2>Set homework</h2><form id="hw"><div class="two-eq"><label>Topic<select name="ref">${catalog.subjects.map(s => `<optgroup label="${esc(s.name)}">${s.topics.map(t => `<option value="${s.id}/${t.id}">${esc(t.name)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Note to students (optional)<input type="text" name="note" maxlength="140"></label></div><button type="submit">Set it</button></form><div id="list" class="gap"></div>`, 'soft');
  const list = items => {
    $('#list', el).innerHTML = items.length ? `<ul>${items.map(i => `<li><b>${esc(i.title)}</b> ${esc(i.note)} <small>set ${day(i.set)}</small> <button type="button" class="alt mini" data-drop="${i.id}">Remove</button></li>`).join('')}</ul>` : '<p>Nothing set.</p>';
    $$('[data-drop]', el).forEach(b => b.onclick = async () => list((await API.call('classHomework', {code, drop: b.dataset.drop})).homework));
  };
  list(data.homework);
  $('#hw', el).onsubmit = async ev => {
    ev.preventDefault();
    const [subject, topic] = ev.target.ref.value.split('/');
    list((await API.call('classHomework', {code, add: {subject, topic, note: ev.target.note.value}})).homework);
    ev.target.note.value = '';
  };
  $$('[data-rm]', el).forEach(b => b.onclick = async () => { if (b.textContent === 'Remove'){ b.textContent = 'Press again'; return; } await API.call('classRemove', {code, uid: b.dataset.rm}); window.XARefresh(); });
};

/* ---------- the teacher's remote control ---------- */
pages.live = async (el, code) => {
  el.innerHTML = band(head('Live lesson', 'Loading…'));
  if (!await teacher(el)) return;
  el.innerHTML = band(`<div class="live-top"><div><p><a href="#teach">Teacher dashboard</a></p><h1 id="title">Live lesson</h1></div><div class="join-box"><span>Students join with</span><b class="code">${esc(code)}</b><button type="button" class="alt mini" id="copy">Copy student link</button></div></div>`, 'deep')
    + band(`<div class="two"><div><div id="stage" class="board"></div><div class="row gap"><button type="button" class="alt" id="prev">Back</button><button type="button" id="next">Next slide</button><button type="button" class="alt" id="reveal">Show answer</button><button type="button" class="alt" id="play" hidden>Play on class screen</button><span class="small" id="where"></span></div><div id="room" class="gap" aria-live="polite"></div></div>
      <div><h2>Classroom screen</h2><p>Open <a href="tv.html" target="_blank" rel="noopener">the TV page</a> on the classroom television or projector, then type the number it shows.</p><form id="tv" class="row"><input type="text" name="tv" inputmode="numeric" maxlength="6" placeholder="Screen number" aria-label="Screen number" style="max-width:170px"><button type="submit">Connect</button></form><p class="why" id="tvmsg" hidden></p>
      <h2 class="gap">Go live yourself</h2><p>Start a live stream on YouTube and paste its link. It shows on the class screen and students’ phones.</p><form id="yt" class="row"><input type="text" name="url" placeholder="YouTube link" aria-label="YouTube live link" style="max-width:260px"><button type="submit">Show</button><button type="button" class="alt" id="ytoff">Stop</button></form><p class="why" id="ytmsg" hidden></p>
      <h2 class="gap">Lesson plan</h2><ol id="outline" class="outline"></ol><button type="button" class="alt" id="end">End the lesson</button></div></div>`);
  let state = null;
  const set = async change => { try { await API.call('liveSet', {code, ...change}); await refresh(); } catch (e) { $('#room', el).innerHTML = `<p class="why no">${esc(e.message)}</p>`; } };
  async function refresh(){
    let s;
    try { s = await API.call('liveGet', {code}); }
    catch (e) { if (e.code === 'ENDED'){ $('#stage', el).innerHTML = '<p>This lesson has ended.</p>'; stop?.(); } return; }
    if (!s.teacher){ location.hash = 'teach'; return; }
    state = s;
    $('#title', el).textContent = s.title;
    Slide.put($('#stage', el), Slide(s.slide, {reveal: s.reveal, answer: s.teacher.answer}) + (s.slide.type === 'card' && !s.reveal ? `<p class="small">Answer: ${esc(s.teacher.back)}</p>` : ''));
    $('#where', el).textContent = `Slide ${s.step + 1} of ${s.total}${s.teacher.next ? ` · next: ${s.teacher.next}` : ''}`;
    $('#prev', el).disabled = s.step === 0;
    $('#next', el).disabled = s.step === s.total - 1;
    const asks = s.slide.type === 'q' || s.slide.type === 'card';
    $('#reveal', el).hidden = !asks;
    $('#reveal', el).textContent = s.reveal ? 'Hide answer' : 'Show answer';
    $('#play', el).hidden = s.slide.type !== 'video';
    const most = Math.max(1, ...s.teacher.counts);
    $('#room', el).innerHTML = s.slide.type !== 'q' ? '' : `<h3>${s.teacher.answered} answered</h3>${s.teacher.counts.map((c, i) => `<div class="bar ${i === s.teacher.answer ? 'good' : ''}"><span>${'ABCD'[i]}</span><i style="width:${100 * c / most}%"></i><b>${c}</b></div>`).join('')}<p class="small">${s.teacher.names.map(esc).join(', ')}</p>`;
    Slide.put($('#outline', el), s.teacher.outline.map((t, i) => `<li><button type="button" data-go="${i}" ${i === s.step ? 'aria-current="step"' : ''}>${esc(t)}</button></li>`).join(''));
    $$('[data-go]', el).forEach(b => b.onclick = () => set({step: +b.dataset.go}));
  }
  $('#prev', el).onclick = () => set({step: state.step - 1});
  $('#next', el).onclick = () => set({step: state.step + 1});
  $('#reveal', el).onclick = () => set({reveal: !state.reveal});
  $('#play', el).onclick = () => set({play: true});
  $('#copy', el).onclick = async ev => { try { await navigator.clipboard.writeText(joinUrl(code)); ev.target.textContent = 'Copied'; } catch { ev.target.textContent = joinUrl(code); } };
  $('#tv', el).onsubmit = async ev => {
    ev.preventDefault();
    const note = $('#tvmsg', el);
    try { await API.call('tvLink', {tv: ev.target.tv.value.replace(/\D/g, ''), code}); note.className = 'why'; note.textContent = 'Connected. The class screen now follows you.'; } catch (e) { note.className = 'why no'; note.textContent = e.message; }
    note.hidden = false;
  };
  $('#yt', el).onsubmit = async ev => {
    ev.preventDefault();
    const url = ev.target.url.value, note = $('#ytmsg', el), good = /(youtu\.be\/|youtube\.com\/)/.test(url);
    note.hidden = false; note.className = good ? 'why' : 'why no'; note.textContent = good ? 'Showing your video to the class.' : 'Paste a YouTube link.';
    if (good) await set({youtube: url});
  };
  $('#ytoff', el).onclick = () => { $('#ytmsg', el).hidden = true; set({youtube: ''}); };
  $('#end', el).onclick = async ev => { if (ev.target.textContent === 'End the lesson'){ ev.target.textContent = 'Press again to end'; return; } await set({end: true}); location.hash = 'teach'; };
  const stop = every(2500, refresh);
  return stop;
};

/* ---------- a student's phone in the lesson ---------- */
pages.join = (el, code) => {
  let pid = sessionStorage.getItem('xa.pid');
  if (!pid){ pid = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('xa.pid', pid); }
  const known = sessionStorage.getItem('xa.name') || API.me?.name || '';
  if (!code || !sessionStorage.getItem('xa.in.' + code)){
    el.innerHTML = band(head('Join a lesson', 'Type the number your teacher shows and your first name.') + `<form style="max-width:360px"><label>Lesson number<input type="text" name="code" inputmode="numeric" maxlength="6" value="${esc(code || '')}" required></label><label>Your name<input type="text" name="name" maxlength="30" value="${esc(known)}" required></label><button type="submit">Join</button><p class="why no" hidden></p></form>`);
    $('form', el).onsubmit = async ev => {
      ev.preventDefault();
      const c = ev.target.code.value.replace(/\D/g, '');
      try { await API.call('liveGet', {code: c}); }
      catch (e) {
        say($('.why', el), e);
        if (e.status === 402){ sessionStorage.setItem('xa.next', 'join/' + c); $('.why', el).insertAdjacentHTML('beforeend', ' <a href="#account">Sign in</a> or <a href="#enrol">enrol</a>.'); }
        return;
      }
      sessionStorage.setItem('xa.name', ev.target.name.value.trim()); sessionStorage.setItem('xa.in.' + c, '1');
      if (location.hash === '#join/' + c) window.XARefresh(); else location.hash = 'join/' + c;
    };
    return;
  }
  el.innerHTML = band('<h1 id="title">Lesson</h1><div id="stage" class="board">Waiting for your teacher…</div><p class="small" id="note" aria-live="polite"></p>');
  const picks = {};
  let last = '';
  const stop = every(2500, async () => {
    let s;
    try { s = await API.call('liveGet', {code}); }
    catch (e) { if (e.status === 402){ $('#stage', el).innerHTML = `<p>${esc(e.message)}</p><p><a class="btn" href="#account">Sign in</a> <a class="btn alt" href="#enrol">Enrol</a></p>`; stop(); return; } if (e.code === 'ENDED'){ $('#stage', el).innerHTML = '<p>The lesson has ended. Well done.</p><p><a class="btn" href="#subjects">Keep studying</a></p>'; stop(); } return; }
    $('#title', el).textContent = s.title;
    const key = s.run + ':' + s.step, pick = picks[key] ?? null;
    const html = s.youtube ? Slide.youtube(s.youtube) : '';
    const body = s.slide.type === 'video' ? `<div class="slide center"><h2>${esc(s.slide.title)}</h2><p>Watch the class screen.</p></div>` : Slide(s.slide, {reveal: s.reveal, pick, choose: true});
    if (Slide.put($('#stage', el), html + body)) $$('[data-pick]', el).forEach(b => b.onclick = async () => {
      picks[key] = +b.dataset.pick;
      $$('[data-pick]', el).forEach(x => { x.disabled = true; x.classList.toggle('mine', x === b); });
      try { await API.call('liveAnswer', {code, pid, name: sessionStorage.getItem('xa.name'), step: s.step, pick: +b.dataset.pick}); $('#note', el).textContent = 'Answer sent.'; Streak.mark(); }
      catch (e) { $('#note', el).textContent = e.message; delete picks[key]; }
    });
    if (key !== last){ $('#note', el).textContent = ''; last = key; }
  });
  return stop;
};
})();

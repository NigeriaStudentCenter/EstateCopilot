/* Topic notes, flashcards, practice questions, progress and the leaderboard. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const locked = '<p class="why no">This topic is for enrolled students. <a href="#enrol">Enrol</a></p>';
const topicLink = name => { const [s, t] = name.split('|'); return `#topic/${slug(s)}/${slug(t)}`; };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/^use-of-english$/, 'english').replace(/^agricultural-science$/, 'agriculture');
const failed = (el, e) => { el.innerHTML = `<p class="why no">${esc(e.message)}</p>`; };

pages.subjects = async (el, chosen) => {
  el.innerHTML = band(head('Subjects and topics', 'Key points, flashcards and questions for every topic.') + '<div id="out">Loading…</div>');
  const out = $('#out', el);
  try {
    const c = await API.catalog(); await API.refresh();
    const full = !c.paywall || API.me?.full;
    const show = id => {
      const s = c.subjects.find(x => x.id === id) || c.subjects[0];
      out.innerHTML = `<div class="steps" role="tablist">${c.subjects.map(x => `<button type="button" role="tab" data-s="${x.id}" aria-selected="${x === s}">${esc(x.name)}</button>`).join('')}</div>
        <div class="grid">${s.topics.map(t => `<a class="tile" href="#topic/${s.id}/${t.id}"><h3>${esc(t.name)}</h3><p>${t.q} questions · ${t.c} flashcards</p>${full || t.free ? '' : '<small><span class="tag">Enrolled students</span></small>'}</a>`).join('')}</div>`;
      $$('[data-s]', out).forEach(b => b.onclick = () => { history.replaceState(null, '', '#subjects/' + b.dataset.s); show(b.dataset.s); });
    };
    show(chosen);
  } catch (e) { failed(out, e); }
};

function flashcards(box, cards){
  let order = mix(cards.map((_, i) => i)), back = false, known = 0;
  const draw = () => {
    if (!order.length){ box.innerHTML = `<p class="why">Deck finished. You knew all ${cards.length}.</p><button type="button" id="again">Go again</button>`; $('#again', box).onclick = () => { order = mix(cards.map((_, i) => i)); known = 0; back = false; draw(); }; return; }
    const [front, answer] = cards[order[0]];
    box.innerHTML = `<button type="button" class="flash ${back ? 'turned' : ''}" aria-live="polite"><span>${esc(back ? answer : front)}</span><small>${back ? 'Answer' : 'Tap to turn over'}</small></button>
      <div class="row gap">${back ? '<button type="button" class="alt" id="no">Not yet</button><button type="button" id="yes">I knew it</button>' : ''}<span class="small">${known} known · ${order.length} to go</span></div>`;
    $('.flash', box).onclick = () => { back = !back; draw(); };
    if (back){
      $('#yes', box).onclick = () => { order.shift(); known++; back = false; Streak.mark(); draw(); };
      $('#no', box).onclick = () => { order.push(order.shift()); back = false; draw(); };
    }
  };
  draw();
}

/* ten questions, marked together */
function quiz(box, data){
  const set = mix(data.qs.filter(q => !q.svg)).slice(0, 6).concat(mix(data.qs.filter(q => q.svg)).slice(0, 4));
  const qs = mix(set.length < 10 ? mix(data.qs).slice(0, 10) : set).map(q => { const options = mix(q.o); return {...q, options, answer: options.indexOf(q.o[0])}; });
  box.innerHTML = `<form>${qs.map((q, i) => `<fieldset class="q" data-i="${i}"><legend><b>${i + 1}. ${esc(q.q.replace(/ \[\d+\.\d+\]$/, ''))}</b></legend>${q.svg ? `<div class="pic">${q.svg}</div>` : ''}<div class="opts">${q.options.map((o, k) => `<label class="opt"><input type="radio" name="q${i}" value="${k}"> ${'ABCD'[k]}. ${esc(o)}</label>`).join('')}</div><div class="fb"></div></fieldset>`).join('')}
    <button type="submit">Mark my answers</button><p class="why" id="result" hidden aria-live="polite"></p></form>`;
  $('form', box).onsubmit = async ev => {
    ev.preventDefault();
    let right = 0;
    const answers = qs.map((q, i) => {
      const chosen = $(`input[name=q${i}]:checked`, box), k = chosen ? +chosen.value : null, field = $(`[data-i="${i}"]`, box);
      const good = k === q.answer; right += good;
      $$('.opt', field)[q.answer].classList.add('right');
      if (k != null && !good) $$('.opt', field)[k].classList.add('wrong');
      $$('input', field).forEach(x => x.disabled = true);
      $('.fb', field).innerHTML = `<p class="why ${good ? '' : 'no'}"><b>${good ? 'Correct.' : k == null ? 'Not answered.' : 'Not quite.'}</b> ${esc(q.why)}</p>`;
      return [q.id, k == null ? null : q.options[k]];
    });
    $('[type=submit]', box).hidden = true;
    const line = $('#result', box); line.hidden = false;
    line.innerHTML = `<b>You scored ${right} of ${qs.length}.</b> <button type="button" id="more">Try another set</button>`;
    $('#more', box).onclick = () => { quiz(box, data); box.scrollIntoView(); };
    line.scrollIntoView({block: 'center'});
    await saveResult({kind: 'practice', label: `${data.subject}: ${data.name}`, score: `${pct(right, qs.length)}%`, right, of: qs.length, answers, topics: {[`${data.subject}|${data.name}`]: [right, qs.length]}});
  };
}

/* the older mock questions name some topics differently: go to the closest one, or to the subject */
async function nearest(s, t){
  try {
    const words = x => x.split('-').filter(w => w.length > 4).map(w => w.slice(0, 6));
    const topics = (await API.catalog()).subjects.find(x => x.id === s).topics, want = words(t || '');
    const best = topics.map(x => [words(x.id).filter(w => want.includes(w)).length, x]).sort((a, b) => b[0] - a[0])[0];
    if (best[0]) return `topic/${s}/${best[1].id}`;
  } catch {}
  return 'subjects/' + s;
}

pages.topic = async (el, s, t) => {
  el.innerHTML = band('<div id="out">Loading…</div>');
  const out = $('#out', el);
  try {
    const data = await API.call('topic', {subject: s, topic: t});
    const tabs = ['Notes', 'Flashcards', 'Practice'];
    out.innerHTML = `<p><a href="#subjects/${esc(s)}">${esc(data.subject)}</a></p><h1>${esc(data.name)}</h1><div class="steps" role="tablist">${tabs.map((x, i) => `<button type="button" role="tab" data-t="${i}">${x}</button>`).join('')}</div><div id="tab"></div>`;
    const show = i => {
      $$('[data-t]', out).forEach((b, k) => b.setAttribute('aria-selected', k === i));
      const box = $('#tab', out);
      if (i === 0){ box.innerHTML = `<ul class="notes">${data.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul><button type="button" id="on">Test yourself</button>`; $('#on', box).onclick = () => show(2); }
      else if (i === 1) flashcards(box, data.cards);
      else quiz(box, data);
    };
    $$('[data-t]', out).forEach(b => b.onclick = () => show(+b.dataset.t));
    show(0);
  } catch (e) {
    if (e.status === 404) return location.replace('#' + await nearest(s, t));
    out.innerHTML = e.status === 402 ? head('Enrolled students', '') + locked : `<p class="why no">${esc(e.message)}</p>`;
  }
};

pages.flashcards = async (el, s, t) => {
  el.innerHTML = band(head('Flashcard decks', 'One deck for every topic. Turn a card, then say whether you knew it.') + '<div id="out">Loading…</div>');
  const out = $('#out', el);
  try {
    const c = await API.catalog();
    const subject = c.subjects.find(x => x.id === s) || c.subjects[0], topic = subject.topics.find(x => x.id === t) || subject.topics[0];
    out.innerHTML = `<div class="two-eq"><label>Subject<select id="fs">${c.subjects.map(x => `<option value="${x.id}" ${x === subject ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label>Deck<select id="ft">${subject.topics.map(x => `<option value="${x.id}" ${x === topic ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div><div id="deck">Loading…</div>`;
    $('#fs', out).onchange = e => location.hash = 'flashcards/' + e.target.value;
    $('#ft', out).onchange = e => location.hash = `flashcards/${subject.id}/${e.target.value}`;
    try { flashcards($('#deck', out), (await API.call('topic', {subject: subject.id, topic: topic.id})).cards); }
    catch (e) { $('#deck', out).innerHTML = e.status === 402 ? locked : `<p class="why no">${esc(e.message)}</p>`; }
  } catch (e) { failed(out, e); }
};

/* ---------- progress: history, score trend, weak topics ---------- */
function trend(list){
  const pts = list.filter(r => (r.kind === 'mock' || r.kind === 'custom') && r.of).slice(0, 20).reverse().map(r => ({v: pct(r.right, r.of), d: new Date(r.when).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})}));
  if (!pts.length) return '<p>Sit a <a href="#cbt">timed mock</a> and your score trend starts here.</p>';
  const W = 720, H = 240, x = i => 50 + (pts.length === 1 ? (W - 80) / 2 : i * (W - 80) / (pts.length - 1)), y = v => 200 - v * 1.7;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mock scores in percent, oldest to newest: ${pts.map(p => p.v).join(', ')}">
    ${[0, 25, 50, 75, 100].map(v => `<line x1="44" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="38" y="${y(v) + 5}" text-anchor="end">${v}%</text>`).join('')}
    <polyline points="${pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}" class="tl"/>
    ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="5"><title>${p.d}: ${p.v}%</title></circle>${pts.length <= 8 || i === 0 || i === pts.length - 1 ? `<text x="${x(i)}" y="226" text-anchor="middle">${p.d}</text>` : ''}`).join('')}</svg></div>`;
}
function weakTopics(list){
  const t = {};
  list.forEach(r => Object.entries(r.topics || {}).forEach(([k, [a, b]]) => { const x = t[k] ||= [0, 0]; x[0] += a; x[1] += b; }));
  return Object.entries(t).filter(([, [, b]]) => b >= 2).map(([k, [a, b]]) => ({k, p: pct(a, b), b})).filter(x => x.p < 60).sort((a, b) => a.p - b.p).slice(0, 8);
}
window.Weak = {list: weakTopics, link: topicLink};
pages.progress = async el => {
  el.innerHTML = band(head('My progress', 'Loading…'));
  let list = JSON.parse(localStorage.getItem('xa.sittings') || '[]'), where = 'Saved on this device. <a href="#account">Sign in</a> to keep it wherever you study.';
  if (API.token) try { list = (await API.call('history')).results; where = 'Saved on your account.'; await API.refresh(); } catch {}
  const s = Streak.now(), weak = weakTopics(list);
  const mocks = list.filter(r => r.kind === 'mock' || r.kind === 'custom').slice(0, 3);
  const report = ['My Exam Academy progress', `Study streak: ${s.n} day${s.n === 1 ? '' : 's'} (best ${s.best})`, `Sets marked: ${list.length}`,
    mocks.length ? 'Latest mocks: ' + mocks.map(r => r.score).join(', ') : 'No mock sat yet',
    weak.length ? 'Topics to work on: ' + weak.slice(0, 3).map(w => w.k.split('|')[1]).join(', ') : ''].filter(Boolean).join('\n');
  el.innerHTML = band(head('My progress', where) + `<div class="stats"><div><b>${s.n}</b><span>day streak${s.today ? '' : ' · answer something today'}</span></div><div><b>${s.best}</b><span>best streak</span></div><div><b>${list.length}</b><span>sets marked</span></div></div><a class="btn" href="https://wa.me/?text=${encodeURIComponent(report)}" target="_blank" rel="noopener">Send my scores to my parent on WhatsApp</a>`, 'deep')
    + band('<h2>Mock score trend</h2>' + trend(list))
    + band('<h2>Weak topics</h2>' + (weak.length ? `<div class="grid">${weak.map(w => `<a class="tile" href="${topicLink(w.k)}"><h3>${esc(w.k.split('|')[1])}</h3><p>${esc(w.k.split('|')[0])} · ${w.p}% of ${w.b} questions</p></a>`).join('')}</div>` : '<p>No weak topic yet. They appear here once you have answered a few questions in a topic and scored under 60%.</p>'), 'soft')
    + band('<h2>History</h2>' + (list.length ? `<div class="scroll"><table><tr><th>Date</th><th>What</th><th>Score</th><th>Correct</th></tr>${list.slice(0, 40).map(r => `<tr><td>${new Date(r.when).toLocaleDateString('en-GB')}</td><td>${esc(r.label)}</td><td>${esc(r.score)}</td><td>${r.of ? `${r.right} of ${r.of}` : '–'}</td></tr>`).join('')}</table></div>` : '<p>Nothing yet.</p>') + '<p class="gap"><a href="#results">Weekly lessons and subject mocks</a></p>');
};

pages.board = async el => {
  el.innerHTML = band(head('Weekly leaderboard', 'One point for each different question you answer correctly. A new board starts every Monday.') + '<div id="out">Loading…</div>');
  const out = $('#out', el);
  try {
    const b = await API.call('board');
    out.innerHTML = (API.token ? (b.me ? `<p class="why">You are number <b>${b.me.rank}</b> of ${b.players} this week, with ${b.me.points} point${b.me.points === 1 ? '' : 's'}.</p>` : '<p class="why">Answer a question correctly to join this week’s board.</p>') : '<p class="why">Sign in to be ranked. <a href="#account">Create your account</a></p>')
      + (b.top.length ? `<div class="scroll"><table><tr><th>Rank</th><th>Student</th><th>Points</th></tr>${b.top.map(r => `<tr class="${r.me ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}${r.me ? ' (you)' : ''}</td><td>${r.points}</td></tr>`).join('')}</table></div>` : '<p>No points yet this week. Be the first.</p>');
  } catch (e) { failed(out, e); }
};
})();

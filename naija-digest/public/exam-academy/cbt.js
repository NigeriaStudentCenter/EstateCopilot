/* The timed CBT mock: four subjects in one sitting, one clock, a question grid and the usual keys. */
(() => {
'use strict';
const KEY = 'xa.cbt';
const ENGLISH = 'Use of English';
const OTHERS = {Mathematics:'mathematics', Physics:'physics', Chemistry:'chemistry', Biology:'biology', Economics:'economics', Government:'government', 'Agricultural Science':null};
const SETS = {'Sciences':['Physics','Chemistry','Biology'], 'Engineering':['Mathematics','Physics','Chemistry'], 'Social sciences':['Mathematics','Economics','Government']};

const files = new Map();
function load(name){
  if (!files.has(name)) files.set(name, fetch(`/mock-bank/${name}.json?v=1`).then(r => { if (!r.ok) throw new Error(name); return r.json(); })
    .then(data => data.flatMap((d, g) => Array.isArray(d) ? [d] : d.items.map(it => [...it, d.passage, g])))
    .then(rows => rows.map(([topic, , q, o, why, passage, group]) => ({id: q + '|' + o[0], topic, q, o, why, passage, group})))
    .catch(e => { files.delete(name); throw e; }));
  return files.get(name);
}
/* topics take turns, and questions this student has not seen come first */
function choose(pool, n){
  const seen = store.get('mock.seen', {});
  const groups = mix([...pool.reduce((m, q) => m.set(q.topic, [...(m.get(q.topic) || []), q]), new Map()).values()])
    .map(g => g.map(q => [seen[q.id] || 0, Math.random() * (q.svg ? 5 : 1), q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]));
  const out = [];
  for (let round = 0; out.length < n && groups.some(g => g.length > round); round++)
    for (const g of groups) if (g[round] && out.length < n) out.push(g[round]);
  return out;
}
/* the server's own questions; if it cannot be reached the mock uses the ones on the site */
async function fromServer(subjects){
  try { return (await API.call('paper', {subjects})).subjects; } catch { return {}; }
}
const tidy = q => ({...q, q: q.q.replace(/ \[\d+\.\d+\]$/, '')});
async function english(count, extraQs){
  const main = await load('english'), extra = await load('english-extra');
  const passages = main.filter(q => q.passage), oral = main.filter(q => !q.passage && q.topic.startsWith('Oral'));
  let text = [];
  if (count >= 60) text = passages;
  else if (count >= 15){
    const groups = [...new Set(passages.filter(q => q.topic !== 'Cloze').map(q => q.group))];
    const one = groups[Math.random() * groups.length | 0];
    text = passages.filter(q => q.group === one);
  }
  const sounds = count >= 60 ? oral : mix(oral).slice(0, Math.floor(count / 6));
  const words = [...main.filter(q => !q.passage && !q.topic.startsWith('Oral')), ...extra, ...extraQs];
  return [...text, ...choose(words, Math.max(0, count - text.length - sounds.length)), ...sounds];
}
const present = q => { const options = mix(q.o); return {id: q.id, topic: q.topic, q: q.q, why: q.why, passage: q.passage, svg: q.svg, options, answer: options.indexOf(q.o[0])}; };
async function build(subjects, per, englishCount){
  const server = await fromServer(subjects);
  const papers = await Promise.all(subjects.map(async s => {
    const extra = (server[s] || []).map(tidy);
    if (s === ENGLISH) return english(englishCount, extra);
    const site = OTHERS[s] ? await load(OTHERS[s]) : [];
    const pool = [...site, ...extra];
    if (!pool.length) throw new Error(s);
    return choose(pool, per);
  }));
  const seen = store.get('mock.seen', {});
  papers.flat().forEach(q => seen[q.id] = Date.now());
  store.set('mock.seen', seen);
  return papers.map((p, i) => ({name: subjects[i], qs: p.map(present), picks: p.map(() => null), i: 0, used: 0}));
}

/* ---------- before the exam ---------- */
function setup(el){
  const saved = store.get(KEY, null), last = store.get('xa.who', {name:'', subjects: SETS.Sciences});
  el.innerHTML = band(head('Sit a timed CBT mock', 'Use of English and three more subjects, in one sitting, with one clock. Find a quiet place before you start.')
    + (saved ? `<div class="why"><p><b>You have a mock in progress.</b> ${saved.ends > Date.now() ? 'The clock is still running.' : 'Its time has run out; open it to see your score.'}</p><div class="row"><button type="button" id="resume">Carry on</button><button type="button" class="alt" id="discard">Discard it</button></div></div>` : '')
    + `<div class="two"><form id="form">
      <label>Your name (shown on the exam screen)<input type="text" id="name" maxlength="40" autocomplete="name" value="${esc(last.name)}"></label>
      <p><b>Your three subjects</b></p><div class="row">${Object.keys(SETS).map(s => `<button type="button" class="alt" data-set="${s}">${s}</button>`).join('')}</div>
      <div class="gap">${[0, 1, 2].map(i => `<label>Subject ${i + 2}<select class="sub">${Object.keys(OTHERS).map(s => `<option ${last.subjects[i] === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`).join('')}</div>
      <label>Length<select id="half"><option value="">Full mock: 180 questions, 2 hours</option><option value="1">Half mock: 90 questions, 1 hour</option><option value="c">Custom mock: you choose</option></select></label>
      <div id="custom" hidden><p class="small">Set any of the three subjects above to “None” for a shorter paper.</p><div class="two-eq"><label>Questions per subject<input type="text" inputmode="numeric" id="per" value="20"></label><label>Minutes<input type="text" inputmode="numeric" id="mins" value="30"></label></div><label class="check"><input type="checkbox" id="eng" checked> Include Use of English</label></div>
      <button type="submit">Start the exam</button><p class="why no" id="err" hidden aria-live="polite"></p>
    </form>
    <div><h2>How the screen works</h2><ul>
      <li>The clock at the top counts down for the whole sitting. It turns red in the last ten minutes.</li>
      <li>Switch subjects at any time with the four tabs.</li>
      <li>The numbered grid shows what you have answered. Press a number to jump to it.</li>
      <li>Keys: <b>A B C D</b> to answer, <b>N</b> next, <b>P</b> previous, <b>S</b> submit.</li>
      <li>A calculator is on the screen.</li>
      <li>When the time ends, your answers are submitted for you.</li></ul></div></div>`);
  $$('[data-set]', el).forEach(b => b.onclick = () => $$('.sub', el).forEach((s, i) => s.value = SETS[b.dataset.set][i]));
  if (saved){
    $('#resume', el).onclick = () => location.hash = 'cbt-sit';
    $('#discard', el).onclick = () => { store.set(KEY, null); setup(el); };
  }
  $('#half', el).onchange = e => {
    const custom = e.target.value === 'c';
    $('#custom', el).hidden = !custom;
    $$('.sub', el).forEach(s => { const none = $('option[value=""]', s); if (custom && !none) s.add(new Option('None', '')); else if (!custom && none){ none.remove(); } });
  };
  $('#form', el).onsubmit = async e => {
    e.preventDefault();
    const kind = $('#half', el).value, custom = kind === 'c', half = kind === '1';
    let subjects = $$('.sub', el).map(s => s.value).filter(Boolean);
    const err = $('#err', el), start = $('#form [type=submit]', el);
    const fail = text => { err.textContent = text; err.hidden = false; start.disabled = false; start.textContent = 'Start the exam'; };
    if (new Set(subjects).size !== subjects.length || (!custom && subjects.length !== 3)) return fail('Choose three different subjects.');
    const name = $('#name', el).value.trim(), last3 = $$('.sub', el).map(s => s.value);
    if (!custom) store.set('xa.who', {name, subjects: last3});
    const per = custom ? Math.round(+$('#per', el).value) : half ? 20 : 40, mins = custom ? Math.round(+$('#mins', el).value) : half ? 60 : 120;
    if (custom && !(per >= 5 && per <= 60)) return fail('Choose 5 to 60 questions per subject.');
    if (custom && !(mins >= 5 && mins <= 180)) return fail('Choose 5 to 180 minutes.');
    const withEnglish = !custom || $('#eng', el).checked;
    if (withEnglish) subjects = [ENGLISH, ...subjects];
    if (!subjects.length) return fail('Choose at least one subject.');
    err.hidden = true; start.disabled = true; start.textContent = 'Setting your paper…';
    try {
      const papers = await build(subjects, per, custom ? per : half ? 30 : 60), began = Date.now();
      store.set(KEY, {name, half, custom, mins, papers, tab: 0, began, ends: began + mins * 60000, mark: began});
      location.hash = 'cbt-sit';
    } catch { fail('The questions could not be loaded. Check your connection and try again.'); }
  };
}

/* ---------- calculator ---------- */
function calculator(box){
  let shown = '0', held = null, op = null, fresh = true;
  const apply = (a, b) => op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
  const tidy = v => Number.isFinite(v) ? String(Number(v.toPrecision(12))) : 'Error';
  box.innerHTML = '<output aria-live="polite">0</output><div>' + ['C', '⌫', '√', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '%', '='].map(k => `<button type="button" class="${'÷×−+='.includes(k) ? 'op' : ''}">${k}</button>`).join('') + '</div>';
  const press = k => {
    if (k === 'C'){ shown = '0'; held = op = null; fresh = true; }
    else if (shown === 'Error') return;
    else if (/^\d$/.test(k)){ shown = fresh || shown === '0' ? k : (shown + k).slice(0, 14); fresh = false; }
    else if (k === '.'){ if (fresh){ shown = '0.'; fresh = false; } else if (!shown.includes('.')) shown += '.'; }
    else if (k === '⌫'){ if (!fresh) shown = shown.slice(0, -1) || '0'; }
    else if (k === '√') { shown = tidy(Math.sqrt(Number(shown))); fresh = true; }
    else if (k === '%') { shown = tidy(held != null && (op === '+' || op === '−') ? held * Number(shown) / 100 : Number(shown) / 100); fresh = false; }
    else {
      if (op && !fresh) shown = tidy(apply(held, Number(shown)));
      else if (k === '=' && op) shown = tidy(apply(held, Number(shown)));
      held = Number(shown); op = k === '=' ? null : k; fresh = true;
    }
    $('output', box).textContent = shown;
  };
  $$('button', box).forEach(b => b.onclick = () => press(b.textContent));
  return k => {
    const key = {Enter:'=', Backspace:'⌫', Escape:'C', '*':'×', '/':'÷', '-':'−'}[k] || k;
    if (/^[\d.+%=⌫C×÷−]$/.test(key)){ press(key); return true; }
    return false;
  };
}

/* ---------- the exam ---------- */
const minutes = ms => Math.round(ms / 60000);
function sit(el){
  let test = store.get(KEY, null);
  if (!test){ location.replace('#cbt'); return; }
  if (Date.now() >= test.ends) return submit(el, test);
  el.innerHTML = `<div class="cbt"><div class="cbt-head"><div class="cbt-line"><div class="cbt-who"><b>${esc(test.name || 'Candidate')}</b><span>Exam Academy · CBT mock</span></div><div class="cbt-clock"><span>Time left</span><b role="timer"></b></div></div><div class="cbt-tabs" role="tablist"></div></div>
    <div class="cbt-body"><div class="cbt-count"></div><div class="cbt-passage" tabindex="0" hidden></div><p class="cbt-q"></p><div class="pic cbt-pic"></div><div class="cbt-opts" role="radiogroup"></div>
    <div class="cbt-nav"><button type="button" class="alt" id="prev">Previous (P)</button><button type="button" id="next">Next (N)</button><button type="button" class="alt" id="calcBtn" aria-expanded="false">Calculator</button><button type="button" class="alt end" id="leave">Leave</button><button type="button" id="submit">Submit (S)</button></div>
    <div class="cbt-grid"></div><p class="small cbt-keys">A B C D to answer · N next · P previous · S submit</p></div>
    <div class="calc" hidden></div><div class="cbt-modal" role="dialog" aria-modal="true" aria-label="Submit the exam" hidden><div></div></div></div>`;
  const calcBox = $('.calc', el), calcKey = calculator(calcBox), modal = $('.cbt-modal', el);
  const paper = () => test.papers[test.tab];
  const save = () => store.set(KEY, test);
  /* time is counted against whichever subject is open */
  const count = () => { const now = Math.min(Date.now(), test.ends); paper().used += now - test.mark; test.mark = now; };
  test.mark = Date.now();

  function draw(){
    const p = paper(), q = p.qs[p.i];
    $('.cbt-tabs', el).innerHTML = test.papers.map((s, k) => `<button type="button" role="tab" aria-selected="${k === test.tab}" data-k="${k}">${esc(s.name)} <small>${s.picks.filter(x => x != null).length}/${s.qs.length}</small></button>`).join('');
    $$('.cbt-tabs button', el).forEach(b => b.onclick = () => { count(); test.tab = +b.dataset.k; save(); draw(); });
    $('.cbt-count', el).textContent = `${p.name}: question ${p.i + 1} of ${p.qs.length}`;
    const passage = $('.cbt-passage', el);
    passage.hidden = !q.passage;
    if (passage.textContent !== (q.passage || '')){ passage.textContent = q.passage || ''; passage.scrollTop = 0; }
    $('.cbt-q', el).textContent = q.q;
    $('.cbt-pic', el).innerHTML = q.svg || '';
    $('.cbt-opts', el).innerHTML = q.options.map((o, k) => `<label><input type="radio" name="o" value="${k}" ${p.picks[p.i] === k ? 'checked' : ''}><span><b>${'ABCD'[k]}.</b> ${esc(o)}</span></label>`).join('');
    $$('.cbt-opts input', el).forEach(r => r.onchange = () => pick(+r.value));
    $('#prev', el).disabled = p.i === 0;
    $('#next', el).disabled = p.i === p.qs.length - 1;
    $('.cbt-grid', el).innerHTML = p.qs.map((_, k) => `<button type="button" class="${p.picks[k] != null ? 'done' : ''} ${k === p.i ? 'cur' : ''}" aria-label="Question ${k + 1}${p.picks[k] != null ? ', answered' : ''}">${k + 1}</button>`).join('');
    $$('.cbt-grid button', el).forEach((b, k) => b.onclick = () => go(k));
  }
  function go(k){ const p = paper(); p.i = Math.max(0, Math.min(p.qs.length - 1, k)); save(); draw(); }
  function pick(k){
    paper().picks[paper().i] = k; save();
    const focus = document.activeElement?.name === 'o';
    draw();
    if (focus) $$('.cbt-opts input', el)[k].focus();
  }
  function ask(){
    const open = test.papers.map(p => [p.name, p.picks.filter(x => x == null).length]);
    const total = open.reduce((t, [, n]) => t + n, 0);
    $('div', modal).innerHTML = `<h2>Submit your exam?</h2><p>${total ? `${total} question${total > 1 ? 's are' : ' is'} unanswered.` : 'Every question is answered.'}</p><table>${open.map(([name, n]) => `<tr><td>${esc(name)}</td><td>${n} unanswered</td></tr>`).join('')}</table><div class="row gap"><button type="button" class="alt" id="back">Go back</button><button type="button" id="yes">Submit now</button></div>`;
    modal.hidden = false;
    $('#back', modal).onclick = () => { modal.hidden = true; };
    $('#yes', modal).onclick = finish;
    $('#back', modal).focus();
  }
  function finish(){ count(); stop(); submit(el, test); }

  $('#prev', el).onclick = () => go(paper().i - 1);
  $('#next', el).onclick = () => go(paper().i + 1);
  $('#submit', el).onclick = ask;
  $('#leave', el).onclick = () => { count(); save(); location.hash = 'cbt'; };
  $('#calcBtn', el).onclick = () => { calcBox.hidden = !calcBox.hidden; $('#calcBtn', el).setAttribute('aria-expanded', !calcBox.hidden); };

  const keys = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    if (!calcBox.hidden && calcKey(e.key)){ e.preventDefault(); return; }
    const k = e.key.toLowerCase();
    if ('abcd'.includes(k) && k.length === 1) pick('abcd'.indexOf(k));
    else if (k === 'n') go(paper().i + 1);
    else if (k === 'p') go(paper().i - 1);
    else if (k === 's') ask();
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', keys);
  let last = Date.now();
  const tick = () => {
    const left = Math.max(0, Math.ceil((test.ends - Date.now()) / 1000));
    const clock = $('.cbt-clock', el);
    $('b', clock).textContent = `${Math.floor(left / 3600)}:${String(Math.floor(left / 60) % 60).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    clock.classList.toggle('low', left <= 600);
    if (!left) return finish();
    if (Date.now() - last > 5000){ count(); save(); last = Date.now(); }
  };
  const timer = setInterval(tick, 500);
  function stop(){ clearInterval(timer); removeEventListener('keydown', keys); }
  draw(); tick();
  return () => { if (store.get(KEY, null)){ count(); save(); } stop(); };
}

/* ---------- the result ---------- */
function submit(el, test){
  store.set(KEY, null);
  document.body.classList.remove('sitting');
  const marks = test.papers.map(p => { const right = p.qs.filter((q, i) => p.picks[i] === q.answer).length; return {p, right, score: Math.round(100 * right / p.qs.length), open: p.picks.filter(x => x == null).length}; });
  const total = marks.reduce((t, m) => t + m.score, 0), out = marks.length * 100, taken = minutes(Math.min(Date.now(), test.ends) - test.began);
  const sitting = test.custom ? 'Custom mock' : test.half ? 'Half mock' : 'Full mock';
  const right = marks.reduce((t, m) => t + m.right, 0), of = marks.reduce((t, m) => t + m.p.qs.length, 0), topics = {};
  marks.forEach(({p}) => p.qs.forEach((q, i) => { const t = topics[`${p.name}|${q.topic}`] ||= [0, 0]; t[1]++; if (p.picks[i] === q.answer) t[0]++; }));
  const entry = {when: Date.now(), half: test.half, custom: test.custom, score: `${total} / ${out}`, detail: marks.map(m => `${m.p.name} ${m.score}`).join(', ')};
  store.set('xa.history', [entry, ...store.get('xa.history', [])].slice(0, 50));
  store.set('mock.history', [{when: entry.when, exam:'Exam Academy CBT', subject: sitting, score: entry.score, right: `${right}/${of}`}, ...store.get('mock.history', [])].slice(0, 50));
  saveResult({kind: test.custom ? 'custom' : 'mock', label: `${sitting}: ${marks.map(m => m.p.name).join(', ')}`, score: entry.score, right, of, topics,
    answers: marks.flatMap(({p}) => p.qs.map((q, i) => [q.id, p.picks[i] == null ? null : q.options[p.picks[i]]]))});
  const weakest = [...marks].sort((a, b) => a.score - b.score)[0];
  const weak = Object.entries(topics).map(([k, [a, b]]) => ({k, a, b})).filter(x => x.a / x.b < .6).sort((x, y) => x.a / x.b - y.a / y.b || y.b - x.b).slice(0, 8);
  el.innerHTML = band(`<h1>Your CBT result</h1><span class="big">${total} / ${out}</span><p>${esc(test.name || 'Candidate')}, you used ${taken} minute${taken === 1 ? '' : 's'}. ${weakest.score < 70 ? `Work first on ${esc(weakest.p.name)}.` : 'Strong sitting. Keep the pace up.'}</p>
    <div class="scroll"><table><tr><th>Subject</th><th>Score</th><th>Correct</th><th>Unanswered</th><th>Minutes spent</th></tr>${marks.map(m => `<tr><td>${esc(m.p.name)}</td><td><b>${m.score}</b></td><td>${m.right} of ${m.p.qs.length}</td><td>${m.open}</td><td>${minutes(m.p.used)}</td></tr>`).join('')}</table></div>
    <div class="row gap"><a class="btn" href="#results">My results</a><button type="button" class="alt" id="again">Sit another</button></div>`, 'deep')
    + band('<h2>Weak topics from this mock</h2>' + (weak.length ? `<div class="grid">${weak.map(w => `<a class="tile" href="${Weak.link(w.k)}"><h3>${esc(w.k.split('|')[1])}</h3><p>${esc(w.k.split('|')[0])} · ${w.a} of ${w.b} right</p></a>`).join('')}</div>` : '<p>No weak topic in this sitting.</p>'), 'soft')
    + band(`<h2>Questions to look at again</h2><div class="steps">${marks.map((m, k) => `<button type="button" data-k="${k}">${esc(m.p.name)} (${m.p.qs.length - m.right})</button>`).join('')}</div><div id="review"></div>`);
  const review = k => {
    const {p} = marks[k];
    $$('[data-k]', el).forEach(b => b.setAttribute('aria-selected', +b.dataset.k === k));
    const missed = p.qs.map((q, i) => [q, p.picks[i], i]).filter(([q, pick]) => pick !== q.answer);
    let shownPassage = '';
    $('#review', el).innerHTML = missed.length ? missed.map(([q, pick, i]) => {
      const passage = q.passage && q.passage !== shownPassage ? `<div class="cbt-passage">${esc(q.passage)}</div>` : '';
      shownPassage = q.passage;
      return `<div class="q">${passage}<p><b>${i + 1}. ${esc(q.q)}</b></p><div class="opts">${q.options.map((o, n) => `<button type="button" disabled class="${n === q.answer ? 'right' : n === pick ? 'wrong' : ''}">${'ABCD'[n]}. ${esc(o)}${n === q.answer ? ' ✓' : n === pick ? ' ✗' : ''}</button>`).join('')}</div><p class="why no">${pick == null ? 'You left this blank. ' : ''}${esc(q.why)}</p></div>`;
    }).join('') : '<p class="why">Every question right in this subject.</p>';
  };
  $$('[data-k]', el).forEach(b => b.onclick = () => review(+b.dataset.k));
  $('#again', el).onclick = () => location.hash === '#cbt' ? setup(el) : location.hash = 'cbt';
  review(marks.indexOf(weakest));
  scrollTo(0, 0);
}

window.CBT = {setup, sit};
})();

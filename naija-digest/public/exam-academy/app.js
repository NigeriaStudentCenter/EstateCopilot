'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v){ try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const mix = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const band = (html, kind = '') => `<section class="band ${kind}">${html}</section>`;
const head = (title, text) => `<h1>${title}</h1><p>${text}</p>`;
const tile = (href, title, text, extra = '') => `<a class="tile ${extra}" href="${href}"><h3>${title}</h3><p>${text}</p></a>`;
const LESSONS = window.LESSONS, TASKS = window.TASKS;
/* the page starts with titles only; a week's words, drawings and video pass are fetched when it is opened */
const got = new Map();
async function loadWeek(n){
  if (got.has(n) && got.get(n).until > Date.now()) return got.get(n).pass;
  const {lesson, tasks, pass} = await API.call('week', {n});
  Object.assign(LESSONS[n], lesson, {svg: () => lesson.drawing});
  tasks.forEach(t => Object.assign(TASKS.find(x => x.num === t.num), t, {svg: () => t.drawing}));
  got.set(n, {pass, until: Date.now() + 5 * 3600000});
  return pass;
}
const enrolFirst = title => band(head(title, 'This part of the academy is for enrolled students. One enrolment covers every weekly lesson, every topic and the practice.')
  + '<div class="row"><a class="btn" href="#enrol">Enrol</a><a class="btn alt" href="#account">I have enrolled: sign in</a><a class="btn alt" href="#week-0">Watch the free opening lesson</a></div>');
const lessonError = (el, e, title) => { el.innerHTML = e.status === 402 ? enrolFirst(title) : band(head(title, esc(e.message))); };
const leadNum = week => (week - 1) * 10 + 1;
const weekTasks = week => TASKS.filter(t => t.n === week);
const answers = () => store.get('xa.tasks', {});
const answer = (num, ok) => store.set('xa.tasks', {...answers(), [num]: ok});
const answeredIn = week => { const a = answers(); return [leadNum(week), ...weekTasks(week).map(t => t.num)].filter(n => n in a); };

/* ---------- the ten-week calendar: Week 1 starts on Monday 4 January 2027 ---------- */
const START = new Date(2027, 0, 4);
const day = (week, add) => new Date(2027, 0, 4 + (week - 1) * 7 + add);
const short = d => d.toLocaleDateString('en-GB', {day:'numeric', month:'long'});
const dates = n => `${day(n, 0).getDate()}${day(n, 0).getMonth() === day(n, 6).getMonth() ? '' : ' ' + day(n, 0).toLocaleDateString('en-GB', {month:'long'})}–${short(day(n, 6))}`;
function currentWeek(){
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return today < START ? 0 : Math.min(10, Math.floor(Math.round((today - START) / 864e5) / 7) + 1);
}
const when = l => l.n ? `Week ${l.n} · ${dates(l.n)}` : 'Start here';
const progress = () => store.get('xa.week', {});
const finished = n => { const p = progress()[n]; return !!(p && p.tried && p.turn != null && (!n || answeredIn(n).length === 10)); };
const note = (n, change) => { const p = progress(); p[n] = {...p[n], ...change}; store.set('xa.week', p); };

const weekTile = l => `<a class="tile ${l.n === currentWeek() ? 'now' : ''}" href="#week-${l.n}"><img src="videos/week-${l.n}.jpg" alt="" loading="lazy" width="1280" height="720"><h3>${esc(l.title)}</h3><p>${esc(l.tag)}${l.n ? ` · ${answeredIn(l.n).length} of 10 tasks` : ''}</p><small>${when(l)} ${finished(l.n) ? '<span class="tag ok">Done</span>' : l.n === currentWeek() ? '<span class="tag">This week</span>' : ''}</small></a>`;

/* ---------- questions that mark themselves ---------- */
function question(box, [q, options, why], number, done){
  const order = mix(options.map((text, i) => ({text, right: i === 0})));
  box.innerHTML = `<div class="q"><p><b>${number ? number + '. ' : ''}${esc(q)}</b></p><div class="opts">${order.map((o, i) => `<button type="button" data-i="${i}">${'ABCD'[i]}. ${esc(o.text)}</button>`).join('')}</div><div aria-live="polite"></div></div>`;
  const buttons = $$('.opts button', box);
  buttons.forEach(b => b.onclick = () => {
    const ok = order[b.dataset.i].right;
    buttons.forEach(x => { x.disabled = true; if (order[x.dataset.i].right){ x.classList.add('right'); x.append(' ✓'); } });
    if (!ok){ b.classList.add('wrong'); b.append(' ✗'); }
    $('[aria-live]', box).innerHTML = `<p class="why ${ok ? '' : 'no'}"><b>${ok ? 'Well done.' : 'Not quite.'}</b> ${esc(why)}</p>`;
    done?.(ok);
  });
}

/* the lesson drawing, one step at a time */
const stepper = l => `<details class="walk"><summary>Step through the animation yourself</summary><div class="stage stepper"><svg viewBox="0 0 960 440" role="img" aria-label="Lesson drawing">${l.svg()}</svg><p aria-live="polite"></p></div><div class="row gap"><button type="button" class="alt" data-by="-1">Back</button><button type="button" data-by="1">Next</button><span class="small"></span></div></details>
  <details><summary>Read what is said</summary><ol>${l.say.map(s => `<li>${esc(s[0])}</li>`).join('')}</ol></details>`;
function walk(box, l){
  const root = $('.walk', box);
  let s = 0;
  const draw = () => {
    $$('[data-on]', root).forEach(g => g.style.display = s >= +g.dataset.on && s < (g.dataset.off === undefined ? 99 : +g.dataset.off) ? '' : 'none');
    $('p', root).textContent = l.say[s][0];
    $('.small', root).textContent = `${s + 1} of ${l.say.length}`;
    $$('[data-by]', root).forEach(b => b.disabled = s + +b.dataset.by < 0 || s + +b.dataset.by >= l.say.length);
  };
  $$('[data-by]', root).forEach(b => b.onclick = () => { s += +b.dataset.by; draw(); });
  draw();
}

/* ---------- pages ---------- */
let cleanup = [];
const pages = {
  home(el){
    const l = LESSONS[currentWeek()];
    el.innerHTML = band(`<div class="hero"><div><h1>Nothing on exam day will feel new</h1><p>A lesson every week with an animated video, self-marked practice, and a timed CBT mock with a clock, a question grid and four subjects in one sitting.</p><div class="row"><a class="btn" href="#week-${l.n}">${l.n ? 'This week’s lesson' : 'Start here'}</a><a class="btn alt" href="#cbt">Sit a timed CBT mock</a></div></div><div class="stage" id="campus"><span class="hint">Drag to turn. Tap a room to enter.</span></div></div>`, 'deep')
      + band(`<h2>What are you here to do?</h2><div class="grid">${[
        ['#weeks', 'Study', 'One hundred SS3 tasks over ten weekly lessons, each with an animated video.'],
        ['#clinic', 'Weekly live clinic', 'Saturdays at 4pm Nigeria time with Dr. John Aikeremiokha, from 9 January. Paid monthly.'],
        ['#cbt', 'Sit a CBT mock', 'Four subjects, 180 questions, two hours, one clock.'],
        ['#subjects', 'Topic notes and questions', 'Key points, flashcards and questions for every topic in eight subjects.'],
        ['#labs', 'Virtual practicals', 'Physics, Chemistry, Biology and Agric experiments you can run on your phone.'],
        ['#board', 'Weekly leaderboard', 'Earn a point for each question you get right. Keep your daily streak.'],
        ['#teach', 'For teachers', 'Run live lessons on the classroom TV and follow every student.'],
        ['#practise', 'Practise', 'Subject mocks for JAMB, WAEC, NECO, GCSE, A-Level, SAT, ACT, IELTS and job tests.'],
        ['/jamb-skills.html', 'Reasoning and life skills', 'Six areas JAMB is looking at, each with lessons, activities and practice.'],
        ['/ai-tutor.html', 'Ask the tutor', 'A tutor that asks questions to help you work it out.'],
        ['/scholarship-finder.html', 'Plan what comes next', 'Find the kinds of scholarships that fit you.']].map(x => tile(...x)).join('')}</div>`)
      + band(`<div class="two"><div><h2>${l.n ? 'This week' : 'Begin before Week 1'}</h2><p>${l.n ? 'Watch the video, work through the ten tasks, then sit a CBT mock at the weekend.' : 'Week 1 begins on Monday 4 January. Watch the opening lesson now.'} The ten weeks finish on 14 March.</p><a class="btn" href="#weeks">See all ten weeks</a></div><div>${weekTile(l)}</div></div>`, 'soft');
    const plan = document.createElement('section'); plan.className = 'band'; plan.innerHTML = '<div id="planbox"></div>'; el.append(plan);
    window.PlanCard($('#planbox', plan));
    let alive = true;
    import('./campus.js?v=1').then(m => { if (alive && $('#campus')) cleanup.push(m.mountCampus($('#campus'), href => href.startsWith('#') ? location.hash = href : location.assign(href))); })
      .catch(() => $('#campus .hint')?.remove());
    cleanup.push(() => alive = false);
  },
  weeks(el){
    const done = LESSONS.filter(l => finished(l.n)).length;
    el.innerHTML = band(head('Ten weeks, one hundred tasks', `Start with the opening lesson, then take one thinking skill a week with ten tasks. Weeks run from 4 January to 14 March. You have answered ${Object.keys(answers()).length} of 100 tasks and finished ${done} of ${LESSONS.length} lessons.`)
      + `<div class="grid">${LESSONS.map(weekTile).join('')}</div>`);
  },
  videos(el){
    el.innerHTML = band(head('Video lessons', 'Short animated lessons with narration and captions: one for each week, and one for each of the tasks. Open a lesson to play or download its video.')
      + `<div class="grid">${LESSONS.map(l => `<a class="tile" href="#week-${l.n}"><img src="videos/week-${l.n}.jpg" alt="" loading="lazy" width="1280" height="720"><h3>${esc(l.title)}</h3><p>${when(l)}</p></a>`).join('')}</div>`)
      + band('<h2>Task videos</h2><p>Try a task first, then watch how it is worked out.</p>' + LESSONS.slice(1).map(l => `<details><summary>Week ${l.n}: ${esc(l.tag)}</summary><ul>${weekTasks(l.n).map(x => `<li><a href="#task-${x.num}">Task ${x.k}: ${esc(x.title)}</a></li>`).join('')}</ul></details>`).join(''), 'soft');
  },
  async week(el, n, openAt){
    const l = LESSONS[n];
    if (!l) return pages.weeks(el);
    el.innerHTML = band(head(esc(l.title), 'Loading the lesson…'));
    let pass;
    try { pass = await loadWeek(n); } catch (e) { return lessonError(el, e, esc(l.title)); }
    const names = ['Try it', 'Watch', 'Your turn', ...(n ? ['Nine more tasks'] : []), 'Go further'];
    el.innerHTML = band(`<p><a href="#weeks">Ten weeks</a> · ${when(l)} · ${esc(l.tag)}</p><h1>${esc(l.title)}</h1><div class="steps" role="tablist">${names.map((t, i) => `<button type="button" role="tab" data-s="${i}">${i + 1}. ${t}</button>`).join('')}</div><div id="step"></div>`);
    const show = i => {
      $$('.steps button', el).forEach((b, k) => b.setAttribute('aria-selected', k === i));
      const box = $('#step', el), step = names[i];
      const onward = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'onward'; b.textContent = 'Next: ' + names[i + 1].toLowerCase(); b.onclick = () => show(i + 1); box.append(b); };
      if (step === 'Try it'){
        box.innerHTML = '<p>Have a go before you watch. A first attempt, right or wrong, helps the idea stick.</p><div></div>';
        question($('div', box), l.task, 0, ok => { note(n, {tried: true}); if (n) answer(leadNum(n), ok); });
        onward();
      } else if (step === 'Watch'){
        box.innerHTML = `<video controls preload="metadata" playsinline poster="videos/week-${n}.jpg" src="${API.media(`week-${n}.mp4`, pass)}"></video>
          <p class="gap"><a href="${API.media(`week-${n}.mp4`, pass, true)}">Download this video</a></p>${stepper(l)}<div class="gap"></div>`;
        walk(box, l);
        onward();
      } else if (step === 'Your turn'){
        box.innerHTML = '<p>Three new questions that use the same move in a different setting.</p>' + l.more.map((_, k) => `<div id="more${k}"></div>`).join('') + '<p class="why" id="score" hidden aria-live="polite"></p>';
        let answered = 0, right = 0;
        l.more.forEach((m, k) => question($('#more' + k, box), m, k + 1, ok => {
          answered++; right += ok;
          if (answered === l.more.length){
            note(n, {turn: right});
            const line = $('#score', box); line.hidden = false;
            line.textContent = `You scored ${right} of ${l.more.length}. ` + (right === l.more.length ? 'You have this move.' : 'Watch the video again, then come back and retry.');
          }
        }));
        onward();
      } else if (step === 'Nine more tasks'){
        const a = answers(), list = weekTasks(n), todo = list.find(x => !(x.num in a)), right = [leadNum(n), ...list.map(x => x.num)].filter(k => a[k]).length;
        box.innerHTML = `<p>The same skill in nine more settings. Each has its own animated video. This week so far: ${answeredIn(n).length} of 10 tasks answered, ${right} right.</p>
          <div class="grid">${list.map(x => tile('#task-' + x.num, esc(x.title), `Task ${x.k} of 10 ${x.num in a ? (a[x.num] ? '<span class="tag ok">Right ✓</span>' : '<span class="tag">Try again</span>') : ''}`)).join('')}</div>
          <div class="row gap">${todo ? `<a class="btn" href="#task-${todo.num}">${todo.k === 2 ? 'Start the tasks' : 'Carry on'}</a>` : ''}</div>`;
        onward();
      } else {
        box.innerHTML = `<div class="grid">${tile('/jamb-skills.html#' + l.skill, 'Practise the skill', 'Lesson, activities, exercises and a practice test for the skill behind this task.')}${tile('#cbt', 'Sit a CBT mock', 'End the week under the clock with four subjects.')}${n < 10 ? tile('#week-' + (n + 1), 'Next lesson', esc(LESSONS[n + 1].title)) : tile('#results', 'See how far you have come', 'Your lessons and mock scores.')}</div>`;
      }
    };
    $$('.steps button', el).forEach(b => b.onclick = () => show(+b.dataset.s));
    show(openAt && n ? names.indexOf('Nine more tasks') : 0);
  },
  async task(el, num){
    const x = TASKS.find(t => t.num === num);
    if (!x) return location.replace(num % 10 === 1 && LESSONS[(num + 9) / 10] ? '#week-' + (num + 9) / 10 : '#weeks');
    el.innerHTML = band(head(esc(x.title), 'Loading the task…'));
    let pass;
    try { pass = await loadWeek(x.n); } catch (e) { return lessonError(el, e, esc(x.title)); }
    const l = LESSONS[x.n], list = weekTasks(x.n), at = list.indexOf(x);
    el.innerHTML = band(`<p><a href="#week-${x.n}-tasks">Week ${x.n}: ${esc(l.tag)}</a> · Task ${x.k} of 10</p><h1>${esc(x.title)}</h1><div id="ask"></div>
      <p id="peek"><button type="button" class="alt">Show me how without answering</button></p>
      <div id="how" hidden><h2>How to work it out</h2><video controls preload="none" playsinline></video><p class="gap"><a href="${API.media(`task-${num}.mp4`, pass, true)}">Download this video</a></p>${stepper(x)}</div>
      <div class="row gap">${at ? `<a class="btn alt" href="#task-${list[at - 1].num}">Previous task</a>` : `<a class="btn alt" href="#week-${x.n}">Back to the lesson</a>`}${at < list.length - 1 ? `<a class="btn" href="#task-${list[at + 1].num}">Next task</a>` : `<a class="btn" href="#week-${x.n}-tasks">Finish the week</a>`}</div>`);
    const reveal = () => {
      $('#peek', el).hidden = true;
      const how = $('#how', el);
      if (!how.hidden) return;
      how.hidden = false;
      const video = $('video', how);
      video.preload = 'metadata'; video.src = API.media(`task-${num}.mp4`, pass) + '#t=0.1';
      walk(how, x);
    };
    question($('#ask', el), x.task, 0, ok => { answer(num, ok); reveal(); });
    $('#peek button', el).onclick = reveal;
    if (num in answers()) reveal();
  },
  practise(el){
    el.innerHTML = band(head('Practice hall', 'Timed or untimed tests with your score by topic and every missed answer explained.')
      + `<div class="grid">${[
        ['/mock-exams.html?country=ng', 'Nigerian exams', 'JAMB, WAEC and NECO, including full-length papers.'],
        ['/mock-exams.html?country=uk', 'British exams', 'GCSE and A-Level.'],
        ['/mock-exams.html?country=us', 'American exams', 'SAT and ACT.'],
        ['/mock-exams.html?country=job', 'Work and study abroad', 'IELTS, graduate, bank and oil and gas aptitude tests.'],
        ['/jamb-skills.html', 'Reasoning and life skills', 'Six areas with lessons, activities and a 60-question paper.'],
        ['/exam-prep.html', 'Exam coach', 'One question at a time, marked against a mark scheme.'],
        ['/mock-exams.html#daily', 'Daily challenge', 'One puzzle a day. Keep your streak.']].map(x => tile(...x)).join('')}</div>`);
  },
  tutor(el){
    el.innerHTML = band(head('Get help', 'Stuck on a topic, or planning what comes after the exam?')
      + `<div class="grid">${[
        ['/ai-tutor.html', 'AI Tutor', 'Set your curriculum and work through a topic, question by question.'],
        ['/exam-prep.html', 'Exam coach', 'Paste a question or ask for one, and get it marked.'],
        ['/scholarship-finder.html', 'Scholarship Finder', 'Funding for study in Nigeria or abroad.'],
        ['/academy.html', 'AI skills', 'The AI Tutor Academy for teens.']].map(x => tile(...x)).join('')}</div>`);
  },
  results(el){
    const cbt = store.get('xa.history', []), other = store.get('mock.history', []).filter(r => r.exam !== 'Exam Academy CBT'), done = progress();
    const table = (heads, rows, empty) => rows.length ? `<div class="scroll"><table><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p>${empty}</p>`;
    el.innerHTML = band(head('My results', 'Saved in this browser on this device.') + '<h2>CBT mocks</h2>'
        + table(['Date', 'Sitting', 'Score', 'Subjects'], cbt.map(r => [new Date(r.when).toLocaleDateString('en-GB'), r.custom ? 'Custom mock' : r.half ? 'Half mock' : 'Full mock', r.score, r.detail]), 'No CBT mock yet. <a href="#cbt">Sit your first one</a>.'))
      + band('<h2>Weekly lessons and tasks</h2>' + table(['Lesson', 'Tasks answered', 'Tasks right', 'New questions'], LESSONS.filter(l => done[l.n] || (l.n && answeredIn(l.n).length)).map(l => [(l.n ? `Week ${l.n}: ` : '') + l.title, l.n ? `${answeredIn(l.n).length} of 10` : done[l.n]?.tried ? 'Opening task tried' : 'Not yet', l.n ? answeredIn(l.n).filter(k => answers()[k]).length : '–', done[l.n]?.turn != null ? `${done[l.n].turn} of 3` : 'Not yet']), 'Nothing yet. <a href="#weeks">Open a lesson</a>.'), 'soft')
      + band('<h2>Subject mocks</h2>' + table(['Date', 'Test', 'Score', 'Correct'], other.slice(0, 20).map(r => [new Date(r.when).toLocaleDateString('en-GB'), `${r.exam} · ${r.subject}`, r.score, r.right]), 'No subject mocks yet. <a href="/mock-exams.html">Take one</a>.'));
  },
  async cbt(el){
    el.innerHTML = band(head('Sit a timed CBT mock', 'One moment…'));
    if (await API.open()) window.CBT.setup(el); else el.innerHTML = enrolFirst('Sit a timed CBT mock');
  },
  'cbt-sit'(el){ return window.CBT.sit(el); }
};
Object.assign(pages, window.XAPages);

/* ---------- router ---------- */
const AREA = {clinic:'learn', weeks:'learn', videos:'learn', week:'learn', task:'learn', subjects:'learn', topic:'learn', flashcards:'learn', practise:'practise', labs:'practise', lab:'practise', cbt:'cbt', 'cbt-sit':'cbt', results:'cbt', progress:'cbt', board:'cbt', tutor:'tutor', teach:'teach', class:'teach', live:'teach', join:'teach', account:'account', plan:'account', enrol:'account', privacy:'account', 'pay-return':'account'};
const WITH_ARGS = ['subjects', 'topic', 'flashcards', 'lab', 'class', 'live', 'join'];
let first = true, turn = 0;
function go(){
  let hash = location.hash.slice(1) || (new URLSearchParams(location.search).get('reference') ? 'pay-return' : 'home');
  if (hash === 'main-content') return;
  if (hash === 'this-week') return location.replace('#week-' + currentWeek());
  const m = hash.match(/^(week|task)-(\d+)(-tasks)?$/), [base, ...args] = hash.split('/');
  const name = m ? m[1] : Object.hasOwn(pages, base) && base !== 'week' && base !== 'task' && (!args.length || WITH_ARGS.includes(base)) ? base : 'home';
  cleanup.forEach(f => f?.()); cleanup = [];
  const mine = ++turn;
  document.body.classList.toggle('sitting', name === 'cbt-sit');
  const here = name === 'week' ? (+m[2] === currentWeek() ? '#this-week' : '#weeks') : name === 'task' ? '#weeks' : name === 'topic' ? '#subjects' : name === 'lab' ? '#labs' : name === 'class' || name === 'live' ? '#teach' : '#' + name;
  $('#xa-top').innerHTML = XA.header(AREA[name], '/exam-academy/' + here);
  const main = $('#main-content'), el = document.createElement('div');
  /* a fresh box for each page, so a slow page cannot write over the next one */
  main.replaceChildren(el);
  const made = m ? pages[name](el, +m[2], !!m[3]) : pages[name](el, ...args);
  const title = () => { const h = $('h1', el)?.textContent || (name === 'cbt-sit' ? 'CBT mock' : ''); if (mine === turn) document.title = name === 'home' || !h ? 'Exam Academy' : `${h} · Exam Academy`; };
  Promise.resolve(made).then(stop => { title(); if (typeof stop === 'function') mine === turn ? cleanup.push(stop) : stop(); });
  title();
  if (!first){ scrollTo(0, 0); main.focus({preventScroll: true}); }
  first = false;
}
window.XARefresh = go;
XA.wire($('#xa-top'));
addEventListener('hashchange', go);
go();

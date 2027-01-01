/* What's included, the account, and what is stored about a student. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const date = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});

/* what a student gets, grouped by how it is used: learn, practise, track */
function offer(c){
  const count = c ? (Math.floor(c.counts.questions / 100) * 100).toLocaleString('en-GB') + '+ ' : '';
  const groups = [
    ['Learn', [['Weekly lessons: video and ten tasks', 'Ten weeks', '#weeks'], ['Topic notes', 'Every topic', '#subjects'], ['Flashcard decks', 'Every deck', '#flashcards'], ['Virtual practicals: Physics, Chemistry, Biology, Agric', '', '#labs']]],
    ['Practise', [['Exam-style questions, every answer explained', 'Unlimited', '#subjects'], [`${count}Exam Academy questions, with diagrams`, '', '#subjects'], ['Timed CBT mocks (full and custom)', 'Unlimited', '#cbt']]],
    ['Track', [['Weak topics after each mock', '', '#progress'], ['Mock history and score trend', '', '#progress'], ['Weekly leaderboard', 'Ranked', '#board'], ['Daily streak', '', '#progress']]]];
  return `<div class="offer-head"><h2>Exam Yearly</h2><span class="pill">365 days</span></div>
    <div class="offer-cols">${groups.map(([name, items]) => `<div class="offer-col"><h3>${name}</h3>${items.map(([t, v, h]) => `<a href="${h}">${t}${v ? `<small>${v}</small>` : ''}</a>`).join('')}</div>`).join('')}</div>
    <div class="offer-head gap"><h2>Live lessons with Dr. John</h2><span class="pill">Monthly</span></div>
    <p>The Saturday live class, private questions, replays, and the chance to speak with a parent’s permission. For academy students, paid a month at a time on top of the yearly fee, or renewed automatically by card if you choose.</p>
    ${c?.paywall ? '<p class="gap"><a class="btn" href="#enrol">Enrol</a></p>' : ''}`;
}
window.PlanCard = async box => {
  let c = null;
  try { c = await API.catalog(); } catch {}
  box.innerHTML = offer(c);
};

/* enrolment: three plain steps. The price is shown here, where someone pays. */
pages.enrol = async el => {
  el.innerHTML = band(head('Enrol', 'One moment…'));
  let c;
  try { c = await API.catalog(); } catch (e) { el.innerHTML = band(head('Enrol', esc(e.message))); return; }
  const me = await API.refresh(), naira = n => '₦' + n.toLocaleString('en-GB');
  if (!c.paywall){ el.innerHTML = band(head('Enrol', 'Enrolment is not open yet. Everything in the academy is free for now.') + `<a class="btn" href="${me ? '#weeks' : '#account'}">${me ? 'Go to the weekly lessons' : 'Create your account'}</a>`); return; }
  /* first a year as an academy student; live lessons are added to it a month at a time, renewing by card only if the payer chooses */
  const student = !!me?.full;
  const plans = {
    year: {id: 'year', price: naira(c.price), until: me?.paidUntil, open: student, again: false, what: `a year as an academy student, ${naira(c.price)}`},
    month: {id: 'month', price: naira(c.livePrice), until: me?.liveUntil, open: me?.live, again: true, what: `one month of live lessons, ${naira(c.livePrice)}`}};
  const buy = (p, waiting) => {
    const paid = p.until > Date.now(), auto = p.id === 'month' && c.autoRenew;
    if (auto && me?.renews) return `<p class="why">Renews automatically. You can stop it on <a href="#account">your account page</a>.</p>`;
    const button = (label, alt, more = '') => `<button type="button" data-plan="${p.id}"${more}${alt ? ' class="alt"' : ''}>${label}</button>`;
    const pay = `<div class="pay"><div class="row gap">${auto ? button('Renew automatically by card', false, ' data-auto="1"') + button(paid ? 'Pay one more month' : 'Pay this month only', true) : button(paid ? 'Pay for another month' : `Pay ${p.price}`, paid)}</div>${auto ? `<p class="small">Renewing charges your card ${p.price} today and then each month until you stop it, up to the end of your student year. Paying one month can also be done by bank transfer or USSD.</p>` : ''}<div aria-live="polite"></div></div>`;
    return waiting ? `<p>${waiting}</p>` : paid ? `<p class="why">Paid until ${date(p.until)}.</p>${p.again && student ? pay : ''}` : p.open ? '<p class="why">Already open on your account.</p>' : pay;
  };
  el.innerHTML = band(head('Enrol', `Becoming an academy student costs ${naira(c.price)} a year. Live lessons with Dr. John are ${naira(c.livePrice)} a month for students who want them. Nothing renews unless you choose it.`)
    + `<ol class="enrol"><li><h2>Create the student’s account</h2>${me ? `<p>Done. Signed in as ${esc(me.name)}.</p>` : '<button type="button" id="make">Create account or sign in</button>'}</li>
      <li><h2>Become an academy student: ${plans.year.price} a year</h2><p>All ten weekly lessons with their videos and tasks, every topic, timed CBT mocks and practicals.</p>${buy(plans.year, me ? '' : 'After step 1.')}</li>
      <li><h2>Add live lessons: ${plans.month.price} a month</h2><p>The Saturday live class, private questions, replays, and the chance to speak with a parent’s permission. Optional.</p>${buy(plans.month, student || me?.live ? '' : 'After step 2.')}</li>
      <li><h2>Start learning</h2><p><a href="#week-0">Opening lesson (free)</a> · <a href="#weeks">Weekly lessons</a> · <a href="#clinic">Live lesson</a></p></li></ol>`);
  if ($('#make', el)) $('#make', el).onclick = () => { sessionStorage.setItem('xa.next', 'enrol'); location.hash = 'account'; };
  el.querySelectorAll('[data-plan]').forEach(button => button.onclick = async () => {
    const p = plans[button.dataset.plan], box = button.closest('.pay'), out = box.lastElementChild, buttons = box.querySelectorAll('[data-plan]'), auto = !!button.dataset.auto;
    buttons.forEach(b => b.disabled = true);
    try {
      const pay = await API.call('payStart', {plan: p.id, auto});
      localStorage.setItem('xa.ref', pay.reference);
      const message = `Please help me pay for Exam Academy: ${auto ? `live lessons, ${p.price} a month, renewing by card until you ask me to stop it` : p.what}. It is for my account, ${me.name}. Pay here: ${pay.url}`;
      out.innerHTML = `<div class="row gap"><a class="btn" href="${esc(pay.url)}">Pay now</a><a class="btn alt" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener">Ask a parent to pay</a></div>`;
      box.firstElementChild.hidden = true;
    } catch (e) { out.innerHTML = `<p class="why no">${esc(e.message)}</p>`; buttons.forEach(b => b.disabled = false); }
  });
};
pages['pay-return'] = async el => {
  el.innerHTML = band(head('Checking your payment', 'One moment.') + '<div id="out" aria-live="polite"></div>');
  const ref = new URLSearchParams(location.search).get('reference') || localStorage.getItem('xa.ref');
  const out = $('#out', el);
  if (!ref || !API.token){ out.innerHTML = '<p class="why">Paid for your child? Ask them to open Exam Academy and sign in, and their access appears. Students can check their <a href="#account">account</a>.</p>'; return; }
  try {
    const r = await API.call('payCheck', {reference: ref});
    const done = r.plan === 'month' ? `Paid. Your live lessons run until ${date(r.me.liveUntil)}.${r.auto ? ' They renew each month; you can stop that on your account page.' : ''}</b> <a href="#clinic">Go to the live lesson</a>` : `Paid. You are an academy student until ${date(r.me.paidUntil)}.</b> <a href="#weeks">Go to the weekly lessons</a>`;
    out.innerHTML = r.paid ? `<p class="why"><b>${done}</p>` : '<p class="why no">The payment has not come through yet. If you paid by bank transfer, give it a few minutes and reload this page.</p>';
    if (r.paid) localStorage.removeItem('xa.ref');
  } catch (e) { out.innerHTML = `<p class="why no">${esc(e.message)}</p>`; }
};

pages.plan = el => {
  el.innerHTML = band(head('What’s included', 'Everything in the academy, in one place.') + '<div id="planbox">Loading…</div>');
  window.PlanCard($('#planbox', el));
};

/* ---------- account ---------- */
const field = (label, name, type = 'text', extra = '') => `<label>${label}<input type="${type}" name="${name}" ${extra}></label>`;
function signedOut(el, role){
  el.innerHTML = band(head(role === 'teacher' ? 'Teachers' : 'Your account', role === 'teacher' ? 'Sign in to run lessons and follow your classes. New teachers are approved by the academy before their first class.' : 'Sign in to keep your scores, your streak and your place on the leaderboard.')
    + `<div class="two-eq"><form id="in"><h2>Sign in</h2>${field('Email', 'email', 'email', 'required autocomplete="email"')}${field('Password', 'password', 'password', 'required autocomplete="current-password"')}<button type="submit">Sign in</button><p class="why no" hidden aria-live="polite"></p></form>
    <form id="up"><h2>${role === 'teacher' ? 'Register as a teacher' : 'Create a student account'}</h2>${field('Your name', 'name', 'text', 'required maxlength="60" autocomplete="name"')}${role === 'teacher' ? field('School or centre', 'school', 'text', 'required maxlength="80"') : ''}${field(role === 'teacher' ? 'Email' : 'Email (yours or a parent’s)', 'email', 'email', 'required autocomplete="email"')}${field('Password (8 characters or more)', 'password', 'password', 'required minlength="8" autocomplete="new-password"')}
    ${role === 'teacher' ? '<details><summary>I am the academy owner</summary>' + field('Setup code', 'setup') + '</details>' : ''}<button type="submit">Create account</button><p class="why no" hidden aria-live="polite"></p></form></div>
    <p class="gap">${role === 'teacher' ? '<a href="#account">I am a student</a>' : '<a href="#teach">I am a teacher</a>'} · <a href="#privacy">What we keep about you</a></p>`);
  for (const [id, action] of [['in', 'login'], ['up', 'register']]){
    const form = $('#' + id, el);
    form.onsubmit = async ev => {
      ev.preventDefault();
      const err = $('.why', form), b = $('[type=submit]', form);
      err.hidden = true; b.disabled = true;
      try {
        await API.call(action, {...Object.fromEntries(new FormData(form)), role});
        const next = sessionStorage.getItem('xa.next'); sessionStorage.removeItem('xa.next');
        if (next) location.hash = next; else window.XARefresh();
      } catch (e) { err.textContent = e.message; err.hidden = false; b.disabled = false; }
    };
  }
}
window.SignIn = signedOut;

pages.account = async el => {
  if (!API.token) return signedOut(el, 'student');
  el.innerHTML = band(head('Your account', 'Loading…'));
  const me = await API.refresh();
  if (!me) return signedOut(el, 'student');
  const streak = Streak.now();
  el.innerHTML = band(head(`Hello, ${esc(me.name)}`, `${me.role === 'student' ? 'Student' : 'Teacher'} account · ${esc(me.email)}`)
    + `<div class="stats"><div><b>${streak.n}</b><span>day streak</span></div><div><b>${streak.best}</b><span>best streak</span></div><div><b>${me.paidUntil > Date.now() ? date(me.paidUntil) : me.full ? 'Open' : 'Free'}</b><span>${me.paidUntil > Date.now() ? 'student until' : 'materials'}</span></div><div><b>${me.liveUntil > Date.now() ? date(me.liveUntil) : me.live ? 'Open' : 'Not yet'}</b><span>${me.liveUntil > Date.now() ? 'live lessons until' : 'live lessons'}</span></div></div>
    <div class="row gap">${me.role !== 'student' ? '<a class="btn" href="#teach">Teacher dashboard</a>' : ''}<a class="btn alt" href="#progress">My progress</a><a class="btn alt" href="#board">Leaderboard</a>${me.full && me.live ? '' : '<a class="btn" href="#enrol">Pay or renew</a>'}<button type="button" class="alt" id="out">Sign out</button></div>`, 'deep')
    + (me.renews ? band('<h2>Automatic renewal</h2><div id="renew">Checking with Paystack…</div>') : '')
    + band(`<h2>My classes</h2><form id="join" class="row"><input type="text" name="code" placeholder="Class code from your teacher" maxlength="6" aria-label="Class code" style="max-width:260px"><button type="submit">Join class</button></form><p class="why no" id="jerr" hidden></p><div id="classes" class="gap">Loading…</div>`)
    + band('<h2>Change password</h2><form id="pw" style="max-width:420px">' + field('Old password', 'old', 'password', 'required') + field('New password', 'password', 'password', 'required minlength="8"') + '<button type="submit">Change password</button><p class="why" hidden></p></form>' + (me.role === 'admin' ? '' : '<details class="gap"><summary>Delete my account</summary><form id="del" style="max-width:420px"><p>This removes your account, results and classes for good.</p>' + field('Your password', 'password', 'password', 'required') + '<button type="submit">Delete my account</button><p class="why no" hidden></p></form></details>'), 'soft');
  if ($('#del', el)) $('#del', el).onsubmit = async ev => {
    ev.preventDefault();
    const note = $('#del .why', el);
    try { await API.call('deleteMe', Object.fromEntries(new FormData(ev.target))); API.signOut(); window.XARefresh(); } catch (e) { note.textContent = e.message; note.hidden = false; }
  };
  $('#out', el).onclick = () => { API.signOut(); window.XARefresh(); };
  if ($('#renew', el)) renewalBox($('#renew', el));
  $('#join', el).onsubmit = async ev => {
    ev.preventDefault();
    const err = $('#jerr', el); err.hidden = true;
    try { await API.call('classJoin', {code: ev.target.code.value}); window.XARefresh(); } catch (e) { err.textContent = e.message; err.hidden = false; }
  };
  $('#pw', el).onsubmit = async ev => {
    ev.preventDefault();
    const note = $('#pw .why', el);
    try { await API.call('password', Object.fromEntries(new FormData(ev.target))); note.className = 'why'; note.textContent = 'Password changed.'; ev.target.reset(); } catch (e) { note.className = 'why no'; note.textContent = e.message; }
    note.hidden = false;
  };
  try {
    const {classes} = await API.call('classList');
    const mine = classes.filter(c => !c.mine);
    $('#classes', el).innerHTML = mine.length ? `<div class="grid">${mine.map(c => `<div class="tile"><h3>${esc(c.name)}</h3>${c.live ? `<p><a class="btn" href="#join/${c.live}">Join the live lesson</a></p>` : ''}${c.homework.length ? '<p><b>Set by your teacher</b></p><ul>' + c.homework.map(h => `<li><a href="#topic/${h.subject}/${h.topic}">${esc(h.title)}</a>${h.note ? ` <span class="small">${esc(h.note)}</span>` : ''}</li>`).join('') + '</ul>' : '<p>Nothing set yet.</p>'}</div>`).join('')}</div>` : '<p>You have not joined a class yet.</p>';
  } catch (e) { $('#classes', el).textContent = e.message; }
};

async function renewalBox(box){
  try {
    const r = await API.call('renewal');
    if (!r.on){ box.innerHTML = '<p>Automatic renewal is off.</p>'; return; }
    box.innerHTML = `<p>Your live lessons renew by card each month.${r.next ? ` Next charge: ${date(Date.parse(r.next))}.` : ''}</p>${r.problem ? '<p class="why no">The last charge did not go through. Stop renewal and start it again with a working card.</p>' : ''}<button type="button" class="alt">Stop automatic renewal</button><p class="why no" hidden></p>`;
    const button = $('button', box), note = $('.why[hidden]', box);
    /* two taps, so one slip does not end the renewal */
    button.onclick = async () => {
      if (!button.dataset.sure){ button.dataset.sure = 1; button.textContent = 'Tap again to stop'; return; }
      button.disabled = true;
      try {
        const {me} = await API.call('renewalStop');
        box.innerHTML = `<p class="why">Automatic renewal is stopped.${me.liveUntil > Date.now() ? ` You keep the live lessons until ${date(me.liveUntil)}.` : ''}</p>`;
      } catch (e) { note.textContent = e.message; note.hidden = false; button.disabled = false; }
    };
  } catch (e) { box.textContent = e.message; }
}

pages.privacy = el => {
  el.innerHTML = band(head('What we keep about you', 'Exam Academy is run by B.S.O.E LTD.')
    + `<ul><li><b>Without an account:</b> your scores and streak stay in your own browser.</li>
      <li><b>With an account:</b> your name, email, a scrambled form of your password, your results, your streak, the classes you join, questions you send to the live clinic (deleted when that class ends), if you ask to speak in class your request (deleted when that class ends) and your parent’s name, WhatsApp number and permission (kept until you delete your account), and payment references. We never see your card or bank details; Paystack handles those. If you choose automatic renewal, Paystack keeps the card and charges it each month; we keep Paystack’s customer number so we can check those payments and stop them.</li>
      <li><b>Speaking in class:</b> only with a parent’s permission. A speaker’s voice (and picture, if the parent agrees) is part of the class recording, which the other live-lesson students can watch.</li>
      <li><b>Who sees it:</b> your class teacher sees your name and results. The leaderboard shows your first name and the first letter of your surname.</li>
      <li><b>Under 18:</b> ask a parent or guardian before you create an account.</li>
      <li><b>Deleting it:</b> use “Delete my account” on your account page. Your results, classes and leaderboard place are removed with it.</li></ul>`);
};
})();

/* What's included, the account, and what is stored about a student. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const date = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});

/* what a student gets, grouped by how it is used: learn, practise, track */
function offer(c){
  const count = c ? (Math.floor(c.counts.questions / 100) * 100).toLocaleString('en-GB') + '+ ' : '';
  const groups = [
    ['Learn', [['Weekly lessons: video, ten tasks and a live clinic', 'Ten weeks', '#weeks'], ['Topic notes', 'Every topic', '#subjects'], ['Flashcard decks', 'Every deck', '#flashcards'], ['Virtual practicals: Physics, Chemistry, Biology, Agric', '', '#labs']]],
    ['Practise', [['Exam-style questions, every answer explained', 'Unlimited', '#subjects'], [`${count}Exam Academy questions, with diagrams`, '', '#subjects'], ['Timed CBT mocks (full and custom)', 'Unlimited', '#cbt']]],
    ['Track', [['Weak topics after each mock', '', '#progress'], ['Mock history and score trend', '', '#progress'], ['Weekly leaderboard', 'Ranked', '#board'], ['Daily streak', '', '#progress']]]];
  return `<div class="offer-head"><h2>Exam Yearly</h2><span class="pill">365 days</span></div>
    <div class="offer-cols">${groups.map(([name, items]) => `<div class="offer-col"><h3>${name}</h3>${items.map(([t, v, h]) => `<a href="${h}">${t}${v ? `<small>${v}</small>` : ''}</a>`).join('')}</div>`).join('')}</div>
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
  const me = await API.refresh(), fee = '₦' + c.price.toLocaleString('en-GB'), paid = me?.paidUntil > Date.now();
  if (!c.paywall){ el.innerHTML = band(head('Enrol', 'Enrolment is not open yet. Everything in the academy is free for now.') + `<a class="btn" href="${me ? '#weeks' : '#account'}">${me ? 'Go to the weekly lessons' : 'Create your account'}</a>`); return; }
  el.innerHTML = band(head('Enrol', `${fee} covers one student for ${c.days} days: all ten weekly lessons with their videos, a weekly live clinic, every topic, mocks and practicals.`)
    + `<ol class="enrol"><li><h2>Create the student’s account</h2>${me ? `<p>Done. Signed in as ${esc(me.name)}.</p>` : '<button type="button" id="make">Create account or sign in</button>'}</li>
      <li><h2>Pay ${fee}</h2>${paid ? `<p>Done. Enrolled until ${date(me.paidUntil)}.</p>` : me?.full ? '<p>Your account already has free access.</p>' : me ? '<button type="button" id="pay">Continue to payment</button><div id="payout" aria-live="polite"></div>' : '<p>After step 1.</p>'}</li>
      <li><h2>Start learning</h2><p><a href="#week-0">Opening lesson (free)</a> · <a href="#weeks">Weekly lessons</a></p></li></ol>`);
  if ($('#make', el)) $('#make', el).onclick = () => { sessionStorage.setItem('xa.next', 'enrol'); location.hash = 'account'; };
  if ($('#pay', el)) $('#pay', el).onclick = async ev => {
    const button = ev.target, out = $('#payout', el);
    button.disabled = true;
    try {
      const p = await API.call('payStart');
      localStorage.setItem('xa.ref', p.reference);
      const message = `Please help me enrol in Exam Academy (${fee} for one year). It is for my account, ${me.name}. Pay here: ${p.url}`;
      out.innerHTML = `<div class="row gap"><a class="btn" href="${esc(p.url)}">Pay now</a><a class="btn alt" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener">Ask a parent to pay</a></div>`;
      button.hidden = true;
    } catch (e) { out.innerHTML = `<p class="why no">${esc(e.message)}</p>`; button.disabled = false; }
  };
};
pages['pay-return'] = async el => {
  el.innerHTML = band(head('Checking your payment', 'One moment.') + '<div id="out" aria-live="polite"></div>');
  const ref = new URLSearchParams(location.search).get('reference') || localStorage.getItem('xa.ref');
  const out = $('#out', el);
  if (!ref || !API.token){ out.innerHTML = '<p class="why">Paid for your child? Ask them to open Exam Academy and sign in, and their access appears. Students can check their <a href="#account">account</a>.</p>'; return; }
  try {
    const r = await API.call('payCheck', {reference: ref});
    out.innerHTML = r.paid ? `<p class="why"><b>Paid. You are enrolled until ${date(r.me.paidUntil)}.</b> <a href="#weeks">Go to the weekly lessons</a></p>` : '<p class="why no">The payment has not come through yet. If you paid by bank transfer, give it a few minutes and reload this page.</p>';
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
    + `<div class="stats"><div><b>${streak.n}</b><span>day streak</span></div><div><b>${streak.best}</b><span>best streak</span></div><div><b>${me.paidUntil > Date.now() ? date(me.paidUntil) : me.full ? 'Open' : 'Free'}</b><span>${me.paidUntil > Date.now() ? 'enrolled until' : 'access'}</span></div></div>
    <div class="row gap">${me.role !== 'student' ? '<a class="btn" href="#teach">Teacher dashboard</a>' : ''}<a class="btn alt" href="#progress">My progress</a><a class="btn alt" href="#board">Leaderboard</a>${me.full ? '' : '<a class="btn" href="#enrol">Enrol</a>'}<button type="button" class="alt" id="out">Sign out</button></div>`, 'deep')
    + band(`<h2>My classes</h2><form id="join" class="row"><input type="text" name="code" placeholder="Class code from your teacher" maxlength="6" aria-label="Class code" style="max-width:260px"><button type="submit">Join class</button></form><p class="why no" id="jerr" hidden></p><div id="classes" class="gap">Loading…</div>`)
    + band('<h2>Change password</h2><form id="pw" style="max-width:420px">' + field('Old password', 'old', 'password', 'required') + field('New password', 'password', 'password', 'required minlength="8"') + '<button type="submit">Change password</button><p class="why" hidden></p></form>' + (me.role === 'admin' ? '' : '<details class="gap"><summary>Delete my account</summary><form id="del" style="max-width:420px"><p>This removes your account, results and classes for good.</p>' + field('Your password', 'password', 'password', 'required') + '<button type="submit">Delete my account</button><p class="why no" hidden></p></form></details>'), 'soft');
  if ($('#del', el)) $('#del', el).onsubmit = async ev => {
    ev.preventDefault();
    const note = $('#del .why', el);
    try { await API.call('deleteMe', Object.fromEntries(new FormData(ev.target))); API.signOut(); window.XARefresh(); } catch (e) { note.textContent = e.message; note.hidden = false; }
  };
  $('#out', el).onclick = () => { API.signOut(); window.XARefresh(); };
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

pages.privacy = el => {
  el.innerHTML = band(head('What we keep about you', 'Exam Academy is run by B.S.O.E LTD.')
    + `<ul><li><b>Without an account:</b> your scores and streak stay in your own browser.</li>
      <li><b>With an account:</b> your name, email, a scrambled form of your password, your results, your streak, the classes you join, questions you send to the live clinic (deleted when that class ends), if you ask to speak in class your request (deleted when that class ends) and your parent’s name, WhatsApp number and permission (kept until you delete your account), and payment references. We never see your card or bank details; Paystack handles those.</li>
      <li><b>Speaking in class:</b> only with a parent’s permission. A speaker’s voice (and picture, if the parent agrees) is part of the class recording, which enrolled students can watch.</li>
      <li><b>Who sees it:</b> your class teacher sees your name and results. The leaderboard shows your first name and the first letter of your surname.</li>
      <li><b>Under 18:</b> ask a parent or guardian before you create an account.</li>
      <li><b>Deleting it:</b> use “Delete my account” on your account page. Your results, classes and leaderboard place are removed with it.</li></ul>`);
};
})();

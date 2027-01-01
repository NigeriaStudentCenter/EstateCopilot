/* The academy's header and menus, shared by the academy itself and the tool pages that wear its look. */
(() => {
const A = '/exam-academy/';
const AREAS = {
  learn: ['Learn', [[A + '#this-week', 'This week'], [A + '#clinic', 'Live clinic'], [A + '#weeks', 'Ten weeks'], [A + '#subjects', 'Topic notes'], [A + '#flashcards', 'Flashcards'], [A + '#videos', 'Video lessons'], ['/jamb-skills.html', 'Reasoning and life skills']]],
  practise: ['Practise', [[A + '#practise', 'Practice hall'], [A + '#labs', 'Virtual practicals'], ['/mock-exams.html', 'Subject mocks'], ['/exam-prep.html', 'Exam coach'], ['/mock-exams.html#daily', 'Daily challenge']]],
  cbt: ['CBT Mock', [[A + '#cbt', 'Sit a mock'], [A + '#progress', 'My progress'], [A + '#board', 'Leaderboard'], [A + '#results', 'Lesson results']]],
  tutor: ['Tutor', [[A + '#tutor', 'Get help'], ['/ai-tutor.html', 'AI Tutor'], ['/scholarship-finder.html', 'Scholarship Finder'], ['/academy.html', 'AI skills']]],
  teach: ['Teachers', [[A + '#teach', 'Dashboard'], [A + 'tv.html', 'Classroom TV'], [A + '#join', 'Join a lesson']]],
  account: ['Account', [[A + '#account', 'My account'], [A + '#enrol', 'Enrol'], [A + '#plan', 'What’s included']]]
};
const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#b794ff"/><circle cx="20" cy="20" r="11.5" fill="#ece2ff"/><circle cx="21" cy="21" r="5.5" fill="#240f52"/></svg>';
const link = (href, text, current) => `<a href="${href}"${current ? ' aria-current="page"' : ''}>${text}</a>`;
function header(area, here){
  return `<div class="xa-bar"><a class="xa-brand" href="${A}#home">${LOGO}<span>Exam Academy</span></a><button type="button" class="xa-menu" aria-expanded="false">Menu</button><div class="xa-nav" role="navigation" aria-label="Main">${
    Object.entries(AREAS).map(([k, [name, pages]]) => `<a href="${pages[0][0]}"${k === area ? ' aria-current="true"' : ''}>${name}</a>`).join('')}</div></div>${
    AREAS[area] ? `<div class="xa-sub" role="navigation" aria-label="Section">${AREAS[area][1].map(([h, t]) => link(h, t, h === here)).join('')}</div>` : ''}`;
}
function wire(root){
  root.addEventListener('click', e => {
    const b = e.target.closest('.xa-menu'), nav = root.querySelector('.xa-nav');
    if (b) b.setAttribute('aria-expanded', nav.classList.toggle('open'));
    else if (e.target.closest('a')) nav.classList.remove('open');
  });
}
window.XA = { header, wire, AREAS };
})();

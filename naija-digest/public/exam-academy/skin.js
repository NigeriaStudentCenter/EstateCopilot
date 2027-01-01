/* Puts the academy header on a tool page. The page says where it belongs: <script src="skin.js" data-area="practise"> */
(() => {
/* a page shown inside another page (the tutor on the Teens Academy page) keeps its own look */
if (window.top !== window.self) return;
document.documentElement.classList.add('xa-skin');
const script = document.currentScript, area = script.dataset.area;
const mount = () => {
  if (document.getElementById('xa-top')) return;
  const top = document.createElement('div');
  top.id = 'xa-top';
  const path = location.pathname + (location.hash === '#daily' ? '#daily' : '');
  top.innerHTML = window.XA.header(area, path);
  document.body.prepend(top);
  window.XA.wire(top);
};
const start = () => {
  if (window.XA) return mount();
  const nav = document.createElement('script');
  nav.src = new URL('nav.js', script.src).href;
  nav.onload = mount;
  document.head.append(nav);
};
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

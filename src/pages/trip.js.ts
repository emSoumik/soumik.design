// /trip.js: the carry transition for the one project page astro doesn't build (public/projects/reader), so its film's phone
// becomes the page's phone and back. the same engine as every other page (components/transitions/carry.js)
import engine from '../components/transitions/carry.js?raw';
import css from '../components/transitions/carry.css?raw';
import { minCss, minJs } from '../lib/minify';

const js = `(function () {
  ${engine}
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement, KEY = 'pt.trip', named = [], slug = location.pathname.split('/').filter(Boolean).pop();
  var css = document.createElement('style');
  css.textContent = ${JSON.stringify(minCss(css + `
@view-transition { navigation: auto; }
::view-transition { pointer-events: none; }
@keyframes pt-rise { from { opacity: 0; transform: translateY(8px); } }
@media (prefers-reduced-motion: no-preference) {
  html[data-pt="quiet"]::view-transition-old(root) { animation: 140ms linear both pt-gone; }
  html[data-pt="quiet"]::view-transition-new(root) { animation: 280ms cubic-bezier(.23, 1, .32, 1) 60ms both pt-rise; }
  html[data-pt]::view-transition-old(*.pt-ph), html[data-pt]::view-transition-old(*.pt-nm), html[data-pt]::view-transition-old(pt-mast), html[data-pt]::view-transition-old(pt-dot) { animation: 110ms linear both pt-gone; }
}`))};
  document.head.appendChild(css);
  function name(el, n, c) { el.style.viewTransitionName = n; if (c) el.style.viewTransitionClass = c; named.push(el); }
  function path(u) { var p = new URL(u, location.href).pathname.replace(/^\\/jp(?=\\/|$)/, ''); return p.slice(-1) === '/' ? p : p + '/'; }
  function clean() { named.forEach(function (el) { el.style.viewTransitionName = el.style.viewTransitionClass = ''; }); named = []; root.classList.remove('pt-leaving'); delete root.dataset.pt; }
  addEventListener('pageswap', function (e) {
    var to = e.viewTransition && e.activation && e.activation.entry && path(e.activation.entry.url);
    if (!to) return;
    var note = { from: path(location.href), to: to, t: Date.now() };
    root.classList.add('pt-leaving');
    if (to === '/' || to === '/projects/') note.pic = carry.leave(slug, 'close', name);
    try { sessionStorage.setItem(KEY, JSON.stringify(note)); } catch (err) {}
    e.viewTransition.finished.then(clean, clean);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) clean(); });
  addEventListener('pagereveal', function (e) {
    clean();
    var vt = e.viewTransition, note = null;
    try { note = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (err) {}
    if (note && (note.to !== path(location.href) || Date.now() - note.t > 20000)) note = null;
    var pic = note && !e.persisted && note.pic;
    if (!vt) { if (pic) carry.solo(slug, pic); return; }
    var on = pic && carry.land(vt, slug, 'open', pic, name);
    root.dataset.pt = on ? 'carry' : 'quiet';
    if (pic && !on) carry.solo(slug, pic);
    vt.ready.catch(function () {}); vt.finished.then(clean, clean);
  });
})();`;
export const GET = () => new Response(minJs(js), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });

// the loader's one line of words. inlined after core, before orbit
(() => {
const B = window.__boot, D = window.__bootData, clamp = B.clamp;
const coarse = matchMedia('(pointer: coarse)').matches;
const style = document.createElement('style');
style.textContent = `${D.font ? `@font-face{font-family:b-allo;src:url(${D.font}) format("woff2");font-display:block}` : ''}
#boot .b-say{position:absolute;left:0;right:0;bottom:max(9svh,44px);margin:0;text-align:center;font:500 15px/1.3 b-allo,system-ui,sans-serif;color:#6b6763}`;
document.head.appendChild(style);

B.kit = {
  // the only words a loader says, and only when it's really stuck
  whisper(root) {
    const e = document.createElement('p'); e.className = 'b-say'; e.textContent = `Slow connection. ${coarse ? 'Tap' : 'Click'} to skip.`; e.style.opacity = 0; e.setAttribute('aria-hidden', 'true'); root.appendChild(e);
    let o = 0, prev = 0;
    return s => { const dt = s.t - prev, to = !s.done && s.t > 4000 && s.stalled > 2500 ? 1 : 0; prev = s.t; o = clamp(o + Math.sign(to - o) * dt / 300); e.style.opacity = o; };
  },
};
})();

// PROTOTYPE (about lab): the live photo. a <video> over its own first frame (ME.live.poster) that plays once on hover
// (fine pointers) or on press (touch), forward then back, and settles on the frame it started from, the way a live
// photo does. it never loops on its own, loads nothing until first wanted, and does nothing under reduced motion.
// markup: <div data-live><picture>…live-poster…</picture><video muted playsinline preload="none">…</video></div>
const still = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');

export function mountLive(root: ParentNode = document) {
  for (const box of root.querySelectorAll<HTMLElement>('[data-live]')) {
    const v = box.querySelector('video');
    if (!v) continue;
    let busy = false;
    const play = () => {
      if (still.matches || busy) return;
      busy = true;
      v.currentTime = 0;
      v.play().catch(() => { busy = false; delete box.dataset.playing; });
    };
    // the video only shows once frames are really moving, so a stalled load never covers the still
    v.addEventListener('playing', () => { box.dataset.playing = ''; });
    const rest = () => { busy = false; delete box.dataset.playing; };
    v.addEventListener('ended', rest);
    v.addEventListener('pause', rest);
    v.addEventListener('error', rest);
    // warm it a little before the first hover can land
    const warm = () => { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } };
    box.addEventListener('pointerenter', (e) => { warm(); if (fine.matches && e.pointerType === 'mouse') play(); });
    box.addEventListener('pointerdown', (e) => { warm(); if (e.pointerType !== 'mouse') play(); });
    box.addEventListener('focus', () => { warm(); play(); });
    // once on arrival, after the page has settled, so a phone sees it move without being asked
    if (!still.matches) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setTimeout(() => { warm(); v.addEventListener('canplaythrough', play, { once: true }); }, 900);
      }, { threshold: .6 });
      io.observe(box);
    }
  }
}

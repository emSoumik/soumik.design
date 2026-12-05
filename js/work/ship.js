// the opener's second clause: "then built." turns to "then shipped." once the heading has landed. the tide says when
// (tide:landed / tide:left on #projects, and tide:rest before it measures); with no tide running (reduced motion, no
// scroll-driven css) it plays once the heading is well in view. torph morphs it: "then" stays, "built." drops out of its
// line and "shipped." rises into it letter by letter, the way the section's rows rise out of their masks.
// ship(section, h2) -> destroy()
const BUILT = 'then built.', SHIPPED = 'then shipped.';
const load = () => Promise.all([import('torph'), import('torph/plugins/mask')]);

export function ship(section, h2) {
  const em = h2.querySelector('em');
  if (!em) return () => {};
  // the tide measures and clones the copy it lands on; this keeps its rebuild check off the morph's own changes
  h2.dataset.text = h2.textContent;
  let tm = null, timer = 0, dead = false, gen = 0;

  // a second line would push everything under the heading down: then it stays "built"
  const fits = () => {
    const c = h2.cloneNode(true);
    c.removeAttribute('style');
    c.style.cssText = `position:absolute;left:0;top:0;width:${h2.offsetWidth}px;visibility:hidden;pointer-events:none;opacity:0;animation:none`;
    c.querySelector('em').textContent = SHIPPED;
    h2.parentElement.append(c);
    const ok = c.offsetHeight <= h2.offsetHeight + 1;
    c.remove();
    return ok;
  };
  const go = async (to) => {
    const g = ++gen;
    const [{ TextMorph }, { mask }] = await load();
    if (dead || g !== gen) return;
    if (!tm) {
      tm = new TextMorph({ element: em, duration: 760, ease: 'cubic-bezier(.22, 1, .36, 1)',
        plugins: [mask({ letters: true, stagger: .035, from: 'below', clear: .3, tilt: 0 })] });
      tm.update(em.textContent);
    }
    tm.update(to);
  };

  const landed = () => { clearTimeout(timer); timer = setTimeout(() => { if (!dead && fits()) go(SHIPPED); }, 240); };
  // the real heading is hidden again (the poster has it), so it goes back at once, unseen; and before the tide measures
  // (a fresh morph each landing: torph takes the update after an instant swap as a first render, and wouldn't move)
  const rest = () => { clearTimeout(timer); gen++; tm?.destroy(); tm = null; em.textContent = BUILT; };
  const left = rest;
  section.addEventListener('tide:landed', landed);
  section.addEventListener('tide:left', left);
  section.addEventListener('tide:rest', rest);

  // no tide: once, when the heading is well up the screen
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(es => {
      if (document.documentElement.classList.contains('tide-own') || !es[es.length - 1].isIntersecting) return;
      io.disconnect(); landed();
    }, { threshold: 1, rootMargin: '0px 0px -35% 0px' });
    io.observe(h2);
  }
  return () => {
    dead = true; clearTimeout(timer); io?.disconnect(); tm?.destroy();
    section.removeEventListener('tide:landed', landed); section.removeEventListener('tide:left', left); section.removeEventListener('tide:rest', rest);
  };
}

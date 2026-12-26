// PROTOTYPE · last train: the bridge, in the cars' pixel language (train-cars.js: AP css px to an art pixel, every
// sprite painted once and moved only by transform). the night's own bridge (world-art.js bridge(): layout L0/L1, the
// same unit B) drawn as ink on the page: a rail on a slim slab with a handrail line behind it, each arch a ribbed band
// with its struts up to the deck, slim piers flaring to a tuft of grass at a line of water (a hatch of strokes under
// it, a few glints of warm light on it), and the line's overhead wire at the pantograph's height on a mast at the
// middle of each span (as the night's), with a lamp post each side of the train whose lamps light as it comes in. its
// ends fade out under a static mask. it is put up on its own before the train comes, span by span, right to left, the
// spans a short stagger apart so they overlap: a span's piers rise out of the water, its arch springs from both and
// meets at the crown, the deck is laid over it, then its mast and wire, every reveal a clip sliding over a sprite
// (never a stretch: the pixels stay whole). the leftmost, past the signal, is done a beat before TB, when the signal
// rises and the train enters, so the bridge stands whole, wire and lamps up, before anything runs on it. bridge(par, o)
// builds it into par (behind the train) and returns { close(dep, D), hush(delay, dur) }: when a night is ready before
// TB, close puts up whatever has not started yet behind the train rolling through, dep(x) being the ms until its
// front passes x, and fades the overhead line, lamps and glints (the wire stands at the pantograph's height, not the
// night's: the night draws its own) once the train is through; hush just fades them
import { mk, deckTop, play, rnd } from './kit.js';
import { AP, sprite } from './train-cars.js';

// the take's ink (#1f1d1b) at light strengths, so the structure stays a warm grey behind the train. a cooler dusk slate
// ('49,62,84') reads more polished against the warm page: this is the one line to flip
const INK = '31,29,27', ink = a => `rgba(${INK},${a})`;
const tx = n => `translateX(${n}px)`, ty = n => `translateY(${n}px)`;

// o: W, H, B, mob, reduced; sh how far a short screen brought the line down; lineY the rail's top (a whole art pixel); wire
// how high the contact wire runs over the rail; skip an x a mast would crowd (the signal's post); keep the x range the
// train stands in (lamps stand clear of it); TB when the bridge must stand whole (ms from the press: the train comes
// in then and the lamps light); sync the list of the run's animations (every build animation joins it)
export function bridge(par, { W, H, B, mob, reduced, sh, lineY, wire, skip, keep, TB, sync }) {
  const R = Math.round, Y = v => R(v / AP), rr = Y(lineY);
  const yD = deckTop(mob) * H + sh, yW = (mob ? .556 : .652) * H + sh;
  const PS = (mob ? .33 : .2) * W, PO = (mob ? -.03 : 0) * W;
  const a0 = yW - .2 * B, a1 = yD + .55 * B, ay = u => a0 - (a0 - a1) * Math.pow(Math.max(1 - (2 * u - 1) ** 2, 0), .55);
  const wr = Y(yW + .3 * B), wRow = Y(lineY - wire);
  // a static fade over the outer eighth each side, so the bridge never clips hard at the viewport edge
  const FADE = 'linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)';
  const br = par.insertBefore(mk('div', 'nw-br', `left:0;top:0;width:${W}px;height:${H}px;-webkit-mask-image:${FADE};mask-image:${FADE}`), par.firstChild);
  const parts = [];
  const part = (kind, x, els, dur, ease) => { const p = { kind, x, els, dur, ease, a: [] }; els.forEach(e => { e.el.style.transform = reduced ? e.to : e.from; }); parts.push(p); return p; };
  const begin = (p, delay, k = 1) => { p.a = p.els.map(e => play(e.el, [{ transform: e.from }, { transform: e.to }], { duration: p.dur * k, delay: Math.max(0, delay), easing: p.ease, fill: 'both' })); sync.push(...p.a); };
  const RISE = 'cubic-bezier(.2,.7,.2,1)', SPRING = 'cubic-bezier(.45,.05,.25,1)', LAY = 'cubic-bezier(.3,.6,.3,1)';
  // a node shown through a clip that slides: 'l' sweeps leftwards from the right edge, 'u' upwards from the foot, 'r' / 'd'
  // the other ways. the clip moves one way and the node the other, so the picture stays put while its window opens
  const shown = (host, node, x, y, w, h, dir, ox = 0) => {
    const o = host.appendChild(mk('div', 'wp', `left:${x}px;top:${y}px;width:${w}px;height:${h}px`));
    node.style.left = ox + 'px'; node.style.top = '0px'; o.append(node);
    const f = { l: [tx(w), tx(-w)], r: [tx(-w), tx(w)], u: [ty(h), ty(-h)], d: [ty(-h), ty(h)] }[dir];
    return [{ el: o, from: f[0], to: dir === 'l' || dir === 'r' ? tx(0) : ty(0) }, { el: node, from: f[1], to: dir === 'l' || dir === 'r' ? tx(0) : ty(0) }];
  };
  const copy = s => { const c = document.createElement('canvas'); c.width = s.c.width; c.height = s.c.height; c.style.width = s.c.style.width; c.style.height = s.c.style.height; c.getContext('2d').drawImage(s.c, 0, 0); return c; };

  // the water first: its line, drawn in from the right, and a few short strokes under it thinning out as they go down (the
  // line the piers stand on, and a hatch to say it is water)
  const nw = Y(W) + 1, WT = sprite(nw, 9);
  WT.r(0, 0, nw, 1, ink(.3));
  for (const [r, a, g0, g1, ln] of [[2, .13, 8, 34, 12], [4, .1, 10, 44, 10], [6, .07, 14, 60, 8], [8, .04, 20, 80, 6]]) {
    for (let c = R(rnd(0, 12)); c < nw; c += R(rnd(g0, g1))) { const l = 2 + R(rnd(0, ln)); WT.r(c, r, l, 1, ink(a)); c += l; }
  }
  part('water', W, shown(br, WT.c, 0, wr * AP, nw * AP, 9 * AP, 'l'), 1100, 'cubic-bezier(.4,0,.2,1)');

  // slim piers: a cap under the slab, a four-wide shaft, a wider flare to the water, a ripple or two under it
  const pier0 = Math.floor((-PS * .5 - PO) / PS), pier1 = Math.ceil((W + PS * .5 - PO) / PS), piers = {};
  const top = rr + 4, ph = wr + 3 - top + 1;
  for (let i = pier0; i <= pier1; i++) {
    const c = Y(PO + i * PS), S = sprite(8, ph), m = 4;   // the pier's middle column is m
    S.r(m - 3, 0, 6, 1, ink(.5));
    for (let y = 1; y < wr - top; y++) {
      const fl = y >= wr - top - 3, l = fl ? m - 3 : m - 2, w = fl ? 6 : 4;
      S.r(l, y, w, 1, ink(.12)); S.p(l, y, ink(.5)); S.p(l + w - 1, y, ink(.5)); S.p(l + w - 2, y, ink(.2));
    }
    S.r(m - 5, wr - top + 1, 10, 1, ink(.15)); S.r(m - 3, wr - top + 2, 6, 1, ink(.09));
    // a tuft of grass round its foot, the one green on the bridge
    const f = wr - top - 1, g1 = '#5d9b66', g2 = '#86bd86';
    S.r(m - 4, f, 8, 1, g1); S.p(m - 4, f - 1, g2); S.p(m - 2, f - 1, g1); S.p(m + 1, f - 1, g2); S.p(m + 3, f - 1, g1); S.p(m - 3, f - 2, g2); S.p(m + 2, f - 2, g2);
    const e = shown(br, S.c, (c - m) * AP, top * AP, 8 * AP, ph * AP, 'u');
    piers[i] = part('pier', PO + i * PS, e, 560, RISE);
  }
  // the overhead line's own layer (masts, wire, lamps), so it can fade on its own
  const cat = br.appendChild(mk('div', '', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;will-change:opacity`));
  // a mast: a pole through the wire's row with a cross-arm just over it, a hanger at each end down to the wire
  const mast = c => {
    const h = rr - wRow + 3, S = sprite(7, h), p = 3;
    S.r(p, 0, 1, h - 1, ink(.62)); S.r(p - 2, 1, 5, 1, ink(.62)); S.p(p - 2, 2, ink(.5)); S.p(p + 2, 2, ink(.5)); S.r(p - 1, h - 1, 3, 1, ink(.5));
    return shown(cat, S.c, (c - p) * AP, (wRow - 3) * AP, 7 * AP, h * AP, 'u');
  };
  // a lamp post: a pole, a hooked arm over the track, the head hanging from its end; the lit head is a layer of its own
  const lamp = (c, dir) => {
    const h = 21, w = 7, S = sprite(w, h), L = sprite(w, h), pc = dir > 0 ? 1 : w - 2;
    const r = (sp, x, y, ww, hh, col) => sp.r(dir > 0 ? x : w - x - ww, y, ww, hh, col);
    r(S, 1, 1, 1, h - 2, ink(.66)); r(S, 0, h - 1, 3, 1, ink(.5)); r(S, 1, 0, 4, 1, ink(.66)); r(S, 3, 1, 3, 2, 'rgba(127,120,109,.9)');
    r(L, 3, 1, 3, 1, '#fff3c2'); r(L, 3, 2, 3, 1, '#ffd45c');
    // the post and its lit head are one picture, so the clip carries them together
    const pic = mk('div', 'bp', `width:${w * AP}px;height:${h * AP}px`);
    S.c.style.cssText += ';left:0px;top:0px'; L.c.style.cssText += ';left:0px;top:0px';
    pic.append(S.c, L.c);
    return { e: shown(cat, pic, (c - pc) * AP, (rr - h) * AP, w * AP, h * AP, 'u'), lit: L.c };
  };

  const spans = [];
  for (let i = pier0; i < pier1; i++) {
    const xL = PO + i * PS, xR = PO + (i + 1) * PS, xm = xL + PS / 2;
    if (xR <= 0 || xL >= W) continue;
    const cL = Y(xL), cR = Y(xR), n = cR - cL, sp = { i, xL, xR, xm };
    // the arch: a band three pixels thick along the night's curve, edges darker than its middle, struts up from it to the slab
    const t0 = Y(a1) - 4, h = wr - t0 + 1, A = sprite(n, h), set = new Uint8Array(n * h);
    for (let c = 0; c < n; c++) {
      const u = ((cL + c + .5) * AP - xL) / PS, e = .002, s = (ay(u + e) - ay(u - e)) / (2 * e * PS), hv = 1.5 * AP * Math.sqrt(1 + s * s), yc = ay(u);
      for (let r = 0; r < h; r++) if (Math.abs((t0 + r + .5) * AP - yc) <= hv && t0 + r < wr) set[r * n + c] = 1;
    }
    const on = (c, r) => c >= 0 && c < n && r >= 0 && r < h && set[r * n + c];
    for (let c = 0; c < n; c++) for (let r = 0; r < h; r++) if (on(c, r)) A.p(c, r, on(c - 1, r) && on(c + 1, r) && on(c, r - 1) && on(c, r + 1) ? ink(.16) : ink(.5));
    for (let k = 1; k < 16; k++) {
      const c = R(k * PS / 16 / AP);
      let r = 0; while (r < h && !on(c, r)) r++;
      for (let y = top - t0; y < r; y++) A.p(c, y, ink(.27));
    }
    // two halves slid together: the left from the left pier, the right from the right, each in its own clip
    const hw = n >> 1, els = [...shown(br, A.c, cL * AP, t0 * AP, hw * AP, h * AP, 'r'), ...shown(br, copy(A), (cL + hw) * AP, t0 * AP, (n - hw) * AP, h * AP, 'l', -hw * AP)];
    sp.arch = part('arch', xm, els, 760, SPRING);
    // the deck over this span, laid right to left: a handrail line (the night's, a few pixels over the rail, behind the
    // bogies), the rail, the slab; spans meet on a whole pixel, so no seam shows but the joint over each pier
    const D = sprite(n, 6);
    D.r(0, 0, n, 1, ink(.3)); D.r(0, 2, n, 1, ink(.8)); D.r(0, 3, n, 1, ink(.22)); D.r(0, 4, n, 1, ink(.13)); D.r(0, 5, n, 1, ink(.55)); D.r(0, 3, 1, 3, ink(.34));
    sp.deck = part('deck', xm, shown(br, D.c, cL * AP, (rr - 2) * AP, n * AP, 6 * AP, 'l'), 420, LAY);
    // the mast at the middle of the span, and the wire over the span
    const mc = Y(xm);
    if (skip == null || Math.abs(mc * AP - skip) > 30) sp.mast = Object.assign(part('mast', xm, mast(mc), 380, RISE), { cat: true });
    const wire1 = mk('div', 'bp', `background:${ink(.6)};width:${n * AP}px;height:${AP}px`);
    sp.wire = Object.assign(part('wire', xm, shown(cat, wire1, cL * AP, wRow * AP, n * AP, AP, 'l'), 340, LAY), { cat: true });
    spans.push(sp);
  }

  // lamp posts, on the piers: one each side of where the train stands, clear of it (none where there is no room)
  const lampXs = [];
  const cand = [];
  for (let i = pier0; i <= pier1; i++) { const x = Y(PO + i * PS) * AP; if (x > W * .12 && x < W * .88) cand.push(x); }
  const left = cand.filter(x => x < keep[0]).pop(), right = cand.find(x => x > keep[1]);
  if (left != null) lampXs.push([left, 1]);
  if (right != null) lampXs.push([right, -1]);
  const lamps = lampXs.map(([x, dir]) => ({ x, ...lamp(x / AP, dir) }));
  lamps.forEach(l => { l.p = part('lamp', l.x, l.e, 380, RISE); l.p.cat = true; l.lit.style.opacity = reduced ? '1' : '0'; });

  // glints on the water: a few pixels of warm light that come and go, each on its own slow beat, mostly under the train
  const gl = cat.appendChild(mk('div', '', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;opacity:${reduced ? .6 : 0};will-change:opacity`));
  for (let j = 0; j < 7; j++) {
    const u = j < 5 ? keep[0] + 24 + (keep[1] - keep[0] - 48) * (j + rnd(.1, .9)) / 5 : rnd(.14, .86) * W, r = j % 2 ? 2 : 4, P = R(rnd(3200, 6400));
    const g = sprite(2, 1); g.r(0, 0, 2, 1, '#ffcf5a'); Object.assign(g.c.style, { left: R(u / AP) * AP + 'px', top: (wr + r) * AP + 'px', opacity: reduced ? '1' : '0' });
    gl.append(g.c);
    if (!reduced) sync.push(play(g.c, [{ opacity: 0 }, { opacity: .85 }, { opacity: 0 }], { duration: P, iterations: Infinity, easing: 'ease-in-out', delay: -R(rnd(0, P)) }));
  }
  // the water's light comes up with the last of the build, so it too is there before the train
  if (!reduced) sync.push(play(gl, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: Math.max(0, TB - 1200), easing: 'ease-out', fill: 'both' }));

  // the schedule: the bridge goes up alone, right to left, the spans a short stagger apart so they overlap, the
  // leftmost starting last in time to stand whole 300 ms before TB (the signal rises then). a span's own beats are
  // piers, arch, deck, mast and wire (1.4 s in all). the lamps stand with their span and light at TB, as the train
  // comes in
  if (!reduced) {
    begin(parts[0], 0);
    const SPAN = 1400, order = spans.slice().sort((a, b) => b.xR - a.xR), last = Math.max(0, TB - 300 - SPAN);
    const started = new Set();
    const pier = (i, t) => { const p = piers[i]; if (!p || started.has(p)) return; started.add(p); begin(p, t); };
    const lit = l => { l.on = play(l.lit, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: TB, easing: 'ease-out', fill: 'both' }); sync.push(l.on); };
    order.forEach((sp, j) => {
      const s = order.length > 1 ? last * j / (order.length - 1) : 0;
      pier(sp.i + 1, s); pier(sp.i, s + 80);
      begin(sp.arch, s + 300); started.add(sp.arch);
      begin(sp.deck, s + 820); started.add(sp.deck);
      if (sp.mast) { begin(sp.mast, s + 1000); started.add(sp.mast); }
      begin(sp.wire, s + 1060); started.add(sp.wire);
      for (const l of lamps) if (l.x >= sp.xL - 1 && l.x <= sp.xR + 1 && !started.has(l.p)) { started.add(l.p); begin(l.p, s + 1000); lit(l); }
    });
    // a lamp whose span the sweep never named (past the last) stands from the start
    for (const l of lamps) if (!started.has(l.p)) { started.add(l.p); begin(l.p, 1200); lit(l); }
  }

  const hush = (delay, dur) => { play(cat, [{ opacity: 1 }, { opacity: 0 }], { duration: dur, delay, easing: 'linear', fill: 'forwards' }); };
  return {
    // the rest of the bridge closes in behind the run out, from where its front passes each part (anything not yet
    // begun starts again from its first frame; what is already rising finishes as it was). the overhead line is not
    // put up behind a train that is leaving: what stands fades once the train is through
    close(dep, D) {
      const OFF = { water: -400, pier: -360, arch: -220, deck: -60 };
      for (const p of parts) {
        if (p.a.length && p.a[0].currentTime >= (p.a[0].nwDelay ?? 0)) continue;
        p.a.forEach(a => a.cancel()); p.els.forEach(e => { e.el.style.transform = e.from; });
        if (!p.cat) begin(p, dep(p.x) + OFF[p.kind], .6);
      }
      hush(Math.round(D * .7), 360);
    },
    hush,
  };
}

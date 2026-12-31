// carry: the picture you press is the picture you arrive at. the thing in it (a flower, a wooden block, a phone, a laptop) is
// known by its place in both pictures, so it flies as one object and lands exactly on itself, while the edges open from the
// card's to the new page's. used by PageTransitions.astro, and by /trip.js for pages that aren't built by astro (reader).
//   data-pt-src="<slug>"   the picture on a list     data-pt-hero="<slug>"  the same thing on its own page (first one shown)
//   data-pt-at="x,y,w[,r]" where the thing is: left, top and width, as shares of the picture. r is the picture's own shape
//                          (width / height) when it's cropped by object-fit. "a|b": b is for a tall box. a selector: that
//                          element is the thing. left out: the whole box is
//   data-pt-cut="h,r"      only the thing travels: its height and corner, as shares of its width
//   data-pt-back="h,r"     the same, only on the way back: the card's ground would cover what's behind the thing here
//   data-pt-film           the thing moves in its film: look for its dark frame in the picture on screen
//   data-pt-out="px"       room around the box for its shadow
//   data-pt-bit="x,y,w,r"  a small part that goes somewhere else on the other page, to the picture in [data-pt-bit-to="x,y,w"]
//   data-pt-word           words that lie over the picture
//   data-pt-hold           on the list side: this picture stands in on the page until the page's own has downloaded. only for
//                          one that shows the same thing in the same light
// a slow line can't break it: the pressed picture stands in for one that isn't here yet (keep), and when the browser has no
// transition to give (it gives up after 4s, or draws the page before the picture's place exists) the picture flies by itself (solo)
// plain es5 in a string: it's inlined in the head, before the first frame
var carry = (function () {
  var root = document.documentElement, NAME = 'pt-pic', EASE = 'cubic-bezier(.32, .72, 0, 1)', MS = 480;
  function box(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function onScreen(r) { return r.w >= 8 && r.y + r.h > 24 && r.y < innerHeight - 24 && r.x + r.w > 0 && r.x < innerWidth; }
  // the first one that's laid out here (a page can have one for a laptop and one for a phone)
  function first(attr, slug) {
    var all = document.querySelectorAll('[' + attr + '="' + slug + '"]');
    for (var i = 0; i < all.length; i++) if (all[i].offsetWidth) return all[i];
    return null;
  }
  // rows that are drawn only near the screen (content-visibility) sit out a page's first frame, the one the trip is made of.
  // its row and the ones around it are drawn for the trip, so nothing above it changes height on the way either
  function wake(el) {
    var on = [];
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).contentVisibility === 'auto')
      [].forEach.call(p.parentElement.children, function (s) { if (getComputedStyle(s).contentVisibility === 'auto') { s.style.contentVisibility = 'visible'; on.push(s); } });
    return function () { on.forEach(function (p) { p.style.contentVisibility = ''; }); };
  }
  // x, y, w shares of the picture in el, as it's drawn there, in px on the screen
  function place(el, at) {
    var p = at.split(',').map(Number), pic = p[3] ? el.querySelector('img') || el : el, r = box(pic), pw = r.w, ph = r.h, x = r.x, y = r.y;
    if (p[3]) {
      var pos = getComputedStyle(pic).objectPosition.split(' ').map(parseFloat);
      pw = Math.max(r.w, r.h * p[3]); ph = pw / p[3];
      x += (r.w - pw) * pos[0] / 100; y += (r.h - ph) * pos[1] / 100;
    }
    return { x: x + p[0] * pw, y: y + p[1] * ph, w: p[2] * pw };
  }
  // the film on screen, drawn small: the first dark (at night, light) pixel from each side and from the top is the frame
  function film(el) {
    try {
      var all = el.querySelectorAll('video'), v = null, night = root.dataset.theme === 'dark';
      for (var i = 0; i < all.length; i++) if (all[i].offsetWidth && all[i].readyState >= 2) v = all[i];
      if (!v) return null;
      var W = 96, H = 60, c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, W, H);
      var hit = function (d, k) { var l = (d[k] + d[k + 1] + d[k + 2]) / 3; return night ? l > 28 : l < 80; };
      var row = g.getImageData(0, 38, W, 1).data, a = 0, b = W - 1, t = 0;
      while (a < b && !hit(row, a * 4)) a++;
      while (b > a && !hit(row, b * 4)) b--;
      var col = g.getImageData((a + b) >> 1, 0, 1, H).data;
      while (t < H && !hit(col, t * 4)) t++;
      var w = (b - a + 1) / W;
      return w > .15 && w < .6 && t < H / 2 ? [a / W, t / H, w].join() : null;
    } catch (e) { return null; }
  }
  function look(el, going) {
    var b = box(el), at = el.getAttribute('data-pt-at'), cut = el.getAttribute('data-pt-cut') || going && el.getAttribute('data-pt-back'), out = +el.getAttribute('data-pt-out') || 0, f = b, c, r;
    if (at && /^(\.[a-z]|[#[])/i.test(at)) { var s = el.querySelector(at); if (s) f = box(s); }
    else if (at) { at = at.split('|'); at = at[1] && b.w / b.h < .66 ? at[1] : at[0]; f = place(el, el.hasAttribute('data-pt-film') && film(el) || at); }
    if (cut) {
      cut = cut.split(',').map(Number);
      c = { x: f.x, y: f.y, w: f.w, h: Math.min(f.w * cut[0], b.y + b.h - f.y) }; r = f.w * cut[1];
    } else { c = { x: b.x - out, y: b.y - out, w: b.w + out * 2, h: b.h + out * 2 }; r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; }
    return { b: b, f: { x: f.x, y: f.y, w: f.w }, c: c, r: r, cut: cut ? 1 : 0 };
  }
  function bit(el) { var at = el.getAttribute('data-pt-bit'); return at ? place(el, at) : null; }
  // early: before the page's first frame, when something placed by its scroll isn't in its place yet
  function bitTo(early) { var el = document.querySelector('[data-pt-bit-to] img'), r = el && box(el); return r && r.w > 2 && (early || onScreen(r)) && getComputedStyle(el).visibility === 'visible' ? el : null; }
  function bitAt(el) { return { r: box(el), f: place(el, el.closest('[data-pt-bit-to]').getAttribute('data-pt-bit-to')) }; }
  function words(name) { document.querySelectorAll('[data-pt-word]').forEach(function (el, i) { if (onScreen(box(el))) name(el, 'pt-w-' + i, 'pt-word'); }); }

  // the pressed picture's own address, for the next page. a film's frame has none, so a small copy goes along
  function shot(el) {
    var hold = el.hasAttribute('data-pt-hold'), all = el.querySelectorAll('img, video'), v = null, i = null;
    [].forEach.call(all, function (m) { if (!m.offsetWidth) return; if (m.tagName === 'VIDEO') v = v || m; else if (m.complete && m.naturalWidth > 32) i = i || m; });
    if (v && hold && v.readyState >= 2) try {
      var c = document.createElement('canvas'), b = box(v); c.width = Math.min(720, v.videoWidth); c.height = Math.round(c.width * v.videoHeight / v.videoWidth);
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      if (b.w) return c.toDataURL('image/jpeg', .8);
    } catch (e) {}
    return i ? i.currentSrc || i.src : v && v.poster || null;
  }
  function still(src) {
    var d = document.createElement('div'), i = new Image();
    d.setAttribute('aria-hidden', 'true'); i.alt = ''; i.decoding = 'sync'; i.src = src;
    i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;margin:0';
    d.appendChild(i);
    return d;
  }
  // where the pressed picture lies when the thing in it covers the thing on this page
  function over(was, now) { var k = now.f.w / was.f.w; return { x: now.f.x - k * (was.f.x - was.b.x), y: now.f.y - k * (was.f.y - was.b.y), w: was.b.w * k, h: was.b.h * k, k: k }; }
  function cutTo(c, r, o) { return 'inset(' + [c.y - o.y, o.x + o.w - c.x - c.w, o.y + o.h - c.y - c.h, c.x - o.x].map(function (v) { return Math.max(0, v) + 'px'; }).join(' ') + ' round ' + r + 'px)'; }
  // what shows of it there: only the thing itself when that's all that travels
  function part(was, now, o) { return was.cut ? { c: { x: o.x + (was.c.x - was.b.x) * o.k, y: o.y + (was.c.y - was.b.y) * o.k, w: was.c.w * o.k, h: was.c.h * o.k }, r: was.r * o.k } : { c: now.c, r: now.r }; }
  function late(el) { return [].filter.call(el.querySelectorAll('img'), function (i) { return i.offsetWidth && i.loading !== 'lazy' && !(i.complete && i.naturalWidth); }); }
  // the page's own picture isn't here yet: the pressed one lies over its place, and goes once the real one is under it
  function keep(el, was) {
    var wait = late(el);
    if (!was.src || !was.hold || !wait.length) return;
    var now = look(el), o = over(was, now), p = part(was, now, o), d = still(was.src), top = el.offsetWidth / now.b.w;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    d.style.cssText = 'position:absolute;z-index:9;pointer-events:none;overflow:hidden;left:' + ((o.x - now.b.x) * top - el.clientLeft) + 'px;top:' + ((o.y - now.b.y) * top - el.clientTop) + 'px;width:' + o.w * top + 'px;height:' + o.h * top + 'px;clip-path:' + cutTo(p.c, p.r, o);
    // the small part that flew off isn't in this one any more
    if (was.bit) { var h = document.createElement('i'), z = was.bit.w * 1.06; h.style.cssText = 'position:absolute;border-radius:50%;aspect-ratio:1;background:radial-gradient(#1a0d09 45%,#3a2016 78%,#6d3f2a);left:' + (was.bit.x - was.b.x - z * .03) / was.b.w * 100 + '%;top:' + (was.bit.y - was.b.y - z * .03) / was.b.h * 100 + '%;width:' + z / was.b.w * 100 + '%'; d.appendChild(h); }
    el.appendChild(d);
    Promise.all(wait.map(function (i) { return new Promise(function (ok) { i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }); if (i.complete) ok(); }).then(function () { return i.decode && i.decode().catch(function () {}); }); }))
      .then(function () { return window.__pt; }).then(function () { d.animate({ opacity: [1, 0] }, { duration: 160, easing: 'linear', fill: 'both' }).onfinish = function () { d.remove(); }; });
  }
  // no transition from the browser: the pressed picture waits where it was, flies as soon as there's somewhere to land, and
  // hands over. nothing waits for it, the page can be read and scrolled all along
  function solo(slug, was) {
    if (!was || !was.src || !root.animate) return false;
    var d = still(was.src), t0 = performance.now();
    d.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;overflow:hidden;transform-origin:0 0;left:' + was.b.x + 'px;top:' + was.b.y + 'px;width:' + was.b.w + 'px;height:' + was.b.h + 'px;clip-path:' + cutTo(was.c, was.r, was.b);
    root.appendChild(d);
    var off = function (ms) { d.animate({ opacity: [1, 0] }, { duration: ms, easing: 'linear', fill: 'both' }).onfinish = function () { d.remove(); }; };
    var go = function () {
      var el = first('data-pt-hero', slug);
      if (!el) { if (document.readyState === 'loading' && performance.now() - t0 < 8000) requestAnimationFrame(go); else off(160); return; }
      if (!onScreen(box(el))) return off(160);
      var now = look(el), o = over(was, now), p = part(was, now, o), c = { x: (p.c.x - o.x) / o.k + was.b.x, y: (p.c.y - o.y) / o.k + was.b.y, w: p.c.w / o.k, h: p.c.h / o.k };
      if (was.hold || was.cut) el.style.opacity = '0';   // never two of the same thing
      d.animate({ transform: ['none', at(o.x - was.b.x, o.y - was.b.y, o.k)], clipPath: [cutTo(was.c, was.r, was.b), cutTo(c, p.r / o.k, was.b)] }, { duration: MS, easing: EASE, fill: 'both' })
        .onfinish = function () { el.style.opacity = ''; keep(el, was); off(140); };
    };
    go();
    return true;
  }

  // the page being left. what it says is for the next page
  function leave(slug, dir, name) {
    var el = first(dir === 'open' ? 'data-pt-src' : 'data-pt-hero', slug);
    if (!el || !onScreen(box(el))) return null;
    var say = look(el, dir === 'close'), to;
    say.paper = getComputedStyle(document.body).backgroundColor;
    if (dir === 'open') { say.bit = bit(el); say.src = shot(el); say.hold = el.hasAttribute('data-pt-hold') ? 1 : 0; }
    else if ((to = bitTo())) { say.bit = bitAt(to); name(to, 'pt-bit'); }
    name(el, NAME);
    if (dir === 'close') words(name);
    return say;
  }
  // the page arriving: false when there's nothing here for it to land on
  function land(vt, slug, dir, was, name) {
    var el = was && first(dir === 'open' ? 'data-pt-hero' : 'data-pt-src', slug), to = null;
    if (!el) return false;
    vt.finished.then(wake(el));
    if (!onScreen(box(el))) return false;
    // pictures are decoded with the frame, not after it: a cover that turned up late landed as a black card
    [].forEach.call(document.images, function (im) { if (im.complete && onScreen(box(im))) im.decoding = 'sync'; });
    name(el, NAME);
    if (dir === 'open') { keep(el, was); words(name); if (was.bit && (to = bitTo(true))) name(to, 'pt-bit'); }
    var st = root.style;
    st.setProperty('--pt-was', was.paper); st.setProperty('--pt-paper', getComputedStyle(document.body).backgroundColor);
    // measured once the new page has been drawn, before the first frame of the trip
    vt.ready.then(function () { fly(el, was, dir); var b = was.bit; if (b && dir === 'open' && to) flyBit(bitAt(to), b); }, function () {});
    return true;
  }
  // the browser's own animation of a group goes, and says where the group rests
  function group(n) {
    var ps = '::view-transition-group(' + n + ')';
    document.getAnimations().forEach(function (a) { if (a.effect && a.effect.pseudoElement === ps) a.cancel(); });
    var cs = getComputedStyle(root, ps), m = new DOMMatrix(cs.transform === 'none' ? '' : cs.transform), w = parseFloat(cs.width), h = parseFloat(cs.height), o = (cs.transformOrigin || '0 0').split(' ').map(parseFloat);
    // its top left corner, whatever it turns around
    return { ps: ps, w: w, h: h, x: m.e + o[0] * (1 - m.a), y: m.f + o[1] * (1 - m.d), k: m.a };
  }
  function at(x, y, s) { return 'translate(' + x + 'px, ' + y + 'px) scale(' + s + ')'; }
  function fly(el, was, dir) {
    var now = look(el), g = group(NAME);
    if (!g.w || !now.f.w) return;
    var s = was.f.w / now.f.w, k = g.k, dx = g.x - now.b.x, dy = g.y - now.b.y;   // dx, dy: a phone's address bar
    var x = was.f.x - s * (now.f.x - now.b.x), y = was.f.y - s * (now.f.y - now.b.y), q = k * s, st = root.style;
    // the old picture, in the new one's own coordinates, so the thing in both is in one place all the way
    st.setProperty('--pt-ox', (was.b.x - x) / q + 'px'); st.setProperty('--pt-oy', (was.b.y - y) / q + 'px');
    st.setProperty('--pt-ow', was.b.w / q + 'px'); st.setProperty('--pt-oh', was.b.h / q + 'px');
    // a film's captions stay behind on the way out, and are there again when its device gets back
    if (dir === 'close' && now.cut && !el.hasAttribute('data-pt-film')) { now.c = now.b; now.r = 0; }
    var clip = function (c, r, x0, y0, z) {
      var l = (c.x - x0) / z, t = (c.y - y0) / z;
      return 'inset(' + t + 'px ' + (g.w - l - c.w / z) + 'px ' + (g.h - t - c.h / z) + 'px ' + l + 'px round ' + r / z + 'px)';
    };
    st.setProperty('--pt-oc', was.cut ? 'inset(' + [was.c.y - was.b.y, was.b.x + was.b.w - was.c.x - was.c.w, was.b.y + was.b.h - was.c.y - was.c.h, was.c.x - was.b.x].map(function (v) { return Math.max(0, v / q) + 'px'; }).join(' ') + ' round ' + was.r / q + 'px)' : 'none');
    var how = { duration: MS, easing: EASE, fill: 'both' };
    root.animate({ transform: [at(x + dx, y + dy, q), at(g.x, g.y, k)], transformOrigin: ['0 0', '0 0'] }, Object.assign({ pseudoElement: g.ps }, how));
    root.animate({ clipPath: [clip(was.c, was.r, x, y, q), clip(now.c, now.r, now.b.x, now.b.y, k)] }, Object.assign({ pseudoElement: '::view-transition-image-pair(' + NAME + ')' }, how));
  }
  // the small part goes from the card's place to its own. on the way back it only fades: the card's picture has its own already,
  // and two of them were on screen at once
  function flyBit(mine, card) {
    var g = group('pt-bit');
    if (!g.w || !card) return;
    var s = card.w / mine.f.w, rest = at(g.x, g.y, g.k), away = at(g.x + card.x - s * (mine.f.x - mine.r.x) - mine.r.x, g.y + card.y - s * (mine.f.y - mine.r.y) - mine.r.y, g.k * s);
    root.animate({ transform: [away, rest], transformOrigin: ['0 0', '0 0'] }, { duration: MS, easing: 'cubic-bezier(.3, .9, .25, 1)', fill: 'both', pseudoElement: g.ps });
  }
  return { leave: leave, land: land, solo: solo };
})();

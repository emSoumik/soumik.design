// carry: the picture you press is the picture you arrive at. the thing in it (a flower, a wooden block, a phone, a laptop) is
// known by its place in both pictures, so it flies as one object and lands exactly on itself, while the edges open from the
// card's to the new page's. used by PageTransitions.astro, and by /trip.js for pages that aren't built by astro (reader).
//   data-pt-src="<slug>"   the picture on a list     data-pt-hero="<slug>"  the same thing on its own page (first one shown)
//   data-pt-at="x,y,w[,r]" where the thing is: left, top and width, as shares of the picture. r is the picture's own shape
//                          (width / height) when it's cropped by object-fit. "a|b": b is for a tall box. a selector: that
//                          element is the thing. left out: the whole box is
//   data-pt-cut="h,r"      only the thing travels: its height and corner, as shares of its width
//   data-pt-film           the thing moves in its film: look for its dark frame in the picture on screen
//   data-pt-out="px"       room around the box for its shadow
//   data-pt-bit="x,y,w,r"  a small part that goes somewhere else on the other page, to the picture in [data-pt-bit-to="x,y,w"]
//   data-pt-word           words that lie over the picture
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
  function look(el) {
    var b = box(el), at = el.getAttribute('data-pt-at'), cut = el.getAttribute('data-pt-cut'), out = +el.getAttribute('data-pt-out') || 0, f = b, c, r;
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

  // the page being left. what it says is for the next page
  function leave(slug, dir, name) {
    var el = first(dir === 'open' ? 'data-pt-src' : 'data-pt-hero', slug);
    if (!el || !onScreen(box(el))) return null;
    var say = look(el), to;
    say.paper = getComputedStyle(document.body).backgroundColor;
    if (dir === 'open') say.bit = bit(el);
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
    if (dir === 'open') { words(name); if (was.bit && (to = bitTo(true))) name(to, 'pt-bit'); }
    var st = root.style;
    st.setProperty('--pt-was', was.paper); st.setProperty('--pt-paper', getComputedStyle(document.body).backgroundColor);
    // measured once the new page has been drawn, before the first frame of the trip
    vt.ready.then(function () { fly(el, was, dir); var b = was.bit; if (b && dir === 'open' && to) flyBit(bitAt(to), b, dir); else if (b && dir === 'close') flyBit(b, bit(el), dir); }, function () {});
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
  // the small part: on the way in it goes from the card's place to its own, on the way back from its own to the card's
  function flyBit(mine, card, dir) {
    var g = group('pt-bit');
    if (!g.w || !card) return;
    var s = card.w / mine.f.w, rest = at(g.x, g.y, g.k), away = at(g.x + card.x - s * (mine.f.x - mine.r.x) - mine.r.x, g.y + card.y - s * (mine.f.y - mine.r.y) - mine.r.y, g.k * s);
    root.animate({ transform: dir === 'open' ? [away, rest] : [rest, away], transformOrigin: ['0 0', '0 0'] }, { duration: MS, easing: dir === 'open' ? 'cubic-bezier(.3, .9, .25, 1)' : EASE, fill: 'both', pseudoElement: g.ps });
  }
  return { leave: leave, land: land };
})();

// the illustrated cards: flat and upright, one idea each. nothing tilted, nothing rendered. svg, shot by chrome
import { FLOWERS } from '../../js/garden/flora.js';
import { kit } from '../../src/lib/og-card/render.ts';

const { cells, bee, PAL } = kit;
const R = (n) => Math.round(n * 10) / 10;
const rand = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const svg = (body) => `<svg class="a" style="left:0;top:0" width="1200" height="630" viewBox="0 0 1200 630">${body}</svg>`;
const T = (x, y, s, fill, size, { w = 400, anchor = 'start', f = 'Allo', ls = -.01 } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-family="${f}" font-size="${size}" font-weight="${w}" text-anchor="${anchor}" letter-spacing="${ls * size}" style="font-variation-settings:'ROND' 70">${s}</text>`;
const H = (x, y, s, fill, size, o = {}) => T(x, y, s, fill, size, { w: 600, f: 'AlloD', ls: -.036, ...o });

// a garden flower from the site's own sprites, its stem in the same squares, standing on (x, ground)
const bloom = (kind, form, pal, x, ground, cell, height, night = false) => {
  const fm = FLOWERS[kind].forms[form], p = fm.pals[pal] || fm.pals[0];
  const col = (k) => p[k] || ({ G: '#2f7d46', g: '#1f8a3a', L: '#35a64b', l: '#35a64b' })[k] || '#35a64b';
  const w = fm.head[0].length, top = ground - height * cell - fm.head.length * cell;
  const stem = night ? ['#2e6b50', '#245840', '#3f8a63'] : ['#1f8a3a', '#16702d', '#35a64b'];
  const sx = x - cell / 2;
  let out = '';
  for (let i = 0; i < height; i++) out += `<rect x="${R(sx)}" y="${R(ground - (i + 1) * cell)}" width="${cell + .4}" height="${cell + .4}" fill="${stem[i % 2]}"/>`;
  const leaf = (dir, up) => [[1, 0], [2, 0], [2, 1], [3, 1], [3, 2]].map(([a, b]) =>
    `<rect x="${R(sx + dir * a * cell)}" y="${R(ground - (up + b) * cell)}" width="${cell + .4}" height="${cell + .4}" fill="${stem[b === 1 ? 2 : 0]}"/>`).join('');
  if (height > 6) out += leaf(-1, Math.round(height * .25)) + leaf(1, Math.round(height * .45));
  return `<g shape-rendering="crispEdges">${out}${cells(fm.head, x - (w * cell) / 2, top, cell, col)}</g>`;
};

export function illustrations({ url }) {
  const out = {};

  // ——— vayu: the sun is the reading. wind over the city, someone's kite up in it
  {
    const r = rand(7);
    const wind = (y, x0, x1, amp, wdt, op, col = '#fff') => {
      const m = (x1 - x0) / 4;
      return `<path d="M${x0} ${y} C ${x0 + m} ${y - amp}, ${x0 + 2 * m - m / 2} ${y - amp}, ${x0 + 2 * m} ${y} S ${x1 - m} ${y + amp}, ${x1} ${y}" fill="none" stroke="${col}" stroke-width="${wdt}" stroke-linecap="round" opacity="${op}"/>`;
    };
    const curl = (x, y, s) => `<path d="M${x - 190 * s} ${y} H${x} C ${x + 42 * s} ${y}, ${x + 44 * s} ${y - 58 * s}, ${x + 6 * s} ${y - 58 * s} C ${x - 22 * s} ${y - 58 * s}, ${x - 26 * s} ${y - 22 * s}, ${x} ${y - 20 * s}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
    const skyline = (base, col, hmin, hmax, win) => {
      let x = -10, s = '';
      while (x < 1210) {
        const w = 34 + Math.floor(r() * 46), h = hmin + Math.floor(r() * (hmax - hmin)), top = base - h;
        const round = r() < .18 ? w / 2 : 4;
        s += `<path d="M${x} ${base} V${top + round} Q${x} ${top} ${x + round} ${top} H${x + w - round} Q${x + w} ${top} ${x + w} ${top + round} V${base}Z" fill="${col}"/>`;
        if (win) for (let wy = top + 18; wy < base - 16; wy += 20) for (let wx = x + 9; wx < x + w - 10; wx += 15) if (r() < .34) s += `<rect x="${wx}" y="${wy}" width="6" height="9" rx="1.5" fill="${win}"/>`;
        x += w + 3;
      }
      return s;
    };
    const tree = (x, y, k, c) => [
      `<rect x="${x - 3}" y="${y - 26}" width="6" height="56" fill="#135a48"/><circle cx="${x}" cy="${y - 44}" r="28" fill="${c}"/>`,
      `<rect x="${x - 3}" y="${y - 20}" width="6" height="50" fill="#135a48"/><ellipse cx="${x}" cy="${y - 52}" rx="17" ry="40" fill="${c}"/>`,
      `<rect x="${x - 3}" y="${y - 12}" width="6" height="42" fill="#135a48"/><circle cx="${x - 17}" cy="${y - 22}" r="18" fill="${c}"/><circle cx="${x + 16}" cy="${y - 24}" r="20" fill="${c}"/><circle cx="${x}" cy="${y - 40}" r="22" fill="${c}"/>`][k];
    const trees = Array.from({ length: 22 }, (_, i) => tree(10 + i * 57 + r() * 24, 588, Math.floor(r() * 3), '#2e9c78')).join('')
      + Array.from({ length: 15 }, (_, i) => tree(30 + i * 84 + r() * 40, 608, Math.floor(r() * 3), ['#1c7f61', '#17775c'][i % 2])).join('');
    const cx = 900, cy = 250, rad = 152;
    const arc = (a0, a1, col) => { const p = (a) => [cx + (rad + 30) * Math.cos(a * Math.PI / 180), cy + (rad + 30) * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return `<path d="M${R(x0)} ${R(y0)} A${rad + 30} ${rad + 30} 0 0 1 ${R(x1)} ${R(y1)}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"/>`; };
    out.vayu = { bg: 'linear-gradient(180deg,#3f7fd6 0%,#74aeea 45%,#c5e3f6 80%,#eaf6ef 100%)', grain: 11, type: svg(`
      ${[0, 1, 2].map((i) => `<circle cx="${cx}" cy="${cy}" r="${rad + 62 + i * 46}" fill="#fff" opacity="${.09 - i * .022}"/>`).join('')}
      <circle cx="${cx}" cy="${cy}" r="${rad}" fill="#ffd45c"/>
      ${arc(144, 186, '#35c27b')}${arc(196, 238, '#f6d13f')}${arc(249, 291, '#ff9b42')}${arc(302, 344, '#ef5a4c')}${arc(354, 396, '#a45cc4')}
      <circle cx="${R(cx + (rad + 30) * Math.cos(214 * Math.PI / 180))}" cy="${R(cy + (rad + 30) * Math.sin(214 * Math.PI / 180))}" r="15" fill="#fff" stroke="#08152c" stroke-width="5"/>
      ${H(cx, cy + 40, '63', '#3a2400', 158, { anchor: 'middle' })}${T(cx, cy + 84, 'Moderate', '#3a2400', 27, { w: 500, anchor: 'middle' })}
      ${skyline(596, '#8fbce6', 60, 160)}${skyline(610, '#4c86c8', 34, 112, '#cfe6fb')}
      ${trees}<rect y="600" width="1200" height="30" fill="#135a48"/>
      ${wind(432, 480, 900, 22, 5, .85)}
      ${curl(668, 150, .7)}${curl(1150, 470, .9)}
      <g transform="translate(58 -12)"><path d="M1096 72 L1124 108 L1096 156 L1068 108Z" fill="#e8412f"/><path d="M1096 72 L1096 156 M1068 108 H1124" stroke="#8f1d12" stroke-width="2.5"/>
      <path d="M1096 156 C 1080 196, 1126 214, 1102 262 S 1084 330, 1110 372" fill="none" stroke="#fff" stroke-width="2"/>
      ${[[1094, 195], [1104, 248], [1095, 318]].map(([x, y]) => `<path d="M${x - 9} ${y - 6} L${x} ${y} L${x - 9} ${y + 6}Z M${x + 9} ${y - 6} L${x} ${y} L${x + 9} ${y + 6}Z" fill="#ffd45c"/>`).join('')}</g>
      ${T(72, 72, 'soumik.design', '#08152c', 21, { w: 500 })}
      ${H(60, 282, 'Vayu', '#08152c', 208)}
      ${T(72, 372, 'Know your air before', '#0b1e3f', 34)}${T(72, 414, 'you step out.', '#0b1e3f', 34)}`) };
  }

  // ——— reader: one lit window in a noisy night, someone in it reading
  {
    const r = rand(23);
    const tabs = [[520, 92, 112], [506, 330, 100], [1086, 132, 90], [1082, 360, 96]].map(([x, y, w], i) => {
      const c = ['#e2685c', '#e8b14a', '#57b58a', '#7d8fe8', '#c77bc4'][i % 5];
      return `<g opacity="${.34 + r() * .2}"><rect x="${x}" y="${y}" width="${w}" height="36" rx="10" fill="#2a3a66"/><rect x="${x + 9}" y="${y + 9}" width="18" height="18" rx="5" fill="${c}"/><rect x="${x + 36}" y="${y + 14}" width="${w - 62}" height="7" rx="3.5" fill="#8f9cc4"/><path d="M${x + w - 18} ${y + 13}l9 9m0 -9l-9 9" stroke="#8f9cc4" stroke-width="2.4" stroke-linecap="round"/></g>`;
    }).join('');
    const stars = Array.from({ length: 80 }, () => `<circle cx="${R(r() * 1200)}" cy="${R(r() * 560)}" r="${R(.6 + r())}" fill="#fff" opacity="${R(.15 + r() * .45)}"/>`).join('');
    const books = (x, y) => [['#c94f45', 92, 17], ['#2f7d6a', 80, 15], ['#e8b14a', 88, 13]].reduce((a, [c, w, h]) => { a.y -= h; a.s += `<rect x="${x + (92 - w) / 2}" y="${a.y}" width="${w}" height="${h}" rx="3" fill="${c}"/><rect x="${x + (92 - w) / 2 + 9}" y="${a.y}" width="3" height="${h}" fill="#fff" opacity=".45"/>`; return a; }, { y, s: '' }).s;
    out.reader = { bg: 'linear-gradient(180deg,#0c1330 0%,#17234c 100%)', grain: 10, type: svg(`
      ${stars}${tabs}
      
      <path d="M706 570 V250 C706 160, 778 92, 866 92 C954 92, 1026 160, 1026 250 V570Z" fill="#ffd595"/>
      <path d="M728 570 V252 C728 173, 790 114, 866 114 C942 114, 1004 173, 1004 252 V570Z" fill="#ffe8c2"/>
      <path d="M866 114 V246 M728 252 H1004" stroke="#ffd595" stroke-width="9"/>
      <rect x="682" y="570" width="368" height="18" rx="5" fill="#e9a85c"/>
      <!-- the lamp -->
      <path d="M964 570 V300" stroke="#16213f" stroke-width="7" stroke-linecap="round"/><path d="M936 302 L948 256 H980 L992 302Z" fill="#e5543f"/><linearGradient id="lamp" x1="0" y1="302" x2="0" y2="570" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><path d="M936 302 L886 570 H1020 L992 302Z" fill="url(#lamp)"/><rect x="940" y="562" width="48" height="10" rx="5" fill="#16213f"/>
      <!-- the chair and the reader -->
      <path d="M756 560 V410 Q756 368 798 368 Q836 368 838 412 V478 H918 Q934 478 934 496 V540 Q934 556 916 556 H772 Q756 556 756 540Z" fill="#2f6f73"/>
      <path d="M778 554 v16 M912 554 v16" stroke="#16213f" stroke-width="7" stroke-linecap="round"/>
      <path d="M802 398 Q842 392 848 434 L852 478 H806 Q790 478 790 462 V420 Q790 400 802 398Z" fill="#e5543f"/>
      <path d="M806 468 H880 Q900 468 902 488 L908 548" fill="none" stroke="#1c2a52" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M898 554 h30" stroke="#16213f" stroke-width="15" stroke-linecap="round"/>
      <circle cx="826" cy="366" r="27" fill="#c9825a"/>
      <path d="M797 366 C794 326, 846 322, 856 352 C842 348, 826 352, 820 366 C816 376, 806 384, 798 382Z" fill="#1d1a2b"/>
      <path d="M818 424 Q834 462 872 446" fill="none" stroke="#c23f30" stroke-width="17" stroke-linecap="round"/>
      <path d="M866 398 L892 406 L918 398 V448 L892 456 L866 448Z" fill="#fff" stroke="#1c2a52" stroke-width="3" stroke-linejoin="round"/><path d="M892 406 V456" stroke="#1c2a52" stroke-width="2.5"/>
      <circle cx="871" cy="446" r="8" fill="#c9825a"/><path d="M873 444 q10 -8 15 -2" fill="none" stroke="#c9825a" stroke-width="6" stroke-linecap="round"/>
      <circle cx="842" cy="368" r="2.600" fill="#1d1a2b"/><path d="M837 359 q6 -3 11 0 M838 381 q5 3 9 0" fill="none" stroke="#1d1a2b" stroke-width="2.400" stroke-linecap="round"/>
      ${books(588, 570)}<rect x="576" y="570" width="116" height="10" rx="4" fill="#e9a85c"/>
      ${T(72, 72, 'soumik.design', '#e8ebf6', 21, { w: 500 })}
      ${H(64, 302, 'Reader', '#fff', 164)}
      ${T(72, 366, 'One quiet place for', '#b9c2e0', 34)}${T(72, 408, 'the writers you like.', '#b9c2e0', 34)}`) };
  }

  // ——— whyclub: the campaign, three looks shoulder to shoulder under the name
  {
    const shot = (file, i, y, h) => `<clipPath id="w${i}"><rect x="${i * 402}" width="396" height="456"/></clipPath><image href="${url(`public/assets/work/whyclub/store/${file}.webp`)}" x="${i * 402}" y="${y}" width="396" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#w${i})"/>`;
    out.whyclub = { bg: '#fff', grain: 0, type: svg(`
      ${shot('hero-cupid', 0, -135, 704)}${shot('hero-star', 1, -128, 704)}${shot('hero-inner', 2, -112, 704)}
      <image href="${url('public/assets/work/whyclub/wordmark.svg')}" x="64" y="503" width="520" height="84" preserveAspectRatio="xMinYMid meet"/>
      ${T(1136, 538, 'A streetwear label from India,', '#111113', 27, { w: 500, anchor: 'end' })}
      ${T(1136, 576, 'designed and built end to end.', '#66666c', 27, { anchor: 'end' })}`) };
  }

  // ——— projects: a vending machine. each project is something you can take out of it
  {
    const ink = '#101422';
    // the four compartments, two by two
    const at = [[520, 66], [800, 66], [520, 300], [800, 300]];
    const bay = ([x, y], code, name) => `<rect x="${x}" y="${y}" width="262" height="216" rx="12" fill="#eef1fb"/>
      <rect x="${x}" y="${y + 166}" width="262" height="10" fill="#b9c2e4"/>
      <rect x="${x + 14}" y="${y + 184}" width="44" height="24" rx="6" fill="${ink}"/>${T(x + 36, y + 201, code, '#ffd45c', 15, { w: 600, anchor: 'middle' })}
      ${T(x + 70, y + 203, name, ink, 20, { w: 600 })}`;
    const coil = (x, y) => Array.from({ length: 7 }, (_, i) => `<ellipse cx="${x + 62 + i * 23}" cy="${y + 154}" rx="11" ry="19" fill="none" stroke="#8c96bd" stroke-width="4"/>`).join('');
    const wm = url('public/assets/work/whyclub/wordmark.svg');
    const tee = ([x, y]) => `<g transform="translate(${x + 131} ${y + 24})"><path d="M-34 0 Q0 24 34 0 L84 18 L104 64 L70 78 L60 62 V142 H-60 V62 L-70 78 L-104 64 L-84 18Z" fill="#17171a" stroke="#17171a" stroke-width="6" stroke-linejoin="round"/><path d="M-34 0 Q0 24 34 0" fill="none" stroke="#3a3a42" stroke-width="7"/><image href="${wm}" x="-46" y="50" width="92" height="24" style="filter:invert(1)"/></g>`;
    const can = ([x, y]) => `<g transform="translate(${x + 131} ${y + 18})"><rect x="-52" y="8" width="104" height="142" rx="10" fill="#5fa8ea"/><rect x="-52" y="112" width="104" height="38" rx="10" fill="#3f86cc"/><rect x="-55" y="0" width="110" height="14" rx="6" fill="#c9d1e2"/><rect x="-55" y="144" width="110" height="10" rx="5" fill="#c9d1e2"/>
      <g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M-36 38 H6 C20 38 20 20 8 20 C2 20 -1 24 0 29"/><path d="M-30 52 H28 C42 52 42 70 29 70 C24 70 20 67 21 62"/></g>
      ${T(0, 100, 'Fresh air', '#fff', 23, { w: 600, anchor: 'middle' })}${T(0, 132, 'AQI 12', '#dcefff', 17, { w: 500, anchor: 'middle' })}</g>`;
    const book = ([x, y]) => `<g transform="translate(${x + 131} ${y + 18})"><rect x="-58" y="4" width="120" height="152" rx="8" fill="#d9dbe6"/><rect x="-62" y="0" width="118" height="152" rx="8" fill="#ffb12e"/><rect x="-62" y="0" width="17" height="152" rx="6" fill="#e8930f"/>
      <image href="${url('public/projects/reader/assets/icon.png')}" x="-22" y="24" width="56" height="56"/><rect x="-28" y="98" width="68" height="8" rx="4" fill="#fff"/><rect x="-16" y="116" width="44" height="6" rx="3" fill="#fff" opacity=".7"/><path d="M26 0 H42 V44 L34 36 L26 44Z" fill="#e5543f"/></g>`;
    const key = ([x, y]) => `<g transform="translate(${x + 131} ${y + 26})"><text x="0" y="62" text-anchor="middle" font-family="Georgia" font-size="78" fill="${ink}">Aa</text><rect x="-104" y="92" width="208" height="56" rx="12" fill="#aab2d0"/><rect x="-104" y="84" width="208" height="54" rx="12" fill="#fff" stroke="#aab2d0" stroke-width="2.500"/>${T(0, 118, 'space', ink, 21, { w: 500, anchor: 'middle' })}</g>`;
    const names = [['A1', 'WhyClub', tee], ['A2', 'Vayu', can], ['B1', 'Reader', book], ['B2', 'Font Preview', key]];
    const keys = Array.from({ length: 12 }, (_, i) => `<rect x="${1090 + (i % 2) * 32}" y="${190 + Math.floor(i / 2) * 32}" width="24" height="24" rx="6" fill="#e9ecf8"/>`).join('');
    out.projects = { bg: '#fff', grain: 4, type: svg(`
      <ellipse cx="828" cy="606" rx="380" ry="12" fill="#000" opacity=".09"/>
      <rect x="520" y="590" width="44" height="18" rx="4" fill="${ink}"/><rect x="1094" y="590" width="44" height="18" rx="4" fill="${ink}"/>
      <rect x="490" y="30" width="678" height="566" rx="26" fill="#2f50d6"/>
      ${names.map(([code, name, thing], i) => `${bay(at[i], code, name)}${coil(...at[i])}${thing(at[i])}`).join('')}
      <rect x="1080" y="66" width="72" height="96" rx="10" fill="${ink}"/>${T(1116, 106, 'Pick', '#9fe8b8', 20, { w: 600, anchor: 'middle' })}${T(1116, 134, 'one', '#9fe8b8', 20, { w: 600, anchor: 'middle' })}
      ${keys}
      <rect x="1100" y="402" width="32" height="54" rx="8" fill="#1f3aa8"/><rect x="1113" y="412" width="6" height="34" rx="3" fill="${ink}"/>
      <rect x="520" y="532" width="542" height="42" rx="10" fill="#1b308c"/><rect x="540" y="540" width="502" height="8" rx="4" fill="#101b52"/>${T(791, 566, 'push', '#a9b6ee', 17, { w: 600, anchor: 'middle' })}
      ${T(66, 70, 'soumik.design', '#66666c', 21, { w: 500 })}
      ${H(60, 328, 'Projects', '#111113', 118)}
      ${T(66, 390, 'Things I designed', '#55555b', 31)}${T(66, 430, 'and then built.', '#55555b', 31)}`) };
  }

  // ——— vault: a cabinet seen straight on, one piece kept in each
  {
    const W = 222, G = 16, x0 = 450, y0 = 62;
    const box = (c, r) => [x0 + c * (W + G), y0 + r * (W + 62)];
    const pic = (c, r, file, fit = 'slice', pad = 0, pos = 'xMidYMid') => { const [x, y] = box(c, r);
      return `<clipPath id="v${c}${r}"><rect x="${x + pad}" y="${y + pad}" width="${W - 2 * pad}" height="${W - 2 * pad}" rx="${pad ? 6 : 14}"/></clipPath><image href="${url(file)}" x="${x + pad}" y="${y + pad}" width="${W - 2 * pad}" height="${W - 2 * pad}" preserveAspectRatio="${pos} ${fit}" clip-path="url(#v${c}${r})"/>`; };
    const names = ['Daisy', 'The dock', 'Order pass', 'Rose', 'Riso glyphs', 'Asterisk'];
    const frames = names.map((n, i) => { const [x, y] = box(i % 3, Math.floor(i / 3));
      return `<rect x="${x}" y="${y}" width="${W}" height="${W}" rx="14" fill="${[0, 3].includes(i) ? '#fff' : '#1b1b1f'}"/>${T(x + W / 2, y + W + 34, n, '#a1a1a8', 20, { w: 500, anchor: 'middle' })}`; }).join('');
    const sprite = (c, r, kind, form) => { const [x, y] = box(c, r); return bloom(kind, form, 0, x + W / 2, y + W - 26, 9, 8); };
    const [dx, dy] = box(1, 0);
    const [px, py] = box(2, 0);
    const pass = `<image href="${url('public/assets/vault/order-pass/wide.webp')}" x="${px + 9}" y="${py + 52}" width="204" height="110" preserveAspectRatio="xMidYMid meet"/>`;
    const dock = `<g transform="translate(${dx + 111} ${dy + 111}) scale(1.12) translate(${-dx - 111} ${-dy - 111})"><rect x="${dx + 20}" y="${dy + 86}" width="182" height="50" rx="25" fill="#f4f4f5"/><rect x="${dx + 26}" y="${dy + 92}" width="62" height="38" rx="19" fill="#141416"/>${T(dx + 57, dy + 117, 'Shop', '#fff', 17, { w: 600, anchor: 'middle' })}
      <g fill="none" stroke="#141416" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" transform="translate(${dx + 104} ${dy + 100})"><path d="M2 9H22V24H2Z M7 9C7-2 17-2 17 9"/><g transform="translate(34 0)"><circle cx="11" cy="11" r="9"/><path d="M18 18l6 6"/></g><g transform="translate(68 0)"><circle cx="11" cy="7" r="6"/><path d="M1 25c2-12 18-12 20 0"/></g></g></g>`;
    out.vault = { bg: '#09090b', grain: 8, type: svg(`${frames}
      ${sprite(0, 0, 'daisy', 1)}${dock}${pass}
      ${sprite(0, 1, 'rose', 0)}${pic(1, 1, 'public/assets/vault/stills/riso-glyphs.webp')}${pic(2, 1, 'public/assets/vault/stills/dithered-asterisk.webp')}
      ${T(66, 86, 'soumik.design', '#d6d6da', 21, { w: 500 })}
      ${H(56, 330, 'Vault', '#f5f5f7', 160)}
      ${T(66, 392, 'Shaders, components', '#8e8e93', 30)}${T(66, 430, 'and experiments.', '#8e8e93', 30)}`) };
  }

  return out;
}

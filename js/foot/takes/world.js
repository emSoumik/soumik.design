// PROTOTYPE, shared by the footer takes: where the sun is, what time it is in a country, the dotted world with its
// land, whose country you're in, and a small spring. everything is worked out in the browser
import { W, decode, DOTS } from '../counter/atlas-data.js';
import { fmt, plural, country } from '../counter/shared.js';

export { W, DOTS };
export const ROWS = 45; // the grid's last rows are the tip of chile and open sea
export const HOME = { lat: 12.97, lon: 77.59, tz: 'Asia/Kolkata' };
export const HOUR = 36e5;
export const cellOf = (lat, lon) => [(lon + 180) / 3 - .5, (84 - lat) / 2.88 - .5];
export const lonOf = (c) => -180 + (c + .5) * 3;
const latOf = (r) => 84 - (r + .5) * 2.88;
const R = Math.PI / 180;

// where the sun stands overhead at a moment (good to a fraction of a degree, far finer than a 3 degree dot)
export function sun(t) {
  const d = (+t - 946728e6) / 864e5;
  const g = (357.529 + .98560028 * d) * R;
  const l = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R;
  const e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / R;
  return { dec: Math.asin(Math.sin(e) * Math.sin(l)), lon: ra - (18.697374558 + 24.06570982441908 * d) * 15 };
}
// sine of the sun's height over a place: 1 overhead, 0 on the horizon, below 0 at night
export const height = (lat, lon, s) => Math.sin(lat * R) * Math.sin(s.dec) + Math.cos(lat * R) * Math.cos(s.dec) * Math.cos((lon - s.lon) * R);
// 0 in daylight, 1 in the dark, through a short twilight
export const dark = (h) => { const x = Math.max(0, Math.min(1, (.03 - h) / .15)); return x * x * (3 - 2 * x); };

// the moment everything is worked out for. the dev panel can move it to a place's next dawn, noon, sunset or night
let shift = 0;
export const time = () => Date.now() + shift;
export const morning = (lon, s) => Math.sin((s.lon - lon) * R) > 0; // the sun is still to the east
export function setSky(name, lat, lon) {
  shift = 0; if (!name || name === 'now') return;
  const t0 = Date.now(); let best = 1e9, to = 0;
  for (let m = 0; m < 1440; m += 4) { const s = sun(t0 + m * 6e4), l = height(lat, lon, s), up = morning(lon, s), miss = name === 'noon' ? -l : name === 'night' ? l : (up === (name === 'dawn') ? 0 : 9) + Math.abs(l - (name === 'dawn' ? -.03 : 0)); if (miss < best) { best = miss; to = m * 6e4; } }
  shift = to;
}

const clocks = {};
export function clock(t, tz) {
  const f = clocks[tz || 'you'] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
  return f.format(t).toLowerCase().replace(/\s+/g, ' ');
}
// minutes a zone is ahead of utc at a moment
export function ahead(t, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(t).map((x) => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(+t / 6e4) * 6e4) / 6e4);
}

// countries with several clocks speak for one named city, so the time is never a guess. the rest have one zone: listed here
// because not every browser can look a country's zones up
const CITY = {
  US: 'America/New_York', CA: 'America/Toronto', AU: 'Australia/Sydney', BR: 'America/Sao_Paulo', RU: 'Europe/Moscow', MX: 'America/Mexico_City',
  ID: 'Asia/Jakarta', ES: 'Europe/Madrid', PT: 'Europe/Lisbon', CL: 'America/Santiago', NZ: 'Pacific/Auckland', KZ: 'Asia/Almaty', CD: 'Africa/Kinshasa',
  EC: 'America/Guayaquil', MN: 'Asia/Ulaanbaatar', GL: 'America/Nuuk', PF: 'Pacific/Tahiti', KI: 'Pacific/Tarawa', FM: 'Pacific/Pohnpei', PG: 'Pacific/Port_Moresby', CY: 'Asia/Nicosia',
};
const ONE = { IN: 'Asia/Kolkata', CN: 'Asia/Shanghai', AR: 'America/Argentina/Buenos_Aires', UA: 'Europe/Kyiv', MY: 'Asia/Kuala_Lumpur', DE: 'Europe/Berlin', UZ: 'Asia/Tashkent', VN: 'Asia/Ho_Chi_Minh', PS: 'Asia/Hebron',
  GB: 'Europe/London', NL: 'Europe/Amsterdam', FR: 'Europe/Paris', IT: 'Europe/Rome', SE: 'Europe/Stockholm', NO: 'Europe/Oslo', DK: 'Europe/Copenhagen', FI: 'Europe/Helsinki', PL: 'Europe/Warsaw', CH: 'Europe/Zurich', AT: 'Europe/Vienna', BE: 'Europe/Brussels', IE: 'Europe/Dublin', CZ: 'Europe/Prague', HU: 'Europe/Budapest', RO: 'Europe/Bucharest', BG: 'Europe/Sofia', GR: 'Europe/Athens', HR: 'Europe/Zagreb', RS: 'Europe/Belgrade', SK: 'Europe/Bratislava', SI: 'Europe/Ljubljana', LT: 'Europe/Vilnius', LV: 'Europe/Riga', EE: 'Europe/Tallinn', TR: 'Europe/Istanbul', BY: 'Europe/Minsk', GE: 'Asia/Tbilisi', AM: 'Asia/Yerevan', AZ: 'Asia/Baku', JP: 'Asia/Tokyo', KR: 'Asia/Seoul', SG: 'Asia/Singapore', HK: 'Asia/Hong_Kong', TW: 'Asia/Taipei', TH: 'Asia/Bangkok', PH: 'Asia/Manila', KH: 'Asia/Phnom_Penh', MM: 'Asia/Yangon', BD: 'Asia/Dhaka', NP: 'Asia/Kathmandu', LK: 'Asia/Colombo', PK: 'Asia/Karachi', AE: 'Asia/Dubai', SA: 'Asia/Riyadh', QA: 'Asia/Qatar', KW: 'Asia/Kuwait', BH: 'Asia/Bahrain', OM: 'Asia/Muscat', IL: 'Asia/Jerusalem', JO: 'Asia/Amman', LB: 'Asia/Beirut', IQ: 'Asia/Baghdad', IR: 'Asia/Tehran', EG: 'Africa/Cairo', MA: 'Africa/Casablanca', DZ: 'Africa/Algiers', TN: 'Africa/Tunis', NG: 'Africa/Lagos', GH: 'Africa/Accra', KE: 'Africa/Nairobi', ET: 'Africa/Addis_Ababa', UG: 'Africa/Kampala', TZ: 'Africa/Dar_es_Salaam', ZA: 'Africa/Johannesburg', CO: 'America/Bogota', PE: 'America/Lima', VE: 'America/Caracas', UY: 'America/Montevideo', PY: 'America/Asuncion', BO: 'America/La_Paz', CR: 'America/Costa_Rica', PA: 'America/Panama', GT: 'America/Guatemala', DO: 'America/Santo_Domingo', JM: 'America/Jamaica', PR: 'America/Puerto_Rico' };
// where those cities are: the light has to belong to the same place as the clock, or new york would see dawn at nine
const STAND = { US: [40.7, -74], CA: [43.7, -79.4], AU: [-33.9, 151.2], BR: [-23.6, -46.6], RU: [55.8, 37.6], MX: [19.4, -99.1], ID: [-6.2, 106.8], ES: [40.4, -3.7], PT: [38.7, -9.1], CL: [-33.4, -70.7], NZ: [-36.8, 174.8], KZ: [43.2, 76.9], CD: [-4.3, 15.3],
  EC: [-2.2, -79.9], MN: [47.9, 106.9], GL: [64.2, -51.7], PF: [-17.5, -149.6], KI: [1.4, 173], FM: [6.9, 158.2], PG: [-9.4, 147.2], CY: [35.2, 33.4] };
// the cell whose light a country's clock goes with. tz: a visitor's own zone, when their country keeps several
export function lightCell(code, tz) {
  const p = STAND[code]; if (!p) return DOTS[code];
  if (!tz || tz === CITY[code]) return cellOf(...p);
  const y = new Date().getFullYear(); return cellOf(p[0], Math.min(ahead(Date.UTC(y, 0, 1), tz), ahead(Date.UTC(y, 6, 1), tz)) / 4); // its winter clock, 4 minutes a degree
}
// { tz, city }: city only when the country keeps several clocks
export function zoneOf(code) {
  if (CITY[code]) return { tz: CITY[code], city: CITY[code].split('/').pop().replace(/_/g, ' ') };
  let tz = ONE[code];
  try { if (!tz) { const l = new Intl.Locale('und-' + code); tz = (l.getTimeZones?.() || l.timeZones || [])[0]; } } catch {}
  return { tz };
}

// the country this visitor is in: cloudflare's own word for it on the live site (/cdn-cgi/trace, nothing stored or
// sent on), the browser's time zone in dev or when that fails. ?from=US tries another one in dev
const WIDE = [[/^Australia\//, 'AU'], [/^(America\/(Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Boise|Indiana\/.*|Kentucky\/.*)|Pacific\/Honolulu)$/, 'US'],
  [/^America\/(Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal)$/, 'CA'], [/^America\/(Manaus|Bahia|Fortaleza|Recife|Belem)$/, 'BR'], [/^Asia\/Calcutta$/, 'IN'], [/^Asia\/Saigon$/, 'VN'], [/^Asia\/Katmandu$/, 'NP'], [/^Europe\/Kiev$/, 'UA'], [/^America\/Buenos_Aires$/, 'AR']];
export function fromZone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return [...Object.entries(CITY), ...Object.entries(ONE)].find(([, z]) => z === tz)?.[0] || WIDE.find(([r]) => r.test(tz))?.[1] || null;
}
export async function whereYouAre() {
  if (import.meta.env.DEV) return new URLSearchParams(location.search).get('from')?.toUpperCase() || fromZone();
  try {
    const m = (await (await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(2500) })).text()).match(/^loc=([A-Z]{2})$/m);
    if (m && DOTS[m[1]]) return m[1];
  } catch {}
  return fromZone();
}

// a critically damped spring: aim it anywhere, any time, and it carries on from where and how fast it was
export function spring(x = 0, w = 14) {
  const s = { x, v: 0, to: x, w,
    step(dt) {
      const k = Math.exp(-s.w * dt), d = s.x - s.to, c = s.v + s.w * d;
      s.x = s.to + (d + c * dt) * k;
      s.v = (s.v - s.w * c * dt) * k;
      return Math.abs(s.x - s.to) > s.rest || Math.abs(s.v) > s.rest * 4;
    }, rest: .002, snap(v) { s.x = s.to = v; s.v = 0; } };
  return s;
}
// a loop that only runs while its frame says there is more to do (a frame's stamp can be older than the call that asked for it)
export function loop(fn) {
  let raf = 0, last = 0;
  const f = (now) => { const dt = Math.max(.001, Math.min(.034, (now - last) / 1000)); last = now; raf = 0; if (fn(dt, now)) raf = requestAnimationFrame(f); };
  return { go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(f); } }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}
// every canvas re-inks itself when night falls on the page
export function onTheme(fn) {
  const mo = new MutationObserver(fn);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}
export const isDark = () => document.documentElement.dataset.theme === 'dark';
export function fitCanvas(cv, w, h) {
  const dpr = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d');
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}

// the land, one entry per dot, with the trigonometry done once
let cells;
export function land() {
  if (cells) return cells;
  const g = decode(); cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) if (g[r * W + c] >= 0) {
    const la = latOf(r) * R, lo = lonOf(c) * R;
    cells.push({ c, r, sl: Math.sin(la), cl: Math.cos(la), lo });
  }
  return cells;
}
export function nightOf(cell, s) { return dark(cell.sl * Math.sin(s.dec) + cell.cl * Math.cos(s.dec) * Math.cos(cell.lo - s.lon * R)); }

export const people = (n) => `${fmt(n)} ${plural(n, 'person', 'people')}`;
export const note = (v, x) => document.dispatchEvent(new CustomEvent('foot:scrub', { detail: { v, x: x / innerWidth } }));
export { country, fmt, plural };

// the app's own sky, ported from vayu (mobile/chrome/skyPalette.ts): the air's level and the hour in, one gradient out.
// colours mix in oklab, so day never turns muddy on its way to night
// the ground is the page's own white here, so the sky has nowhere to end
const PALE = '#F4F6FA', GROUND = '#FFFFFF';
const HORIZON = [
  {
    day: '#6FB8D6',
    night: '#02090F',
    glow: '#9FE8C8',
    nglow: '#86DCC4',
  },
  {
    day: '#7FAEE0',
    night: '#040814',
    glow: '#FCE08C',
    nglow: '#F4C977',
  },
  {
    day: '#8EA6DC',
    night: '#070818',
    glow: '#FFBE85',
    nglow: '#F6A877',
  },
  {
    day: '#A59ACB',
    night: '#0D0716',
    glow: '#FF9F8E',
    nglow: '#F2907F',
  },
  {
    day: '#A98BCB',
    night: '#0F0617',
    glow: '#E9A8EA',
    nglow: '#DC9EE2',
  },
  {
    day: '#B0849A',
    night: '#10040B',
    glow: '#E896AE',
    nglow: '#E58FA8',
  },
] as const;

const LIGHT = [
  { h: 0, d: 1, i: 0.7, s: 36, p: 48 },
  { h: 4, d: 1, i: 0.7, s: 36, p: 48 },
  { h: 5.25, d: 0.85, i: 0.85, s: 36, p: 48 },
  { h: 6.5, d: 0.12, i: 1, s: 24, p: 44 },
  { h: 8.5, d: 0.04, i: 0.72, s: 14, p: 42 },
  { h: 12, d: 0, i: 0.55, s: 8, p: 40 },
  { h: 15, d: 0.04, i: 0.7, s: 12, p: 42 },
  { h: 17.25, d: 0.12, i: 1, s: 22, p: 44 },
  { h: 18.5, d: 0.8, i: 1, s: 34, p: 48 },
  { h: 19.75, d: 0.95, i: 0.85, s: 36, p: 48 },
  { h: 21, d: 1, i: 0.7, s: 36, p: 48 },
  { h: 24, d: 1, i: 0.7, s: 36, p: 48 },
] as const;

const hexRgb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

const toLin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const toByte = (v: number) =>
  Math.round(
    Math.min(
      1,
      Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
    ) * 255,
  );

function oklab(hex: string): number[] {
  const [r, g, b] = hexRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, A, B]: number[]): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return (
    '#' +
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
      .map((v) => toByte(v).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixOk(a: string, b: string, t: number): string {
  const x = oklab(a);
  const y = oklab(b);
  return fromOklab(x.map((v, k) => v + (y[k] - v) * t));
}

function oklch(hex: string): number[] {
  const [L, A, B] = oklab(hex);
  return [
    L,
    Math.hypot(A, B),
    ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  ];
}

const fromOklch = (L: number, C: number, h: number) =>
  fromOklab([
    L,
    C * Math.cos((h * Math.PI) / 180),
    C * Math.sin((h * Math.PI) / 180),
  ]);

const smoothStep = (t: number) => t * t * (3 - 2 * t);
function lightAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let k = 0;
  while (k < LIGHT.length - 2 && LIGHT[k + 1].h <= h) k++;
  const a = LIGHT[k];
  const b = LIGHT[k + 1];
  const t = smoothStep((h - a.h) / (b.h - a.h));
  const at = (x: number, y: number) => x + (y - x) * t;
  const raw = at(a.d, b.d);
  const d = raw < 0.45 ? Math.min(raw, 0.12) : Math.max(raw, 0.78);
  const dark = d >= 0.78;
  return {
    d,
    i: at(a.i, b.i),
    s: dark ? Math.max(at(a.s, b.s), 34) : at(a.s, b.s),
    p: dark ? Math.max(at(a.p, b.p), 48) : at(a.p, b.p),
  };
}

const SLATE = '#3E4A63';
/** A yellow ember mixed straight out of slate turns to mustard: it goes through a dusty rose to a pale gold instead. */
const ROSE = '#8A6670';

/** Night, top to bottom: a near-black zenith that holds, then a long ease into one ember band of the air's hue at the horizon.
 * One power curve from zenith to ember, so there is no stop the eye can catch. */
function nightPoints(
  zen: string,
  glow: string,
  p: number,
): Array<readonly [string, number]> {
  const [, C, h] = oklch(glow);
  const gold = h > 60 && h < 115;
  const ember = gold
    ? fromOklch(0.84, 0.095, h - 6)
    : fromOklch(0.68, Math.min(0.14, C * 1.35), h);
  const end = p - 2;
  const N = 18;
  const out: Array<readonly [string, number]> = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    // Cools into slate first, then warms into the ember: a straight mix of the two goes muddy.
    const cool = mixOk(zen, SLATE, Math.min(1, t / 0.72) ** 1.9);
    const warm = smoothStep(Math.max(0, (t - 0.55) / 0.45));
    const to = gold
      ? mixOk(ROSE, ember, smoothStep(Math.max(0, (t - 0.72) / 0.28)))
      : ember;
    out.push([mixOk(cool, to, warm), end * t]);
  }
  out.push([mixOk(ember, PALE, 0.4), p + 8]);
  return out;
}

function horizonPoints(
  band: number,
  hour: number,
): Array<readonly [string, number]> {
  const c = HORIZON[band];
  const k = lightAt(hour);
  const zen = mixOk(c.day, c.night, k.d);
  if (k.d >= 0.78) {
    const glow = mixOk(PALE, c.nglow, Math.max(k.i, 0.85));
    const sky = nightPoints(zen, glow, k.p + 2);
    return [
      ...sky,
      [mixOk(sky[sky.length - 1][0], PALE, 0.6), 74],
      [GROUND, 90],
    ];
  }
  const glow = mixOk(PALE, c.glow, k.i);
  const line = mixOk(glow, '#FFFFFF', 0.12 + 0.18 * k.d);
  return [
    [zen, 0],
    [mixOk(zen, glow, 0.06), k.s * 0.6],
    [mixOk(zen, glow, 0.24), k.s],
    [line, k.p],
    [glow, k.p + 10],
    [mixOk(glow, PALE, 0.35), 72],
    [GROUND, 86],
  ];
}

/** is the top of this sky dark enough for white text */
export const isNight = (hour: number) => lightAt(hour).d >= 0.78;
export function sky(band: number, hour: number): string {
  const pts = horizonPoints(band, hour), dense = pts.length > 12, steps = dense ? 2 : 6, out: string[] = [];
  for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < steps; j++) {
    const t = j / steps, [c0, p0] = pts[k], [c1, p1] = pts[k + 1];
    out.push(`${mixOk(c0, c1, dense ? t : smoothStep(t))} ${(p0 + (p1 - p0) * t).toFixed(1)}%`);
  }
  return `linear-gradient(180deg, ${out.join(', ')}, ${GROUND} ${pts[pts.length - 1][1]}%)`;
}

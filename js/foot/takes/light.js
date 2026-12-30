// colour by the light: small maths shared by the scene and its deck
export const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const ease = (x) => { x = lim(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
export const mix = (a, b, k) => a + (b - a) * k;
export const rgb = (a, b, k) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k))).join(' ')})`;
export const LEVELS = 24, levelOf = (l) => Math.round(lim((l + .3) / 1.2, 0, 1) * LEVELS), lightOf = (i) => i / LEVELS * 1.2 - .3;
export const tint = (stops, l) => { l = lim(l, -1, 1); let j = 1; while (stops[j][0] < l && j < stops.length - 1) j++; const [a, ca] = stops[j - 1], [b, cb] = stops[j]; return rgb(ca, cb, lim((l - a) / (b - a), 0, 1)); };
export const ramp = (stops) => Array.from({ length: LEVELS + 1 }, (_, i) => tint(stops, lightOf(i)));
// light as size, like a halftone: a dot under the noon sun is nearly twice the size of one at midnight
export const SIZE = Array.from({ length: LEVELS + 1 }, (_, i) => { const l = lightOf(i); return l > 0 ? .86 + .42 * Math.min(1, l / .8) : mix(.66, .86, lim((l + .15) / .15, 0, 1)); });

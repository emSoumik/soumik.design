// colour by the light: small maths shared by the map, the sky and the decks
export const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const ease = (x) => { x = lim(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
export const mix = (a, b, k) => a + (b - a) * k;
export const rgb = (a, b, k) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k))).join(' ')})`;
export const LEVELS = 24, levelOf = (l) => Math.round(lim((l + .3) / 1.2, 0, 1) * LEVELS), lightOf = (i) => i / LEVELS * 1.2 - .3;
export const tint = (stops, l) => { l = lim(l, -1, 1); let j = 1; while (stops[j][0] < l && j < stops.length - 1) j++; const [a, ca] = stops[j - 1], [b, cb] = stops[j]; return rgb(ca, cb, lim((l - a) / (b - a), 0, 1)); };
export const ramp = (stops) => Array.from({ length: LEVELS + 1 }, (_, i) => tint(stops, lightOf(i)));
// a place's colour by how high its sun is
export const FACE = [[-1, [27, 66, 114]], [-.2, [43, 92, 148]], [-.1, [122, 166, 194]], [0, [220, 205, 168]], [.14, [241, 205, 138]], [.45, [251, 210, 106]], [1, [255, 219, 110]]];
// the same on a dark ground, where a deep night blue would sink: only the night end is lifted
const FACE_DARK = [[-1, [112, 150, 214]], [-.2, [126, 164, 222]], [-.1, [154, 188, 220]], ...FACE.slice(3)];
FACE_DARK.dark = true;
export const faceOn = (el) => { const c = (getComputedStyle(el).color.match(/[\d.]+/g) || [0]).map(Number); return c[0] > 128 || /oklch|color\(/.test(getComputedStyle(el).color) && c[0] > .5 && c[0] <= 1 ? FACE_DARK : FACE; };
// and into size, like a halftone: a dot under the noon sun is nearly twice the size of one at midnight
export const SIZE = Array.from({ length: LEVELS + 1 }, (_, i) => { const l = lightOf(i); return l > 0 ? .86 + .42 * Math.min(1, l / .8) : mix(.66, .86, lim((l + .15) / .15, 0, 1)); });
// a place's sky by its sun: the top, the middle and the edge
export const SKY = [
  [[-1, [9, 21, 44]], [-.2, [14, 34, 68]], [-.05, [44, 84, 126]], [-.012, [118, 163, 196]], [.14, [140, 192, 226]], [.4, [104, 178, 230]], [1, [78, 163, 228]]],
  [[-1, [18, 39, 74]], [-.2, [27, 60, 104]], [-.05, [74, 113, 148]], [-.012, [240, 210, 168]], [.14, [246, 222, 178]], [.4, [166, 213, 243]], [1, [146, 204, 243]]],
  [[-1, [35, 66, 111]], [-.2, [52, 92, 138]], [-.05, [204, 146, 106]], [-.012, [244, 176, 114]], [.14, [250, 200, 126]], [.4, [220, 239, 251]], [1, [210, 235, 251]]],
];

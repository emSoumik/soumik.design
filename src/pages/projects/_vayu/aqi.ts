// the us aqi's levels, with the app's colours for each: strip (lines and marks), pill (tint, ink, light)
export const BANDS = [
  { to: 50, name: 'Good', strip: '#5BC98A', line: '#2FB574', tint: '#D9F7E5', ink: '#0E5232', light: '#A5EDC2' },
  { to: 100, name: 'Moderate', strip: '#E9D45A', line: '#E3BC1F', tint: '#FFF6CC', ink: '#5C4600', light: '#FBEB9A' },
  { to: 150, name: 'Unhealthy if sensitive', strip: '#F2A14B', line: '#F2933A', tint: '#FFE7CC', ink: '#733C00', light: '#FFCF94' },
  { to: 200, name: 'Unhealthy', strip: '#E8615A', line: '#E8554D', tint: '#FFDCD7', ink: '#86190F', light: '#FFA79B' },
  { to: 300, name: 'Very unhealthy', strip: '#A35BC4', line: '#A35BC4', tint: '#F0DDF8', ink: '#561F72', light: '#D3A0EA' },
  { to: 999, name: 'Hazardous', strip: '#7A2E45', line: '#7A2E45', tint: '#F0D3DC', ink: '#5E1730', light: '#B4637E' },
];
export const band = (aqi: number) => BANDS.findIndex((b) => aqi <= b.to);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const AT = [30, 78, 125, 168, 245, 340].map((v, i) => [v, rgb(BANDS[i].line)] as const);
/** the colour of the air at any level, sliding between the bands instead of stepping */
export function hue(aqi: number): string {
  let k = 0; while (k < AT.length - 2 && AT[k + 1][0] < aqi) k++;
  const [a, x] = AT[k], [b, y] = AT[k + 1], t = Math.min(1, Math.max(0, (aqi - a) / (b - a)));
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(' ')})`;
}

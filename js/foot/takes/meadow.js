// the meadow's own details: the little flower that marks a country, the same plus shaped stitch as the seam over the footer
// a country: four petals round a yellow middle. `open` adds the corners, for the one you're on
export const PETALS = ['#ffffff', '#f594b8', '#e8412f', '#ffd04a', '#8fb4ff', '#ffffff', '#f5813f'];
export function stitch(g, x, y, c, ink, open) {
  g.fillStyle = ink; g.fillRect(x - c * 1.5, y - c / 2, c * 3, c); g.fillRect(x - c / 2, y - c * 1.5, c, c * 3);
  if (open > .01) { const a = g.globalAlpha; g.globalAlpha = a * open; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + i * c * 1.5 - c / 2, y + j * c * .5 - c / 2, c, c); g.fillRect(x + i * c * .5 - c / 2, y + j * c * 1.5 - c / 2, c, c); } g.globalAlpha = a; }
  g.fillStyle = ink === '#ffd04a' ? '#e2562b' : '#ffc93c'; g.fillRect(x - c / 2, y - c / 2, c, c);
}

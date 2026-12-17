// which look the page ships with. the dev bar (bottom left) flips between them; production uses TAKE.
// 1 cut paper (the base look, in FontPreview.astro) · 2 sticker desk · 3 type collage · 4 doodle + print
export const TAKE = 1;
export const SHOW = (n: number) => import.meta.env.DEV || n === TAKE;
export const TAKES = [
  { n: 1, name: 'Cut paper' },
  { n: 2, name: 'Sticker desk' },
  { n: 3, name: 'Type collage' },
  { n: 4, name: 'Doodle and print' },
];

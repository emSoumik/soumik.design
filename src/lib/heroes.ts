// the picture each hand-built post opens on, for the blog's list to fetch ahead (pages/blog/index.astro)
const mouse = import.meta.glob('../components/blog/touch/img/mouse{,-m}.avif', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const at = (n: string) => mouse[`../components/blog/touch/img/${n}.avif`];
export const ahead: { src: string; tall?: string; small?: string }[] = [
  { src: at('mouse'), small: at('mouse-m') },
  { src: '/assets/blog/bloom/iris.avif', tall: '/assets/blog/bloom/iris-p.avif' },
];

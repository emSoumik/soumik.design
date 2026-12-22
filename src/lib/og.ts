// link previews. the home page (and anything without its own) shows the brand card, a png made by hand:
// rebuild with node _drafts/og/export.mjs (1200×630, under 300KB for WhatsApp).
// every post, project and section gets its own card, drawn at build time from its title (og-card/render.ts,
// served by pages/og/[...path].png.ts), so a new post has one the moment it's written.
// apps cache previews by url, so each card's file name carries a hash of what's on it: change a title, get a new url.
import { createHash } from 'node:crypto';
import { published, day } from './content';
import { PIECES } from '../pages/vault/_prototype/pieces';
import type { Spec, Art, Shot } from './og-card/render';

export interface Card { src: string; width: number; height: number; type: string; alt: string }

export const CARD: Card = {
  src: '/assets/brand/og-card-v3.png',
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'Soumik - Design Engineer Portfolio',
};

// bump when the drawing changes, so every card gets a new url
const VERSION = 7;

// about 230 words a minute, code and components included, rounded up
export const readMinutes = (body = '') => Math.max(1, Math.ceil(body.split(/\s+/).length / 230));

const year = (d: Date) => String(d.getUTCFullYear());

// the product pictures a project's card stands on, picked by hand from its own assets (public/assets/work/<id>/).
// a project without an entry gets the plain poster
const ART: Record<string, Art> = {
  whyclub: {
    src: ['assets/work/whyclub/m-01.webp', 'assets/work/whyclub/m-02.webp', 'assets/work/whyclub/m-03.webp'],
    deck: 'A streetwear label from India. I built all of it, end to end.',
  },
};

// a product with a page of its own gets a launch card instead (see launch() in og-card/render.ts)
const SHOTS: Record<string, Shot> = {
  'font-preview': {
    window: 'assets/work/font-preview/specimen-light.webp',
    icon: 'assets/work/font-preview/icon-light.webp',
    before: 'Press', key: 'space', after: 'on a font.',
    line: 'Quick Look for fonts. Free on macOS.',
    reads: [['.ttf', '#e8412f', '#fff'], ['.otf', '#ffd04a', '#1f1d1b'], ['.ttc', '#2a5bd7', '#fff'], ['.otc', '#f7a8c4', '#1f1d1b'], ['.dfont', '#1f8a3a', '#fff'], ['.woff', '#ff9a5c', '#1f1d1b'], ['.woff2', '#1f1d1b', '#ffd04a']],
  },
};

// every generated card: its page key, the file it lands in, and what it says
export async function cards() {
  const [blog, work] = await Promise.all([published('blog'), published('work')]);
  const specs: [string, string, Spec][] = [
    // posts are numbered in the order they were written: the oldest is no. 1
    ...blog.map((e, i): [string, string, Spec] => [`blog/${e.id}`, `blog/${e.id}`, {
      label: 'blog', section: 'blog', title: e.data.title, deck: e.data.description,
      meta: [day(e.data.date).toLowerCase(), `${readMinutes(e.body)} min read`], issue: `no. ${blog.length - i}`, seed: e.id,
    }]),
    ...work.map((e): [string, string, Spec] => [`projects/${e.id}`, `projects/${e.id}`, {
      label: 'projects', section: 'projects', title: e.data.title, meta: [e.data.kind, year(e.data.date)], seed: e.id, art: ART[e.id], shot: SHOTS[e.id],
    }]),
    ['blog', 'blog', {
      label: 'blog', section: 'blog', title: 'Designing, then building',
      deck: 'Notes on designing things, then building them. Most of them you can play with.',
      meta: [`${blog.length} ${blog.length === 1 ? 'note' : 'notes'}`, 'by soumik halder'], seed: 'blog',
    }],
    ['projects', 'projects', { label: 'projects', section: 'projects', title: 'Projects', meta: [`${work.length} projects`], seed: 'projects' }],
    ['vault', 'vault', { label: 'vault', section: 'vault', title: 'Vault', meta: [`${PIECES.length} pieces`, 'shaders, components, experiments'], seed: 'vault' }],
  ];
  return specs.map(([key, file, spec]) => {
    const v = createHash('sha1').update(JSON.stringify([VERSION, spec])).digest('hex').slice(0, 8);
    return { key, path: `${file}-${v}`, spec };
  });
}

// the card for one page, by key ('blog/<slug>', 'projects/<id>', 'blog', 'projects', 'vault'); the brand card if none
export async function cardFor(key: string): Promise<Card> {
  const c = (await cards()).find((c) => c.key === key);
  if (!c) return CARD;
  const what = c.key.includes('/') ? `${c.spec.title}, ${c.spec.section === 'blog' ? 'a post' : 'a project'} by Soumik Halder` : `${c.spec.title}, by Soumik Halder`;
  return { src: `/og/${c.path}.png`, width: 1200, height: 630, type: 'image/png', alt: what };
}

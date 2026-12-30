// link previews. the home page (and anything without its own) shows the brand card, a png made by hand:
// rebuild with node _drafts/og/export.mjs (1200×630, under 300KB for WhatsApp). it also moves, ending on
// that png: an mp4 for iMessage (og:video) and a gif for the apps that animate one (worker/preview.ts).
// keep the gif under 5MB and under 36M pixels across all frames (47 at 1200×630) for LinkedIn.
// posts, projects and sections have hand-made posters (MADE). the rest get a card drawn at build time from the
// title (og-card/render.ts, served by pages/og/[...path].png.ts), so a new post has one the moment it's written.
// apps cache previews by url, so each card's file name carries a hash of what's on it: change a title, get a new url.
import { createHash } from 'node:crypto';
import { published, day } from './content';
import { PIECES } from '../components/vault/pieces';
import type { Spec, Shot } from './og-card/render';

export interface Card { src: string; width: number; height: number; type: string; alt: string; gif?: string; video?: string }

export const CARD: Card = {
  src: '/assets/brand/og-card-v3.png',
  gif: '/assets/brand/og-card-v4.gif',
  video: '/assets/brand/og-card-v4.mp4',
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

// pages with a hand-made poster (node scripts/cards/make.mjs). the words are drawn into the picture, so a new
// title means drawing it again, under a new file name. anything not listed is generated from its title
const MADE: Record<string, string> = {
  blog: 'blog',
  projects: 'projects',
  vault: 'vault',
  'blog/why-my-portfolio-is-a-garden': 'garden',
  'blog/the-part-you-cant-screenshot': 'grab',
  'projects/vayu': 'vayu',
  'projects/whyclub': 'whyclub',
};

// a product with a page of its own gets a launch card instead (see launch() in og-card/render.ts)
const SHOTS: Record<string, Shot> = {
  'font-preview': {
    mac: 'src/lib/og-card/art/font-preview-mac.webp',
    icon: 'public/assets/work/font-preview/icon-light.webp',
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
      label: 'projects', section: 'projects', title: e.data.title, meta: [e.data.kind, year(e.data.date)], seed: e.id, shot: SHOTS[e.id],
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
  if (MADE[key]) return { src: `/assets/og/${MADE[key]}.jpg`, width: 1200, height: 630, type: 'image/jpeg', alt: what };
  return { src: `/og/${c.path}.png`, width: 1200, height: 630, type: 'image/png', alt: what };
}

// the ones still to be drawn at build time
export const drawn = async () => (await cards()).filter((c) => !MADE[c.key]);

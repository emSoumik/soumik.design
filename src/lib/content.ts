import { getCollection } from 'astro:content';

// drafts are published too, everywhere: they keep their "draft" label on the page, so a reader knows it isn't finished
const showDrafts = true;
// flip to true once blog articles are ready to join sitemap.xml and Google Search; /blog/ itself stays indexed
export const indexBlogPosts = false;

// last real change to the pages that have no frontmatter: the sitemap and their structured data read it. bump on a real edit
export const CHANGED = {
  home: '2026-12-30',
  about: '2026-12-30',
  projects: '2026-12-30',
  blog: '2026-12-30',
  vault: '2026-12-30',
};

export async function published<C extends 'work' | 'blog'>(collection: C) {
  const entries = await getCollection(collection, (e) => showDrafts || !e.data.draft);
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const iso = (d: Date) => d.toISOString().slice(0, 10);

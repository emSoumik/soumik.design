// /sitemap.xml: the pages worth finding, grouped. drafts stay out (their pages are noindex too), so new writing joins when it's finished.
import type { APIRoute } from 'astro';
import { published, iso, indexBlogPosts, CHANGED } from '../lib/content';
import { WRITEUPS } from '../components/vault/pieces';

type Url = [path: string, changed?: Date];
// google ignores these two; other engines may read them
const hint = (path: string): [freq: string, priority: string] =>
  path === '/' ? ['weekly', '1.0']
    : /^\/(about|projects|blog|vault)\/$/.test(path) ? ['monthly', '0.8']
    : path.startsWith('/projects/') ? ['monthly', '0.9']
    : ['yearly', '0.6'];
const at = (d: string) => new Date(d);

export const GET: APIRoute = async ({ site }) => {
  const [work, blog] = await Promise.all([published('work'), published('blog')]);
  const projects = work.filter((e) => !e.data.draft).map((e): Url => [`/projects/${e.id}/`, e.data.updated ?? e.data.date]);
  const posts = indexBlogPosts
    ? blog.filter((e) => !e.data.draft).map((e): Url => [`/blog/${e.id}/`, e.data.updated ?? e.data.date])
    : [];
  const latest = posts.map(([, d]) => d!).sort((a, b) => b.valueOf() - a.valueOf())[0];

  const groups: [name: string, urls: Url[]][] = [
    ['home', [['/', at(CHANGED.home)]]],
    ['about', [['/about/', at(CHANGED.about)]]],
    // reader is a plain page in public/, so it has no entry of its own
    ['projects', [['/projects/', at(CHANGED.projects)], ...projects, ['/projects/reader/', at(CHANGED.projects)]]],
    ['blog', [['/blog/', latest ?? at(CHANGED.blog)], ...posts]],
    ['vault', [['/vault/', at(CHANGED.vault)], ...WRITEUPS.map((slug): Url => [`/vault/${slug}/`, at(CHANGED.vault)])]],
  ];

  const entry = ([path, changed]: Url) =>
    `  <url>\n    <loc>${new URL(path, site)}</loc>\n${changed ? `    <lastmod>${iso(changed)}</lastmod>\n` : ''}    <changefreq>${hint(path)[0]}</changefreq>\n    <priority>${hint(path)[1]}</priority>\n  </url>`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${groups.filter(([, urls]) => urls.length).map(([name, urls]) => `\n  <!-- ${name} -->\n${urls.map(entry).join('\n')}`).join('\n')}

</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

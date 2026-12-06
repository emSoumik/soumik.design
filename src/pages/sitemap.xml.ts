// /sitemap.xml: the pages worth finding, grouped. drafts stay out (their pages are noindex too), so new writing joins when it's finished.
import type { APIRoute } from 'astro';
import { published, iso } from '../lib/content';

type Url = [path: string, changed?: Date];

export const GET: APIRoute = async ({ site }) => {
  const [work, blog] = await Promise.all([published('work'), published('blog')]);
  const projects = work.filter((e) => !e.data.draft).map((e): Url => [`/projects/${e.id}/`, e.data.date]);
  const posts = blog.filter((e) => !e.data.draft).map((e): Url => [`/blog/${e.id}/`, e.data.updated ?? e.data.date]);
  // the blog index changed when its newest or last-edited post did
  const latest = posts.map(([, d]) => d!).sort((a, b) => b.valueOf() - a.valueOf())[0];

  const groups: [name: string, urls: Url[]][] = [
    ['home', [['/']]],
    ['about', [['/about/']]],
    ['projects', projects.length ? [['/projects/'], ...projects] : []],
    ['blog', posts.length ? [['/blog/', latest], ...posts] : []],
    // a piece's own page shows the same wall as /vault/ and files itself under it (its canonical), so only the wall is listed
    ['vault', [['/vault/']]],
  ];

  const entry = ([path, changed]: Url) =>
    `  <url>\n    <loc>${new URL(path, site)}</loc>\n${changed ? `    <lastmod>${iso(changed)}</lastmod>\n` : ''}  </url>`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${groups.filter(([, urls]) => urls.length).map(([name, urls]) => `\n  <!-- ${name} -->\n${urls.map(entry).join('\n')}`).join('\n')}

</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

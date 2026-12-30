// /llms.txt (llmstxt.org): the site in plain markdown for assistants that read it. google ignores it. built from the content,
// so a new project or write-up joins by itself
import type { APIRoute } from 'astro';
import { published } from '../lib/content';
import { PIECES, WRITEUPS } from '../components/vault/pieces';
import { SOCIALS } from '../../js/content.js';

export const GET: APIRoute = async ({ site }) => {
  const work = (await published('work')).filter((e) => !e.data.draft);
  const link = (name: string, path: string, note: string) => `- [${name}](${new URL(path, site)}): ${note}`;
  const about = (e: (typeof work)[number]) => [
    e.data.summary,
    `Role: ${e.data.role}. ${e.data.date.getUTCFullYear()}.`,
    e.data.tags.length ? `Work: ${e.data.tags.join(', ')}.` : '',
    e.data.link ? `Link: ${e.data.link}` : '',
  ].filter(Boolean).join(' ');
  const body = `# Soumik Halder (soumik.design)

> Soumik Halder (Soumik Design) is a Design Engineer working in UX, UI, product and interaction design, based in Bengaluru, India: designing interfaces and writing the code that builds them.

- Name: Soumik Halder
- Also known as: Soumik Design, emSoumik
- Role: Design Engineer
- Based in: Bengaluru, India
- Focus: interface, UI, UX, interaction, product, motion and brand design; frontend development, WebGL and GLSL shaders
- Contact: the address is on [the home page](${new URL('/', site)})

## Pages
The main parts of the site.

${link('Home', '/', 'the portfolio, a pixel garden with the work below it')}
${link('About', '/about/', 'who Soumik is and how to say hi')}
${link('Projects', '/projects/', 'things designed, then built')}
${link('Blog', '/blog/', 'notes on designing things, then building them')}
${link('Vault', '/vault/', 'shaders, components and experiments, each running live')}

## Projects
Each one designed and then built.

${work.map((e) => link(e.data.title, `/projects/${e.id}/`, about(e))).join('\n')}
${link('Reader', '/projects/reader/', 'follows the writers you like, keeps the links you save and reads them to you. Free and open source. Link: https://reader.soumik.design')}

## How things were built
Write-ups with the piece running live on the page.

${PIECES.filter((p) => WRITEUPS.includes(p.slug)).map((p) => link(p.name, `/vault/${p.slug}/`, p.line)).join('\n')}

## Elsewhere
His profiles.

${SOCIALS.filter((s) => !s.href.startsWith('mailto:')).map((s) => `- [${s.label}](${s.href})`).join('\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

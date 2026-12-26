// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// a workers builds run on any branch but main is the dev preview (labs, drafts, dev bars); see wrangler.preview.jsonc
if (process.env.WORKERS_CI_BRANCH && process.env.WORKERS_CI_BRANCH !== 'main') process.env.PUBLIC_PREVIEW = '1';

// the essay lab's film clips aren't cleared. a production build made on this machine must not copy them into dist
const noClips = {
  name: 'no-uncleared-clips', enforce: /** @type {const} */ ('pre'), apply: /** @type {const} */ ('build'),
  /** @param {string} id */
  load: (id) => (!process.env.PUBLIC_PREVIEW && id.includes('/lab/_invisible/media/') ? 'export default ""' : null),
};

export default defineConfig({
  vite: { plugins: [noClips] },
  site: 'https://soumik.design',
  integrations: [mdx()],
  // lossless whitespace, as the hand-written html had it (astro 7's default 'jsx' rules drop spaces between lines)
  compressHTML: true,
  // small stylesheets ride in the html; a page's big one is its own file, cached for good under /_astro/.
  // (the home page's css is hand-inlined in index.astro and stays there)
  build: { inlineStylesheets: 'auto' },
  // its pill sits right on top of the garden's hint and clear button
  devToolbar: { enabled: false },
  // /projects/reader/ is a plain page in public/. the host serves its index.html for the folder; astro dev doesn't
  vite: {
    plugins: [{
      name: 'reader-page-in-dev',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (/^\/projects\/reader\/(\?|$)/.test(req.url)) req.url = req.url.replace('/reader/', '/reader/index.html');
          next();
        });
      },
    }],
  },
  // code blocks sit on the same warm paper as everything else
  markdown: { shikiConfig: { theme: 'github-light' } },
});

<div align="center">

<a href="https://soumik.design">
  <img src="public/assets/brand/og-card.png" alt="soumik.design: the name Soumik in a serif italic, surrounded by pixel flowers, a bee, a butterfly and a snow leopard cub" width="860">
</a>

<br><br>

### soumik.design

the portfolio of Soumik Halder, a design engineer.<br>
a white page, a pixel garden, and some work underneath.

<br>

<a href="https://soumik.design"><kbd>&nbsp;visit the garden&nbsp;</kbd></a>
&nbsp;
<a href="#run-it-locally"><kbd>&nbsp;run it locally&nbsp;</kbd></a>
&nbsp;
<a href="#where-things-live"><kbd>&nbsp;poke around the code&nbsp;</kbd></a>

<br><br>

<img src=".github/readme/garden.svg" alt="a row of pixel flowers from the garden: tulip, poppy, daisy, iris, sunflower, pansy, lavender, cosmos, lily, bluebell" width="860">

</div>

<br>

## what happens when you open it

Tap anywhere and a flower stitches itself in, one pixel at a time. A bee flies over to say hello. Plant a few more and butterflies turn up. Tap a flower that's already there and it turns into the next one of its kind: a ripple runs through it if the new one is the same size, and it fizzes into place if it's bigger or smaller. Everything plays a little music as you go.

Scroll down and the garden hands over to the projects: WhyClub, Vayu and Font Preview.

| | |
|---|---|
| The garden | Cross-stitch flowers on a canvas, drawn in stepped frames like real pixel art. More than a dozen flower families, each with a few colourways, and the garden picks whichever stands apart from its neighbours. |
| The bee and the butterflies | The bee visits flowers and talks. Butterflies arrive once the garden has grown, and keep out of the bee's way. |
| The sound | Synthesized live in D major pentatonic, so any mix of taps comes out sounding like music. |
| The projects | WhyClub: one line on what it is and who made it, a link to the full case study, then five screens in the order you shop, home playing in the middle. Vayu: one walk through the phone app, looping, with the FigBuild film a press away. Font Preview: its Finder and Quick Look demo, looping. WhyClub's screens stand straight on the page, in the same row its case study opens on, so opening it carries them across; Vayu and Font Preview share a stage. Each has a link. In night mode the whole section turns pitch black. |
| Case studies and the blog | Written in MDX at `/projects/` and `/blog/`, in the same paper, ink and type as the garden. The old `/work/` links redirect. Vayu and Font Preview are built by hand instead: Vayu has the live app in three cities on its cover, its earlier versions beside it and its film in a player with chapters, and Font Preview has a working Finder and Quick Look you can drive with the keyboard. |
| The vault | `/vault/`: shaders, components and experiments, one canvas each, every one running live, with a fold that says how it works and why. |
| Night | The sun in the top bar sets the garden into a night valley: the valley develops out of the white page, the sun comes down and lingers on the hills before it sets, then an afterglow and the moon comes up (about 6 s). Then a train crossing the bridge, fireflies, light you plant with a tap. Its code is its own chunk, fetched on idle, and the night is built ahead on idle (its shaders compile in the background), so a press starts it in the next frame. Its music is a synthesized pad, so nothing to download. |

The garden also looks after itself. Plant past 40 (24 on a phone) and, after a little while, the oldest flowers unpick one at a time, several seconds apart, until it's back to 40.

## how it's built

[Astro](https://astro.build) builds it into a plain static site. The home page is still hand-written HTML and CSS with vanilla JavaScript modules, no UI framework; Astro bundles the scripts and adds the case studies and the blog, written in MDX.

- The garden canvas stops drawing completely when nothing is moving.
- Every sound is generated with the Web Audio API. There are no audio files.
- The hand-off from the garden to the projects is a CSS scroll-driven animation, so it runs off the main thread and costs no JavaScript.
- Nothing below the fold loads up front. The projects section mounts as you scroll towards it, and its videos play only while on screen. The vault's shaders start only as they near the screen.
- Images ship as AVIF with WebP as the fallback.

## run it locally

Needs Node 22.23 or newer. From this folder:

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:4321. Edits to the scripts, pages and posts reload the page. `npm run build` makes the real site in `dist/`, and `npm run preview` serves that.

Anything only for your own machine (like the Agentation toolbar or the night's mixer) loads behind `import.meta.env.DEV`, so it never reaches the live site. Load it with `import.meta.glob` rather than a plain `import()`: a file that isn't committed would break the remote build, and glob just finds nothing.

Add `?garden=ink` to the address to see the old watercolour garden, which is still in the repo.

## where things live

```
src/
  pages/
    index.astro         the home page: markup, all its CSS, SEO and social tags
    projects/, blog/    the index pages and the page every case study or post renders into
    vault/              the vault: one canvas per shader, component or experiment
    sitemap.xml.ts      /sitemap.xml, built from every published page
  content/
    work/<slug>/        a case study: index.mdx plus its images
    blog/<slug>/        a post: index.mdx plus its images
  content.config.ts     what a case study's and a post's frontmatter must have
  components/
    Wordmark.astro      the Soumik wordmark with the pixel sunflower
    mdx/                Figure, Video and Screens, usable in any post without importing
    vault/              the vault's board, its pieces and their write-ups
    transitions/        how one page opens into the next
    project/            the film player with chapters, for the hand-built project pages
    fontpreview/        the Font Preview page: desktop/ (MacBook demo), phone/ (small self-playing Mac that expands), Specs + Install (shared), data.ts for its files and copy
  layouts/Base.astro    the head, masthead and footer of every page but home
  components/SiteFoot.astro  the footer of every page, home included (links in the HTML, the world drawn by js/foot/)
  styles/site.css       the reading pages' styles
js/                     the home page's scripts, bundled by Astro as they are
  main.js               wires the page together (start here)
  content.js            copy and links: email, socials, project links, the bee's facts
  feel.js               sound design and haptics
  night/                night mode: index.js mounts it, scene.js tells the story, takes.js how the day turns, world.js draws the valley, sound.js and pad.js are its sound
  foot/                 the footer's world (takes/), and the visit counts it shows (counter/)
  dock/                 the home dock: its highlight, the place you're in, stepping down at the footer
  social/               the profile cards: a window on wide screens, the finder on phones
  loader/               the first visit's loader: the i's sunflower fills in as files land, then takes its place in the name
  tide/                 the scroll from the garden to the projects
  player/               the controls both film players share
  night-wait/           what a slow night shows while it loads: the sundown, sometimes the last train (pick())
  dev/                  the bar for work in progress, on the dev server only
  icons.js              the line icons (socials, copy, arrows)
  garden/
    pixels.js           the pixel garden: planting, growing, the self-clearing loop
    cursor.js           the pastel pixel arrow a mouse gets over the garden, and its click marks
    flora.js            flower and butterfly sprites, with their colourways
    bee.js              the bee
    butterflies.js      the butterflies
    watercolour.js      the old watercolour garden
  companions/
    mochi.js            mochi the cat (switched off for now)
  work/
    work.js             the projects section on the home page
    slideshow.js        the WhyClub screens, as stories in a browser window (the Screens component)
    reel.js             the WhyClub WebGL shaders, used by the vault
public/                 served as is, at the same URLs as always
  assets/
    brand/              favicons, avatar, the link preview card
    fonts/              Allo and the pixel face, whole and as small first-paint cuts
    mochi/              mochi's art
    work/whyclub/       WhyClub screenshots and recordings
    work/vayu/          the Vayu film and its stills, the app walkthrough the home page plays (vy-walk), and the case study's map, icon and font (case/)
    work/font-preview/  Font Preview's demo loop for the home page (fp-demo) and its Quick Look windows
  robots.txt
.github/readme/         the flower strip at the top of this file (not deployed)
wrangler.jsonc           Cloudflare Workers config: serves dist/ as static assets, runs the range worker on videos
worker/index.ts         the range worker (206 partial content for /assets videos) and /api/visits; worker/range.test.mjs tests the range part
public/_headers         cache and security headers for static files
public/_redirects       /work and /projects redirects
```

`_drafts/` holds old prototypes. It's git-ignored and never deployed.

## write a case study or a post

1. Make a folder: `src/content/work/<slug>/` for a case study, `src/content/blog/<slug>/` for a post. The slug becomes the URL (`/projects/<slug>/`, `/blog/<slug>/`). Set `kind: concept` for a concept, or `kind: open source` for a tool, rather than a case study.
2. Put an `index.mdx` in it, and its images next to it. Start from `src/content/work/whyclub/index.mdx`. Both posts on the blog have hand-built pages of their own (`src/pages/blog/`), so don't copy those; a post without one is rendered by `src/pages/blog/[slug].astro`.
3. Fill in the frontmatter. `src/content.config.ts` lists the fields, and the build stops with a clear message if one is missing or wrong.
4. Set `draft: true` while you write. Drafts are published everywhere, production included, with a "draft" label on the page. Remove it, or set it to `false`, when it's finished.

Markdown images (`![alt](./shot.png)`) are optimised automatically. For more, these work in any post without importing:

- `<Figure src={shot} alt="…" caption="…" wide />`: an image from the folder, served as AVIF with a WebP fallback. Import it first: `import shot from './shot.png'`. `phone` keeps a phone screenshot narrow.
- `<Video src="/assets/…/clip.mp4" webm="…" poster="…" alt="…" caption="…" phone />`: a screen recording that plays, muted and looping, while it's on screen, with a button to pause it. With reduced motion, it waits for play.
- `<Screens device="phone" caption="…" />`: the WhyClub screens slideshow.
- `<Phones items={[{ src, alt, caption, video? }]} caption="…" />`: three phone screens side by side (src without extension).
- `<DropPass caption="…" />`: the live drop pass in a browser window, loaded on tap.

`wide` lets a figure run wider than the text, up to the wide width. A published case study called `whyclub`, `vayu` or `font-preview` also gets a link in the home page's projects section.

## common edits

<details>
<summary>Which constant changes what</summary>

<br>

| To change | Edit |
|---|---|
| Email, socials, project links | `js/content.js` |
| Projects section copy | `js/work/work.js` |
| The Vayu and Font Preview pages | `src/pages/projects/_vayu/` (words and links in `copy.ts`), `src/components/fontpreview/FontPreview.astro` (the demo's files, fonts and facts are in `fontpreview/data.ts`) |
| A film's chapters | the `chapters` passed to `Player` (seconds and a name) |
| The first visit's loader (Flower) | `js/loader/flower.js`, its clock and hand-off in `core.js` (`?loader=flower` plays it again) |
| What's in the vault, and what each item says | `src/components/vault/pieces.ts` (the write-ups are in `docs/` beside it) |
| How full the garden gets before old flowers make room | `FULL` in `js/garden/pixels.js` |
| How long a full garden is left alone, and how often the oldest flower then goes | `TEND` in `js/garden/pixels.js` |
| How big the flowers are (CSS px per pixel, phone and desktop) | `CELL` in `js/garden/pixels.js` |
| Which flowers grow, and how often | `KINDS` in `js/garden/pixels.js`. The sprites are in `js/garden/flora.js`. |
| How rare the showpieces are (sunflower, lily) | `SHOW` in `js/garden/pixels.js` |
| How far apart the same flower keeps from itself | `REACH`, `CLOSE`, `APART` and `MEMORY` in `js/garden/pixels.js` |
| What a tapped flower turns into | each family's `forms` in `js/garden/flora.js`. `RIPEN` sets how long growing takes and `TURNS` the two transitions and their lengths (ripple for a same-size head, scatter for a bigger or smaller one). |
| How many butterflies | `FLY_MAX` in `js/main.js` |
| Bring mochi back | set `MOCHI = true` in `js/main.js` |
| How a case study opens from home and the projects list | `transition` in its frontmatter: `window` or `carry` (leave it out for a quiet fade). Mark the element it opens out of with `data-pt-src="<slug>"`; for `carry`, also the picture it becomes with `data-pt-hero="<slug>"` (see `carry.js` there). The transitions themselves are in `src/components/transitions/PageTransitions.astro`. |
| How loud the night's music, nature and train are | `NAT` and `MIX` in `js/night/sound.js`, the track's `gain` in `js/night/music.js`, `LEVEL` in `js/night/train.js`, the pad's `peak` in `js/night/pad.js`. In dev the night shows a mixer to set them by ear (`t` sends a train). |
| How the day turns into night (speed, how the valley comes in, how the day's flowers go) | `TAKE` in `js/night/takes.js`. |
| Which flowers the night grows, their size, brightness and how many | `KIND`, `size()` and `cap()` in `js/night/blooms.js`; pixel size: `size` in `js/night/options.js`. |
| Which train the night plays | `TAKE` in `js/night/train.js` (`crossing`, `tatan` or `glide`; the dev mixer switches them live) |
| The visit counts in the footer | `js/foot/takes/` (the sentence and map). Data from `/api/visits` and `/api/visits/places` in `worker/index.ts` |
| The night's music credit | `MUSIC_CREDIT` in `js/content.js`; the footer shows it only at night. |
| The link preview | Home and 404: `CARD` in `src/lib/og.ts`. `og-card-v3.png` (1200×630, under 300KB) is what most apps show; `og-card-v4.mp4` plays in iMessage (`og:video`) and `og-card-v4.gif` (under 47 frames) replaces the PNG for LinkedIn, Slack and Discord (`worker/preview.ts`). Use new file names when they change, apps cache by URL. Every post, project, `/blog`, `/projects` and `/vault` gets its own card drawn at build time from its title (`src/lib/og-card/render.ts`, served at `/og/…-<hash>.png`): the blog as a plain journal page (number, date and read time in a narrow column, the title in the blog's Allo Display with a pixel flower for its first i, the description under it), projects and the vault as one big stitched word with flowers planted on its letters (a project can give three of its own screens to climb the card instead, a flower on each: `ART` in `src/lib/og.ts`); a new post gets one with no extra step. What each card says is in `cards()` in `src/lib/og.ts`; bump `VERSION` there after changing the drawing. A blog post with a `cover` previews with that cover instead |

</details>

## sound

Planting walks a small melody on a kalimba-like tone. Tapping a flower to change it plays a quick music-box turn when it ripples, or a short bright fizz when it scatters. A growing flower plays a rising run, and its sparkles chime an octave up. Butterflies flutter off with a harp flick, and clearing the garden runs back down the scale.

The speaker button in the top right mutes it, and the page remembers your choice.

At night the sound is the night's own: sparse birds, then crickets, frogs and a gust through the grass, the train as it crosses (a far crossing bell, soft wheels and a low motor hum; the music dips under it), and the licensed track, which plays on the live site once `MUSIC_CREDIT` in `js/content.js` is filled in and the `public/assets/night/music/` line is deleted from `.gitignore` (both, or the track never deploys; until then, and whenever the track can't load, a slow synthesized pad stands in). In dev, `?music=synth` plays the pad, `?music=off` drops the music and `?train=crossing|tatan|glide` picks the train.

## accessibility and motion

- Every animation has a reduced-motion version. With reduced motion on, flowers appear without stitching, butterflies sit still and the scroll effects are off.
- Tap targets are at least 44px.
- The garden canvas is hidden from screen readers. The real content is plain HTML.

## deploy

The site runs on Cloudflare Workers with static assets, connected to this repo through Workers Builds. A push to `main` runs `npm run build` and deploys `dist/` (`wrangler.jsonc` points at it), so it goes live at soumik.design within a minute or so. Other branches get preview URLs, and `_headers` marks `*.workers.dev` hosts `noindex`.

- `public/_headers` sets caching (`/_astro/*` and fonts are immutable for a year, images a day with stale-while-revalidate) and the security headers. It only applies to static files, not to anything the worker answers.
- `public/_redirects` has the `/work` and `/projects` redirects.
- Static assets answer a `Range` request with the whole file and no `Content-Range`, which Safari won't play as video. So `worker/index.ts` runs first for `/assets/*.mp4` and `/assets/*.webm`, returns `206` with the right bytes (streamed, never buffered), and sets its own cache headers (immutable for `name.v2.mp4`-style versioned files). `/api/visits` also runs on the worker: it asks PostHog for the home page's pageviews and unique visitors, caches the answer for 10 minutes and serves the last good one if PostHog fails. It needs two secrets, `npx wrangler secret put POSTHOG_KEY` (a personal API key with Query Read) and `npx wrangler secret put POSTHOG_PROJECT_ID`; for `wrangler dev` put them in `.dev.vars` (git-ignored). Without them it answers 503 and the footer's visit count stays hidden. Everything else never touches the worker. Test it with `npm run build && npx wrangler dev --port 8791`, then `node worker/range.test.mjs`.
- No file in `dist/` can be 25 MiB or more (Cloudflare's limit); keep videos under 20 MB.
- `npm run preview:cf` builds and serves the site locally the way Cloudflare will; `npm run deploy` is the manual route.

<br>

<div align="center">

[soumik.design](https://soumik.design) &nbsp;·&nbsp; [x](https://x.com/soumikkhalder) &nbsp;·&nbsp; [linkedin](https://www.linkedin.com/in/soumik7/) &nbsp;·&nbsp; [email](mailto:soumikhalder026@gmail.com)

<sub>built by hand, one pixel at a time.</sub>

</div>

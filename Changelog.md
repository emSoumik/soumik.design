# Changelog

Chronological engineering log for `soumik.design` (`pixel-portfolio`). Records each problem's root cause, the architectural decisions made and why, and the exact files changed.

---

## 2026-12-06 — Shipped About Page (Margin Take) & `/projects/` Back Link Refinement

### Changes Made
- **About page shipped (`src/components/about/*`, `src/pages/about.astro`, `js/main.js`)**:
  - Extracted shared About modules (`copy.ts`, `Tags.astro`, `tags.ts/css`, `marks.css`, `peek.ts/css`, `AboutMargin.astro`, `margin.ts/css`) into `src/components/about/` and mounted `<AboutMargin />` on `/about/` with `ProfilePage` JSON-LD intact.
  - Restructured Take 1's header on both desktop and mobile into a centered stack (restrained name size, centered `Design engineer, Bengaluru` subtitle, centered focus tags on top, and the `cover` still portrait centered beneath with generous left/right/top negative space instead of the side-angle `live` clip).
  - Brought Take 3's linked problem-statement UX into Take 1: visible red underline on `"the problem statement itself"`, direct right-margin brief on desktop with an animated vertical red rule on hover/focus/pin, and a floating hover-card popover on mobile/tablet that closes on scroll, outside tap, phrase toggle, or `Escape`.
  - Updated the home dock's `[data-about]` click handler in `js/main.js` so production navigates straight to `/about/` (triggering the `me` avatar-to-portrait view transition) while localhost (`DEV`) continues opening `/lab/about/<take>/`.
- **Lab prototype mobile image alignment (`src/pages/lab/_about/V1.astro`, `V2.astro`, `v2.css`, `V3.astro`, `v3.css`, `v3.ts`)**:
  - Pointed `V1.astro` at `AboutMargin.astro` and centered mobile portraits with side/top negative space across `V2` and `V3` (switching `V3` from `live` to `cover`).
- **Site-wide footer visitor counter & instant global map card (`src/components/SiteFoot.astro`, `js/foot/index.js`, `js/foot/visits.js`, `js/foot/counter/places-data.js`, `js/foot/counter/places.js`, `worker/index.ts`)**:
  - Enabled the footer visitor counter (`counter = true` default in `SiteFoot.astro`) across every page (`/about/`, `/projects/`, `/blog/`, `/vault/`, case studies, posts), not just the home page.
  - Added 5-minute `sessionStorage` caching in `visits.js` and `places-data.js` so navigating between pages resolves the counter and world map instantaneously.
  - Upgraded `/api/visits` and `/api/visits/places` in `worker/index.ts` to edge stale-while-revalidate (`ctx.waitUntil` background refresh) and automatic `/api/visits/places` pre-warming whenever `/api/visits` runs.
  - Made the visitor map card open immediately on click with the live visitor headline and a dotted `120:50` aspect-ratio skeleton placeholder while map data loads (plus idle pre-warming on footer mount and an inline `Try again` fallback on failure).
- **`/projects/` back link (`src/pages/projects/index.astro`, `js/work/work.js`)**:
  - Updated label to sentence case (`Back to home`), switched font to `Allo Display` (`ROND 50`, `14.5px`), and anchored it to the far-left margin on wide desktop (`>= 1120px`).

---

## 2026-12-06 — SEO Audit Completion, Blog Sitemap Gating & Entity Graph Upgrade

### Changes Made
- **Blog sitemap & indexing gating (`src/lib/content.ts`, `src/pages/sitemap.xml.ts`, `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`)**:
  - Added `indexBlogPosts = false` in `src/lib/content.ts` so `/blog/` stays listed in `sitemap.xml` and indexable by Google while individual `/blog/<slug>/` articles stay out of `sitemap.xml` and carry `noindex` until ready.
  - Removed the fragile draft-check `noindex` on `/blog/index.astro` so the blog index itself never drops out of search.
- **Remaining SEO audit tickets**:
  - **T-1**: Wrapped the home projects section label (`src/pages/index.astro`, `js/work/work.js`) in `<a href="/projects/">` and marked cloned `aria-hidden` tide posters `inert` (`js/tide/native.js`, `js/tide/kit.js`).
  - **T-8**: Pre-rendered `.hint` bobbing character spans at build time with pure CSS `click`/`tap` switching (`@media (hover: none)`) and `--d:0s` first-paint reveal (`src/pages/index.astro`, `js/main.js`), removing the JS load + 1600ms delay that inflated home LCP. Shifted `.wait` above `.hint` so slow loads never overlap.
  - **T-9**: Trimmed case-study `summary` fields (`whyclub`, `vayu`, `font-preview`) to 138–147 characters so search snippets never truncate.
  - **T-14**: Added `public/assets/brand/avatar-512.png` (512×512) and pointed `PERSON.image` in `src/lib/ld.ts` at it.
- **Entity graph, breadcrumbs & secondary-page speed**:
  - Enriched `PERSON` and `WEBSITE` in `src/lib/ld.ts` (`identifier`, `mainEntityOfPage`, `alternateName` covering `Soumik`, `Soumik Design`, `Soumik Halder Design`, `soumik.design`, `emSoumik`, `soumikkhalder`) and added `BreadcrumbList` + `CollectionPage` JSON-LD in `src/layouts/Base.astro`.
  - Added `type="profile"` Open Graph support for `/about/`, `rel="noopener me"` on top-bar and footer social links (`src/pages/index.astro`, `src/components/SiteFoot.astro`), screen-reader section prefixes (`Projects: ` / `Blog: `) on index `<h1>` tags (`src/styles/site.css`, `src/pages/projects/index.astro`, `src/pages/blog/index.astro`), `/about/*` cache header in `public/_headers`, and updated `public/llms.txt`.
  - Added `fetchpriority="high"` + eager loading for the first three vault cards (`src/pages/vault/_prototype/VaultLab.astro`) and hero poster preload on Vayu (`src/pages/projects/vayu.astro`).
- **Standalone `/projects/` showcase & zero-jump routing (`src/pages/projects/index.astro`, `js/work/work.js`, `js/icons.js`, `src/components/Titles.astro`, `src/components/ReadDock.astro`, `src/pages/projects/{whyclub,vayu,font-preview,[slug]}.astro`, `src/components/Speculation.astro`)**:
  - Replaced the plain list on `/projects/` with `mountWork(section, { standalone: true })` (plus matching semantic SSR HTML and an optically aligned Tabler `left` arrow `back to home` link flush with the `880px` column) so direct/search visits to `/projects/` render the exact designed home-page projects showcase (`h1` → `h2`, WhyClub lineup, Vayu App/Film stage, Font Preview demo, full view transitions).
  - Routed `ReadDock` and case-study back links to `/projects/` so navigating to projects from other pages or tabs lands cleanly at `y = 0` without the `/#projects` hero-then-jump flash, while home keeps its own scrolled projects showcase right below the pixel garden.
- **Seamless night-mode audio fade on scroll (`js/night/sound.js`, `js/night/scene.js`)**:
  - Added a dedicated `scrollGain` stage between `out` and `shelf` in `js/night/sound.js` (covering the licensed track, synth pad + direct reverb sends, and ambient tails without touching `feel.js` UI taps or `feel.muted`) driven by a smoothstep quadratic taper (`scrollY / heroHeight` from `10%` to `78%`) with `setTargetAtTime` smoothing (`0.15s` down / `0.24s` up) and clean zero-snap at `0`. Music dissolves smoothly as you scroll into `#projects` and swells seamlessly back in when returning to the night hero.

---

## 2026-12-06 — Mobile Performance, Night Mode UX, Landing Audio & WhyClub View Transition

### Executive Summary

Diagnosed and fixed seven issues captured across mobile Android Chrome recordings (`night mode lag-compressed.mp4`, `why Club preview card lag-compressed.mp4`), screenshots, and first-visit audio playback:

| Area | Before | After |
|---|---|---|
| Production `tide` scroll bundle | `kit.*.js` **128 KB** (GSAP + ScrollTrigger + ScrollToPlugin + SplitText) loaded at `600 ms` | Standalone `h.*.js` **14 KB** (zero dependencies); GSAP completely tree-shaken from `dist/` |
| Night startup shaders on mobile | 2 WebGL2 contexts + 14 shaders + eager 3rd WebGL2 seam context blocking first frame with zero feedback | 4 critical shaders (`world.js`) settle first while pixel-crescent loader plays; `light.js` (4 core + 4 lazy shaders) finishes during sunset; seam WebGL2 waits until `dark && seen` |
| WhyClub lineup thumbnails (home) | 4 × `784×1696` full-res images loaded eagerly | 4 × responsive `srcset` (`400w` `11–22 KB` AVIF / `13–32 KB` WebP + `784w` fallback) with `loading="lazy"` |
| WhyClub transition alignment | Hardcoded layout-viewport `getBoundingClientRect()` caused ~50 px upward jump onto `SCOPE`/buttons + downward snap on end | UA group keyframes + computed matrices keep both ends in Snapshot Containing Block coordinates (`0 px` snap); duration tightened `640 ms -> 480 ms`; eager landing images |
| Clear Garden UX & cream pill | Cream `--nt-veil` backdrop leaked behind bottom pills on day/night switch; duplicate button jumped from bottom (day) to top-left (night) | Single unified transparent top-left `#clear` across day and night; `--nt-veil` pill removed; contextual 75%-full hint popover (`#clear-tip`) |
| Landing & first-click audio | Auto-blooming opening flowers queued up to 4 overlapping `onStitch` notes behind Web Audio unlock, plus `#hint` double-fired `feel.tap()` | Opening-field flowers stay silent; `sound()` coalesces to a single non-background callback during `ctx.resume()` with a `350 ms` staleness guard; `#hint` excluded from generic button tap |
| Night scroll flicker | `window.resize` from mobile URL-bar show/hide resized canvases (`100lvh` vs `100svh`), tore down FBOs, and re-sowed 2,600+ grass blades mid-scroll | All night layers anchored to `.hero` (`100svh`), coarse height-only resizes `< 160 px` ignored, resizes debounced `150 ms` and deferred while scrolled past the hero |

---

### 1. Landing Audio Overlap & Double-Sound on First Tap

#### Symptom
On initial landing, the first click or tap triggered a burst of overlapping notes simultaneously instead of a single clean response, and tapping the bottom hint pill played both a generic button tap and a flower-growth note.

#### Root Cause
1. **`js/garden/pixels.js`**: `plantField()` created the initial auto-blooming field through `add()`, which fired `opts.onStitch?.(...)` on every stitch cell of every opening flower while `AudioContext` was still `suspended` before the user's first gesture.
2. **`js/feel.js`**: `sound(fn, w = 0)` buffered up to `waiting < 4` queued callbacks onto `ctx.resume()`. On the first tap, all 4 queued opening-flower stitch callbacks plus the user's own tap sound fired simultaneously at `ctx.currentTime + 0.04`.
3. **`js/main.js`**: The global click handler played `feel.tap()` for every `a, button` except `.mo, #snd, #clear, #night` — omitting `#hint`, whose own click handler plants a flower and plays a stitch/plant note.

#### Decision & Reasoning
- **Mark opening-field flowers explicitly (`opening = true`) rather than silencing `onStitch` for a fixed timeout.** A timer is brittle across slow devices and reduced-motion loads; tagging the flower struct guarantees user-planted flowers always sound immediately even if planted during the opening bloom, while decorative auto-blooming flowers never pollute the audio queue.
- **Replace the 4-slot resume queue with single-slot coalescing that drops `w === 0` background ornaments.** When a browser is unlocking Web Audio on the first user gesture, only the triggering user action (`w > 0`) should play once `ctx.resume()` resolves, and only if unlock finishes within `350 ms` (so a delayed unlock never plays a stale note).
- **Exclude `#hint` from global `feel.tap()`.** Every action button that owns its own bespoke sound (`#snd`, `#clear`, `#night`, `#hint`) should emit one clear sound rather than stacking a generic click underneath.

#### Changes Made
- `js/garden/pixels.js`:
  - Added `opening = false` parameter to `add()` and stored `opening` on each flower record; passed `true` from `plantField()`.
  - Gated `opts.onStitch?.(...)` inside the animation step loop behind `if (!f.opening)`.
  - Exposed `count: () => live.length` and `cap` on the returned `api` object (also used by the 75%-full Clear Garden hint).
- `js/feel.js`:
  - Replaced `waiting` counter (`waiting < 4`) in `sound(fn, w = 0)` with a single `pending = { fn, w, at }` slot.
  - Background sounds (`!w`) return immediately while `ctx.state !== 'running'`; resumed callbacks older than `350 ms` are discarded.
- `js/main.js`:
  - Added `#hint` to the global `feel.tap()` exclusion selector: `!e.target.closest('.mo, #snd, #clear, #night, #hint')`.

---

### 2. Cream Pill Artifact Removal & Unified Top-Left "Clear Garden" + 75%-Full Hint

#### Symptom
1. Returning from night mode (or during dusk drift) showed an opaque cream pill background (`rgba(255, 250, 238, 0.72)`) behind the bottom hint and Clear Garden buttons over the meadow.
2. "Clear Garden" lived at the bottom during daytime, vanished on night entry, and reappeared as a completely separate DOM button (`.nt5-clear`) in the top-left at night — making the control unpredictable and visually cluttered on mobile.

#### Root Cause
1. **`js/night/scene.js`**: Painted `--nt-veil` (`rgba(255, 250, 238, ...)`) onto `:root.nt5-drift .hero :is(.hint, .clear)` and left `--nt-veil` styles active during dusk/dawn transitions; meanwhile both `core.js` and `scene.js` applied `:root.nt-on .hero .ui * { transition: color .7s steps(5), background-color .7s steps(5) !important; }`, trapping the cream background across state transitions.
2. **`src/pages/index.astro` + `js/night/scene.js` + `js/night/core.js`**: Two separate buttons existed (`#clear` in `.hero .ui` bottom and `.nt5-clear` injected into `.hero .top` by `scene.js`), and `core.js` hid `.hero .clear` under `:root.nt-dark`.

#### Decision & Reasoning
- **Remove `--nt-veil` completely and use a subtle `text-shadow` for legibility over the meadow.** Transparent text + crisp pixel icon matches the rest of the garden UI and prevents an opaque cream capsule from ever leaking over grass or flowers.
- **Unify Day and Night onto a single `#clear` button in `.top > .tr-l` via a `clearCtrl` bridge.** Spatial consistency ("same control, same corner in both modes") removes cognitive friction and eliminates duplicate DOM + CSS. Keeping `#clear` hidden until the user has planted at least 3 flowers (`CLEAR_AT = 3`, rather than showing it automatically after the opening field finishes via `grown()`) keeps the hero calm on first load.
- **Add a subtle contextual popover (`#clear-tip`) at 75% garden capacity.** Because `#clear` sits quietly in the top-left corner, users filling the meadow get a gentle one-time nudge (`"garden's full — clear for fresh soil"`, `"meadow's full — clear to plant more"` at night) when reaching `Math.ceil(cap * 0.75)` flowers. It auto-dismisses after `4.5 s`, on scroll, or when `#clear` is tapped, and resets after clearing.
- **Scope `:root.nt-on` color transitions away from `* !important`.** Targeting explicit elements (`.mark`, `.cw`, `.top .snd`, `.top .clear`) preserves smooth stepped palette shifts without hijacking button hover/popover/loader transitions.

#### Changes Made
- `src/pages/index.astro`:
  - Changed `.top` to `justify-content: space-between` and wrapped `#clear` + `#clear-tip` inside `.top > .tr-l`.
  - Styled `#clear` consistently in `.top` (transparent background, `44 px` tap target, dark-mode shovel handle palette, mobile compact spacing) and styled `#clear-tip` with day and `:root.nt-dark` tokens plus reduced-motion fallback.
  - Adjusted mobile `.hint` / `.wait` bottom offset cleanly now that `#clear` no longer sits beneath `.hint`.
- `js/main.js`:
  - Removed `showClear()` from `grown()`.
  - Added `CLEAR_AT = 3`, `hideClearTip()`, `maybeHintClear()`, and `clearCtrl` (`claim`, `release`, `show`, `hint`, `resetHint`), wired into `mountNight(..., { clear: clearCtrl })`.
  - Day planting reveals `#clear` at `sinceClear >= 3` and triggers `maybeHintClear()` at `garden.count() >= Math.ceil(garden.cap() * 0.75)`.
- `js/night/flowers.js`:
  - Exposed `cap` on the returned meadow flowers API.
- `js/night/scene.js`:
  - Removed `--nt-veil` CSS rules and all `--nt-veil` `:root` style mutations.
  - Removed the duplicate `.nt5-clear` DOM button and its CSS rules; delegated night clearing and the 75% meadow-full hint to `cfg.clear` (`clearCtrl`).
  - Scoped `:root.nt-on` transitions away from `.hero .ui * !important`, kept `:root.nt5-drift .hero :is(.hint, .clear)` transparent with soft text-shadow, and faded `.hero .hint` immediately on `:root.nt-on`.
- `js/night/core.js`:
  - Removed `.hero .clear` from `:root.nt-dark`'s hide rule (only hides `.hero .hint`).
  - Replaced `:root.nt-on .hero .ui * !important` with explicit selectors.

---

### 3. Fast Progressive Night Mode Startup & Pixel-Crescent Loading Cue

#### Symptom
Tapping the moon button on mobile produced a multi-second dead freeze with no visual feedback before the sunset started.

#### Root Cause
1. **`js/main.js`**: On mobile (`touch`), the `load` handler called `buildNight(m)` eagerly after 1.5 s — either stalling initial mobile load/scroll with WebGL2 compilation, or (when tapped early) hitting a cold `Promise.all([world.settle(), light.settle()])` barrier with no UI feedback.
2. **`js/night/index.js`**: Blocked `scene.ready()` on BOTH `world.settle()` AND `light.settle()` together, AND synchronously called `blooms()` (which initialized a **3rd WebGL2 context** for the daytime-invisible night seam!) on startup.
3. **`js/night/gl.js` & `js/night/world.js`**: `createGL()` eagerly compiled and warmed the 13-tap `DOWN` and 9-tap `UP` bloom shaders even on `world.js` (which never uses bloom), and `world.js` compiled `STITCH_FS` (only used by desktop drift) upfront.
4. **`js/night/light.js`**: Compiled 4 late-night shaders (`LUX_FS`, `STREAK_FS`, `METEOR_FS`, `COMET_FS`) upfront via `G.program(..., { optional: true })` and allocated full half-float FBOs + 6-level bloom mip chains on startup before night was ever dark enough to show them.

#### Decision & Reasoning
- **Never spin up WebGL2 unsolicited on mobile.** On touch devices, `ahead()` only prefetches the JS module on deep idle (`4.2 s` + `whenStill`) so initial hero scrolling and flower planting never contend with GPU driver compilation. Desktops keep quiet background warming after `2.2 s + 2.0 s` idle.
- **Split shader compilation into two progressive waves.** The sunset (`s: 0 -> ~10`) only needs `world.js` (`COPY`, `SKY`, `GARD`, `GRASS` — 4 shaders total). Decoupling `world.settle()` from `light.settle()` lets dusk start immediately once those 4 shaders finish, while `light.js`'s 4 core shaders (`GLOW`, `STAR`, `COMP`, `BLOOM`) compile in parallel during the sunset and its 4 late-night effect shaders (`LUX`, `STREAK`, `METEOR`, `COMET`) compile lazily on first use.
- **Defer `light.js` FBO / bloom chain allocation until `open()` or `s >= EVE - 1.4`, and defer `seam.js` `blooms()` until BOTH `dark && seen`.** Eliminates gigabytes of wasted mobile VRAM and a 3rd WebGL2 context on startup.
- **Give immediate tactile loading feedback via a pixel-crescent loader (`.nt-wait`) + warm dusk wash (`.nt-dusk-wash`).** Designed in the exact visual language of the existing pixel-flower `.wait` loader: on a cold press, `#night[aria-busy="true"]` pulses softly, a subtle dusk gradient wash fades in, and an 11×11 pixel crescent moon stitches pixel-by-pixel with 3 twinkling pixel stars and `"gathering the evening…"` copy — handing off cleanly (`"dusk is here."`) on the first rendered WebGL frame (`prefers-reduced-motion` shows static crescent + opacity fade).

#### Changes Made
- `src/pages/index.astro`:
  - Added `.nt-dusk-wash` backdrop element and `#nt-wait` pixel-crescent SVG loader markup + CSS animations + `#night[aria-busy="true"]` pulse + full `prefers-reduced-motion` rules.
- `js/main.js`:
  - Stopped eager WebGL2 pre-compilation on touch devices (JS chunk prefetch only at `4.2 s` + `whenStill`).
  - Added `setNightLoading(on, handoff)` controlling `.nt-loading` / `.nt-loaded` / `aria-busy` and passed `onLoading: setNightLoading` to `mountNight`.
- `js/night/index.js`:
  - Decoupled `world.settle()` from `light.settle()`: `world.settle()` immediately invokes `scene.ready()`, then chains `light.settle().then(() => scene.lightReady(), lost)`.
  - Removed eager daytime `blooms()` call.
  - Cleared loading state (`onLoading?.(false)`) and released `clearCtrl` on context loss (`lost()`).
- `js/night/gl.js`:
  - Added `{ bloom = false }` option to `createGL()` so `DOWN` and `UP` bloom shaders only compile on contexts that use bloom (`light.js`), dropping `world.js` from 7 shaders to 4.
- `js/night/world.js`:
  - Made `STITCH` truly lazy-compiled on first `stitch()` call (desktop drift only).
- `js/night/light.js`:
  - Passed `{ bloom: true }` to `createGL(canvas, { bloom: true })`.
  - Converted `LUX`, `STREAK`, `METEOR`, and `COMET` from eager `G.program` calls to true lazy compilation on first use.
  - Deferred `sceneT` + bloom chain allocation until `open()` or `s >= EVE - 1.4` and guarded `clear()` against zero-size canvases.
- `js/night/scene.js`:
  - Separated `gl` (world ready) from `lightOk` / `lightSized`, exposed `lightReady()` and `isReady()`, fired `cfg.onLoading?.(true)` on cold `toggle(true)` while `!gl`, and fired `cfg.onLoading?.(false, true)` on the first live WebGL frame.
- `js/night/seam.js`:
  - Deferred `blooms()` WebGL2 initialization until BOTH `dark && seen` (when the user actually scrolls down toward the seam at night).

---

### 4. Night Mode Mobile Scroll Flicker Elimination

#### Symptom
Around the 15-second mark of `night mode lag-compressed.mp4`, scrolling up and down on Android Chrome in night mode caused severe flickering: the night canvas briefly flashed blank/shifted and grass/flowers stuttered.

#### Root Cause
1. **`js/night/core.js`, `js/night/world.js`, `js/night/light.js`, `js/night/scene.js`, `js/night/seam.js`**: Sized night canvases to `window.innerHeight` (which changes dynamically as Android Chrome's URL bar hides/shows between `100svh` and `100lvh`) instead of `.hero`'s stable `100svh` box.
2. **Unguarded `window.resize` listeners**: Every URL-bar toggle fired `resize` synchronously mid-scroll, resizing canvas backing stores (clearing WebGL canvases to transparent black), recreating half-float FBOs, and re-sowing 2,600+ instanced grass blades on the main thread.
3. **`js/night/seam.js`**: Wrote `--ns-dusk` on `document.documentElement` every scroll frame even when unchanged, and ran scroll listeners when off-screen.

#### Decision & Reasoning
- **Anchor every night canvas, stage height, and `away()` threshold to `.hero`'s `clientWidth × clientHeight` (`100svh`).** `.hero` already uses `height: 100svh` so its physical size does not thrash when mobile browser chrome collapses/expands.
- **Ignore coarse-pointer height-only resizes `< 160 px` and debounce genuine resizes by `150 ms` (deferring them while `away()`).** Real orientation changes or desktop window resizes still re-layout cleanly, while mobile URL-bar jitter produces zero canvas reallocations and zero frame clears.
- **Cache `--ns-dusk` string before mutating `:root.style`.** Prevents redundant root style invalidations on every scroll frame.

#### Changes Made
- `js/night/core.js`, `js/night/world.js`, `js/night/light.js`, `js/night/scene.js`:
  - Added `boxSize()` reading `.hero`'s `clientWidth`/`clientHeight` with `innerWidth`/`innerHeight` fallback.
  - Guarded `window.resize` against coarse-pointer height-only changes `< 160 px` + `150 ms` debounce.
  - In `scene.js`, anchored `N.stage.style.height`, `X.W`/`X.H`, and `away()` to `.hero`, and added `needResize` so resizes occurring while scrolled past the hero apply cleanly upon return.
- `js/night/seam.js`:
  - Guarded `window.resize` against coarse height-only changes + `150 ms` debounce.
  - Gated scroll listener on `dark && seen` and cached `lastDusk` before writing `--ns-dusk`.

---

### 5. Initial Page Scroll Stall & `#projects` Scroll Smoothness

#### Symptom
In `why Club preview card lag-compressed.mp4`, scrolling down right after landing felt stuck/stalled for ~1 second, and scrolling between WhyClub, Vayu, and Font Preview felt choppy with jittery progress-linked animations on mobile.

#### Root Cause
1. **`js/tide/index.js` + `js/tide/kit.js`**: `mountTide()` fired `go()` at `requestIdleCallback(..., { timeout: 600 })` — immediately pulling in `kit.*.js` (**128 KB**: GSAP + `ScrollTrigger` + `ScrollToPlugin` + `SplitText`) AND forcing `mountWork()` (`51 KB` `work.js` + `39 KB` `skullet`), completely bypassing `js/main.js`'s `5.2 s` idle deferral and blocking the user's very first scroll gesture!
2. **`js/tide/h.js`**: The production take (`h`) never used GSAP `ScrollTrigger` at all — it only imported `kit.js` for `SplitText`, `ScrollToPlugin`, and `life()` — yet it generated up to 120-step CSS `@keyframes` per line, attached ~15 per-project `view-timeline` rails on mobile (which bounce backwards whenever the mobile URL bar resizes), and animated `clip-path` over looping `<video>` stages.
3. **`js/work/work.js`**: Loaded 4 full-resolution `784×1696` images for WhyClub's tiny `~65–150 px` lineup thumbnails without `srcset` or `loading="lazy"`.
4. **`js/work/ship.js`**: Called `fits()` mid-scroll when `tide:ship` fired, synchronously cloning `h2`, appending it to the DOM, reading `offsetHeight`, and removing it.

#### Decision & Reasoning
- **Create `js/tide/native.js` — a zero-dependency replacement for `kit.js` used by production `h.js`, and keep `d.js`/`e.js`/`kit.js` dev-only.** Implementing Range-based visual line grouping (`splitLines`) in ~65 lines of vanilla DOM + native `window.scrollTo({ behavior: 'smooth' })` completely eliminates **128 KB of GSAP** from the production build (`h.*.js` is **14 KB** self-contained with zero imports!). Measuring existing browser line breaks via `Range.getBoundingClientRect()` before mutating preserves `<br>`, `<em>` styling, kerning, and `text-wrap: balance`.
- **Defer `mountTide()` until scroll intent (`IntersectionObserver` with `75%` bottom margin on `#projects`), dock click, or deep idle (`5.4 s` after `load`).** Hero load and the visitor's initial scroll gesture now contend with zero `#projects` or `tide` work.
- **Split desktop vs. mobile behavior in `h.js`, cut keyframe densities 3–5×, and replace `<video>` `clip-path` with compositor-only `opacity` + `transform`.** On desktop, `h.js` keeps full per-project scroll-driven choreography (`28`/`16` keyframes — visually identical, ~4× smaller stylesheet). On mobile, `h.js` keeps the signature opener poster transition + `ship.js` handoff (via a new `tide-open` class) while letting `work.js`'s enter-once `IntersectionObserver` reveal WhyClub, Vayu, and Font Preview smoothly without backward bounce or partial mid-stack phone states when tapping WhyClub.
- **Generate `400w` `.s.avif` / `.s.webp` renditions for `m-02` and `m-04` (matching existing `m-03.s` and `m-cart.s`) and wire responsive `srcset` + `loading="lazy"`.** Cuts WhyClub lineup texture decode memory by ~4× on mobile.
- **Cache `ship.js` `fits()` off-scroll after `document.fonts.ready` (invalidated on `innerWidth` change).** Eliminates synchronous layout thrash mid-scroll.

#### Changes Made
- **New** `js/tide/native.js`: Zero-dependency `splitLines`, `poster`, `landLines`, `stage`, `sample`, `track`, `EASE`, `life` (native smooth `to()`, no `ScrollTrigger.refresh()`).
- `js/tide/h.js`:
  - Switched imports from `./kit.js` to `./native.js`.
  - Reduced `sample()` step counts (`120 -> 28`, `96 -> 28`, `48 -> 16`, `24 -> 12`).
  - Replaced `<video>` `clip-path` animation with `opacity` + `translateY` + `scale`.
  - Scoped per-project `view-timeline` rails + `tide-own` / `tk-calm` to `desk` only; added `tide-open` for the opener on both desktop and mobile.
- `js/tide/index.js`:
  - Guarded dev takes `d` and `e` under `import.meta.env.DEV` so Vite tree-shakes `kit.js` out of production builds.
  - Added `:root.tide-open .wk-armed .wk-open [data-wk-r]` CSS rule.
  - Replaced `timeout: 600` idle load with `IntersectionObserver` (`rootMargin: '0px 0px 75% 0px'`), click-triggered `go()` inside `to()`, and `5.4 s` post-load idle fallback (skipped on Save-Data / 2G).
- **New assets**: `public/assets/work/whyclub/m-02.s.avif` (15 KB), `m-02.s.webp` (17 KB), `m-04.s.avif` (22 KB), `m-04.s.webp` (32 KB) (`400×865`, matching `m-03.s` and `m-cart.s`).
- `js/work/work.js`: Added responsive `srcset` (`400w`, `784w`), `sizes="(max-width: 640px) 22vw, 150px"`, and `loading="lazy"` to WhyClub lineup `pic()` images.
- `js/work/ship.js`: Cached `fits()` off-scroll via `document.fonts.ready` + `requestIdleCallback` (invalidated on `innerWidth` resize), and updated `ownsOpen()` to recognize both `tide-own` and `tide-open`.

---

### 6. WhyClub Case Study View Transition Alignment, Ghosting & Media Timing

#### Symptom
In `why Club preview card lag-compressed.mp4`, tapping "Read the case study" on WhyClub caused all 5 flying phone screens to jump ~50 px too high (overlapping the case study's `SCOPE` / metadata area), show blank/ghosted frames during the 640 ms flight, and visibly snap ~50 px down once the transition finished. Closing back to Home briefly left returning labels overlapping the Vayu section.

#### Root Cause
1. **Snapshot Containing Block vs. Layout Viewport mismatch (`PageTransitions.astro:290-298`)**: `fly(pairs)` manually animated `::view-transition-group(pt-ph-*)` using raw `getBoundingClientRect()` coordinates (`a.y`, `r.top`). On Android Chrome with the address bar visible, the `::view-transition` Snapshot Containing Block includes the top browser controls (~56 px), whereas `getBoundingClientRect()` is relative to the layout viewport below the URL bar. Meanwhile, Chrome's native UA animations on `pt-nm-*` (names) included the Snapshot Containing Block offset — causing the 5 phones to fly ~56 px above their names and snap down when the transition tore down.
2. **Mid-flight layout shift (`Opening.astro:315, 526-532`)**: `Opening.astro`'s inline script ran before `#pt-dock` (`.rdock`) was parsed (`dock === null`, guessing `innerHeight - 80`). Then `DOMContentLoaded` and `document.fonts.ready` called `remeasure()` *during* the view transition, moving the real DOM phones underneath the in-flight snapshots.
3. **Lazy landing images (`Screen.astro` + `Opening.astro`)**: The 4 opening `.floats` screens had `loading="lazy"`, delaying image decode until after the view-transition snapshot capture.
4. **Slow crossfade & ink-overflow shadow (`transitions.css`)**: `::view-transition-new(*.pt-ph)` crossfaded over the full `640 ms` (ghosting the looping `Home` video), closing `pt-nm` labels stayed opaque for the whole flight, and the `50 px` blur drop-shadow expanded each mobile phone's snapshot texture bounds.

#### Decision & Reasoning
- **Compute `fly(pairs)` directly from Chrome's UA `::view-transition-group` keyframes and computed matrix — invariant to both Snapshot Containing Block offset and `transform-origin`.** Removing `animation: none` and `transform-origin: 0 0` from `transitions.css` lets Chrome populate each group's UA animation (`-ua-view-transition-group-anim-pt-ph-*`) with the exact Snapshot Containing Block geometry of BOTH the old page (even if the URL bar state changed across navigation!) and the new page. Inside `vt.ready`, `fly()` reads `kf[0]`, cancels the UA animation (preventing mid-flight `width`/`scale` quadratic bloat), reads `getComputedStyle(root, pseudo)` (`width`, `height`, `transformOrigin`, `transform`), converts the start box into a constant-size transform matrix using the exact `(ox, oy)` origin formula, and animates purely on `transform` to Chrome's exact UA end matrix (`0.00 px` snap on start and end). Includes a `scbX`/`scbY` fallback if a browser does not expose UA animations via `document.getAnimations()`.
- **Pre-measure synchronously on `pagereveal` once `#pt-dock` exists (`window.__ptPrep`) and defer `DOMContentLoaded` / `fonts.ready` `remeasure()` until `window.__pt` settles.** Guarantees the captured new snapshot matches the real post-dock layout and never shifts mid-flight.
- **Eager-load the 4 opening `.floats` screens (`eager` prop on `Screen.astro`)** while keeping below-the-fold `.tiles` and `.still` images lazy.
- **Tighten `lineup` duration (`640 ms -> 480 ms`), shorten `::view-transition-new(*.pt-ph)` settle to `180 ms`, fade closing labels in `180 ms`, and drop the `50 px` soft blur shadow during mobile view-transition capture** (keeping the crisp 2-ring phone bezel).

#### Changes Made
- `src/components/transitions/PageTransitions.astro`:
  - Invoked `window.__ptPrep?.()` before `lineup(t.slug)` in `pagereveal` so `Opening.astro` measures with `.rdock` present before snapshot capture.
  - Rewrote `fly(pairs)` to read UA group keyframes + computed matrix + `transformOrigin` in Snapshot Containing Block coordinates, cancel the UA width/height animation, animate `transform` only over `480 ms`, and guard against non-finite values.
- `src/components/transitions/transitions.css`:
  - Removed `animation: none; transform-origin: 0 0;` from `::view-transition-group(*.pt-ph)`; set `480 ms` duration on `*.pt-ph` and `*.pt-nm`, `180 ms` old-root fade, `440 ms` new-root lift.
  - Shortened `::view-transition-new(*.pt-ph)` fade-in to `180 ms` and `*.pt-nm` to `240 ms`; added `close`-direction `180 ms` fade-out on old `*.pt-nm` labels.
  - Dropped the 3rd `50 px` drop-shadow layer on mobile (`<= 640 px`) during `html.pt-leaving` / `html[data-pt="lineup"]`.
- `src/pages/projects/_prototype-whyclub/Screen.astro`:
  - Added `eager?: boolean` prop setting `loading="eager"` and `fetchpriority="high"` when enabled.
- `src/pages/projects/_prototype-whyclub/Opening.astro`:
  - Passed `eager` to the 4 opening `.floats` `<Screen>` instances.
  - Registered `window.__ptPrep` and deferred `DOMContentLoaded` / `document.fonts.ready` `remeasure()` until `window.__pt` resolves during an active `lineup` transition (with a `force` flag to prevent microtask re-entry).

---

### Pre-Existing Uncommitted Worktree Changes Preserved Untouched

The following in-progress changes present in the repository before this work were left completely intact:
- `js/foot/index.js` & `src/components/SiteFoot.astro` (footer comet glint updates)
- `js/main.js` (dev-only `/lab/about/` redirect inside `[data-about]` click handler)
- `src/components/transitions/PageTransitions.astro` & `src/components/transitions/transitions.css` (`me` avatar-to-portrait transition for `/about/` and `/lab/about/`)
- Untracked directories: `public/assets/about/`, `src/pages/lab/_about/`, `src/pages/lab/about/`

### Verification

- `npm run build` (`astro build`) succeeded cleanly (`15 page(s) built in 2.56s`, zero errors/warnings).
- Bundle audit confirmed:
  - `dist/_astro/kit.*.js` (128 KB GSAP) is **no longer emitted** in production `dist/`.
  - `dist/_astro/h.DEeVZXRM.js` is **14 KB** self-contained with zero external imports.
  - `dist/assets/work/whyclub/{m-02,m-04,m-03,m-cart}.s.{avif,webp}` are present (`11–22 KB` AVIF).
- Headless Chrome verification against `astro preview` confirmed zero runtime/console errors across initial load, daytime garden click planting (flowers grow, dock tucks, `#clear` reveals at 3 plants), `#projects` scroll (`work.js` + native `tide/h.js` + responsive `srcset`), night mode toggle (zero `--nt-veil` or `.nt5-clear`), and Home -> `/projects/whyclub/` view transition (`__ptPrep` active, all 4 `.floats` screens `loading="eager"` and decoded).

---

## 2026-12-06 — WhyClub Continuous View Transitions, Layout Shift Fixes & Night Mode Audio

### 1. Continuous WhyClub View Transitions & Viewer Continuity (Next.js + Aave Pattern)

#### Symptom
1. Clicking **Read the case study** on WhyClub (or navigating back and clicking through again) caused all five WhyClub phone screens to flash blank white rectangles during the cross-document view transition, refill sequentially over ~2 s on slower networks, and restart the center `Home` video from `0.0 s`.
2. Opening a screen in the WhyClub `Viewer` lightbox showed a brief empty frame while `data-full` decoded, and set `nv.currentTime = v.currentTime` before `loadedmetadata` (silently resetting the video to `0.0 s`).
3. Daytime flower planting threw a TDZ `ReferenceError` (`Cannot access 'cap' before initialization`) in `js/garden/pixels.js` after exposing `cap` on `api`.

#### Root Cause
1. **Cross-document media reload (`PageTransitions.astro`, `work.js`, `Screen.astro`)**: Home's WhyClub lineup loads `400w` `.s.avif` thumbnails while `/projects/whyclub/` loads `784w` `.avif` images and a `preload="none"` `<video>`. On `pagereveal`, Chrome captured `::view-transition-new(pt-ph-*)` before the full-res images/video decoded, crossfading from the crisp old phone into a white `.glass` box.
2. **`srcset` density scaling + 9-arg `canvas.drawImage`**: On `<picture><source srcset="... 400w" sizes="150px">`, Chromium reports `img.naturalWidth` scaled by the image density (`~150`), whereas 9-argument `ctx.drawImage(img, sx, sy, sw, sh, ...)` crops in true bitmap pixels (`400×865`), zooming 2.67× into the top-left corner of side phones during snapshots.
3. **Prerender `.rise` race (`Opening.astro`)**: `startRise()` ran synchronously during Speculation Rules prerendering before `pagereveal` set `html.pt-landed`, priming a redundant entrance animation.
4. **TDZ ordering (`js/garden/pixels.js`)**: `const api = { ..., cap }` referenced `const cap` before its declaration line.

#### Decision & Reasoning
- **Adopt Aave Blog's two-layer continuous media handoff (`useMorphSource` + `ProgressiveImage`) across MPA documents via `sessionStorage`.** In `pageswap`, `captureSnap()` synchronously captures each visible WhyClub phone (live `<video>` frame + `currentTime`, or `<img>` via 5-argument `ctx.drawImage(drawSrc, 0, 0, tw, th)` so the full bitmap draws regardless of `srcset` density) into compact WebP data URLs (`pt.trip` + `pt.snap`). On `pagereveal` (and inside `work.js` when mounting on return), `applySnaps()` paints the captured frame immediately onto `.glass` / `.wk-glass` (Layer 0) and holds high-res `<img>` at `opacity: 0` until `img.decode()` resolves—swapping with `transition: none` if `:active-view-transition` is active, or a `140 ms` fade afterwards.
- **Carry video playback timestamps seamlessly across Home ↔ WhyClub ↔ Viewer.** `dataset.ptTime` stores the outgoing `currentTime`; `Prototype.astro`, `work.js`, and `Viewer.astro` keep the captured frame visible until `loadedmetadata` → `currentTime = t0` → `seeked` (with a 350–400 ms fallback so slow connections never stall).
- **Match Aave's view-transition choreography tokens.** Added `::view-transition { pointer-events: none; }` so clicks are never swallowed during flight, tuned `lineup` easing to `520 ms cubic-bezier(.19, 1, .22, 1)`, raised dock (`z-index: 100/101`) above morphing phones (`z-index: 50/51`), enforced `object-fit: cover; block-size: 100%` on `*.pt-ph`, and set asymmetric root crossfading (`120 ms` exit / `440 ms` delayed `80 ms` lift).

#### Changes Made
- `js/garden/pixels.js`: Moved `const cap` declaration above `const api`.
- `src/components/transitions/PageTransitions.astro`: Added `captureSnap()`, `applySnaps()`, and `readSnapStore()` across `pageswap` / `pagereveal`; switched `fly(pairs)` to `520 ms cubic-bezier(.19, 1, .22, 1)`.
- `src/components/transitions/transitions.css`: Added `::view-transition { pointer-events: none; }`, `--pt-aave`, explicit `z-index` tiers (`100/101` dock, `50/51` lineup), `object-fit: cover; block-size: 100%` on `*.pt-ph`, and asymmetric root timing.
- `js/work/work.js`: Consumed `window.__ptSnap` on mount for instant back-navigation continuity, stored `v._posterImg` on `<video>` elements, and added `playClip()` timestamp seek on `loadedmetadata`/`seeked`.
- `src/pages/projects/_prototype-whyclub/Screen.astro`: Added `preload={eager ? 'auto' : 'none'}` and inline poster background on `<video>`, plus `width="784" height="1696"` on standard phone `<img>` tags.
- `src/pages/projects/_prototype-whyclub/Opening.astro`: Passed `eager` to the center `Home` `<Screen>` (`data-at={2}`) and deferred `startRise()` until `prerenderingchange` so `pt-landed` cancels it cleanly.
- `src/pages/projects/_prototype-whyclub/Prototype.astro`: Honored `v.dataset.ptTime` seek before reveal/play and attached `v._posterImg`.
- `src/pages/projects/_prototype-whyclub/Viewer.astro`: Added `snapFrame()` video frame capture + post-`loadedmetadata` seek and `currentSrc` Layer 0 backdrop while `data-full` decodes.

---

### 2. Layout Shift Audit & Fixes (Slow 4G, Cache Disabled, 4× Mobile CPU)

#### Root Causes Found
1. **`/projects/` mobile 42 px jump (shift score `0.1671`) & desktop `<h1>` shift (`0.0022`)**: `Allo Display` had no dedicated metric-matched fallback (`--allo-head` fell through to `"Allo fallback"` at `105.5%` instead of `95.6%`), italic `Allo` (`<em>built</em>`) had no italic fallback or preload, and `Allo Display fallback` needs `ascent-override: 101.5%; descent-override: 24.6%` because CSS `@font-face` applies ascent/descent overrides relative to the `size-adjust`-scaled em box (`95.6%`).
2. **Home `#projects` opener `ship.js` shift**: `torph` wraps `.wk-h2 em` (`"then built."` → `"then shipped."`) with `overflow: hidden` inline boxes, briefly altering `h2` line height.
3. **Home skeleton-to-real swap mismatch**: `.sk-idx` had `letter-spacing: .04em` (vs `.wk-idx` `0`), `.sk-h2 em` lacked `inline-block; line-height: 1`, and `/` didn't preload `'sans'` (`allo-latin.woff2`).
4. **ReadDock `Pixelify Sans` width shift (`0.0006` mobile)**: `Pixelify Sans fallback` (`Menlo` at `82.6%`) was ~5.8% narrower than `Pixelify Sans` on spaceless dock labels (`projects`, `blog`, `vault`).

#### Changes Made
- `src/components/Fonts.astro`: Added `"Allo Display fallback"` (`size-adjust: 95.6%; ascent-override: 101.5%; descent-override: 24.6%`) and italic `"Allo fallback"` (`size-adjust: 105.3%`), tuned `"Allo fallback"` normal (`105.3%`) and `"Pixelify Sans fallback"` (`size-adjust: 90.2%; ascent-override: 102.3%; descent-override: 31.0%`), wired `--allo-head`, and added `'oblique'` (`allo-oblique-400`) preload support.
- `src/layouts/Base.astro`: Preloaded `'oblique'` on `/projects/` and `/blog/*`.
- `src/pages/index.astro` & `js/work/work.js`: Preloaded `'sans'` alongside `'pixel'` on `/`; matched `.sk-idx` (`letter-spacing: 0`) to `.wk-idx`; locked `.sk-h2 em` and `.wk-h2 em` with `display: inline-block; vertical-align: baseline; line-height: 1;`.

#### Verification (Before → After under Slow 4G + Cache Disabled)
| Route / Flow | Before CLS | After CLS | Visual Notes |
|---|---|---|---|
| `/` mobile / desktop | `0` / `0` | `0` / `0` | 0 shifts |
| `/projects/whyclub/` mobile / desktop | `0` / `0` | `0` / `0` | 0 shifts |
| `/projects/` mobile | `0` (1 shift, `0.1671`, 42 px jump) | `0` (1 shift, `0.0034`, bottom item wrap) | 42 px `<h1>` + full-page jump eliminated |
| `/projects/` desktop | `0.0022` | `0.0001` | Sub-pixel only; `<h1>` height locked at 82 px |
| `whyclub-roundtrip` mobile / desktop | `0.0006` / `0` | `0.0001` / `0` | All 5 phones continuous across 1st click, Back, and 2nd click; zero white flash or crop |
| `whyclub-interact` mobile / desktop | timeout / `0` | `0` / `0` | `Read more` accordion expands cleanly after click |

---

### 3. Night Mode Licensed Track, Eased Entrance & Scroll Audio Screech Fix

#### Symptom
1. Production/preview builds played the synthesized `pad.js` instead of the uploaded licensed track (`public/assets/night/music/ambient.m4a`).
2. Scrolling in night mode toward `#projects` produced audio lag and screeching/scratching bursts.
3. Music entered immediately during dusk (`T > 0.68`) instead of letting the sunset animation and night nature sounds breathe first.

#### Root Cause
1. **`js/night/sound.js` & `.gitignore`**: `CREDITED = DEV || PUBLIC_PREVIEW || !!MUSIC_CREDIT.title` evaluated to `false` in production builds whenever `MUSIC_CREDIT.title` was empty, forcing `src = 'synth'` (which runs 27–54 live oscillators in `pad.js`), and `.gitignore` excluded `public/assets/night/music/` from git deploys.
2. **`js/night/music.js` `<audio>` streaming priority**: `M.play()` preferred dual `<audio>` `MediaElementAudioSourceNode` streaming over decoded `AudioBufferSourceNode`. In Chromium mobile, `MediaElementAudioSourceNode` suffers buffer underruns and clock-drift screeching during page scroll/compositor pressure; meanwhile `AnalyserNode` ran `fftSize = 2048` and `sound.js` ran a 2.9 s stereo `ConvolverNode` impulse on mobile.
3. **`js/night/world.js` touch scroll rustle**: Vertical scroll swipes over the meadow triggered `X.sound.rustle()` (bandpass-filtered white noise bursts) every 95 ms.

#### Decision & Reasoning
- **Default night music to the licensed track (`ambient.m4a`) everywhere** (`pad.js` remains as automatic error fallback and dev `?music=synth` toggle), and un-ignore `public/assets/night/music/` in `.gitignore` so the track deploys cleanly.
- **Let the sunset animation and nature lead, then ease the music in naturally.** Defer fetching/decoding `ambient.m4a` until `T > 0.88` (after the opening sunset WebGL animation has settled), wait `3.0 s` after full night arrives (`T >= 0.98`) so evening birds, crickets, water, and the distant train establish the scene, then bloom the track in over `9.5 s` using a 16-step smootherstep S-curve (`6u^5 - 15u^4 + 10u^3`).
- **Prefer real-time audio-thread `AudioBufferSourceNode` playback, lighten mobile DSP, and silence scroll-induced grass rustles.** Playing the decoded `AudioBuffer` keeps audio strictly on the real-time render thread (immune to main-thread scroll jitter), cutting mobile `ConvolverNode` length to `1.4 s` and `AnalyserNode` `fftSize` to `512` trims per-block DSP load, and gating `rustle()` behind `!X.scrolling` and horizontal brush intent (`Math.abs(dx) > Math.abs(dy) * 1.2` on touch) eliminates scratchy scroll noise.

#### Changes Made
- `.gitignore`: Removed `public/assets/night/music/` exclusion.
- `js/night/sound.js`: Defaulted `src` to `'track'`; reduced mobile `ConvolverNode` impulse `secs` (`2.9 -> 1.4`); deferred `mus.load('ambient')` until `T > 0.88`; delayed music entry until `3.0 s` after `T >= 0.98` with `nextFade = 9.5`.
- `js/night/music.js`: Upgraded `sFadeIn()` to 16-step smootherstep; reduced `AnalyserNode` `fftSize` (`2048 -> 512`); inverted `M.play()` priority to decode and play via `AudioBufferSourceNode` first (falling back to `stream()` only if decode fails).
- `js/night/scene.js` & `js/night/world.js`: Exposed `X.scrolling` (`t - scrollAt < 220`) in `scene.js` and gated `X.sound?.rustle` in `world.js` on `!X.scrolling` and horizontal swipe intent for touch pointers.

#### Verification
- Production `npm run build` succeeded cleanly (`15 page(s) built`, `dist/assets/night/music/ambient.m4a` `844 KB`).
- Headless mobile Chrome audio timeline audit confirmed: at `2.2 s` (mid-sunset) `decoded = 0, starts = 0`; at `5.7 s` (~1 s after full night) `decoded = 1, starts = 0` (`HTTP 200`); at `8.38 s` (~3 s after full night) `AudioBufferSourceNode` started (`mediaElSources = 0`), mobile convolver IR `1.4 s`, zero console/audio errors across scrolling to `#projects` and back.

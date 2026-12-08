# About lab (PROTOTYPE): three takes on the about page

Question: what should the about page look like? The five earlier takes were rejected as messy (sizing, layout,
composition) and are deleted. These three start from scratch. Each take is ONE idea, done with restraint: modern,
minimal, but with a creative point of view. Reference families Soumik gave: raphaelsalaja.com (a quiet text page with
small marks before every link), an editorial "I am / soumik" poster, a diary/scrapbook page, an "April / ,somewhere"
page where bold phrases inside a justified block carry the story, a photo-booth print taped to a wall, an "about me"
portrait with notes around it. References give a feeling; never copy them literally.

Routes: `/lab/about/1/` … `/3/` (dev only, `src/pages/lab/about/[...v].astro` renders `V<n>.astro` inside
`Base.astro`, so the real reading dock and footer are there). Switcher in the dev dock (`switch.ts`), ← → keys. Mark
your own arrow-key controls `[data-keys]`. The dock's avatar flies into the take's single `[data-pt-me]` element.

## Shared (built, import from here; don't fork them)

- `copy.ts`: every word. `QUICK` (5 paragraphs, `to` = the full section id), `FULL.sections` (blocks `p`, `brief`,
  `proof`, `go`), `BRIEF`, `WHYCLUB` (`order`, `system` of 7 steps), `FOCUS` (4 areas), `ME`, `PEEKS`, `MARKS`,
  `SKIM` + `skim(html)`. Paragraph html carries `<a class="lk" data-peek><span class="mk">…</span><span
  class="lt">words</span></a>`: render with `set:html`.
- `marks.css`: default styles for `.lk/.mk/.lt` (import it; retune size per take if needed).
- `peek.ts` + `peek.css`: `mountPeeks(root)` = hover preview cards on `[data-peek]` (fine pointers only).
- `live.ts`: `mountLive(root)` for any `[data-live]` box: `<picture>` of `ME.live.poster` + a `<video muted
  playsinline preload="none">` of `ME.live.src` (.webm then .mp4) layered on top at `opacity:0`, shown while
  `[data-playing]` (opacity transition 120ms). Plays once on hover / press / arrival, ends on its first frame.
- Media in `/assets/about/` (avif + webp, use `<picture>`). ONLY these, nothing else of Soumik:
  - `photo` 960×1276: the Apple Bangalore 5 sign still (his attached photo). Stands alone, never animates.
  - `live` (600×800, 2.87 s ping-pong, no sound) + `live-poster` (its first frame): the same sign, another moment.
    It may only come alive out of `live-poster`, never out of `photo` (different framing: a cross-fade would jump).
  - `booth-1…4` 300×400: four frames of the clip, head and torso (looks away, smiles, smiles, thumbs up).
- NO old images anywhere: no WhyClub laptop/store shot, no phone mockups, no then/now (that moved to the Vayu case
  study), no hills, no park loop, no stickers or cutouts. WhyClub's proof is live HTML (below).

## His explicit asks (every take answers all of them)

1. **Desktop index, far left.** The section links ("A little about me", "Design is one part of the job…", "Small
   problems are worth solving too.", "What I'm interested in") sit in their own rail at the far left of the viewport
   (≥ 1100px wide), not hugging the text column: left 40–56px from the viewport edge, sticky at top ~120px, 14px,
   current section in ink, others `--ink2`; it scroll-spies (IntersectionObserver) and smooth-scrolls (reduced
   motion: jump). Short labels allowed in the rail: "About me", "Building", "Small problems", "Interests". Hidden
   below 1100px (phones read top to bottom; section titles are there).
2. **The problem statement (BRIEF) as a margin aside on desktop**, aligned with the paragraph that mentions it
   (the "problem statement itself" phrase is underlined and links to it: hovering either lights the other). Text:
   `BRIEF.label`, the quote `BRIEF.text`, `BRIEF.source`. Each take gives the PHONE its own answer (spelled out per
   take below). Never the desktop aside squashed.
3. **Quick read and the whole story, each take its own way in.** Not a plain two-button swap: every take has its
   own inventive way to extend and to shorten (see each take). Real controls, keyboard reachable, aria-pressed /
   aria-expanded / role=slider as fits. Switching keeps the reader's place.
4. **Inline marks** before link words (already in the html). Keep them 0.95em, vertically centred on the x-height.
5. Raphael-style restraint: one reading column, measure ≤ 600px, 17px/1.65 on desktop, 16.5px/1.6 on phones.

## Rules (Soumik's taste, hard)

- Ground pure `#fff`. Ink `#1f1d1b`; `--ink2` `rgba(31,29,27,.62)`; body `rgba(31,29,27,.88)`; hairlines
  `rgba(31,29,27,.12)`. No off-white, cream, tinted cards, gradients, glows, glass, blobs, shadows bigger than
  `0 1px 2px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.06)` (photos/prints only).
- Accents from the garden, flat and rare (one per screen): red `#e8412f`, yellow `#ffd04a`, green `#1f8a3a`, blue
  `#2447d8`, pink `#f594b8`, marigold `#e3a21a`.
- Type: `var(--allo)` text, `var(--allo-head)` (Allo Display) titles only, `font-variation-settings: "ROND" n` set
  per take. `text-wrap: pretty` on paragraphs, `balance` on headings, `font-variant-numeric: tabular-nums` on figures.
  `-webkit-font-smoothing: antialiased`.
- **Casing (6 Dec 2026, his call):** sentence case everywhere: controls ("Quick read", "The whole story"), links
  ("Explore Vayu"), labels, his name ("Soumik", never "soumik"). No all-lowercase UI copy on these pages.
- No photo-booth strips, polaroids or taped prints beside the text (rejected 6 Dec 2026).
- Never: handwriting or script fonts, hand-drawn arrows, mono or all-caps labels, eyebrow kickers, emoji, bento,
  icon-card rows, stats rows, pill badges, hover scale on cards, fade-up on every section, scroll hijacking, rings on
  the open thing, filled + outlined button pair, "Learn more". Text inside cards/popovers is sentence case; small UI
  words lowercase. No em dashes in new copy. Don't rewrite his prose.
- Motion: `transform`, `opacity`, `clip-path` only. `--ease: cubic-bezier(.23,1,.32,1)`; morphs
  `cubic-bezier(.32,.72,0,1)`. UI 150–300ms, scene 400–700ms. Interruptible (transitions/WAAPI). Press `scale(.97)`
  on buttons only. Hover rules inside `@media (hover: hover) and (pointer: fine)`. Reduced motion: no travel, no
  autoplay, swaps at once or ≤150ms crossfade.
- Tap targets ≥ 44px. `:focus-visible` 1.5px currentColor outline, offset 3px. Leave ~110px clear at the bottom for
  the dock. Check 375, 768 and 1440 (tablet breaks most: at 768 use the phone layout widened, not a squashed desktop).
- Images: hero `fetchpriority="high"`, others `loading="lazy" decoding="async"`, explicit width/height.
- Exactly ONE `[data-pt-me]` per take, on a box with a fixed aspect-ratio.

## WhyClub proof (live HTML, all takes that show it)

One order's trip through what he built: `WHYCLUB.order` + the 7 `WHYCLUB.system` steps. Render it like real order
tracking UI, not a diagram: a vertical list, each step a 9px dot on a 1px hairline rail, label (500) and its line
(`--ink2`) beside it; steps with `by` show that service as a plain word. When it scrolls into view (once), the dots
fill in order, 90ms apart (a "ticked" state: dot filled ink, the rail drawn down with `scaleY`); reduced motion: all
filled. Header line: "Order WC-1042 · Please, I’m a Star tee, M". It's sentence case. No card box around it (hairline
top and bottom only).

---

## Take 1 · Margin (the raphaelsalaja.com take, done better)

Idea: **a quiet text page whose margins do the work.** Three columns on desktop: the index rail (far left), the
reading column (centre), the margin (right) where notes sit beside the line they belong to. Fastest to read.

Desktop (≥ 1100):
- Grid: rail fixed at left 48px (see ask 1). Reading column 560px wide, its left edge at `max(280px, 50vw - 400px)`.
  Margin column 240px, 56px right of the reading column.
- Top (padding-top 120px): the live photo `[data-live][data-pt-me]` 72×96 (3:4), radius 10, hairline inset, sitting
  in the margin column top-aligned with the name. In the reading column: "Soumik Halder" (17px 500 ink), next line
  "Design engineer, Bengaluru" (17px `--ink2`). 40px gap. Then the four focus areas as one sentence: "Design
  engineering, HCI, product design and UI/UX." (ink2).
- 48px gap, then the quick/whole control: two text buttons "quick read" / "the whole story", 15px, the pressed one
  ink with a 1.5px underline that slides between them (transform on one shared underline element, 250ms).
- Quick read = `QUICK.paras` (each para ends with a small "→" link to its full section that switches to the whole
  story and scrolls there). Whole story = `FULL.sections` with titles as 17px 500 ink headings, 64px between sections.
  Switching: the column crossfades (opacity 180ms) and the page keeps the reader at the top of the control.
- Margin notes (whole story): BRIEF (label 13px ink2, quote 15px/1.5 ink, source 13px ink2), aligned to the top of
  the paragraph with the underlined phrase "the problem statement itself" (wrap that phrase at runtime in a
  `<button class="ph">` underlined with a 1px dotted line). The WhyClub order tracking sits in the margin beside the
  WhyClub paragraphs (at ≥ 1280; between 1100–1279 it goes inline in the column).
- Hovering the phrase darkens the note (ink2 → ink) and vice versa.

Phone (< 1100): one column, 20px side padding, padding-top 96px.
- Header row: live photo 56×75 radius 8 left, name + role right of it (two lines, 16px), vertically centred.
- Focus sentence, control, text as above.
- Margin notes become **inline notes that open from their phrase**: tapping the dotted phrase opens the note
  directly under that paragraph as an indented block (left hairline 1px, padding-left 14px), revealed with clip-path
  from the top `inset(0 0 100% 0)` → `inset(0)` 320ms, the rest of the text pushed down (animate height via a grid
  `grid-template-rows: 0fr → 1fr` transition). Tap again or tap the note to close. `aria-expanded/aria-controls`.
- WhyClub order tracking inline after the "build it myself" paragraph.

## Take 2 · Poster (the "I am / soumik" + annotated portrait take)

Idea: **an editorial poster first screen, then a magazine spread.** The still photo is the centre; his name is huge;
a few true notes sit around the photo on hairline leaders (no hand-drawn arrows, no script font: Allo 15px). Below,
the story as a spread with section titles in a big left column.

Desktop (≥ 1100): first screen = `100svh` minus 110px (dock), min 680px.
- "I’m" top-left (Allo Display ROND 0, 120px, weight 700, tracking -0.04em, line-height .85), at left 56px, top 96px.
- The photo (`photo`, `[data-pt-me]`) centred horizontally, height 62% of the poster, aspect 960/1276, radius 2,
  the print shadow. Fetchpriority high.
- "soumik" bottom-right: Allo Display ROND 0, 700, fitted so its width is 46vw (font-size via `clamp(120px, 15vw,
  300px)`, tracking -0.05em), baseline sitting on the poster's bottom edge, overlapping the photo's lower-right
  corner slightly (z-index above photo).
- Notes around the photo, each one short and true, 15px/1.4 ink, max 200px wide, joined to a point on the photo by a
  1px ink2 hairline (SVG line with a 3px dot at the photo end, computed from the photo's box on resize):
  - left upper: "Design engineer in Bengaluru."
  - right upper: ME.note + "(keeps me busy)" in Allo's oblique, ink2.
  - left lower: "Built WhyClub’s store, end to end."
  - right lower: the four focus areas as four lines.
  On load the leaders draw (stroke-dashoffset, 500ms, staggered 80ms) and the notes fade in (opacity only). Reduced
  motion: static.
- Quick/whole control centred under the poster.
- Spread: 12-col grid, max 1200px, centred. Section title in cols 1–5, Allo Display ROND 20, 44px/1.05, 600,
  sticky top 120px while its section scrolls. Text in cols 7–12 (measure 560). The far-left index rail (ask 1) is
  separate from this grid at left 48px.
- BRIEF on desktop: under the sticky section title in the left column of the Vayu section (it rides with the title),
  as a quote 17px/1.5 ink with a 2px red `#e8412f` rule on its left and the source in ink2. Underlined phrase in the
  text ↔ the quote (hover links them).
- WhyClub order tracking in the text column after "build it myself".

Phone (< 1100): poster rebuilt, not squashed. Padding 20px.
- "I’m" 64px top-left; photo 72vw wide centred below it, aspect kept; "soumik" fitted to the full content width
  (font-size ≈ 27vw) right under the photo, overlapping its bottom edge by ~0.25em.
- Notes become a 2×2 grid under the name (14px), each with a short 16px vertical hairline above it pointing up
  toward the photo (no long leaders).
- Control, then sections: title 32px Allo Display above its text (not sticky).
- BRIEF on phone: **a pull-quote card that slides up from the phrase**: tapping the underlined phrase opens a bottom
  sheet (white, radius 16 top corners, the dock stays under it; sheet `translateY(100%) → 0`, 400ms morph ease,
  backdrop `rgba(0,0,0,.2)` fade) with the quote at 20px/1.45 and the source; swipe down, tap outside or Escape
  closes. Focus moves into it and back. Reduced motion: fade.

## Take 3 · Letter (the diary + "April / ,somewhere" take)

Idea: **the page is a letter, and its bold phrases are the quick read.** One block of text; the phrases in `SKIM`
are set in 600 weight ink. "quick read" dims everything except the bold phrases (non-bold text to opacity .16,
350ms), so the same page reads in ten seconds, then reads in full when switched back. No second text to switch to:
the whole story is always there. A photo-booth strip of four frames (`booth-1…4`) is the photo.

Desktop (≥ 1100):
- "Hi," top-left of the column area, Allo Display ROND 60, 96px 600, at the reading column's left edge, top 112px.
- The letter column: 560px, its left edge at `max(300px, 50vw - 330px)`. Body 18px/1.7 ink-88, text-align left
  (no justify), `hyphens: auto`. Section titles are not headings in a letter: render each section's title as its
  first line in 600 ink (still an `<h2>` for structure, inline-styled like body text, 40px space above).
- Booth strip `[data-pt-me]` (the strip box): 4 frames stacked vertically, each 96×128, 8px white gaps, 8px white
  padding around, a hairline + the print shadow, rotated -2.5deg, in the right margin 64px from the column, top at the
  "Hi,". On hover (fine pointer) the strip straightens to 0deg (300ms). Each frame `loading` eager for the first.
- Sign-off at the end: ",soumik" Allo Display ROND 60, 96px 600, right-aligned to the column's right edge (the
  comma first, echoing ",somewhere"), then "Bengaluru, December 2026" 15px ink2.
- The control ("quick read" / "the whole story") is sticky at top 24px in the left rail area above the index, or
  at the column's top-right if the rail is present; must stay reachable while reading.
- BRIEF on desktop: a margin note in the left gutter (between the rail and the column, 200px wide, right-aligned
  text), aligned to its paragraph, 14px/1.5, ink2 label, ink quote. Its phrase "the problem statement itself" is
  marked with a red `#e8412f` 1.5px underline; hovering either lights both.
- WhyClub order tracking: not shown in this take (the letter stays words). The go links ("Explore Vayu" …) become a
  plain line "→ Explore Vayu" in ink2.

Phone (< 1100): padding 20px, top 88px.
- "Hi," 64px left; the booth strip in the top-right corner like a stamp on a letter: frames 52×69, 4px gaps,
  rotated -3deg, overlapping nothing.
- The control sticks to the top of the screen (top 12px, a small white bar with a hairline bottom, 44px tall) while
  the letter scrolls.
- BRIEF on phone: **a footnote**. The phrase gets a small superscript-sized red number "1" after it (a 44px tap
  target); tapping unfolds the note right under the line as an indented block with the red number (grid rows 0fr →
  1fr, clip-path reveal, 300ms). The same note also prints at the end of the letter as "1. The problem statement…"
  (P.S. style) so nothing is lost if never tapped.
- ",soumik" sign-off 64px right-aligned.

---

Each take: `V<n>.astro` + its own `v<n>.css` / `v<n>.ts` only. Import `marks.css`, `peek.ts`, `live.ts` as needed.
Don't edit `copy.ts`, the route, or another take's files. `npm run build` must pass (the lab ships no paths).


## Revision 2 (6 Dec 2026, after his review)

- Take 1 · Margin: the quick/whole swap becomes **telescopic text**. The page opens on the quick read. Each quick
  paragraph's key phrase (the one that summarises its section) gets a dotted underline and a small "+"; pressing it
  unfolds that section's full text right there, growing out of the phrase (grid rows 0fr→1fr 450ms morph ease,
  the new text clip-path-revealed top-down; the quick paragraph stays as the lead-in, slightly dimmed to ink2). The
  "+" turns to "−" (rotate 45°). A control at the top reads "Read the whole story" / "Back to the quick read" and
  unfolds or folds all, staggered 60ms top to bottom. The rail's links unfold their section and scroll to it.
  Margin notes appear only beside unfolded sections.
- Take 2 · Poster: rebuilt by the main session (the reading-time dial: 30 sec, 1 min, 4 min).
- Take 3 · Letter: no booth strip. The photo is a word-sized chip in the greeting, "Hi, I’m [chip] Soumik," (the
  chip is the live photo `[data-live][data-pt-me]`, `ME.live.poster`, 1em×1.3em, radius .22em, that plays on
  hover or press). Quick read is a **highlighter pass**: switching to it sweeps a flat yellow marker (`#ffd04a` at
  .55 alpha, behind the text, slightly taller than the x-height, a tiny 2px skew) across each SKIM phrase in reading
  order, left to right (background-size 0%→100% over 260ms, staggered 70ms per phrase), while all other text
  dims to opacity .22; back to the whole story erases the marks right to left and brings the text back. The
  control is one switch-like button "Quick read" with a marker swatch inside it, sticky.

# Soumik's design taste

A brief for any agent designing, building, animating, writing or reviewing for Soumik (soumik.design). Read all of it before the first pixel. Rules marked **[hard]** were said outright by Soumik and are never broken. Rules marked **[added]** are improvements drawn from his choices, not yet confirmed by him; follow them, and drop one if he pushes back.

---

## 1. The point of view, in one paragraph

Quiet, flat, white and playful. One pure white page, a few flat inks, small type, hairlines instead of fills, and one hand-made idea per surface (a pixel garden you plant, a 404 you unpick with a needle). The work is shown working, never pasted in as screenshots. Motion is short, physical and musical; everything else holds still. Every piece should feel like one person made it by hand for this one place, not like a template with content poured in.

## 2. Process: how he likes to decide

1. **Plan and agree the concept before building.** Name the idea in one line first. If the idea can't be said in a line, it isn't ready.
2. **Give takes, not one guess.** For anything visual or motion, build 3 to 5 genuinely different variants behind a live picker or dev bar so he can compare in the browser. Then delete the losers. (He picked from 4 phone openings, 3 lineup takes, 15 vault motion variants.)
3. **Mobile first, then desktop on its own terms.** A phone layout is never a squashed desktop. Design both, separately.
4. **Recreate, don't paste.** Rebuild UI in HTML/CSS/SVG so it's live, sharper than the source, and clickable.
5. **Verify in a real browser** at phone and desktop widths, light and dark, with reduced motion on. Show proof, don't ask him to check.
6. **Remember what was rejected and why.** Don't bring a rejected take back in new clothes.

## 3. Colour

- **[hard] Light surfaces are pure `#fff`.** Never off-white, cream, `#fafafa`, `#f3f2ef`, warm grey or a tinted card. Separate surfaces with a hairline, not a fill.
- Ink: `#1f1d1b` (warm near-black, never pure `#000` for text).
  - `--ink-2: rgba(31,29,27,.68)` secondary · `--ink-3: .62` tertiary · `--body: .86` long text.
  - `--line: rgba(31,29,27,.12)` hairlines; `.5px` inset shadows on media.
- Selection: `#d9def2`.
- The garden's flat accents (used as pixels, never as big fills or gradients): red `#e8412f`, yellow `#ffd04a`, green `#1f8a3a`, blue `#2447d8`, pink `#f594b8`, marigold `#e3a21a` / `#ffc93c`, orange `#e2562b`.
- Shares: one ground covers 57–93 % of any frame; one or two inks; **one rare accent** (in under a fifth of shots or sections).
- Texture over gradients: grain, dither, halftone, graph-paper grids, hairlines, anchor dots.
- **Night mode** is pitch black (`data-theme="dark"`), its own designed world, not an inverted day.
- **Never:** purple/indigo gradients, gradient text, neon glow, glassmorphism cards, blurred orbs, off-white.

## 4. Type

- Everything is **Allo** (Josh Puckett, OFL): `Allo` for UI, reading and small labels (tabular figures on anything that counts), `Allo Display` for titles with roundness set per section (`Titles.astro`), the drawn oblique for the italic clause. System mono only for real code. Pixel: **Pixelify Sans** for section nav and garden-world labels. One-off display faces only where the piece earns it (e.g. Faculty Glyphic).
- Small and calm: body UI 13px/1.45, labels 11–12px. Long reading text in a ~680px measure, wide stages at ~1080px.
- `-webkit-font-smoothing: antialiased`, `tabular-nums` on anything that counts.
- Type in motion: two to five words, centred, one line at a time, and the letters perform their verb.
- **Never:** font-black headlines, tracking-tight shouting, giant hero type with a pill badge above it.

## 5. Layout and surfaces

- One quiet column, generous white, hairline dividers. Gutter `clamp(16px, 2.6vw, 36px)`.
- Radius: 16px on media cards, full pills/circles for small controls, concentric radii when nested.
- Depth from overlap, size and a `0 0 0 1px var(--line)` ring, not heavy shadows.
- Project pages follow the **stageshow** model (benji.org/stageshow): problem first in words, then grey-framed "stages" where the product runs live with clickable steps and a caption. (Stage frames are the one place a quiet grey is allowed, as a frame for live UI, never as page or card background; when in doubt use white + hairline.)
- Home previews stay previews. A home block is never a second case study.
- Navigation: a dock at the bottom on reading pages that tucks into a bud while you read.
- **Never:** bento feature grids, emoji icon cards, stats rows, logo walls, testimonial grids, centred-hero-plus-CTA sameness.

## 6. Content and openings

- **[hard] No showcase openings.** A first section of phones plus a caption teaches nothing. Open with the problem in words, or a live piece of the product the reader can use.
- **[hard] No film stills or screenshots pasted into frames.** Recreate the UI live (watch screens, Finder, maps, charts as HTML/CSS/SVG).
- When showing several screens, the moment he loves is **all of them together with the centre one on top**, then motion.
- Demos autoplay but let the visitor take over, with real keys mapped (Space, arrows).
- Video gets a minimal player: chapters, clear sound on/off, keyboard controls.
- Facts are exact. Example: Soumik is **not** the founder of WhyClub (the founder brought the name; Soumik made the design, graphics, store and backend). Never inflate a role.

## 7. Copy and voice

- UI copy is **lowercase and informal**, short, specific, warm. It says what happens, then stops.
  - e.g. "you pulled the whole thing out." on the 404 after the needle pull.
- No hype words, no "delve/leverage/seamless/elevate", no emoji, no exclamation stacks, no em-dash habit.
- Labels say the verb ("plant", "clear"), errors say what to do next.
- Formal registers (emails to recruiters, clients) switch to sentence case but keep the same directness.
- Code comments: short, lowercase, explain intent.

## 8. Interaction

- Everything answers the hand. A tap gives sound + motion + (on phones) haptics together.
- Press: `scale(.92–.96)` on `:active`, about 160ms.
- Tap targets ≥ 44px. Focus visible: 1.5–2px outline in currentColor, offset 3–4px.
- Physical when it's the point: the 404 needle swings on a rope, lags the hand, stitches give one by one under tension, it drops and lies flat when let go. Tune touch and desktop separately.
- **Playful but useful**: the toy must still do the job (the bee leads you home; planting is the hero, not a gimmick on top).
- Sound: synthesized with Web Audio in a pentatonic key so any tap sequence sounds musical. Mute state persists. No audio files for UI.

## 9. Motion (UI)

- Easing tokens: `--ease: cubic-bezier(.23, 1, .32, 1)` for most things; `--spring: cubic-bezier(.3, 1.4, .5, 1)` for small playful overshoots (icons, avatar); `cubic-bezier(.32, .72, 0, 1)` for sheets/drawers.
- Durations: hand responses ~0.3s, fastest at the start; state changes 0.2–0.3s; scene slides 0.5–1.5s.
- **Short moves, long holds.** Things move fast, then stay still.
- Only `transform`, `opacity`, `clip-path` for motion. Animation stops entirely when idle.
- Cross-page: view transitions; a case study opens out of the element it was tapped from.
- Pixel things stay on the grid: fade in with a small soft flash, **no popping, no springy scaling of pixels**.
- **[hard]** Every animation has a `prefers-reduced-motion` path (flowers appear without stitching, butterflies sit still, scroll effects off).
- **Never:** fade-up-on-scroll on every section, parallax for its own sake, scroll hijacking, bouncy everything.

## 10. Motion (films, intros, loops)

From a frame-by-frame study of his 20 reference films. Graphic, flat, musical; energy comes from what changes on a cut while something else stays exactly where it was.

1. **Lock one thing, change one thing.** Subject keeps position/size/pose within 1 % of width; one property changes. Shots 0.33–0.46s, never under 0.21s.
2. **Carry an object through every scene change**, held within 2–3 % of width across hard cuts.
3. **Transitions made of the film's own material** (for the garden: stitches, thread, graph paper, pixels). No generic wipes, slides, fades.
4. **Rearrange the same pieces before cutting to new ones** (0.4–0.6s, staggered 1–2 frames).
5. **Figure and ground trade places** (1–2 frame change, then hold ≥ 0.5s).
6. **Type does what it says**, 2–5 words, one line at a time on the beat.
7. **Short moves (0.3s), long holds (~1s).** Calm is a steady low speed, not zero.
8. **Pace has a shape:** slow open 15–33 %, body 1–3 changes/s, one dark or still breath 0.6–0.9s before the biggest change, ending held 19–24 %. Loops: last frame is the first.
9. **A few flat colours, one rare.** Ground 57–93 %, white is `#fff`.
10. **Picture leads, sound confirms.** 95–120 bpm, cuts on the grid, each effect 0–70ms after its picture, quiet open, sub held back for one section, less sound at the end. Master to −14 LUFS.

Film craft numbers: 60fps, hit frame `ceil(T·60) − 1`, camera under ~900 px/s, every move eases in and lands still, render 2× and downscale. Stories: subject ~60 % of frame height, centred just above middle, url right under it, inside the safe zone.

**[hard] Never in films:** zoom punches or blur pushes, end zoom/pulse, grid pulsing on beats, tilted/perspective/low-angle shots, cuts between angles, cross-fades between unrelated pictures, glitch on type, more than 3 flashes/s, too-fast pacing. Keep the camera flat, orthographic and continuous: one seamless world, moved only by slow eased pans in the plane.

## 11. Rejected directions (don't revive)

- Night projects: starfield with liquid-glass panes, lanterns, glowing stems, stitch/meander/rail stems. Called "thoughtless, poor UX, bad UI, no fun character": decoration layered onto the day layout.
- Phone openings: deck (busy, half off screen), fan (tilted cropped cards), plain reel (never shows all five together), a zoom that gathers/folds everything back at the end.
- Home WhyClub: "Chapters" grid (too much), "Campaign" swipe strip (motion hidden off screen).
- Vayu page takes: Film, Patrika, Wrist, Field notes (pasted stills, problem buried at section 06).
- 404: empty soil plot, bee on a bare stem, embroidery hoop, herbarium card, one-shot garden ending ("incomplete, a one-time thing").
- Case-study "Spotlight": three phones + caption opening ("pretty much useless").

## 12. Accessibility and craft floor

- Real content in plain HTML; decorative canvases hidden from assistive tech.
- Images: AVIF with WebP fallback. Lazy-load below the fold. No layout shift.
- Respect data saver / 2g for heavy chunks; degrade gracefully on lost GPU.
- Safe areas, `100svh/dvh`, 16px inputs on iOS, no sticky hover on touch.
- Dark mode opened and checked, not assumed.

## 13. [added] Improvements to hold yourself to

Drawn from his picks; not yet confirmed by him.

- **One idea per surface.** If a section has two clever things, cut one. His favourites (garden, needle 404, zoom opening) each have exactly one.
- **Every surface needs a constant.** Before designing, write: what stays locked (a ground line, a grid, a window) and what is carried. Same test as the films, applied to pages.
- **The site's own material is the transition kit.** Stitches, thread, seams, pixel flowers, graph paper. Reach for these before any generic effect (the stitched `--seam` border already does this).
- **Earn colour.** Start every screen in ink on white; add one accent only where the eye must go. If a screenshot of the page has more than one accent area visible, remove one.
- **Ending matters.** Pages, films and interactions all end on a held, quiet beat with a next step (a link home, the vault), never a dead end and never a pulse.
- **Make the toy endless, not one-shot.** If something is fun, let it keep going (the 404 sewing after the pull). One-time payoffs feel incomplete to him.
- **Judge the phone at arm's length.** Before calling anything done, look at it at 375px with the sound on: is the one idea obvious in the first second?
- **Write the why next to every choice** in plans and memory, so the next agent doesn't re-propose a rejected take.

## 14. Pre-ship checklist

- [ ] Any off-white, cream or tinted surface? → `#fff` + hairline.
- [ ] Does the first screen say or do something, or is it a showcase? 
- [ ] Any screenshot/film still where live UI could be?
- [ ] One idea, one accent, one carried constant?
- [ ] Mobile designed on its own, ≥ 44px targets, safe areas?
- [ ] Copy lowercase, short, accurate (roles and claims exact)?
- [ ] Motion only transform/opacity/clip-path, idles to zero, reduced-motion path present?
- [ ] No zoom punch, tilt, glow, glass, gradient text, bento grid, emoji?
- [ ] Night/dark checked?
- [ ] Variants offered if it's a visual decision, losers deleted after the pick?

// the vault's pieces, in the board's order: what each one is, said short. the long version of the ones that link to
// "How I built it" is docs/<slug>.mdx, shown at /vault/<slug>/
export interface Piece { slug: string; name: string; line: string; notes: string[]; links: [string, string][]; scenes: number[]; stages?: string[]; film?: string; still?: string; /** shown with a mouse only */ tip?: string; tone: 'ink' | 'paper'; ar: number }
const WHY: [string, string] = ['WhyClub case study', '/projects/whyclub/'];
const GARDEN: [string, string][] = [['Plant one', '/'], ['How the garden works', '/blog/why-my-portfolio-is-a-garden/']];
/** pieces with a write-up in docs/<slug>.mdx */
export const WRITEUPS = ['dock', 'order-pass', 'riso-glyphs', 'dithered-asterisk'];
export const PIECES: Piece[] = [
  {
    slug: 'daisy', name: 'Daisy', tone: 'paper', ar: 4 / 5, scenes: [], film: 'garden/daisy',
    line: 'A flower from my garden, slowed from under a second to fifteen so you can see every stitch.',
    notes: ['The stem goes in first, then the leaves, then the head from its middle out.', 'Every stitch plays a note, all from one scale, so nothing you plant sounds off.'],
    links: GARDEN,
  },
  {
    slug: 'rose', name: 'Rose', tone: 'paper', ar: 4 / 5, scenes: [], film: 'garden/rose',
    line: 'About a hundred stitches, slowed down enough to count.',
    notes: ['I wrote the head as ten rows of letters, like a cross-stitch pattern in code.', 'A letter means petal, crease or fold, never a colour. The garden picks colours that stand apart from the flowers next to it.'],
    links: GARDEN,
  },
  {
    slug: 'dock', name: 'The dock', tone: 'paper', ar: 392 / 418, scenes: [],
    line: 'WhyClub’s phone menu. It shrinks as you scroll and grows when you tap it.',
    notes: ['It’s one box that changes shape, so you can see where the menu came from and where it goes back.', 'This is the real component from the store, so go ahead and tap it.'],
    links: [['How I built it', '/vault/dock/'], WHY],
  },
  {
    slug: 'order-pass', name: 'Order pass', tone: 'ink', ar: 16 / 9, scenes: [0, 1, 2, 3], stages: ['Confirmed', 'Packed', 'Shipped', 'Home'], still: 'stills/order-pass', tip: 'Move your cursor over it to shift the light.',
    line: 'Every WhyClub order gets a pass, and its light changes as the order moves.',
    notes: ['A flower opens when the order’s confirmed, a box bobs once it’s packed, a comet runs when it ships, and a bouquet means it’s home.', 'It’s all one shader. A little dither on top keeps the gradients from banding.'],
    links: [['How I built it', '/vault/order-pass/'], WHY],
  },
  {
    slug: 'riso-glyphs', name: 'Riso glyphs', tone: 'paper', ar: 1, scenes: [4], still: 'stills/riso-glyphs', tip: 'Move your cursor over it to tilt it.',
    line: 'Badges for WhyClub’s beta pass, made to look like they came off a riso printer.',
    notes: ['Five shapes that keep turning into each other, in seven inks.', 'It moves at 12 frames a second on purpose, because print has no in-between frames.'],
    links: [['How I built it', '/vault/riso-glyphs/'], WHY],
  },
  {
    slug: 'dithered-asterisk', name: 'Dithered asterisk', tone: 'paper', ar: 1, scenes: [5], still: 'stills/dithered-asterisk', tip: 'Move your cursor over it to tilt it.',
    line: 'Another beta pass badge. The halo around it is only 2px dots.',
    notes: ['There’s no blur in it. The dots just thin out as they get further away.'],
    links: [['How I built it', '/vault/dithered-asterisk/'], WHY],
  },
];

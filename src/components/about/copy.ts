// PROTOTYPE (about lab): the words and media every take shares. the copy is soumik's, word for word; only the links
// and the slot for the brief is added. strings are small html: <b> for names, <a data-peek> for
// links that preview on hover (peek.ts). variants render them with set:html.

const A = '/assets/about';

// small marks set before a link's words, the way raphaelsalaja.com does it: real marks where they exist (the font
// preview icon, shardul's face), simple drawn ones otherwise. 1em square, decorative
const FIGMA = '<svg viewBox="0 0 38 57"><path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z"/><path fill="#0acf83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z"/><path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z"/><path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z"/><path fill="#a259ff" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z"/></svg>';
export const MARKS: Record<string, string> = {
  figbuild: `<span class="mk mk-svg">${FIGMA}</span>`,
  shardul: '<span class="mk mk-face"><img src="/assets/work/vayu/people/shardul.webp" alt="" width="32" height="32" decoding="async"></span>',
  vayu: '<span class="mk mk-tile" style="--mk:#d4145a"><svg viewBox="0 0 16 16"><path d="M3 6.2c1.6-1.4 3.4-1.4 5 0s3.4 1.4 5 0M3 10.2c1.6-1.4 3.4-1.4 5 0s3.4 1.4 5 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg></span>',
  whyclub: '<span class="mk mk-tile" style="--mk:#111"><svg viewBox="0 0 16 16"><path d="M3.4 4.6 5.3 11.4 8 6.4l2.7 5 1.9-6.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>',
  'font-preview': '<span class="mk mk-img"><img src="/assets/work/font-preview/icon-light.webp" alt="" width="32" height="32" decoding="async"></span>',
};

// a link that previews on hover, with its mark (if any) before the words. own projects stay on the site; outside links
// open in a new tab. takes style `.mk` (the mark) and `.lt` (the words, which carry the underline)
const link = (key: string, text: string) => {
  const p = PEEKS[key];
  const out = p.href.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
  const mark = MARKS[key] ? `${MARKS[key]}` : '';
  return `<a href="${p.href}" data-peek="${key}"${out} class="lk">${mark}<span class="lt">${text}</span></a>`;
};

export type Peek = {
  title: string;
  line: string; // one sentence, sentence case
  meta?: string;
  href: string;
  media?: { kind: 'video' | 'img'; src: string; poster?: string; w: number; h: number };
};

export const PEEKS: Record<string, Peek> = {
  vayu: {
    title: 'Vayu',
    line: 'A watch that taps your wrist when the air turns bad, and a way through that’s cleaner.',
    meta: 'FigBuild 2026, now a working app',
    href: '/projects/vayu/',
    media: { kind: 'video', src: '/assets/work/vayu/teaser', poster: '/assets/work/vayu/teaser', w: 960, h: 540 },
  },
  whyclub: {
    title: 'WhyClub',
    line: 'A streetwear label from India. The store and the system behind every order.',
    meta: 'Live at whyclub.in',
    href: '/projects/whyclub/',
  },
  'font-preview': {
    title: 'Font Preview',
    line: 'Select a font in Finder, press Space, see the whole font without installing it.',
    meta: 'macOS, free and open source',
    href: '/projects/font-preview/',
    media: { kind: 'video', src: '/assets/work/font-preview/fp-demo.v2', poster: '/assets/work/font-preview/fp-demo-poster', w: 1440, h: 900 },
  },
  figbuild: {
    title: 'FigBuild 2026',
    line: 'Figma’s student design-a-thon. One prompt, one weekend.',
    meta: 'March 2026',
    href: 'https://figbuild2026.devpost.com/',
  },
  shardul: {
    title: 'Shardul N',
    line: 'Designer. We made Vayu together at FigBuild 2026.',
    href: '/projects/vayu/',
    media: { kind: 'img', src: '/assets/work/vayu/people/shardul', w: 128, h: 128 },
  },
  convex: { title: 'Convex', line: 'The backend WhyClub runs on.', href: 'https://www.convex.dev/' },
  razorpay: { title: 'Razorpay', line: 'Payments at checkout.', href: 'https://razorpay.com/' },
  shiprocket: { title: 'Shiprocket', line: 'Shipping, from label to doorstep.', href: 'https://www.shiprocket.in/' },
};

// ---- me. only two sources: the apple sign still, and the live clip (a different moment at the same sign, 1.4 s
// played forward then back, so it ends on its own first frame). never cross-fade one into the other
export const ME = {
  name: 'Soumik',
  full: 'Soumik Halder',
  role: 'Design engineer',
  place: 'Bengaluru',
  note: 'I like figuring out how things work, then designing something new from it.',
  aside: 'keeps me busy',
  // the still, cropped 4:5 around the sign and him
  photo: { src: `${A}/cover`, w: 880, h: 1100, alt: 'Soumik, smiling with a peace sign, next to the Apple Bangalore 5 sign at Minsk Square.' },
  // the clip comes alive only out of its own first frame (live-poster), never out of `photo`
  live: { src: `${A}/live`, poster: `${A}/live-poster`, w: 600, h: 800, dur: 2.75, alt: 'Soumik at the Apple Bangalore 5 sign, moving for a second.' },
};

// focus areas: what he works on. shown as words, not a heading in caps
export const FOCUS = [
  { key: 'de', label: 'Design engineering' },
  { key: 'hci', label: 'HCI' },
  { key: 'pd', label: 'Product design' },
  { key: 'ux', label: 'UI/UX' },
];

// ---- the brief (the underlined, interactive problem statement). exact wording from devpost
export const BRIEF = {
  label: 'The problem statement',
  text: 'Design a tool that tracks, measures, visualizes or quantifies an aspect of human sensory experience. Within the tool, provide the ability to detect, enhance, or manipulate those same sensory inputs.',
  mission: 'Identify something intangible, invisible, or previously unmeasurable about the human sensory experience and design a speculative tool to track and influence it.',
  source: 'FigBuild 2026, Figma’s student design-a-thon',
  // what they did with it (from the vayu page)
  picked: 'We picked chemoreception: your body senses carbon dioxide building up in your blood and makes you breathe harder. Bad air makes that stronger, and a smartwatch already reads most of the signals.',
};

// ---- whyclub's proof is live html, never screenshots: one order's trip through what he built, in order.
// `by` is the service when it isn't his own code
export const WHYCLUB = {
  order: { id: 'WC-1042', item: 'Please, I’m a Star tee', size: 'M' },
  system: [
    { key: 'store', label: 'Storefront', line: 'Browse the drop, pick a size.' },
    { key: 'auth', label: 'Sign up and login', line: 'Accounts and sessions.' },
    { key: 'email', label: 'Emails', line: 'Codes, receipts, shipping updates.' },
    { key: 'checkout', label: 'Checkout', line: 'Address, totals, rate limits.' },
    { key: 'pay', label: 'Payments', line: 'Paid through Razorpay.', by: 'razorpay' },
    { key: 'data', label: 'Backend', line: 'Orders, stock and data on Convex.', by: 'convex' },
    { key: 'ship', label: 'Shipping', line: 'Picked up and tracked through Shiprocket.', by: 'shiprocket' },
  ],
};

// ---- quick read. `to` points each paragraph at the full section it summarises, for takes that unfold in place
export const QUICK = {
  title: 'About me',
  paras: [
    { to: 'start', html: `I started out as a front-end engineer, but gradually became more interested in the thinking behind the interfaces I was building. That interest grew during ${link('figbuild', 'Figma Buildathon 2026')}, where I teamed up with ${link('shardul', 'a friend from design school')} to create ${link('vayu', 'Vayu')}. Over a weekend, we went from researching a problem to designing the experience, building a prototype and making a video. It was my first real dive into design research and product thinking, and it changed how I approached making things.` },
    { to: 'vayu', html: `Since then, I’ve kept pushing myself further into design while holding on to my engineering background.` },
    { to: 'whyclub', html: `With <b>${link('whyclub', 'WhyClub')}</b>, I started by designing an online store and ended up building the entire e-commerce system myself. That included the storefront, authentication, email, checkout, backend, ${link('razorpay', 'Razorpay')} payments and ${link('shiprocket', 'Shiprocket')} shipping. I used ${link('convex', 'Convex')} and modern AI-native development tools to build something tailored to the product.` },
    { to: 'fontpreview', html: `I also made <b>${link('font-preview', 'Font Preview')}</b>, a macOS Quick Look extension for previewing fonts without installing them. A small tool inspired by a habit of mine: preview first, open only when needed.` },
    { to: 'interests', html: `I enjoy understanding problems, researching the right approach, designing the experience and having the ability to build it. That’s what keeps me interested in design engineering.` },
  ],
};

// ---- the full story. blocks are paragraphs (html), the brief slot, the whyclub proof slot, or an
// explore link. a take renders the slots its own way
export type Block =
  | { t: 'p'; html: string }
  | { t: 'brief' }
  | { t: 'proof' }
  | { t: 'go'; key: string; text: string };

export type Section = { id: string; title?: string; blocks: Block[]; focus: string[] };

export const FULL: { title: string; sections: Section[] } = {
  title: 'A little about me',
  sections: [
    {
      id: 'start',
      focus: ['de'],
      blocks: [
        { t: 'p', html: 'I started out as a front-end engineer. I liked building interfaces and figuring out how things worked, but over time I became just as interested in the decisions behind them. Why should a product work a certain way? What should the experience feel like? How do you make something complicated feel simple?' },
        { t: 'p', html: 'That curiosity gradually pulled me towards design.' },
      ],
    },
    {
      id: 'vayu',
      focus: ['hci', 'ux'],
      blocks: [
        { t: 'p', html: `My interest grew considerably during <b>${link('figbuild', 'Figma Buildathon 2026')}</b>, where I teamed up with ${link('shardul', 'a friend from design school')}. What caught my attention was the problem statement itself. We had to think through a problem and come up with an interface for something that didn’t already have an obvious design pattern to follow.` },
        { t: 'brief' },
        { t: 'p', html: `I found that process surprisingly interesting. We spent a little over a weekend researching the problem, discussing possible approaches, shaping the user experience, building a prototype and putting together a video. The result was <b>${link('vayu', 'Vayu')}</b>.` },
        { t: 'go', key: 'vayu', text: 'Explore Vayu' },
        { t: 'p', html: 'Looking back, the design wasn’t particularly good. I can see plenty of things I’d approach differently now. But that was the point where I started paying much closer attention to design: the research, the reasoning behind decisions, the structure of an experience and all the small details that make an interface work.' },
        { t: 'p', html: 'I’ve come a long way since then. I’ll be showing <a href="/projects/vayu/">an early design alongside one of my more recent projects</a> from late 2026. It’s a comparison I find more useful than simply saying I’ve improved.' },
      ],
    },
    {
      id: 'whyclub',
      title: 'Design is one part of the job. Building is another.',
      focus: ['pd', 'de'],
      blocks: [
        { t: 'p', html: `A good example is <b>${link('whyclub', 'WhyClub')}</b>.` },
        { t: 'p', html: 'I initially got involved in designing the brand and its online store. As I got further into the project, I started thinking about everything that happens beyond the interface. The storefront is only one part of an e-commerce product. There’s signup, login, authentication, emails, checkout, payments, inventory and shipping. All of these pieces need to work together.' },
        { t: 'p', html: 'I wanted to understand and control that whole experience, so I decided to build it myself.' },
        { t: 'proof' },
        { t: 'p', html: `What started as a design project turned into building the entire e-commerce system, from the storefront and customer flows to the backend. I handled authentication, email workflows, checkout, rate limits, data management and integrations with ${link('razorpay', 'Razorpay')} for payments and ${link('shiprocket', 'Shiprocket')} for shipping. I used ${link('convex', 'Convex')} as the backend foundation, which gave me room to shape the system around the product rather than fit the product into a fixed platform.` },
        { t: 'p', html: 'I built it solo, using modern AI-native development tools and agents along the way. But the tools were only part of it. A lot of the work was figuring out the right architecture, deciding how the flows should behave, anticipating edge cases and making sure the different parts held up together.' },
        { t: 'p', html: 'WhyClub taught me something important: I enjoy being involved beyond the screen. I want to understand how a product works as much as how it looks. And having the ability to build gives me more room to make the design decisions I believe in.' },
        { t: 'go', key: 'whyclub', text: 'Explore WhyClub' },
      ],
    },
    {
      id: 'fontpreview',
      title: 'Small problems are worth solving too.',
      focus: ['ux', 'de'],
      blocks: [
        { t: 'p', html: 'Not every project needs to be a big product. Sometimes it’s just something I wish existed.' },
        { t: 'p', html: `I use Quick Look on macOS quite a lot. I prefer previewing a file before opening it, especially when I’m moving quickly between things. I wanted that same convenience for fonts, so I built <b>${link('font-preview', 'Font Preview')}</b>, a macOS Quick Look extension that lets you preview a font without installing it.` },
        { t: 'p', html: 'It’s a small, practical tool, but it’s exactly the kind of thing I enjoy making: notice a small friction in something I use every day, then build a simple way around it.' },
        { t: 'go', key: 'font-preview', text: 'Explore Font Preview' },
      ],
    },
    {
      id: 'interests',
      title: 'What I’m interested in',
      focus: ['hci', 'pd', 'ux', 'de'],
      blocks: [
        { t: 'p', html: 'I’m drawn to the parts of product creation that require both good judgement and good execution. Researching a problem before jumping into screens. Working out the right flow. Making an interface feel clear without stripping away what makes it useful. Thinking about the details people might not consciously notice, but would miss if they weren’t there.' },
        { t: 'p', html: 'I still enjoy the engineering side of things. I also enjoy the design process more than I expected when I first started out. These days, I don’t see them as separate interests. They inform how I approach a product, from the first question to the finished experience.' },
        { t: 'p', html: 'I’m still learning, still experimenting and still making things because I find the process interesting.' },
      ],
    },
  ],
};

// where each focus area shows up in the story: phrases to mark when a focus is picked (takes may use these)
export const FOCUS_PROOF: Record<string, string[]> = {
  de: ['front-end engineer', 'building a prototype', 'building the entire e-commerce system', 'having the ability to build'],
  hci: ['researching a problem', 'design research', 'human sensory experience', 'Researching a problem before jumping into screens'],
  pd: ['product thinking', 'everything that happens beyond the interface', 'how a product works as much as how it looks'],
  ux: ['designing the experience', 'shaping the user experience', 'Working out the right flow', 'Making an interface feel clear'],
};

// the skim: phrases that carry each paragraph on their own. a take may set them heavier so the page reads in a
// glance (take 3 dims everything else). each is plain text inside one paragraph, never across a tag
export const SKIM = [
  'I started out as a front-end engineer',
  'just as interested in the decisions behind them',
  'pulled me towards design',
  'an interface for something that didn’t already have an obvious design pattern to follow',
  'researching the problem, discussing possible approaches, shaping the user experience, building a prototype',
  'the point where I started paying much closer attention to design',
  'I’ve come a long way since then.',
  'everything that happens beyond the interface',
  'so I decided to build it myself',
  'building the entire e-commerce system',
  'figuring out the right architecture',
  'I enjoy being involved beyond the screen',
  'Sometimes it’s just something I wish existed',
  'notice a small friction in something I use every day, then build a simple way around it',
  'good judgement and good execution',
  'I don’t see them as separate interests',
  'I’m still learning',
];

// wraps every SKIM phrase found in a paragraph's html
export const skim = (html: string, cls = 'sk') =>
  SKIM.reduce((h, p) => (h.includes(p) ? h.replace(p, `<strong class="${cls}">${p}</strong>`) : h), html);

// ---- annotated take: five one-line notes on the cover photo. x, y are percents of the photo where the pin sits;
// `to` is the FULL section the note leads into
export const NOTES = [
  { to: 'start', x: 58, y: 33, text: 'Soumik Halder. Design engineer in Bengaluru.', at: 'his face' },
  { to: 'vayu', x: 33, y: 57, text: 'Started in front-end. Figma Buildathon 2026 pulled me into design.', at: 'the sign' },
  { to: 'whyclub', x: 61, y: 53, text: 'Builds the whole thing. WhyClub, from storefront to shipping.', at: 'his peace sign' },
  { to: 'fontpreview', x: 61, y: 91, text: 'Small problems are worth solving too. Font Preview.', at: 'his shoes' },
  { to: 'interests', x: 87, y: 27, text: 'Likes the details you’d miss if they were gone.', at: 'the plants' },
];

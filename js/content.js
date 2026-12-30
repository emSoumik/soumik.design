// Copy and links the whole site shares.
export const EMAIL = 'soumikhalder026@gmail.com';

export const GITHUB = 'https://github.com/emSoumik';
export const INSTAGRAM = 'https://www.instagram.com/soumikhalder_/';

// every place you can find me, in the order the footers and the top bar show them. handle is what a label can show
export const SOCIALS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/soumik7/', handle: 'soumik7' },
  { label: 'GitHub', href: GITHUB, handle: 'emSoumik' },
  { label: 'Instagram', href: INSTAGRAM, handle: 'soumikhalder_' },
  { label: 'X', href: 'https://x.com/soumikkhalder', handle: 'soumikkhalder' },
  { label: 'Email', href: `mailto:${EMAIL}`, handle: EMAIL },
];

// the night's music credit. soumik fills these in from the licence: until title is set, production plays the synthesized pad
// and nothing is shown anywhere. once it is, the footer (SiteFoot.astro) shows the credit while the night is on, never by day.
// two steps: fill these in AND delete the public/assets/night/music/ line in .gitignore, or the track never deploys and the
// credit names music that isn't playing
export const MUSIC_CREDIT = { title: '', by: '', source: '', licensed: true };

export const WHYCLUB ={ href: 'https://whyclub.in', domain: 'whyclub.in', design: 'https://whyclub.soumik.design', designDomain: 'whyclub.soumik.design' };

// href: the write-up on devpost. app: the thing itself, live
export const VAYU = { href: 'https://devpost.com/software/vayu-ro0jfd', domain: 'devpost.com', app: 'https://vayu.soumik.design' };

export const READER = { href: 'https://reader.soumik.design', domain: 'reader.soumik.design' };

export const FONTPREVIEW = { href: 'https://github.com/emSoumik/font-preview', domain: 'github.com' };

export const css = (text) => document.head.insertAdjacentHTML('beforeend', `<style>${text}</style>`);

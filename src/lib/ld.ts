// who the site is about, as structured data. google reads each page's json-ld on its own, so a bare @id names nobody:
// the full person goes on the pages about him (home, /about/), the short ref everywhere else
import { SOCIALS } from '../../js/content.js';

export const SITE = 'https://soumik.design/';
export const PERSON_ID = `${SITE}#person`;
export const WEBSITE_ID = `${SITE}#website`;

export const DESCRIPTION = 'I’m Soumik Halder, a Design Engineer working in UX, UI, product and interaction design.';

export const PERSON = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Soumik Halder',
  givenName: 'Soumik',
  familyName: 'Halder',
  alternateName: ['Soumik', 'soumik.design'],
  jobTitle: 'Design Engineer',
  description: DESCRIPTION,
  url: SITE,
  image: `${SITE}assets/brand/avatar.png`,
  homeLocation: { '@type': 'Place', name: 'Bengaluru, India' },
  knowsAbout: ['Design engineering', 'Interface design', 'UI design', 'UX design', 'Interaction design', 'Product design', 'Motion design', 'WebGL', 'GLSL shaders', 'Frontend development', 'Brand design'],
  // the profiles that are his and link back here (email stays out: it's on the page already)
  sameAs: SOCIALS.filter((s) => !s.href.startsWith('mailto:')).map((s) => s.href),
};

export const PERSON_REF = { '@type': 'Person', '@id': PERSON_ID, name: 'Soumik Halder', url: SITE };

export const WEBSITE = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: SITE,
  name: 'Soumik Halder',
  alternateName: ['Soumik Design', 'soumik.design', 'Soumik'],
  inLanguage: 'en',
  publisher: { '@id': PERSON_ID },
};

// a page about him: home and /about/ say the same person, each in full
export const profilePage = (url: string, name: string, modified: Date) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'ProfilePage', '@id': `${url}#profile`, url, name, dateModified: modified.toISOString().slice(0, 10), isPartOf: { '@id': WEBSITE_ID }, mainEntity: { '@id': PERSON_ID } },
    PERSON,
  ],
});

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
  identifier: 'soumik-halder',
  name: 'Soumik Halder',
  givenName: 'Soumik',
  familyName: 'Halder',
  alternateName: ['Soumik', 'Soumik Design', 'Soumik Halder Design', 'soumik.design', 'emSoumik', 'soumikkhalder'],
  jobTitle: 'Design Engineer',
  description: DESCRIPTION,
  url: SITE,
  mainEntityOfPage: SITE,
  image: `${SITE}assets/brand/avatar-512.png`,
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
  alternateName: ['Soumik Design', 'Soumik Halder Design', 'soumik.design', 'Soumik'],
  description: DESCRIPTION,
  inLanguage: 'en',
  author: { '@id': PERSON_ID },
  publisher: { '@id': PERSON_ID },
};

const SECTIONS: Record<string, string> = {
  about: 'About',
  projects: 'Projects',
  blog: 'Blog',
  vault: 'Vault',
};

export const breadcrumbs = (pathname: string, title: string) => {
  const parts = pathname.split('/').filter(Boolean);
  if (!parts.length || !(parts[0] in SECTIONS)) return null;
  const items: Array<{ name: string; item: string }> = [
    { name: 'Soumik Halder', item: SITE },
    { name: SECTIONS[parts[0]], item: `${SITE}${parts[0]}/` },
  ];
  if (parts.length > 1) items.push({ name: title, item: `${SITE}${parts.join('/')}/` });
  return {
    '@type': 'BreadcrumbList',
    '@id': `${SITE}${parts.join('/')}/#breadcrumb`,
    itemListElement: items.map((entry, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: entry.name,
      item: entry.item,
    })),
  };
};

export const collectionPage = (url: string, name: string, description: string) => ({
  '@type': 'CollectionPage',
  '@id': `${url}#page`,
  url,
  name,
  description,
  inLanguage: 'en',
  isPartOf: { '@id': WEBSITE_ID },
  author: PERSON_REF,
  about: { '@id': PERSON_ID },
});

// home is his one profile page: the whole Person lives there
export const profilePage = (url: string, name: string, modified: Date) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'ProfilePage', '@id': `${url}#profile`, url, name, dateModified: modified.toISOString().slice(0, 10), isPartOf: { '@id': WEBSITE_ID }, mainEntity: { '@id': PERSON_ID } },
    PERSON,
  ],
});

// /about/ talks about him but isn't the profile: it points at the Person on home, so search keeps home as the main result
export const aboutPage = (url: string, name: string, modified: Date) => ({
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  '@id': `${url}#page`,
  url,
  name,
  dateModified: modified.toISOString().slice(0, 10),
  inLanguage: 'en',
  isPartOf: { '@id': WEBSITE_ID },
  about: PERSON_REF,
  mainEntity: PERSON_REF,
});

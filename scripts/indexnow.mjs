// tells bing (and the other IndexNow engines: yandex, seznam, naver) that the site's pages changed, so they recrawl them
// soon. google doesn't use IndexNow: it reads the sitemap from Search Console. run after a deploy that adds or changes pages:
//   node scripts/indexnow.mjs            every url in the live sitemap
//   node scripts/indexnow.mjs /blog/x/   just these paths
// the key is the file public/<KEY>.txt, served at the site's root; keep the two in step
const KEY = '43db326a9abf4767a2a7f4e7ae3b5a2f';
const SITE = 'https://soumik.design';

const paths = process.argv.slice(2);
const urls = paths.length
  ? paths.map((p) => new URL(p, SITE).href)
  : [...(await (await fetch(`${SITE}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'soumik.design', key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
console.log(`${res.status} ${res.statusText}: ${urls.length} url(s)`);

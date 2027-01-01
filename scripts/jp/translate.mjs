// one html page, english in, japanese out. a phrase is looked up by its english words; a phrase with markup inside it
// is keyed with numbered tags ("Things I designed, <0>then built.</0>") so classes and links never enter the dictionary.
import { parse, serialize, decode, escText, getAttr, setAttr } from './html.mjs';

const INLINE = new Set('a abbr b br button cite code em i kbd mark q s small span strong sub sup time u wbr'.split(' '));
const SKIP = new Set(['script', 'style', 'code', 'pre', 'svg', 'noscript-never']);
const ATTRS = ['aria-label', 'alt', 'title', 'placeholder', 'data-label', 'data-cap', 'data-caption', 'data-name', 'data-title', 'data-say', 'data-alt'];
const META = /^(description|twitter:title|twitter:description|twitter:image:alt|og:title|og:description|og:image:alt)$/;
export const norm = (s) => s.replace(/[ \t\r\n]+/g, ' ').trim();
const wordy = (s) => /[A-Za-z]{2}|^\s*[A-Za-z]\s*$/.test(s.replace(/<\/?\d+\/?>/g, ''));

// the numbered-tag form of an element's insides, or null when it holds a block or nothing but one text node
function phrase(node) {
  const tags = [];
  let words = '', bad = false;
  const walk = (kids) => kids.map((k) => {
    if (k.text !== undefined) { const t = decode(k.text); words += t; return t; }
    if (k.raw !== undefined) return '';
    const tag = k.tag.toLowerCase();
    const i = tags.push(k) - 1;
    if (tag === 'svg' || tag === 'img' || tag === 'picture' || (k.kids.length === 0)) return `<${i}/>`;
    if (!INLINE.has(tag)) { bad = true; return ''; }
    return `<${i}>${walk(k.kids)}</${i}>`;
  }).join('');
  const key = norm(walk(node.kids));
  const own = node.kids.some((k) => k.text !== undefined && wordy(decode(k.text)));
  return bad || !tags.length || !own ? null : { key, tags };
}

function rebuild(value, tags) {
  const out = [], stack = [out];
  for (const part of value.split(/(<\/?\d+\/?>)/)) {
    const m = /^<(\/)?(\d+)(\/)?>$/.exec(part);
    if (!m) { if (part) stack[stack.length - 1].push({ text: escText(part) }); continue; }
    const src = tags[Number(m[2])];
    if (!src) throw new Error(`unknown tag <${m[2]}> in "${value}"`);
    if (m[1]) stack.pop();
    else if (m[3]) stack[stack.length - 1].push(src);
    else { const copy = { ...src, kids: [] }; stack[stack.length - 1].push(copy); stack.push(copy.kids); }
  }
  return out;
}

export function translatePage(html, dict, { missing = new Set(), link = (h) => h } = {}) {
  const t = (s) => { const k = norm(s); if (k in dict) return dict[k]; if (wordy(k)) missing.add(k); return null; };
  const attrs = (n) => {
    const tag = n.tag.toLowerCase();
    for (const a of ATTRS) { const v = getAttr(n, a); if (v) { const j = t(v); if (j !== null) setAttr(n, a, j); } }
    if (tag === 'meta' && META.test(getAttr(n, 'name') ?? getAttr(n, 'property') ?? '')) {
      const j = t(getAttr(n, 'content') ?? ''); if (j !== null) setAttr(n, 'content', j);
    }
    if (tag === 'a' || tag === 'area') { const h = getAttr(n, 'href'); if (h) setAttr(n, 'href', link(h)); }
  };
  let last = ''; // the words just before, in reading order
  const walk = (node) => {
    if (node.tag) {
      attrs(node);
      const tag = node.tag.toLowerCase();
      if (tag === 'title') { const j = t(decode(node.kids[0]?.text ?? '')); if (j !== null) node.kids = [{ text: escText(j) }]; return; }
      if (SKIP.has(tag) || getAttr(node, 'translate') === 'no') return;
      const p = phrase(node);
      if (p && p.key in dict) {
        p.tags.forEach(attrs);
        node.kids = rebuild(dict[p.key], p.tags);
        last = dict[p.key].replace(/<\/?\d+\/?>/g, '');
        return;
      }
    }
    for (const k of node.kids) {
      if (k.tag !== undefined) walk(k);
      else if (k.text !== undefined) {
        const raw = decode(k.text), punct = norm(raw);
        // a full stop or comma left on its own between two tags belonged to the english sentence around it
        if (punct === '.' || punct === ',') { k.text = punct === ',' || /[。？！]$/.test(last) ? '' : '。'; continue; }
        const j = punct ? t(raw) : null;
        if (punct) last = j ?? punct;
        if (j !== null) k.text = escText((/^\s/.test(raw) ? ' ' : '') + j + (/\s$/.test(raw) ? ' ' : ''));
      }
    }
  };
  const root = parse(html);
  walk(root);
  return serialize(root);
}

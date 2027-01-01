// a small, dependency-free html tree: enough for astro's own output. round-trips what it doesn't touch.
export const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title']);

export function parse(src) {
  const root = { tag: null, kids: [] };
  const stack = [root];
  const push = (n) => stack[stack.length - 1].kids.push(n);
  let i = 0;
  while (i < src.length) {
    if (src.startsWith('<!--', i)) {
      const e = src.indexOf('-->', i + 4), stop = e < 0 ? src.length : e + 3;
      push({ raw: src.slice(i, stop) }); i = stop; continue;
    }
    if (src[i] === '<' && /[!?]/.test(src[i + 1])) {
      const stop = src.indexOf('>', i) + 1;
      push({ raw: src.slice(i, stop) }); i = stop; continue;
    }
    const close = src[i] === '<' && src[i + 1] === '/' && /^<\/([a-zA-Z][\w:-]*)\s*>/.exec(src.slice(i, i + 80));
    if (close) {
      const at = stack.map((n) => n.tag?.toLowerCase()).lastIndexOf(close[1].toLowerCase());
      if (at > 0) stack.length = at;
      i += close[0].length; continue;
    }
    if (src[i] === '<' && /[a-zA-Z]/.test(src[i + 1])) {
      let j = i + 1, q = '';
      for (; j < src.length; j++) {
        const c = src[j];
        if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break;
      }
      const open = src.slice(i, j + 1);
      const tag = /^<([^\s/>]+)/.exec(open)[1];
      const node = { tag, open, kids: [], self: /\/>$/.test(open) || VOID.has(tag.toLowerCase()) };
      push(node); i = j + 1;
      if (node.self) continue;
      if (RAW.has(tag.toLowerCase())) {
        const re = new RegExp(`</${tag}\\s*>`, 'ig'); re.lastIndex = i;
        const m = re.exec(src), stop = m ? m.index : src.length;
        node.kids.push({ text: src.slice(i, stop) }); i = m ? re.lastIndex : stop; continue;
      }
      stack.push(node); continue;
    }
    let e = src.indexOf('<', i + 1); if (e < 0) e = src.length;
    const kids = stack[stack.length - 1].kids, last = kids[kids.length - 1];
    if (last && last.text !== undefined) last.text += src.slice(i, e); else push({ text: src.slice(i, e) });
    i = e;
  }
  return root;
}

export const serialize = (n) => n.raw ?? n.text ?? (n.tag === null
  ? n.kids.map(serialize).join('')
  : n.open + n.kids.map(serialize).join('') + (n.self ? '' : `</${n.tag}>`));

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', middot: '·', rarr: '→', larr: '←', times: '×' };
export const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#'
  ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10))
  : ENT[e] ?? m));
export const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function getAttr(node, name) {
  const m = new RegExp(`\\s${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s/>])`, 'i').exec(node.open);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : null;
}
export function setAttr(node, name, value) {
  const re = new RegExp(`(\\s${name})(\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+))?(?=[\\s/>])`, 'i');
  const next = `="${escAttr(value)}"`;
  node.open = re.test(node.open) ? node.open.replace(re, (_, n) => n + next) : node.open.replace(/\s*\/?>$/, (end) => ` ${name}${next}${end}`);
}

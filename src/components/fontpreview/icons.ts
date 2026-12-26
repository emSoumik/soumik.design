// finder icons, drawn in the page's cut-paper colours. html strings: both demos build their lists at runtime
import { extColor, type Item } from './data';

export const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PAGE = 'M6 3h25l11 11v43H6z';
const FOLD = 'M31 3v11h11';
const doc = (inner: string) => `<svg viewBox="0 0 48 60" aria-hidden="true"><path d="${PAGE}" fill="#fff" stroke="#c9c9ce" stroke-width="1.4" stroke-linejoin="round"/><path d="${FOLD}" fill="#f0f0f2" stroke="#c9c9ce" stroke-width="1.4" stroke-linejoin="round"/>${inner}</svg>`;
const band = (c: string, t: string, label: string) => `<rect x="2" y="38" width="44" height="14" rx="3" fill="${c}"/><text x="24" y="48.2" text-anchor="middle" font-size="9" font-weight="700" fill="${t}" font-family="system-ui, sans-serif">${label}</text>`;
// web fonts have no thumbnail on macos, so theirs stays a blank page with its label
const WEB = new Set(['woff', 'woff2']);

export function icon(x: Item): string {
  if (x.type === 'folder') return '<svg viewBox="0 0 60 48" aria-hidden="true"><path d="M3 9a5 5 0 0 1 5-5h14l6 6h24a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#2a5bd7"/><path d="M3 18h54v23a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#4f86f7"/></svg>';
  if (x.type === 'font') {
    const c = extColor(x.ext!);
    const art = WEB.has(x.ext!) ? '' : `<text x="24" y="31" text-anchor="middle" font-size="19" fill="#1f1d1b" style="font-family:'${x.font!.family}',Georgia,serif">${x.font!.glyphs ? 'अ' : 'Aa'}</text>`;
    return doc(art + band(c.c, c.t, x.ext!.toUpperCase()));
  }
  if (x.type === 'image') return `<img src="${x.src}.webp" alt="" width="${x.w}" height="${x.h}" loading="lazy" decoding="async" draggable="false" />`;
  if (x.type === 'text') return doc('<path d="M12 22h20M12 28h24M12 34h18M12 40h22M12 46h14" stroke="#9a9aa2" stroke-width="2" stroke-linecap="round"/>');
  if (x.type === 'pdf') return doc(band('#e8412f', '#fff', 'PDF'));
  if (x.type === 'zip') return doc('<path d="M22 6v4M26 10v4M22 14v4M26 18v4M22 22v4" stroke="#1f1d1b" stroke-width="3"/><rect x="21" y="27" width="6" height="8" rx="1.5" fill="#ffd04a" stroke="#1f1d1b" stroke-width="1.4"/>' + band('#1f1d1b', '#fff', 'ZIP'));
  if (x.type === 'app') return x.id === 'app'
    ? '<img src="/assets/work/font-preview/icon-light.webp" alt="" width="88" height="88" draggable="false" />'
    : '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="3" width="42" height="42" rx="10" fill="#1f1d1b"/><text x="24" y="31" text-anchor="middle" font-size="19" fill="#fff" style="font-family:Georgia,serif">F</text></svg>';
  return doc('');
}

// everything the desktop and phone pages share: links, the install strings, and the pretend mac's files. the fonts are
// real google fonts; file names and formats are picked so the folder covers all seven the extension reads
export const REPO = 'https://github.com/emSoumik/font-preview';
export const DMG = 'https://github.com/emSoumik/font-preview/releases/latest';
export const GUIDE = 'https://github.com/emSoumik/font-preview/blob/main/docs/install.md';
export const INSTALL = 'curl -fsSL https://raw.githubusercontent.com/emSoumik/font-preview/main/scripts/install.sh | bash';
// the readme's prompt, word for word, so an agent installs it the way the repo says to
export const AGENT = `Install the Font Preview Quick Look extension on this Mac from
https://github.com/emSoumik/font-preview.

1. Run: ${INSTALL}
   It downloads the latest DMG from GitHub Releases, copies FontPreview.app to
   /Applications, clears the quarantine flag on that app only, opens it once to
   register the extension, and turns the extension on.
2. Verify: \`pluginkit -m -i com.soumik.FontPreview.Extension\` must print a line
   that starts with "+". If it starts with "-" or prints nothing, run
   \`pluginkit -e use -i com.soumik.FontPreview.Extension && qlmanage -r\`, then check again.
3. If it still isn't on, tell me to open System Settings > General >
   Login Items & Extensions > Quick Look and switch on Font Preview.
4. Tell me that macOS may show "Background Items Added" for Font Preview.
   That's the once-a-day update check, and it's safe to leave on.

Rules: don't use sudo, and don't turn off Gatekeeper system-wide
(no \`spctl --master-disable\`). Don't run \`qlmanage -p\`; it opens a window and waits.
When you're done, tell me the installed version:
\`defaults read /Applications/FontPreview.app/Contents/Info CFBundleShortVersionString\``;

export const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Instrument+Serif:ital@0;1&family=Fraunces:ital,opsz,wght@0,9..144,100..900&family=JetBrains+Mono:wght@100..800&family=Tiro+Devanagari+Hindi:ital@0;1&family=Bricolage+Grotesque:opsz,wght@12..96,200..800&family=Caprasimo&family=Space+Mono:ital,wght@0,400;0,700;1,400;1,700&display=swap';

export type Face = { name: string; w: number; i?: boolean };
export type Font = { family: string; format: string; by: string; faces: Face[]; sample?: string; set?: string[]; glyphs?: string };
export type Dir = 'Recents' | 'Applications' | 'Desktop' | 'Downloads' | 'Fonts' | 'Trash';
export type Kind = 'folder' | 'font' | 'image' | 'text' | 'pdf' | 'zip' | 'app' | 'mov';
export type Item = {
  id: string; name: string; type: Kind; kind: string;
  font?: Font; ext?: string; // fonts
  src?: string; w?: number; h?: number; // images: path without extension, avif + webp
  text?: string;
  html?: string; // text, pdf and zip previews
  opens?: Dir; // folders
};

const face = (name: string, w: number, i = false): Face => ({ name, w, i });
const VARIABLE = [face('Thin', 100), face('Light', 300), face('Regular', 400), face('Medium', 500), face('Bold', 700), face('Black', 900)];

const font = (id: string, name: string, ext: string, kind: string, f: Font): Item => ({ id, name, ext, kind, type: 'font', font: f });
const ART = '/assets/work/font-preview/art/';
const image = (id: string, name: string, file: string, w: number, h: number): Item => ({ id, name, type: 'image', kind: 'PNG image', src: ART + file, w, h });
const folder = (dir: Dir): Item => ({ id: 'dir-' + dir, name: dir, type: 'folder', kind: 'Folder', opens: dir });

export const FILES: Item[] = [
  font('geist', 'Geist[wght].woff2', 'woff2', 'Web font (WOFF2)', { family: 'Geist', format: 'WOFF2 Variable', by: 'Basement.studio, Andrés Briganti, Mateo Zaragoza', faces: VARIABLE }),
  font('fraunces', 'Fraunces[opsz,wght].ttf', 'ttf', 'TrueType font', { family: 'Fraunces', format: 'TrueType Variable', by: 'Undercase Type', faces: VARIABLE }),
  font('instrument', 'InstrumentSerif.ttc', 'ttc', 'TrueType collection', { family: 'Instrument Serif', format: 'TrueType Collection', by: 'Rodrigo Fuenzalida, Jordan Egstad', faces: [face('Regular', 400), face('Italic', 400, true)] }),
  font('tiro', 'TiroDevanagariHindi-Regular.otf', 'otf', 'OpenType font', {
    family: 'Tiro Devanagari Hindi', format: 'OpenType', by: 'Tiro Typeworks, John Hudson, Fiona Ross', faces: [face('Regular', 400), face('Italic', 400, true)],
    sample: 'आज की हवा कैसी है? The quick brown fox',
    set: ['अ आ इ ई उ ऊ ऋ ए ऐ ओ औ', 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण', 'त थ द ध न प फ ब भ म य र ल व', '० १ २ ३ ४ ५ ६ ७ ८ ९', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    glyphs: 'अआइईउऊऋएऐओऔकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह',
  }),
  font('spacemono', 'SpaceMono.otc', 'otc', 'OpenType collection', { family: 'Space Mono', format: 'OpenType Collection', by: 'Colophon Foundry', faces: [face('Regular', 400), face('Italic', 400, true), face('Bold', 700), face('Bold Italic', 700, true)] }),
  font('bricolage', 'BricolageGrotesque.woff', 'woff', 'Web font (WOFF)', { family: 'Bricolage Grotesque', format: 'WOFF', by: 'Mathieu Triay', faces: [face('Light', 300), face('Regular', 400), face('Bold', 700), face('ExtraBold', 800)] }),
  font('caprasimo', 'Caprasimo.dfont', 'dfont', 'Mac suitcase', { family: 'Caprasimo', format: 'Mac suitcase', by: 'Phaedra Charles, Flavia Zimbardi', faces: [face('Regular', 400)] }),
  font('jetbrains', 'JetBrainsMono[wght].ttf', 'ttf', 'TrueType font', { family: 'JetBrains Mono', format: 'TrueType Variable', by: 'JetBrains, Philipp Nurullin, Konstantin Bulenkov', faces: [face('Thin', 100), face('Light', 300), face('Regular', 400), face('Bold', 700), face('ExtraBold', 800)] }),
];

// what it is and why it exists, set as a document rather than a plain text dump
const readme: Item = { id: 'readme', name: 'Read me.rtf', type: 'text', kind: 'Rich text document', html: `<h1>Font Preview</h1>
<p class="lead">Quick Look for fonts. Select a font file in Finder, press Space, and see the whole font.</p>
<h2>Why I built it</h2>
<p>A folder of downloaded fonts told me nothing. macOS showed one line for a TrueType font and only an icon for a WOFF2, so to really see a font I had to install it first.</p>
<p>Quick Look was already the right place: select, Space, look, move on. It just needed to understand fonts.</p>
<h2>What you see</h2>
<ul><li>Sample text from large to small, the character set and every glyph</li><li>A menu for weights and collections, opening on Regular</li><li>A light and dark switch</li></ul>
<p class="facts">TTF, OTF, TTC, OTC, DFONT, WOFF and WOFF2. macOS 14 or later, 2.5 MB. Free, MIT, written in Swift.</p>` };
const app: Item = { id: 'app', name: 'Font Preview.app', type: 'app', kind: 'Application' };

export const DIRS: Record<Dir, Item[]> = {
  Fonts: FILES,
  Downloads: [
    folder('Fonts'), readme,
    image('sky', 'town-sky.png', 'town-sky', 1024, 1024),
    image('peach', 'town-peach.png', 'town-peach', 1024, 1024),
    image('cat', 'blob-cat.png', 'blob-cat', 1200, 673),
    { id: 'invoice', name: 'invoice-final-v3.pdf', type: 'pdf', kind: 'PDF document', text: 'Invoice\n\n1 × Font Preview ........ 0.00\n\nTotal due ................ 0.00' },
  ],
  Desktop: [
    { ...readme, id: 'readme-desk' },
    image('sun', 'moodboard.png', 'sheet-sun', 1600, 896),
    { ...FILES[0], id: 'geist-desk' },
  ],
  Applications: [app, { id: 'fontbook', name: 'Font Book.app', type: 'app', kind: 'Application' }],
  Trash: [
    { id: 'zip', name: 'fonts I installed just to look at.zip', type: 'zip', kind: 'ZIP archive', text: 'Installed to see them once.\nNot needed any more.' },
    { ...FILES[1], id: 'fraunces-thin', name: 'Fraunces-Thin.ttf' },
  ],
  Recents: [FILES[0], readme, FILES[2]],
};

export const findItem = (id: string) => Object.values(DIRS).flat().find((x) => x.id === id);

// the seven formats, each tied to the file that shows it, in the colour of its sticker
export const FORMATS = [
  { ext: 'ttf', id: 'fraunces', c: '#e8412f', t: '#fff' },
  { ext: 'otf', id: 'tiro', c: '#ffd04a', t: '#1f1d1b' },
  { ext: 'ttc', id: 'instrument', c: '#2a5bd7', t: '#fff' },
  { ext: 'otc', id: 'spacemono', c: '#f7a8c4', t: '#1f1d1b' },
  { ext: 'dfont', id: 'caprasimo', c: '#1f8a3a', t: '#fff' },
  { ext: 'woff', id: 'bricolage', c: '#ff9a5c', t: '#1f1d1b' },
  { ext: 'woff2', id: 'geist', c: '#1f1d1b', t: '#ffd04a' },
];
export const extColor = (ext: string) => FORMATS.find((f) => f.ext === ext) ?? FORMATS[0];

// "try this" buttons: each drives the demo to one thing the preview does, and says in one line why it matters
export type Try = { id: 'web' | 'regular' | 'glyphs' | 'dark' | 'without'; label: string; why: string };
export const TRIES: Try[] = [
  { id: 'web', label: 'Open a web font', why: 'macOS shows nothing for a WOFF2. Here it opens like any other font.' },
  { id: 'regular', label: 'Switch weights', why: 'Variable fonts and collections open on Regular, not Thin. The menu switches the rest.' },
  { id: 'glyphs', label: 'See every glyph', why: 'Only characters the font really has are listed, so a gap tells you something.' },
  { id: 'dark', label: 'Check it on dark', why: 'One switch in the preview, without touching the rest of your Mac.' },
  { id: 'without', label: 'Compare without it', why: 'This is the same file in macOS on its own.' },
];

export const LATIN = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz', '0123456789', '!?&@#$%*()[]{}<>/\\|+-=~_.,:;\'"«»–—…•', 'ÀÁÂÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÖØŒÙÚÛÜŸß'];
export const GLYPHS = 'AÁĂÂÄÀĀĄÅÃÆBCĆČÇĈĊDĎĐEÉĚÊËĖÈĒĘFGĞĢĠHĦIÍÎÏİÌĪĮJKĶLĹĽĻŁMNŃŇŅÑOÓÔÖÒŐŌØÕŒPÞQRŔŘŖSŚŠŞȘTŤŢȚUÚÛÜÙŰŪŲŮVWẂŴẄẀXYÝŶŸỲZŹŽŻ';

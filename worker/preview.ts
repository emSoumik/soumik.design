// link previews. the page's own tags give everyone the still card (and iMessage the mp4 as og:video).
// these apps animate a gif og:image instead, so only they get it swapped in. unknown apps keep the still.
const GIF_BOTS = /LinkedInBot|Slackbot|Discordbot/i;

interface El {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  remove(): void;
}

// workerd global (not in lib.dom)
declare class HTMLRewriter {
  on(selector: string, handlers: { element(el: El): void }): HTMLRewriter;
  transform(res: Response): Response;
}

// a page that has a moving card names it in <meta name="preview:gif">, above its og tags; others pass through
function withGif(page: Response) {
  let gif: string | null = null;
  const res = new HTMLRewriter()
    .on('meta[name="preview:gif"]', { element: (el) => { gif = el.getAttribute('content'); } })
    .on('meta[property="og:image"]', { element: (el) => { if (gif) el.setAttribute('content', gif); } })
    .on('meta[property="og:image:type"]', { element: (el) => { if (gif) el.setAttribute('content', 'image/gif'); } })
    .on('meta[property^="og:video"]', { element: (el) => { if (gif) el.remove(); } })
    .transform(page);
  const out = new Response(res.body, res);
  out.headers.append('Vary', 'User-Agent');
  out.headers.delete('ETag');
  return out;
}

export async function preview(request: Request, assets: { fetch(request: Request): Promise<Response> }) {
  if (request.method === 'HEAD' || !GIF_BOTS.test(request.headers.get('User-Agent') ?? '')) return assets.fetch(request);
  // the swap needs the whole page, never a 304
  const headers = new Headers(request.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');
  const page = await assets.fetch(new Request(request.url, { method: request.method, headers }));
  return page.status === 200 ? withGif(page) : page;
}

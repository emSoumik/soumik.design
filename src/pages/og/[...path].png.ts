// every page's link preview as a png, drawn at build time (see lib/og.ts)
import type { APIRoute } from 'astro';
import { cards } from '../../lib/og';
import { png, type Spec } from '../../lib/og-card/render';

export async function getStaticPaths() {
  return (await cards()).map((c) => ({ params: { path: c.path }, props: { spec: c.spec } }));
}

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await png((props as { spec: Spec }).spec)), { headers: { 'Content-Type': 'image/png' } });

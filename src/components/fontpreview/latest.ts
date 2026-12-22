// the newest release's dmg, so download saves the file instead of opening github. asked at build time for the link in
// the page, and again in the browser (actions.ts) in case a release came out since. null: keep the releases page
export async function latestDmg(): Promise<string | null> {
  try {
    const r = await fetch('https://api.github.com/repos/emSoumik/font-preview/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    const { assets } = (await r.json()) as { assets?: { name: string; browser_download_url: string }[] };
    return assets?.find((a) => a.name.endsWith('.dmg'))?.browser_download_url ?? null;
  } catch {
    return null;
  }
}

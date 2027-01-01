// four days of air, hour by hour: two gone, today, and tomorrow. the page asks open-meteo for them as it is read (the same model
// and the same number the app uses); this copy, saved on 30 dec 2026 at 2 pm, is what shows until they land, or if they never do
const SAVED: Record<City, number[]> = {
  bengaluru: [61, 61, 61, 61, 61, 61, 61, 62, 62, 63, 63, 63, 62, 62, 62, 61, 61, 61, 60, 60, 60, 60, 60, 60, 60, 59, 59, 60, 60, 60, 61, 60, 60, 60, 60, 61, 61, 61, 61, 61, 61, 61, 62, 62, 62, 61, 61, 60, 59, 59, 58, 57, 57, 55, 55, 53, 52, 52, 51, 50, 49, 48, 47, 47, 46, 46, 45, 43, 42, 42, 43, 43, 43, 43, 43, 42, 42, 42, 42, 43, 43, 44, 45, 45, 46, 47, 47, 47, 48, 48, 48, 48, 47, 47, 47, 48],
  mumbai: [139, 135, 131, 127, 125, 122, 119, 116, 114, 113, 112, 111, 111, 111, 112, 112, 114, 115, 117, 118, 119, 120, 121, 121, 122, 122, 123, 124, 124, 125, 126, 127, 128, 129, 130, 131, 132, 134, 135, 136, 137, 138, 137, 138, 140, 142, 146, 149, 151, 151, 152, 153, 153, 153, 153, 153, 154, 154, 154, 154, 154, 155, 156, 157, 157, 175, 184, 184, 175, 159, 159, 159, 159, 159, 159, 159, 159, 159, 159, 159, 159, 159, 159, 160, 160, 160, 166, 161, 193, 210, 218, 220, 218, 210, 191, 161],
  delhi: [223, 225, 226, 227, 226, 223, 219, 214, 210, 205, 201, 199, 197, 195, 193, 192, 190, 189, 187, 185, 182, 178, 175, 171, 169, 166, 164, 162, 161, 161, 161, 162, 164, 165, 166, 167, 168, 168, 168, 168, 168, 167, 166, 164, 163, 162, 161, 160, 159, 158, 157, 157, 156, 156, 156, 155, 155, 155, 154, 154, 154, 154, 155, 155, 156, 156, 156, 157, 157, 157, 157, 157, 157, 158, 158, 158, 158, 158, 158, 158, 158, 158, 158, 158, 157, 157, 157, 156, 156, 156, 156, 156, 156, 157, 157, 157],
};
export type City = 'bengaluru' | 'mumbai' | 'delhi';
export const NAME: Record<City, string> = { bengaluru: 'Bengaluru', mumbai: 'Mumbai', delhi: 'Delhi' };
export interface Air { live: boolean; day: string; now: number; all: Record<City, number[]> }
export const HOURS = 96, TODAY = 48, FIRST: City = 'bengaluru';
/** the air as the page knows it. day is today's date where the cities are, now the hour there */
export const AIR: Air = { live: false, day: '2026-12-30', now: 14, all: SAVED };
export const today = (c: City) => AIR.all[c].slice(TODAY, TODAY + 24);
export const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
/** the weekday, n days from today */
export const dayName = (n: number, how: 'short' | 'long' = 'short') => new Date(Date.parse(`${AIR.day}T12:00:00Z`) + n * 864e5).toLocaleDateString('en-GB', { weekday: how, timeZone: 'UTC' });
/** the cleanest two hours in a row, from one hour up to another */
export const calm = (aqi: readonly number[], from = 0, to = aqi.length) => { let k = from; for (let i = from; i < to - 1; i++) if (aqi[i] + aqi[i + 1] < aqi[k] + aqi[k + 1]) k = i; return k; };
export const span = (k: number) => `${hourName(k % 24)} to ${hourName((k + 2) % 24)}`;
// the app's own lines for each level, * marks the words it sets in ink
const SAY = ['{p} air is *good company for a run* right now.', '{p} air is *fine company for nearly everyone* right now.', '*Kids, elders and people with asthma* feel the load first right now.', '{p} air can *bother anyone* right now. Go easy outside.', '{p} air is *risky for everyone* right now. Skip hard exercise outside.', '{p} air is *serious for everyone* right now. Please stay in.'];
export const say = (band: number, place: string, now = true) => ((globalThis as any).__jp?.(SAY[band]) ?? SAY[band]).replace(/、いま|いまは/, (m) => (now ? m : '')).replace('{p}', (globalThis as any).__jp?.(place) ?? place).replace(' right now', now ? ' right now' : '').replace(/\*(.+?)\*/g, '<b>$1</b>');

let asked: Promise<boolean> | null = null;
/** asks once for all three cities. true if the air is now live */
export function ask(): Promise<boolean> {
  return asked ??= (async () => {
    if (document.prerendering) await new Promise<void>((r) => document.addEventListener('prerenderingchange', () => r(), { once: true }));
    await new Promise<void>((r) => {
      if ('requestIdleCallback' in window) requestIdleCallback(() => r(), { timeout: 1500 });
      else setTimeout(r, 600);
    });
    try {
      const r = await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=12.97,19.08,28.61&longitude=77.59,72.88,77.21&hourly=us_aqi&past_days=2&forecast_days=2&timezone=Asia%2FKolkata', { signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer' });
      const got = await r.json() as { hourly: { time: string[]; us_aqi: (number | null)[] } }[], all = {} as Record<City, number[]>;
      (Object.keys(NAME) as City[]).forEach((c, i) => { const a = got[i].hourly.us_aqi; if (a.length < HOURS || a.slice(0, HOURS).some((v) => typeof v !== 'number')) throw 0; all[c] = a.slice(0, HOURS) as number[]; });
      const at = new Date(Date.now() + 5.5 * 36e5).toISOString(), day = got[0].hourly.time[TODAY].slice(0, 10); if (at.slice(0, 10) !== day) throw 0;
      Object.assign(AIR, { live: true, day, now: +at.slice(11, 13), all }); return true;
    } catch { return false; }
  })();
}

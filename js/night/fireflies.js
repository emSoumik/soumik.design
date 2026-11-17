// night · fireflies, faint: a few soft points of warm light that drift low over the grass and breathe
// in and out, most of the time barely there. drawn as light (light.js), no trails, no flashes
import { clamp, mulberry } from './core.js';

const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
const COL = [1, .8, .42];

export function createFireflies(N, X) {
  let F = [], on = 0;
  function sow() {
    const r = mulberry(808), n = X.mobile ? 5 : 9, W = innerWidth, H = innerHeight;
    F = Array.from({ length: n }, () => {
      const x0 = r() * W, top = X.world.ground(x0);
      return { x0, y0: top + 8 + r() * r() * (H - top - 20), ax: 40 + r() * 70, ay: 8 + r() * 16, f: [.05 + r() * .07, .13 + r() * .1, .09 + r() * .08], ph: [r() * 6.3, r() * 6.3, r() * 6.3], per: 3.5 + r() * 4, at: r() * 6.3, k: .55 + r() * .45 };
    });
  }
  // where one is and how lit, at time t (s)
  const at = (f, t) => {
    const x = f.x0 + Math.sin(t * f.f[0] + f.ph[0]) * f.ax + Math.sin(t * f.f[1] + f.ph[1]) * f.ax * .35;
    const y = f.y0 + Math.sin(t * f.f[2] + f.ph[2]) * f.ay + Math.sin(t * .4 + f.ph[1]) * 3;
    const b = sstep(.5, 1, Math.sin(t * 6.283 / f.per + f.at) * .5 + .5);
    return { x, y, b: b * f.k * on };
  };
  return {
    mount() { sow(); },
    unmount() { F = []; },
    resize() { sow(); },
    tick(X) { on = sstep(.8, 1, X.T) * (X.reduced ? .6 : 1); },
    light(L, X) {
      if (on <= .01) return;
      const t = X.reduced ? 0 : X.t / 1000;
      for (const f of F) {
        const p = at(f, t);
        if (p.b < .01) continue;
        L.glow(p.x, p.y, 9, COL, { core: .8, halo: .3, k: p.b * .55 });
      }
    },
    lights() {
      if (on <= .01) return [];
      const t = X.t / 1000, c = N.cell;
      return F.map(f => at(f, t)).filter(p => p.b > .05).map(p => ({ x: p.x / c, y: p.y / c, r: 26 / c, k: p.b * .35, tint: '#ffcf70', warm: 1 }));
    },
  };
}

import { illustrations } from './illustrations.mjs';

// what each card shows. most are flat illustrations (illustrations.mjs); the essay and the blog are shot in
// the studio (studio/). everything stands straight: nothing tilted or rotated, by his call

const site = (style) => `<div class="a site" style="${style}">soumik.design</div>`;
const css = `.site{font-size:21px;font-weight:500}`;
// centred over the object
const top = ({ name, ink, size, y }) => `${site(`left:0;right:0;top:40px;text-align:center;color:${ink};opacity:.62`)}
  <h1 class="a" style="left:0;right:0;top:${y}px;text-align:center;font-size:${size}px;color:${ink}">${name}</h1>`;

export function cards({ url }) {
  const night = 'linear-gradient(180deg,#04060f 0%,#0c1534 46%,#2a3a78 82%,#6d5f8f 100%)';
  const stars = () => { let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return `<svg class="a" style="left:0;top:0" width="1200" height="630">${Array.from({ length: 90 }, () => `<circle cx="${r() * 1200}" cy="${r() * 340}" r="${.5 + r() * .9}" fill="#fff" opacity="${.15 + r() * .6}"/>`).join('')}</svg>`; };
  return {
    ...illustrations({ url }),
    garden: { scene: 'garden', bg: '#fff', css, quality: 76, // all that weave: lighter than the rest
      type: `${site('left:72px;top:52px;color:#17181a')}<h1 class="a" style="left:67px;top:168px;font-size:108px;color:#17181a">Why my<br>portfolio<br>is a garden</h1>` },
    grab: { scene: 'knob', bg: '#fff', css,
      type: top({ name: 'After chat, I want an<br>interface I can grab', ink: '#111113', size: 84, y: 92 }) },
    blog: { scene: 'cards', bg: night, css, grain: 5, wears: ['garden', 'grab'], behind: stars(),
      type: top({ name: 'Designing, then building', ink: '#f5f5f7', size: 84, y: 104 }) },
  };
}

// flat artwork the objects wear
export function textures({ url }) {
  return {
    ask: { w: 460, h: 80, css: 'body{display:flex;align-items:center;padding-left:6px;font-size:36px;color:#8b8b92;letter-spacing:-.012em}i{width:3px;height:40px;background:#e5321d;margin-right:8px;border-radius:2px}',
      body: '<i></i>Ask anything' },
  };
}

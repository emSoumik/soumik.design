// what makes a piece run, on the board and on its write-up: a shader on a fresh canvas, a film, or the real dock
import { createReel } from '../../../js/work/reel.js';
import { net } from '../../../js/device.js';
import { liveDock } from '../../pages/projects/_whyclub/opening/dock';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const all = <T extends HTMLElement = HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
// the heavy starts (a shader's compile, the dock's frame) wait for the page to have loaded, then take turns: the stills
// are already on show, and no two land in the same frame
let line = new Promise<void>((ok) => { if (document.readyState === 'complete') ok(); else addEventListener('load', () => ok(), { once: true }); });
const inTurn = (f: () => void) => { line = line.then(() => new Promise<void>((ok) => { setTimeout(() => { try { f(); } finally { ok(); } }, 60); })); };
export interface Live { on(): void; off(): void; tilt(x: number, y: number): void; hold(on: boolean): void; hear(on: boolean): void; layers(v: number[]): void }

// words: the element holding this piece's controls (scene buttons, sound)
export function live(md: HTMLElement, words: HTMLElement | null, onSpring?: (name: string) => void): Live {
  const list = (md.dataset.scenes || '').split(',').filter(Boolean).map(Number), v = md.querySelector('video'), dock = md.querySelector<HTMLElement>('.md-dock');
  const scenes = words ? all('[data-scene]', words) : [], sound = md.closest('.bd-art')?.querySelector<HTMLElement>('[data-sound]') ?? words?.querySelector<HTMLElement>('[data-sound]');
  let lit: number[] | null = null; // a shader's layers, 1 on and 0 off
  let dk: ReturnType<typeof liveDock> | null = null;
  let reel: ReturnType<typeof createReel> | null = null, canvas: HTMLCanvasElement | null = null, walk = 0, linger = 0, running = false, docked = false, held = false, at = 0;
  const show = (k: number) => { at = k; reel?.show(list[k]); scenes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); };
  const pace = () => { clearInterval(walk); if (running && list.length > 1 && !reduced.matches) walk = window.setInterval(() => { if (!document.hidden) show((at + 1) % list.length); }, 5200); };
  scenes.forEach((b, k) => b.addEventListener('click', () => { show(k); pace(); }));
  const hush = () => { if (v) v.muted = true; sound?.setAttribute('aria-pressed', 'false'); };
  // one film heard at a time
  addEventListener('lv:heard', (e) => { if ((e as CustomEvent).detail !== md && v && !v.muted) { hush(); if (reduced.matches) v.pause(); } });
  const mute = () => { hush(); if (reduced.matches) v?.pause(); };
  const listen = () => {
    if (!v) return;
    dispatchEvent(new CustomEvent('lv:heard', { detail: md })); v.muted = false; v.currentTime = 0; sound?.setAttribute('aria-pressed', 'true');
    // a browser that won't allow sound yet still gets the film, silent
    v.play().catch((e) => { if (e.name === 'NotAllowedError') { hush(); if (!reduced.matches) v.play().catch(() => {}); } });
  };
  sound?.addEventListener('click', () => (v && !v.muted ? mute() : listen()));
  v?.addEventListener('playing', () => { md.dataset.live = ''; });
  if (v) document.addEventListener('visibilitychange', () => {
    if (!running) return;
    if (document.hidden) v.pause();
    else if (!reduced.matches && net() !== 'save') v.play().catch(() => {});
  });
  // folding a panel back puts the focus on its tab, which rings it as if a keyboard had been there. nobody's pressed a key
  const calm = () => {
    const d = dock?.querySelector('iframe')?.contentDocument; if (!d) return; let keyed = false;
    const key = () => { keyed = true; }, drop = () => { const a = d.activeElement as HTMLElement | null; if (!keyed && a && a !== d.body) a.blur(); };
    drop(); d.addEventListener('keydown', key, true); d.addEventListener('focusin', drop); setTimeout(() => { drop(); d.removeEventListener('keydown', key, true); d.removeEventListener('focusin', drop); }, 1600);
  };
  return {
    on() {
      if (running) return; running = true;
      if (list.length) inTurn(() => {
        if (!running || canvas) return;
        const c = canvas = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); md.append(c);
        reel = createReel(c, { start: list[at], onReady: () => { if (canvas === c) md.dataset.live = ''; }, onFail: () => { if (canvas === c) delete md.dataset.live; } });
        if (lit) reel.setLayers(lit);
        pace();
      });
      // on a slow line a film is only fetched for someone who stays on it; with data saver, only for a press
      else if (v) { const how = net(); if (!reduced.matches && how !== 'save') linger = window.setTimeout(() => v.play().catch(() => {}), how === 'slow' ? 2500 : 0); }
      else if (dock && !docked) { docked = true; inTurn(() => { dk = liveDock(dock, { host: dock.querySelector<HTMLElement>('.win')!, head: 14, fixed: true, dwell: 2600, seen: .2, onSpring: (s) => onSpring?.(s.name),
        // the keyboard can be inside the dock's frame: its escape is passed on, so it still closes the piece
        onEscape: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) });
        // opened from a link, before there was a dock to hold
        if (held) { dk.takeOver(); calm(); } }); }
    },
    off() {
      if (!running) return; running = false; clearInterval(walk); clearTimeout(linger);
      reel?.destroy(); reel = null; canvas?.remove(); canvas = null;
      if (list.length) delete md.dataset.live;
      if (v) { v.pause(); hush(); }
    },
    // the dock, opened: its tour stops with the tabs out, ready for a tap. put back, the tour carries on
    hold(on) { held = on; if (!dk) return; if (on) { dk.takeOver(); dk.go('bar'); calm(); } else if (!reduced.matches) dk.replay(); },
    // a film opened by a press plays with its sound; put back, it goes quiet. nobody's pressed anything on a page opened from a link
    hear(on) { if (!v) return; if (!on) { if (!v.muted) mute(); } else if (v.muted && navigator.userActivation?.hasBeenActive !== false) listen(); },
    layers(v) { lit = v; reel?.setLayers(v); },
    tilt(x, y) { reel?.setTilt(x, y); },
  };
}
// the piece on show, kept in the address so a link opens on it
export const asked = () => new URLSearchParams(location.search).get('piece');

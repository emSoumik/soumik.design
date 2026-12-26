// the walkthrough's script, shared by the player (player.ts) and the drawn screens (Scenes.astro). screens and
// button names follow the app's docs/install.md (macOS 15 and later).
//
// contract. the world is a 640x400 logical screen. each step draws in .go-scene[data-scene="<id>"].
//   cursor: n   move the pointer to the middle of the scene's [data-t="n"] (glides for CURSOR_MS)
//   click       press it: ripple, and data-down on the target under the pointer for a moment
//   set: s      add the word s to the scene's data-state; the scene's css does the rest. cleared on restart
//   zoom: n, k  move the camera onto [data-t="n"] at scale k; zoom: '' goes back to the whole screen
export const CURSOR_MS = 700;
export type Cue = { at: number; cursor?: string; click?: boolean; set?: string; zoom?: string; k?: number };
export type Step = { id: string; short: string; title: string; text: string; ms: number; cues: Cue[] };

export const STEPS: Step[] = [
  { id: 'drag', short: 'Drag', title: 'Drag it into Applications', text: 'Open the DMG you downloaded and drag Font Preview onto the Applications folder.', ms: 4400,
    cues: [{ at: 300, cursor: 'app' }, { at: 1200, click: true, set: 'grab' }, { at: 1500, cursor: 'apps', set: 'drag' }, { at: 2400, set: 'drop' }] },
  { id: 'open', short: 'Open', title: 'Open it once. macOS stops it', text: 'Open Font Preview from Applications. When it says “Not Opened”, click Done, not Move to Trash.', ms: 5800,
    cues: [{ at: 200, cursor: 'appicon' }, { at: 1000, click: true }, { at: 1300, set: 'alert' }, { at: 2100, zoom: 'done', k: 1.45 }, { at: 2500, cursor: 'done' }, { at: 3800, click: true }, { at: 4100, set: 'closed', zoom: '' }] },
  { id: 'allow', short: 'Allow', title: 'Click Open Anyway', text: 'Open System Settings, then Privacy & Security. Scroll down to Security and click Open Anyway.', ms: 6200,
    cues: [{ at: 200, cursor: 'privacy' }, { at: 1000, click: true }, { at: 1150, set: 'pane' }, { at: 1900, set: 'scrolled' }, { at: 2900, zoom: 'anyway', k: 1.6 }, { at: 3200, cursor: 'anyway' }, { at: 4600, click: true }] },
  { id: 'confirm', short: 'Confirm', title: 'Confirm it’s you', text: 'Use Touch ID or your password, then click Open Anyway again. If you see “Background Items Added”, that’s the daily update check.', ms: 7400,
    cues: [{ at: 200, set: 'auth', zoom: 'touchid', k: 1.35 }, { at: 1500, set: 'touched' }, { at: 2300, set: 'ask', zoom: 'confirm' }, { at: 2600, cursor: 'confirm' }, { at: 3700, click: true }, { at: 4000, set: 'on', zoom: '' }, { at: 5000, set: 'note' }] },
  { id: 'switch', short: 'Switch', title: 'Check the switch', text: 'It’s usually on already. If not: System Settings, General, Login Items & Extensions, the ⓘ next to Quick Look, then turn on Font Preview.', ms: 7600,
    cues: [{ at: 200, zoom: 'info', k: 1.6 }, { at: 500, cursor: 'info' }, { at: 1600, click: true }, { at: 1800, set: 'sheet' }, { at: 2400, zoom: 'panel' }, { at: 2700, cursor: 'toggle' }, { at: 3800, click: true }, { at: 3900, set: 'switched' }, { at: 4900, zoom: 'done', k: 1.45 }, { at: 5100, cursor: 'done' }, { at: 6200, click: true }, { at: 6400, set: 'closed', zoom: '' }] },
  { id: 'space', short: 'Space', title: 'Press Space on a font', text: 'Select a font in Finder and press Space. That’s it.', ms: 4600,
    cues: [{ at: 300, cursor: 'file' }, { at: 1100, click: true, set: 'selected' }, { at: 1900, set: 'key' }, { at: 2200, set: 'preview' }] },
];

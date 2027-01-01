// the one way site code asks about /jp. its pages are lang="ja" and carry a script that defines window.__jp (see
// scripts/jp/runtime.js); everywhere else, and at build time, t() hands the english straight back
export const isJa = () => globalThis.document?.documentElement.lang === 'ja';
export const t = (s) => globalThis.__jp?.(s) ?? s;

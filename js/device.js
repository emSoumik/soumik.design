const SLOW_TYPES = /^(slow-2g|2g|3g)$/;
const getConn = () => (typeof navigator !== 'undefined' ? navigator.connection : undefined);

// the screen's density can change under a canvas (dragged to another monitor, zoomed) with no resize to say so
export function onDensity(fn) {
  const watch = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { watch(); fn(); }, { once: true });
  watch();
}

export function getDeviceProfile() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { mobile: false, android: false, saveData: false, slowNet: false, lowMem: false, tinyMem: false, lowCpu: false, lowEnd: false, canPrefetchNight: false };
  }
  const conn = getConn();
  const mobile = window.innerWidth <= 640 || window.matchMedia('(pointer: coarse)').matches;
  const android = /Android/i.test(navigator.userAgent || '');
  const saveData = conn?.saveData === true;
  const slowNet = saveData || SLOW_TYPES.test(conn?.effectiveType || '');
  const mem = navigator.deviceMemory || 8;
  const lowMem = mem <= 4;
  const tinyMem = mem <= 2;
  const lowCpu = (navigator.hardwareConcurrency || 8) <= 4;
  const lowEnd = mobile && (tinyMem || (android && lowMem && lowCpu));
  const canPrefetchNight = !mobile && !slowNet && !lowEnd && !tinyMem;
  return { mobile, android, saveData, slowNet, lowMem, tinyMem, lowCpu, lowEnd, canPrefetchNight };
}

// how much to fetch ahead: 'fast', 'slow' (3g) or 'save' (2g, or data saver on). it only ever decides what is fetched and
// when, never how anything is drawn: a good phone on a bad network still gets the full picture. safari doesn't say, so it's
// 'fast' there unless this page's own files took long to land
let felt = 0;
export function net() {
  const c = getConn();
  if (c?.saveData === true || /2g$/.test(c?.effectiveType || '')) return 'save';
  if (c?.effectiveType) return c.effectiveType === '3g' ? 'slow' : 'fast';
  if (!felt) {
    const t = performance.getEntriesByType?.('navigation')[0];
    // time to the first byte: over 600 ms on a page served from the edge is a slow line
    felt = t && t.responseStart - t.startTime > 600 && t.transferSize > 0 ? 2 : 1;
  }
  return felt === 2 ? 'slow' : 'fast';
}

export function onNetworkChange(fn) {
  const conn = getConn();
  if (!conn?.addEventListener) return () => {};
  conn.addEventListener('change', fn);
  return () => conn.removeEventListener?.('change', fn);
}

// night · dev only: a small mixer to set the night's balance by ear. which music (the synthesized pad, the licensed
// track, or none), a trim for the music, nature and the train in dB, and live meters (rms, dBFS) for the pad, nature
// and the whole night. index.js loads it only under import.meta.env.DEV. "t" sends a train across now.
const db = v => 20 * Math.log10(Math.max(v, 1e-6));

export function mixer(sound) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;padding:10px 12px;border-radius:12px;background:rgba(12,12,16,.88);color:#eee;font:11px/1.5 ui-monospace,monospace;display:grid;gap:4px;min-width:230px';
  const row = (k, label) => `<label style="display:grid;grid-template-columns:52px 1fr 44px;gap:6px;align-items:center">${label}<input type="range" min="-18" max="9" step="1" value="0" data-k="${k}"><span data-v="${k}">0 dB</span></label>`;
  el.innerHTML = `<b style="font-weight:600">night mix</b>
    <label>music <select data-src><option value="synth">synth pad</option><option value="track">licensed track</option><option value="off">off</option></select></label>
    ${row('music', 'music')}${row('nature', 'nature')}${row('train', 'train')}
    <span data-m style="white-space:pre;opacity:.8"></span>`;
  document.body.append(el);
  el.querySelector('[data-src]').value = sound.musicOn() ? sound.source() : 'off';
  el.querySelector('[data-src]').addEventListener('change', e => {
    const v = e.target.value;
    if (v === 'off') sound.musicOn(false); else { sound.source(v); sound.musicOn(true); }
  });
  el.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', () => {
    sound.mix(r.dataset.k, 10 ** (+r.value / 20));
    el.querySelector(`[data-v="${r.dataset.k}"]`).textContent = `${r.value} dB`;
  }));
  // meters: analysers hung off the graph once it exists (it's built on the first night)
  let an = null, buf = null;
  const hook = () => {
    const n = sound.nodes; if (!n) return false;
    an = {};
    for (const k of ['pad', 'nature', 'master']) { if (!n[k]) continue; const a = n.ac.createAnalyser(); a.fftSize = 2048; n[k].connect(a); an[k] = a; }
    buf = new Float32Array(2048);
    return true;
  };
  const peak = {};
  setInterval(() => {
    if (!an && !hook()) return;
    const lines = Object.entries(an).map(([k, a]) => {
      a.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      const r = db(Math.sqrt(s / buf.length)); peak[k] = Math.max((peak[k] ?? -120) - .5, r);
      return `${k.padEnd(7)} ${r.toFixed(1).padStart(6)}  peak ${peak[k].toFixed(1)}`;
    });
    el.querySelector('[data-m]').textContent = lines.join('\n');
  }, 250);
  addEventListener('keydown', e => { if (e.key === 't' && !e.target.closest?.('input, select, textarea')) window.__night?.scene?.X?.world?.sendTrain?.(); });
}

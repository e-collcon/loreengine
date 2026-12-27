// Drive the production bench.html API with the same counts as browser-checks.mjs.
const ground = new URLSearchParams(location.search).has('ground');
const panel = document.createElement('section');
panel.style.cssText = 'position:fixed;top:1rem;left:1rem;background:#10241ff5;border-radius:8px;padding:18px;max-width:85vw;max-height:75vh;overflow:auto;color:#fff';
const button = document.createElement('button');
button.style.cssText = 'font:bold 14px system-ui;background:#efce82;color:#10241f;padding:10px 16px;border:0;border-radius:6px;cursor:pointer';
button.textContent = ground ? 'Run White Noon benchmark' : 'Run legacy benchmark';
const log = document.createElement('pre');
log.style.whiteSpace = 'pre-wrap';
log.textContent = '128 × 128 cells · 1× and 0.5× zoom\nThe browser may pause during timing. For the formal GPU check use npm run bench:render.';
panel.append(button, log);
document.body.append(panel);
button.onclick = async () => {
  button.disabled = true;
  const bench = window.__bench;
  const line = text => { log.textContent += '\n' + text; };
  const pause = () => new Promise(resolve => setTimeout(resolve, 80));
  log.textContent = document.querySelector('meta[name=qa-revision]').content;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw Error('WebGL2 is unavailable.');
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const device = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'Unidentified GPU';
    line(device);
    line('Browser diagnostic only · physical GPU acceptance is separate.');
    for (const zoom of [1, .5]) {
      line('Loading ' + zoom + '× …');
      await pause();
      try {
        await bench.renderStart(128, zoom);
        const { width, height } = bench.camera();
        line(width + ' × ' + height + ' viewport');
        if (ground) {
          const s = bench.groundStats();
          if (s.surfaces !== 8 || s.perCell !== 3 || !s.visibleRoots || s.roots > 32768 || !s.sway) throw Error('Ground fixture did not load.');
          line(s.surfaces + ' surfaces · ' + s.visibleRoots + ' / ' + s.roots + ' roots visible');
        }
        for (const [frames, finish] of [[600, false], [300, true]]) {
          await pause();
          const r = bench.renderRun(frames, finish);
          line((finish ? 'With rasterization' : 'Submit') + ' · ' + frames + ' frames · ' + r.strips + ' strips · ' +
            ['meanMs','p50Ms','p99Ms','maxMs'].map(k => k.slice(0,-2) + ' ' + r[k].toFixed(2)).join(' / ') + ' ms');
        }
      } finally { bench.stop(); }
    }
    line('Complete');
  } catch (error) { line('Stopped · ' + error.message); }
  finally { button.disabled = false; }
};

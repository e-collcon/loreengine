import { unzipSync } from 'fflate';

const $ = id => document.getElementById(id);
const frame = document.querySelector('iframe');
const legacy = () => $('scene').value.startsWith('rim-');
let images;
const refresh = () => {
  $('editor').disabled = !images || legacy();
  $('player').disabled = !images;
};
$('scene').onchange = refresh;
// Accept only the reviewed ZIP, before decompression. No network, service
// worker, IndexedDB, project storage or base64 payload in the public build.
$('pack').onchange = async () => {
  images = undefined;
  refresh();
  const file = $('pack').files[0];
  if (!file) return;
  $('pack').disabled = true;
  $('status').textContent = 'Checking pack…';
  try {
    if (file.size !== 6269485) throw Error();
    const bytes = await file.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
    if (hash !== '5f072721894489f81491861113a118a9537ee03b00d9ccca0cdd64ee5c108bd1') throw Error();
    images = unzipSync(new Uint8Array(bytes));
    $('status').textContent = 'Verified · 26 local images ready';
  } catch {
    $('status').textContent = 'Choose the original White-Noon-QA-r02.zip from the handoff. Use HTTPS or localhost.';
  } finally {
    $('pack').disabled = false;
    refresh();
  }
};
// Two scene bindings share existing images. Keep a single copy of each.
const aliases = new Map([
  ['bank/quay.png', 'bank/paving-plus.png'],
  ['bank/sand.png', 'source/base/sand.png'],
]);
window.qaImage = key => images?.[aliases.get(key) ?? key];

function open(app) {
  const scene = $('scene').value;
  const focus = legacy() ? (scene === 'rim-ocean' ? [4,19] : [19,10]) : [24,scene === 'foot' ? 13 : 22];
  const query = new URLSearchParams({ fixture: 'white-noon', grass: 'off', focus: focus.join(','), hud: '0' });
  if (legacy()) {
    query.set('probe', scene.slice(4));
    if (scene === 'rim-ocean') query.set('water', 'ocean');
  } else query.set('coast', scene);
  if ($('off').checked) query.set('off', '1');
  $('viewer').hidden = false;
  document.querySelector('main').inert = true;
  $('caption').textContent = $('scene').selectedOptions[0].text + ' · ' + app +
    ($('off').checked ? ' · effects off' : '');
  frame.onload = () => {
    if (app !== 'editor') return;
    // The editor's default camera centers on the starting actor. Match the
    // player proof camera without changing the map's spawn or saved project.
    const view = frame.contentWindow;
    const center = () => {
      const canvas = view.__editor?.canvas;
      if (!canvas) return view.requestAnimationFrame(center);
      const cell = focus[1] * canvas.world.width + focus[0];
      canvas.renderer.setZoom(1);
      canvas.focus(canvas.world.centerX(cell), canvas.world.centerY(cell));
    };
    center();
  };
  frame.src = '/' + app + '/?' + query;
  frame.focus();
}
$('player').onclick = () => open('player');
$('editor').onclick = () => open('editor');
$('back').onclick = () => {
  frame.onload = null;
  frame.src = 'about:blank';
  $('viewer').hidden = true;
  document.querySelector('main').inert = false;
  $('scene').focus();
};

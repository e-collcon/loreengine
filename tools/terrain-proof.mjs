// V02-01 visual check. Run after npm run build -w @loreengine/player.
// Use --legacy-only on an older player build to capture its comparison image.
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = fileURLToPath(new URL('../packages/player/', import.meta.url));
const full = process.argv.includes('--white-noon');
const out = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ??
  (full ? 'docs/qa/V02-01/white-noon-proof' : 'docs/qa/V02-01');
const scenes = [{ name: 'legacy', fixture: 'legacy' }];
if (!process.argv.includes('--legacy-only')) scenes.push({ name: 'dordogne', fixture: 'dordogne' });
if (full && !process.argv.includes('--legacy-only')) {
  for (const rim of ['hard', 'auto', 'grass']) {
    for (const zoom of [0.75, 1]) {
      scenes.push({ name: rim + '-' + zoom, fixture: 'white-noon&grass=off&rim=' + rim, zoom });
    }
  }
  scenes.push({ name: 'coverage', fixture: 'white-noon', zoom: 1 });
  for (const water of ['shallows', 'river', 'ocean']) {
    scenes.push({ name: water, fixture: 'white-noon&water=' + water, focus: '4,19', zoom: 1 });
  }
}
await mkdir(out, { recursive: true });
const server = await preview({ root, configFile: false, preview: { host: '127.0.0.1' } });
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  console.log('Chromium', browser.version());
  for (const { name: scene, fixture, focus = '19,10', zoom = 1.05 } of scenes) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 690 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => { console.error(e.message); errors.push(e.message); });
    page.on('console', (m) => {
      if (m.type() === 'error' || /bake failed|WebGL: INVALID/.test(m.text())) errors.push(m.text());
    });
    // Take timing and animation out of the comparison. Startup awaits both
    // texture uploads and atlas baking, then main.ts applies the fixed camera.
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(server.resolvedUrls.local[0] + '?hud=0&focus=' + focus + '&zoom=' + zoom + '&fixture=' + fixture);
    await page.waitForFunction(() => window.__lore?.ready, null, { polling: 100, timeout: 60_000 });
    const info = await page.evaluate(() => {
      const client = window.__lore.client;
      client.paused = true;
      client.renderNow();
      const { project, tick } = client.runtime.view;
      return { tick, schemaMinor: project.schemaMinor, ground: project.terrains.some((t) => !!t.ground) };
    });
    if (info.tick !== 0 || info.ground !== (scene !== 'legacy') || info.schemaMinor !== Number(info.ground)) {
      throw Error('Unexpected proof scene ' + JSON.stringify(info));
    }
    const png = await page.screenshot({ path: join(out, scene + '.png') });
    console.log(scene, info, createHash('sha256').update(png).digest('hex'));
    await page.evaluate(() => window.__lore.client.stop());
    if (errors.length) throw Error(errors.join('\n'));
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

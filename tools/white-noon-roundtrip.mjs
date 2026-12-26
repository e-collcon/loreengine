// V02-02. Run after building the editor. Uses two independent browser contexts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const out = process.argv[2];
if (!out) throw Error('Pass an output directory for the archive and captures.');
await mkdir(out, { recursive: true });
const root = fileURLToPath(new URL('../packages/editor/', import.meta.url));
const server = await preview({ root, configFile: false, preview: { host: '127.0.0.1' } });
const base = server.resolvedUrls.local[0] + '?fixture=white-noon';
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const file = join(out, 'White-Noon.loreengine');
  let snapshot;
  for (const reopen of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.on('console', m => { if (/bake failed|WebGL: INVALID/.test(m.text())) errors.push(m.text()); });
    await page.goto(base + (reopen ? '&open=1' : '&water=river'));
    if (reopen) await page.locator('input[type=file]').setInputFiles(file);
    await page.waitForFunction(() => window.__editor?.session.art || document.querySelector('[role=alert]')?.textContent, null, { timeout: 60000 });
    assert.equal(await page.locator('[role=alert]').count(), 0, await page.locator('[role=alert]').allTextContents().then(a => a.join(' ')));
    const button = name => page.getByRole('button', { name, exact: true });
    if (!reopen) {
      await page.locator('[data-testid=databases] li', { hasText: 'Terrains' }).first().click();
      const field = page.locator('.db-form fieldset').first();
      await field.locator('[role=img]').waitFor();
      await field.locator('.field', { hasText: 'Repeat' }).locator('input').first().fill('5');
      await page.locator('.db-footer button', { hasText: 'Save' }).click();
      await page.locator('.db-footer .saved').waitFor();
    }
    const state = await page.evaluate(() => {
      const { session, canvas } = window.__editor;
      const p = session.project;
      const cell = 10 * canvas.world.width + 19;
      canvas.focus(canvas.world.centerX(cell), canvas.world.centerY(cell));
      return {
        revision: p.contentRevision, id: p.id, minor: p.schemaMinor, terrains: p.terrains,
        levels: Array.from(p.maps[0].layers.level), cells: Array.from(p.maps[0].layers.terrain),
        images: p.assets.images.map(a => a.ref.blobId), isolated: !session.storage,
      };
    });
    assert.equal(state.minor, 1);
    assert.equal(state.isolated, true);
    assert.equal(state.terrains[0].ground.repeat, 5);
    assert.equal(state.terrains.find(t => t.name === 'water').ground.scroll.x, 0.25);
    if (!reopen) {
      // The project JSON omits absent optional values (e.g. contact: undefined).
      snapshot = JSON.parse(JSON.stringify(state));
      const download = page.waitForEvent('download');
      await button('Export proof').click();
      await (await download).saveAs(file);
      const bytes = await readFile(file);
      console.log('Archive', bytes.length, 'bytes', createHash('sha256').update(bytes).digest('hex'));
    } else {
      assert.deepEqual(state, snapshot);
      const exportAgain = page.waitForEvent('download');
      await button('Export proof').click();
      const second = await (await exportAgain).path();
      assert.ok((await readFile(file)).equals(await readFile(second)), 'Re-export must be byte-identical');
      console.log('Re-export matches every archive byte');
      await button('Grid').click();
      assert.equal(await button('Grid').getAttribute('aria-pressed'), 'false');
      await button('Blocked edges').click();
      await page.screenshot({ path: join(out, 'reopened.png') });
      await button('▶ Play').click();
      await page.waitForFunction(() => window.__playtest?.client?.runtime?.view.tick > 0);
      await page.locator('.playtest button', { hasText: 'Pause' }).click();
      await page.waitForFunction(() => window.__playtest.paused);
      const stats = await page.evaluate(() => window.__playtest.client.renderer.groundStats());
      console.log('Playtest', stats);
      const unchanged = await page.evaluate(() => {
        const { client } = window.__playtest;
        const before = client.runtime.view.stateHash();
        client.renderer.decoration = false;
        client.renderNow();
        const hidden = client.renderer.groundStats().visibleRoots === 0;
        client.renderer.decoration = true;
        client.renderNow();
        return hidden && client.runtime.view.stateHash() === before;
      });
      assert.ok(unchanged, 'Decoration must toggle without changing the paused simulation');
      assert.ok(stats.surfaces >= 4 && stats.visibleRoots > 0);
      await page.screenshot({ path: join(out, 'playtest.png') });
      await page.locator('.playtest button', { hasText: 'Stop' }).click();
      await page.waitForFunction(() => !window.__playtest);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('PASS White Noon editor export, fresh import and playtest');
} finally {
  await browser?.close();
  await server.close();
}

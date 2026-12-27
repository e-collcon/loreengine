// Run after npm run build:qa. Optional argument is a local, approved review ZIP.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { preview } from 'vite';

const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const server = await preview({ configFile: false, appType: 'mpa', preview: { host: '127.0.0.1' } });
const base = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  page.on('console', m => { if (/Calibration unavailable|WebGL: INVALID|bake failed/.test(m.text())) errors.push(m.text()); });
  page.on('request', r => {
    if (r.url().includes('/calibration/') || r.method() !== 'GET') errors.push(r.url());
  });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  assert.equal((await (await page.request.get(base + 'revision.json')).json()).sha, sha);
  await page.goto(base);
  assert.equal(await page.locator('.commit').innerText(), sha);
  const paths = await page.locator('a[href^="/"]').evaluateAll(anchors => anchors.map(a => a.href));
  for (const url of paths) {
    const response = await page.request.get(url);
    assert.equal(response.status(), 200, url);
    assert.ok((await response.text()).includes('QA · ' + sha), url);
  }
  if (process.env.QA_SCREENSHOT) await page.screenshot({ path: process.env.QA_SCREENSHOT, fullPage: true });
  console.log('QA home, revision and', paths.length, 'local links', sha);
  const open = async path => {
    await page.goto(base + path);
    assert.equal(await page.locator('#qa-revision').innerText(), 'QA · ' + sha);
  };
  for (const name of ['editor/?fixture=white-noon', 'player/', 'player/?fixture=white-noon&focus=19,10']) {
    await open(name);
    await page.waitForFunction(() => window.__editor?.session.art || window.__lore?.ready, null, { timeout: 60000 });
    if (name.startsWith('player')) {
      const ground = await page.evaluate(() => window.__lore.client.renderer.groundStats().surfaces);
      assert.equal(ground > 0, name.includes('white-noon'));
    }
    console.log('Ready', name);
  }
  for (const ground of [false, true]) {
    await open('player/bench.html' + (ground ? '?ground=1' : ''));
    await page.getByRole('button', { name: /benchmark/ }).waitFor();
    const result = await page.evaluate(async () => {
      try {
        await window.__bench.renderStart(128, 1);
        return window.__bench.groundStats();
      } finally { window.__bench.stop(); }
    });
    assert.equal(result.surfaces, ground ? 8 : 0);
    console.log('Benchmark ready', result);
  }
  if (process.argv[2]) {
    await page.goto(base);
    const input = page.locator('#pack');
    await input.setInputFiles({ name: 'wrong.zip', mimeType: 'application/zip', buffer: Buffer.from('not a pack') });
    await page.getByText(/Choose the original/).waitFor();
    assert.ok(await page.locator('#player').isDisabled());
    await input.setInputFiles(process.argv[2]);
    await page.getByText(/26 local images ready/).waitFor();
    for (const [app, scene] of [['player','rim-ocean'], ['player','point'], ['player','foot'], ['player','courses'], ['editor','bend']]) {
      await page.selectOption('#scene', scene);
      await page.click('#' + app);
      const frame = page.frameLocator('iframe');
      await frame.locator('#qa-revision').waitFor();
      const view = page.frames().find(f => f.url().startsWith(base + app + '/'));
      await view.waitForFunction(() => window.__editor?.session.art || window.__lore?.ready, null, { timeout: 60000 });
      if (app === 'editor') {
        assert.equal(await frame.getByText('Export proof', {exact:true}).count(), 0);
        assert.ok(await view.evaluate(() => !!window.__editor.session.proofRules.trial?.profile));
      } else assert.ok(await view.evaluate(() => window.__lore.client.renderer.groundStats().surfaces > 0));
      await page.click('#back');
      await page.waitForFunction(() => document.querySelector('iframe').contentWindow.location.href === 'about:blank');
      console.log('Local proof ready', app, scene);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Hosted package checks passed');
} finally {
  await browser?.close();
  await server.close();
}

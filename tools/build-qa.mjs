// Package the two existing Vite builds. Never copy the repository, QA logs or private inputs.
import { execFileSync } from 'node:child_process';
import { cp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';

const sha = process.env.VERCEL_GIT_COMMIT_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('QA requires a full Git commit SHA');
const out = resolve('dist');
await build({
  root: 'tools/qa', configFile: false, publicDir: false,
  build: { outDir: out, emptyOutDir: true, target: 'es2022' },
});
for (const app of ['editor', 'player']) {
  await cp('packages/' + app + '/dist', out + '/' + app, { recursive: true });
}
await cp('tools/qa/benchmark.js', out + '/benchmark.js');
await writeFile(out + '/revision.json', JSON.stringify({ sha }) + '\n');
for (const path of ['index.html', 'editor/index.html', 'player/index.html', 'player/bench.html']) {
  const file = out + '/' + path;
  let page = await readFile(file, 'utf8');
  const folder = path.split('/')[0];
  const meta = '<meta name="qa-revision" content="' + sha + '">';
  const badge = '<a id="qa-revision" href="/" target="_top" title="QA home" style="position:fixed;bottom:0;right:0;z-index:2147483647;padding:3px 7px;background:#112820ee;color:#ceeedb;text-decoration:none;font:11px monospace;overflow-wrap:anywhere;max-width:95vw">QA · ' + sha + '</a>';
  if (path === 'index.html') page = page.replaceAll('REVISION_SHA', sha);
  else {
    const controls = path.endsWith('bench.html') ? '<script type="module" src="/benchmark.js"></script>' : '';
    page = page.replace('<head>', '<head><base href="/' + folder + '/">').replace('</body>', badge + controls + '</body>');
  }
  await writeFile(file, page.replace('</head>', meta + '</head>'));
}
console.log('QA revision', sha);

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const paths = [
  'lib/bitrix/sidebar-dom', 'lib/bitrix/chat-navigation',
  'lib/bitrix/open-chat', 'lib/bitrix/focus-input',
  'lib/bitrix/chat-cache', 'lib/bitrix/sidebar-chat-source',
  'lib/state/chat-store',
];
const modules = paths.map(id => {
  const result = ts.transpileModule(readFileSync(join(root, id + '.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics?.length ?? 0, 0, id);
  return JSON.stringify(id) + ': function(require, module, exports) {\n' + result.outputText + '\n}';
}).join(',\n');
const fixture = readFileSync(join(root, 'tests/fixtures.html'), 'utf8');
const regression = readFileSync(join(root, 'tests/regression.js'), 'utf8');
const loader = `
const factories = {${modules}};
const cache = {};
function load(id) {
  if (cache[id]) return cache[id].exports;
  if (!factories[id]) throw Error('Unknown module ' + id);
  const module = cache[id] = { exports: {} };
  factories[id](relative => {
    const segments = id.split('/').slice(0, -1);
    for (const part of relative.split('/')) {
      if (part === '..') segments.pop();
      else if (part !== '.') segments.push(part);
    }
    return load(segments.join('/'));
  }, module, module.exports);
  return module.exports;
}
`;
const dir = mkdtempSync(join(tmpdir(), 'bitrix-nav-test-'));
try {
  const html = join(dir, 'index.html');
  writeFileSync(html, fixture + '<script>' + loader + '\n' + regression + '</script>');
  const candidates = process.env.CHROME_BIN ? [process.env.CHROME_BIN] :
    ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'];
  let result;
  for (const browser of candidates) {
    result = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu',
      '--disable-dev-shm-usage', '--no-first-run', '--virtual-time-budget=3000',
      '--dump-dom', pathToFileURL(html).href], { encoding: 'utf8', timeout: 30000 });
    if (result.error?.code !== 'ENOENT') break;
  }
  assert.ok(result && !result.error, String(result?.error ?? 'Chrome not found'));
  assert.equal(result.status, 0, result.stderr);
  const report = result.stdout.match(/<pre id="result">([\s\S]*?)<\/pre>/)?.[1];
  assert.ok(report?.startsWith('PASS:'), report ?? result.stdout.slice(-4000));
  console.log(report);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

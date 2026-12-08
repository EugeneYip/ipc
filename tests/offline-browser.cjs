/* Real Chromium Service Worker acceptance on a trustworthy loopback origin.
   The server supplies immutable A/B snapshots and controlled failure modes. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { releaseFiles, manifestFor, serialize } = require('../scripts/build-offline.cjs');
const root = path.resolve(__dirname, '..');
const artifactDir = path.join(root, 'test-results', 'offline');
fs.mkdirSync(artifactDir, { recursive: true });
const initial = releaseFiles(root);
const workerSource = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
function snapshot(label) {
  const files = new Map(initial.files);
  files.set('./index.html', Buffer.from(String(files.get('./index.html')).replace('</head>', '<meta name="ipc-test-build" content="' + label + '"></head>')));
  files.set('./app.js', Buffer.from(String(files.get('./app.js')) + '\nglobalThis.IPC_TEST_BUILD = ' + JSON.stringify(label) + ';\n'));
  const manifest = manifestFor(files, initial.version + '-acceptance-' + label);
  return { files, manifest, worker: workerSource + '\n// Acceptance deployment ' + label + '\n' };
}
const snapshots = { A: snapshot('A'), B: snapshot('B') };
let current = snapshots.A, failure = '', browser, context, page;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const key = pathname === '/' ? './index.html' : '.' + pathname;
  const navigation = key === './index.html';
  if (navigation && failure === '503' || key === './app.js' && failure === 'partial-update') { response.writeHead(503); response.end('Test unavailable'); return; }
  if (navigation && failure === 'hang') return;
  if (navigation && failure === 'body-hang') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.write('<!doctype html>'); return; }
  let body;
  if (key === './sw.js') body = current.worker;
  else if (key === './offline-manifest.js') body = serialize(current.manifest);
  else body = current.files.get(key);
  if (body === undefined) { response.writeHead(404); response.end('Missing'); return; }
  response.writeHead(200, { 'Content-Type': (types[path.extname(key)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(body);
});
async function assertBuild(label) {
  await page.waitForFunction(expected => globalThis.IPC_TEST_BUILD === expected, label);
  assert.equal(await page.evaluate(async () => { await stateReady; return flushState(); }), true);
  assert.equal(await page.locator('meta[name="ipc-test-build"]').getAttribute('content'), label);
  assert.ok(await page.locator('#grid .tile').count() > 0);
}
async function updateUntil(state) {
  return page.evaluate(async target => {
    const registration = await navigator.serviceWorker.getRegistration();
    if (target === 'installed' && registration.waiting?.state === 'installed') return 'installed';
    return new Promise(async (resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Worker did not reach ' + target)), 25000);
      const watch = worker => {
        if (!worker) return;
        const check = () => {
          if (worker.state === target) { clearTimeout(timer); resolve(worker.state); }
          else if (worker.state === 'redundant' && target !== 'redundant') { clearTimeout(timer); reject(Error('Update unexpectedly became redundant')); }
        };
        worker.addEventListener('statechange', check);
        check();
      };
      registration.addEventListener('updatefound', () => watch(registration.installing), { once: true });
      try { await registration.update(); } catch (error) { clearTimeout(timer); reject(error); }
    });
  }, state);
}
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const launch = { headless: true };
  if (process.env.IPC_CHROMIUM_EXECUTABLE) launch.executablePath = process.env.IPC_CHROMIUM_EXECUTABLE;
  browser = await chromium.launch(launch);
  context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  await context.tracing.start({ screenshots: true, snapshots: true });
  await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  page = await context.newPage();
  await page.goto(base);
  await assertBuild('A');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const savedCart = await page.evaluate(async () => {
    showProduct('cream-cheek');
    add();
    document.getElementById('productDialog').close();
    if (!await flushState()) throw Error('Shopping data did not commit');
    localStorage.setItem('ipc-offline-acceptance', 'keep through upgrade');
    const snapshot = await readPersistedState();
    if (!snapshot?.cart || !Object.keys(snapshot.cart).length) throw Error('Shopping data was not persisted');
    return JSON.stringify(snapshot.cart);
  });

  failure = '503';
  assert.equal((await page.reload()).status(), 200);
  await assertBuild('A');
  failure = 'hang';
  const started = Date.now();
  assert.equal((await page.reload({ timeout: 15000 })).status(), 200);
  assert.ok(Date.now() - started < 14000);
  await assertBuild('A');
  failure = 'body-hang';
  assert.equal((await page.reload({ timeout: 15000 })).status(), 200);
  await assertBuild('A');
  failure = '';

  await context.setOffline(true);
  await page.goto(base + '#product/cpb-lip-glorifier-n/' + encodeURIComponent('ニュートラルピンク'));
  assert.equal(await page.evaluate(() => flushState()), true);
  await page.reload();
  await assertBuild('A');
  await page.locator('#productDialog').waitFor({ state: 'visible' });
  assert.ok((await page.locator('.selected').innerText()).includes('ニュートラルピンク'));
  assert.equal(await page.evaluate(async () => JSON.stringify((await readPersistedState()).cart)), savedCart);
  await context.setOffline(false);

  // A failed deployment must never remove or partially replace release A.
  current = snapshots.B;
  failure = 'partial-update';
  assert.equal(await updateUntil('redundant'), 'redundant');
  await page.reload();
  await assertBuild('A');
  failure = '';
  await page.waitForFunction(async () => !(await navigator.serviceWorker.getRegistration())?.installing);
  assert.equal(await updateUntil('installed'), 'installed');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
  await page.reload();
  await assertBuild('A');
  assert.equal(await page.evaluate(async () => JSON.stringify((await readPersistedState()).cart)), savedCart);

  // Closing the last old client permits normal browser activation; no forced skipWaiting.
  await page.close();
  await new Promise(resolve => setTimeout(resolve, 1000));
  page = await context.newPage();
  await page.goto(base);
  await assertBuild('B');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await page.evaluate(async () => JSON.stringify((await readPersistedState()).cart)), savedCart);
  assert.equal(await page.evaluate(() => localStorage.getItem('ipc-offline-acceptance')), 'keep through upgrade');
  const cacheNames = await page.evaluate(() => caches.keys());
  assert.deepEqual(cacheNames.filter(name => name.startsWith('ipc-shell-')), ['ipc-shell-' + snapshots.B.manifest.version + '-' + snapshots.B.manifest.digest.slice(0, 12)]);
  await context.setOffline(true);
  await page.reload();
  await assertBuild('B');
  await context.tracing.stop();
  fs.writeFileSync(path.join(artifactDir, 'result.json'), JSON.stringify({ passed: true, engine: 'Chromium', scenarios: ['first install', 'HTTP 503 fallback', 'network timeout', 'body timeout', 'offline reload', 'offline shade deep link', 'failed partial update', 'waiting update isolation', 'closed-client upgrade', 'personal data retention', 'upgraded offline reload'] }, null, 2));
  console.log('Chromium real Service Worker checks passed: offline, 503/timeouts, complete A-to-B upgrade, and personal-data retention.');
})().catch(async error => {
  console.error(error);
  fs.writeFileSync(path.join(artifactDir, 'failure.txt'), error.stack || String(error));
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(artifactDir, 'failure.png'), fullPage: true }).catch(() => {});
  if (context) await context.tracing.stop({ path: path.join(artifactDir, 'trace.zip') }).catch(() => {});
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
});

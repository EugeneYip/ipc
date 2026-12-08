/* Deterministic service-worker failure and release-integrity regressions. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { manifestFor } = require('../scripts/build-offline.cjs');
const source = fs.readFileSync('sw.js', 'utf8');
const origin = 'https://ipc.example/catalog/';
const files = new Map([['./index.html', '<html>release one</html>'], ['./app.js', 'const release = 1;'], ['./styles.css', 'body { color: black; }']]);
const manifest = manifestFor(files, '2.10.0-test');
const absolute = path => new URL(path, origin).href;
function setup(options = {}) {
  const cacheData = options.cacheData || new Map();
  const events = new Map();
  let handler = url => new Response(files.get('./' + new URL(url).pathname.split('/').pop()) || 'missing', { status: 200 });
  let calls = 0, claims = 0, aborts = 0;
  const cacheAPI = {
    keys: async () => [...cacheData.keys()],
    delete: async name => cacheData.delete(name),
    open: async name => {
      if (!cacheData.has(name)) cacheData.set(name, new Map());
      const data = cacheData.get(name);
      return {
        match: async input => data.get(typeof input === 'string' ? input : input.url)?.clone(),
        put: async (input, response) => {
          if (options.quota) throw Error('quota exceeded');
          data.set(typeof input === 'string' ? input : input.url, response.clone());
        }
      };
    }
  };
  const self = { location: { href: origin + 'sw.js' }, clients: { claim: async () => { claims++; } }, addEventListener: (name, callback) => events.set(name, callback) };
  vm.runInNewContext(source, {
    self, importScripts: () => { self.IPC_OFFLINE_MANIFEST = options.manifest || manifest; }, caches: cacheAPI,
    URL, Response, AbortController, crypto: crypto.webcrypto, Uint8Array,
    setTimeout: (callback, ms) => setTimeout(callback, Math.min(ms, 25)), clearTimeout,
    fetch: async (request, config) => {
      calls++;
      config.signal.addEventListener('abort', () => { aborts++; });
      return handler(typeof request === 'string' ? request : request.url, config);
    }
  });
  async function event(name, extra = {}) {
    let result;
    events.get(name)({ ...extra, waitUntil: promise => { result = promise; }, respondWith: promise => { result = promise; } });
    return result;
  }
  return { cacheData, cacheAPI, event, handler: value => { handler = value; }, counts: () => ({ calls, claims, aborts }) };
}
const navigate = path => ({ request: { url: absolute(path), method: 'GET', mode: 'navigate' } });
const resource = path => ({ request: { url: absolute(path), method: 'GET', mode: 'same-origin' } });
(async () => {
  const worker = setup();
  worker.cacheData.set('unrelated-cache', new Map());
  worker.cacheData.set('ipc-shell-v2.9.0', new Map());
  await worker.event('install');
  assert.equal(worker.cacheData.size, 3);
  assert.equal(worker.counts().claims, 0, 'install does not claim old open pages');
  await worker.event('activate');
  assert.ok(worker.cacheData.has('unrelated-cache'));
  assert.ok(!worker.cacheData.has('ipc-shell-v2.9.0'));
  assert.equal(worker.counts().claims, 1);
  const current = [...worker.cacheData.keys()].find(name => name.startsWith('ipc-shell-'));
  assert.equal(worker.cacheData.get(current).size, files.size);

  worker.handler(() => new Response('unavailable', { status: 503 }));
  assert.equal(await (await worker.event('fetch', navigate('./'))).text(), files.get('./index.html'));
  assert.equal(await (await worker.event('fetch', navigate('./index.html?from=store'))).text(), files.get('./index.html'));
  const before = worker.counts().calls;
  assert.equal(await (await worker.event('fetch', resource('./app.js'))).text(), files.get('./app.js'));
  assert.equal(worker.counts().calls, before, 'cached release asset bypasses network');

  worker.handler(() => { throw Error('offline'); });
  assert.equal(await (await worker.event('fetch', navigate('./'))).text(), files.get('./index.html'));
  worker.handler((url, config) => new Promise((resolve, reject) => config.signal.addEventListener('abort', () => reject(Error('timeout')), { once: true })));
  assert.equal(await (await worker.event('fetch', navigate('./'))).text(), files.get('./index.html'));
  assert.ok(worker.counts().aborts > 0, 'hung request is bounded and aborted');

  worker.handler(() => new Response('<html>incompatible newer release</html>'));
  assert.equal(await (await worker.event('fetch', navigate('./'))).text(), files.get('./index.html'));
  worker.cacheData.get(current).delete(absolute('./app.js'));
  const mismatch = await worker.event('fetch', resource('./app.js'));
  assert.equal(mismatch.status, 503, 'cache miss never injects an incompatible script');
  assert.equal(await worker.event('fetch', { request: { url: 'https://other.example/image.png', method: 'GET', mode: 'cors' } }), undefined);
  assert.equal(await worker.event('fetch', { request: { url: 'https://ipc.example/outside/app.js', method: 'GET', mode: 'same-origin' } }), undefined);
  assert.equal(await worker.event('fetch', { request: { url: absolute('./'), method: 'POST', mode: 'same-origin' } }), undefined);

  const failed = setup({ cacheData: worker.cacheData, manifest: manifestFor(files, '2.10.1-test') });
  failed.handler(url => new Response(url.endsWith('app.js') ? 'mismatched bytes' : files.get('./' + new URL(url).pathname.split('/').pop())));
  await assert.rejects(failed.event('install'), /Incomplete offline release/);
  assert.equal([...worker.cacheData.keys()].filter(name => name.startsWith('ipc-shell-')).length, 1, 'failed install keeps old cache');
  const quota = setup({ quota: true });
  await assert.rejects(quota.event('install'), /Offline cache write failed/);
  assert.equal(quota.cacheData.size, 0, 'partial quota-failed cache is removed');
  console.log('Service worker checks passed: 503/offline/timeout fallback, complete-release integrity, cache isolation, failed update, quota cleanup.');
})().catch(error => { console.error(error); process.exitCode = 1; });

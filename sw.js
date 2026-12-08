/* A complete, integrity-checked release is the unit of offline storage. */
'use strict';
importScripts('./offline-manifest.js');
const MANIFEST = self.IPC_OFFLINE_MANIFEST;
const CACHE = 'ipc-shell-' + MANIFEST.version + '-' + MANIFEST.digest.slice(0, 12);
const BASE = new URL('./', self.location.href);
const INDEX = new URL('./index.html', BASE).href;
const EXPECTED = new Map(MANIFEST.files.map(file => [new URL(file.path, BASE).href, file.sha256]));
const NETWORK_TIMEOUT = 4000;

async function digest(response) {
  const bytes = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, '0')).join('');
}

async function network(request, timeout = NETWORK_TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(request, { signal: controller.signal, cache: 'no-store' });
    // Keep the timeout armed through the response body, not just its headers.
    await response.clone().arrayBuffer();
    return response;
  }
  finally { clearTimeout(timer); }
}

async function installRelease() {
  const existing = (await caches.keys()).includes(CACHE);
  try {
    // Validate the whole release before writing its cache.
    const files = await Promise.all([...EXPECTED].map(async ([url, sha256]) => {
      const response = await network(url, 15000);
      if (!response.ok || await digest(response) !== sha256) throw Error('Incomplete offline release: ' + url);
      return [url, response];
    }));
    const cache = await caches.open(CACHE);
    const writes = await Promise.allSettled(files.map(([url, response]) => cache.put(url, response)));
    if (writes.some(result => result.status === 'rejected')) throw Error('Offline cache write failed');
  } catch (error) {
    if (!existing) await caches.delete(CACHE);
    throw error;
  }
  // No skipWaiting: existing pages keep the complete old release until closed.
}

self.addEventListener('install', event => event.waitUntil(installRelease()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter(name => name.startsWith('ipc-shell-') && name !== CACHE).map(name => caches.delete(name)));
  await self.clients.claim();
})()));

async function handle(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const canonical = url.href === BASE.href ? INDEX : url.href;
  const navigation = request.mode === 'navigate';
  const key = navigation ? INDEX : canonical;
  const cached = await cache.match(key);
  // Assets never drift into a different release while a page remains open.
  if (!navigation && cached && EXPECTED.has(key)) return cached;
  let response;
  try {
    response = await network(request);
    if (response.ok) {
      const expected = EXPECTED.get(key);
      if (!expected || await digest(response) === expected) return response;
      // A newer deployment may be on the network before its worker activates.
      if (cached) return cached;
      return new Response('此版本的離線檔案不完整，請關閉本站分頁後重新開啟。', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  } catch (_) {
    // Offline, rejected request, and the bounded network timeout share fallback.
  }
  return cached || response || Response.error();
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  event.respondWith(handle(event.request));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'IPC_CACHE_STATUS') event.ports?.[0]?.postMessage({ version: MANIFEST.version, cache: CACHE, files: EXPECTED.size });
});

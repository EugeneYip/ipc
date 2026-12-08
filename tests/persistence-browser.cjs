/* Transaction and initialization boundaries that do not depend on UI timing. */
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.IPC_TEST_URL || 'http://127.0.0.1:8000/';
const engines = (process.env.IPC_TEST_ENGINES || 'chromium,webkit').split(',');
if (engines.some(name => !['chromium', 'webkit'].includes(name))) throw Error('Unknown IPC_TEST_ENGINES value');
const fixture = { schema: 2, favorites: [], cart: { 'cream-cheek::16': 2 }, purchased: {}, budget: 32100 };
const replacement = { schema: 2, favorites: [], cart: {}, purchased: {}, budget: 5000 };
fs.mkdirSync('test-results', { recursive: true });

async function ready(page) {
  await page.goto(base);
  assert.equal(await page.evaluate(() => stateReady), true);
  assert.equal(await page.evaluate(() => flushState()), true);
}
async function importState(page, state) {
  page.once('dialog', dialog => dialog.accept());
  return page.evaluate(async payload => {
    const text = JSON.stringify(payload);
    return importBackup({ size: text.length, text: async () => text });
  }, state);
}
async function currentRecord(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('ipc-state', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('snapshots', 'readonly');
      const get = transaction.objectStore('snapshots').get('current');
      transaction.oncomplete = () => { db.close(); resolve(get.result ?? null); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  }));
}
async function holdCommittedResult(page) {
  await page.evaluate(() => {
    window.originalPersistenceUpdate = persistence.update;
    window.commitCaptured = false;
    let first = true;
    persistence.update = async (...args) => {
      const result = await window.originalPersistenceUpdate(...args);
      if (first) {
        first = false;
        window.commitCaptured = true;
        await new Promise(resolve => { window.releaseCommit = resolve; });
      }
      return result;
    };
  });
}
async function releaseCommittedResult(page) {
  await page.evaluate(() => window.releaseCommit());
  assert.equal(await page.evaluate(() => flushState()), true);
  await page.evaluate(() => { persistence.update = window.originalPersistenceUpdate; });
}

const cases = [
  ['fast-transactions', async (context, page) => {
    const other = await context.newPage();
    await other.addInitScript(() => {
      window.addEventListener('storage', event => event.stopImmediatePropagation(), true);
      Object.defineProperty(window, 'BroadcastChannel', { value: undefined, configurable: true });
    });
    await Promise.all([ready(page), ready(other)]);
    // No Web Locks and no rendering occur in this loop. Each increment is one
    // canonical read-modify-write transaction; a mirror/cache cannot supply it.
    for (let round = 0; round < 25; round++) {
      const before = await Promise.all([page, other].map(tab => tab.evaluate(async () => {
        const committed = await persistence.update(raw => ({
          state: { ...raw, transactionProbe: (raw.transactionProbe || 0) + 1 },
          result: raw.transactionProbe || 0
        }));
        return committed.result;
      })));
      assert.deepEqual(before.sort((a, b) => a - b), [round * 2, round * 2 + 1],
        'Concurrent transaction ' + round + ' must observe both increments in order');
    }
    const fresh = await context.newPage();
    await ready(fresh);
    for (const tab of [page, other, fresh]) {
      assert.equal(await tab.evaluate(async () => (await readPersistedState()).transactionProbe), 50);
    }
  }],
  ['mirror-failure', async (context, page) => {
    const other = await context.newPage();
    await Promise.all([ready(page), ready(other)]);
    const result = await page.evaluate(async () => {
      const previousMirror = localStorage.getItem(IPC_STATE.STORAGE_KEY);
      const originalSet = Storage.prototype.setItem, originalUpdate = persistence.update;
      let mirrorOK;
      Storage.prototype.setItem = function (key, value) {
        if (key === IPC_STATE.STORAGE_KEY) throw new DOMException('Mirror quota fixture', 'QuotaExceededError');
        return originalSet.call(this, key, value);
      };
      persistence.update = async (...args) => {
        const result = await originalUpdate(...args); mirrorOK = result.mirrorOK; return result;
      };
      try {
        toggleFav('cream-cheek');
        return { flushed: await flushState(), mirrorOK, storageOK,
          mirrorUnchanged: localStorage.getItem(IPC_STATE.STORAGE_KEY) === previousMirror,
          favorites: (await readPersistedState()).favorites };
      } finally { Storage.prototype.setItem = originalSet; persistence.update = originalUpdate; }
    });
    assert.deepEqual(result, { flushed: true, mirrorOK: false, storageOK: true,
      mirrorUnchanged: true, favorites: ['cream-cheek'] });
    await other.waitForFunction(() => favorites.has('cream-cheek'));
    const fresh = await context.newPage();
    await ready(fresh);
    assert.equal(await fresh.evaluate(() => favorites.has('cream-cheek')), true);
  }],
  ['late-commit-edits', async (_context, page) => {
    await ready(page);
    await page.evaluate(async () => { showProduct('cream-cheek', '16'); await flushState(); });
    await holdCommittedResult(page);
    await page.evaluate(() => add());
    await page.waitForFunction(() => window.commitCaptured);
    assert.equal((await currentRecord(page)).cart['cream-cheek::16'], 1);
    await page.evaluate(() => add());
    await releaseCommittedResult(page);
    assert.equal(await page.evaluate(() => cart['cream-cheek::16']), 2);
    assert.equal((await currentRecord(page)).cart['cream-cheek::16'], 2,
      'The edit made after the committed draft was captured must persist exactly once');

    await holdCommittedResult(page);
    page.once('dialog', dialog => dialog.accept());
    await page.evaluate(payload => {
      const text = JSON.stringify(payload);
      window.importResult = importBackup({ size: text.length, text: async () => text });
    }, replacement);
    await page.waitForFunction(() => window.commitCaptured);
    assert.deepEqual((await currentRecord(page)).cart, {});
    await page.evaluate(() => toggleFav('cezanne-cheek-blush'));
    // Without Web Locks, drain any incorrectly started save before releasing
    // the import acknowledgement. Correct sequencing leaves that edit queued.
    await page.evaluate(async () => { if (!navigator.locks?.request && savePending) await savePending; });
    await page.evaluate(() => window.releaseCommit());
    assert.equal(await page.evaluate(() => window.importResult), true);
    assert.equal(await page.evaluate(() => flushState()), true);
    await page.evaluate(() => { persistence.update = window.originalPersistenceUpdate; });
    const saved = await currentRecord(page);
    assert.deepEqual(saved.cart, {}, 'A late edit must not resurrect the pre-import cart');
    assert.equal(saved.budget, 5000);
    assert.deepEqual(saved.favorites, ['cezanne-cheek-blush']);
    assert.deepEqual(await page.evaluate(() => snapshotState().cart), {});
    assert.equal(await page.evaluate(() => favorites.has('cezanne-cheek-blush')), true);
  }],
  ['startup-failure-repair', async (_context, page) => {
    await page.addInitScript(() => {
      const original = IDBFactory.prototype.open;
      let first = true;
      IDBFactory.prototype.open = function (...args) {
        if (first) { first = false; throw new DOMException('First open fails', 'UnknownError'); }
        return original.apply(this, args);
      };
    });
    await page.goto(base);
    assert.equal(await page.evaluate(() => stateReady), false);
    await page.locator('#grid .tile').first().waitFor();
    assert.equal(await page.evaluate(async () => { showProduct('cream-cheek', '16'); add(); return flushState(); }), false);
    assert.equal(await page.evaluate(() => localStorage.getItem(IPC_STATE.STORAGE_KEY)), null,
      'A failed IndexedDB startup must not fall back to writing a legacy mirror');
    assert.equal(await importState(page, replacement), true);
    assert.equal(await page.evaluate(async () => { add(); return flushState(); }), true,
      'A successful explicit import must restore future persistence after startup failure');
    const saved = await currentRecord(page);
    assert.equal(saved.cart['cream-cheek::16'], 1);
    assert.equal(saved.budget, 5000);
  }],
  ['unreadable-first-migration', async (_context, page) => {
    await page.addInitScript(payload => {
      window.fixtureStorage = localStorage;
      window.fixtureStorage.setItem('ipc-state-v2', JSON.stringify(payload));
      Object.defineProperty(window, 'localStorage', { configurable: true,
        get() { throw new DOMException('Storage access blocked', 'SecurityError'); } });
    }, fixture);
    await page.goto(base);
    assert.equal(await page.evaluate(() => stateReady), false);
    await page.locator('#grid .tile').first().waitFor();
    assert.equal(await currentRecord(page), null,
      'An inaccessible legacy snapshot must not establish an empty canonical record');
    assert.equal(await page.evaluate(() => window.fixtureStorage.getItem('ipc-state-v2')), JSON.stringify(fixture));
    assert.equal(await importState(page, replacement), true,
      'An explicitly confirmed complete import may repair missing canonical data');
    assert.equal(await page.evaluate(async () => { showProduct('cream-cheek', '16'); add(); return flushState(); }), true);
    assert.equal((await currentRecord(page)).cart['cream-cheek::16'], 1);
    assert.equal(await page.evaluate(() => window.fixtureStorage.getItem('ipc-state-v2')), JSON.stringify(fixture),
      'An unavailable compatibility mirror must not change the old storage bytes');
  }],
  ['unreadable-established-mirror', async (_context, page) => {
    await ready(page);
    assert.equal(await importState(page, fixture), true);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { configurable: true,
        get() { throw new DOMException('Storage access blocked', 'SecurityError'); } });
    });
    await page.reload();
    assert.equal(await page.evaluate(() => stateReady), true,
      'An existing canonical database must work even if the legacy getter throws');
    assert.equal(await page.evaluate(() => cart['cream-cheek::16']), 2);
    assert.equal(await page.evaluate(async () => { showProduct('cream-cheek', '16'); add(); return flushState(); }), true);
    assert.equal((await currentRecord(page)).cart['cream-cheek::16'], 3);
  }],
  ...[
    ['invalid-snapshot-json', { 'ipc-state-v2': '{broken' }],
    ['invalid-snapshot-shape', { 'ipc-state-v2': JSON.stringify({ schema: 2, cart: [] }) }],
    ['invalid-split-json', { 'jpbeauty-cart-v1': JSON.stringify(fixture.cart), 'ipc-observations': '{broken' }],
    ['invalid-split-shape', { 'jpbeauty-cart-v1': JSON.stringify(fixture.cart), 'ipc-compare-v2': '{}' }]
  ].map(([label, stored]) => [label, async (_context, page) => {
    await page.addInitScript(values => {
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
    }, stored);
    await page.goto(base);
    assert.equal(await page.evaluate(() => stateReady), false);
    assert.equal(await currentRecord(page), null, 'Invalid legacy data must not create a canonical record');
    assert.deepEqual(await page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), Object.keys(stored)), stored,
      'Failed migration must retain every original legacy string');
    assert.equal(await importState(page, replacement), true);
    assert.equal(await page.evaluate(async () => { toggleFav('cream-cheek'); return flushState(); }), true);
    const saved = await currentRecord(page);
    assert.equal(saved.budget, 5000);
    assert.deepEqual(saved.cart, {});
    assert.deepEqual(saved.favorites, ['cream-cheek']);
  }]),
  ['startup-exports', async (_context, page) => {
    await ready(page);
    assert.equal(await importState(page, fixture), true);
    await page.evaluate(() => localStorage.setItem(IPC_STATE.STORAGE_KEY, JSON.stringify({
      schema: 2, favorites: [], cart: {}, purchased: {}, budget: 7, stateEpoch: 'stale', revision: 999999
    })));
    const source = fs.readFileSync('app-state.js', 'utf8');
    await page.route('**/app-state.js', route => route.fulfill({ contentType: 'text/javascript', body: source + `
      (() => {
        const factory = IPC_STATE.createPersistence;
        IPC_STATE.createPersistence = (...args) => {
          const backend = factory(...args), read = backend.read;
          let first = true;
          backend.read = async () => {
            const raw = await read();
            if (first) {
              first = false; window.startupCaptured = true;
              await new Promise(resolve => { window.releaseStartup = resolve; });
            }
            return raw;
          };
          return backend;
        };
      })();` }));
    await page.reload();
    await page.waitForFunction(() => window.startupCaptured);
    assert.deepEqual(await page.evaluate(() => ({ ...cart })), {});
    await page.evaluate(() => {
      window.fixtureDownloads = [];
      downloadText = (text, type, filename) => window.fixtureDownloads.push({ text, type, filename });
      window.pendingExports = Promise.all([exportBackup(), exportCart()]);
    });
    assert.deepEqual(await page.evaluate(() => window.fixtureDownloads), [],
      'Exports requested during hydration must wait for canonical data');
    await page.evaluate(() => window.releaseStartup());
    await page.evaluate(() => window.pendingExports);
    const downloads = await page.evaluate(() => window.fixtureDownloads);
    assert.equal(downloads.length, 2);
    const backup = JSON.parse(downloads.find(item => item.filename === 'ipc-backup.json').text);
    assert.deepEqual(backup.cart, fixture.cart);
    assert.equal(backup.budget, fixture.budget);
    assert.match(downloads.find(item => item.type === 'text/plain;charset=utf-8').text, /數量 2/);
  }]
];
const lateCommitCase = cases.find(([label]) => label === 'late-commit-edits')[1];
cases.splice(3, 0, ['late-commit-edits-without-locks', async (context, page) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }));
  await lateCommitCase(context, page);
}]);
const selectedCases = process.env.IPC_TEST_CASES?.split(',');
if (selectedCases?.some(label => !cases.some(([name]) => name === label))) throw Error('Unknown IPC_TEST_CASES value');

(async () => {
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    if (!engines.includes(name)) continue;
    const browser = await engine.launch({ headless: true,
      ...(name === 'chromium' && process.env.IPC_CHROMIUM_EXECUTABLE ? { executablePath: process.env.IPC_CHROMIUM_EXECUTABLE } : {}) });
    try {
      for (const [label, run] of cases) {
        if (selectedCases && !selectedCases.includes(label)) continue;
        const context = await browser.newContext({ serviceWorkers: 'block', locale: 'zh-TW' });
        const errors = [];
        context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
        await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
        await context.tracing.start({ screenshots: true, snapshots: true });
        const page = await context.newPage();
        let failed = true;
        try {
          await run(context, page);
          assert.deepEqual(errors, []);
          failed = false;
          console.log(name + ': ' + label + ' passed.');
        } finally {
          if (failed) {
            const state = await page.evaluate(() => ({
              runtime: typeof snapshotState === 'function' ? snapshotState() : null,
              storageOK: typeof storageOK === 'boolean' ? storageOK : null,
              canonicalReady: typeof canonicalReady === 'boolean' ? canonicalReady : null,
              savePending: typeof savePending === 'undefined' ? null : !!savePending,
              saveRequested: typeof saveRequested === 'boolean' ? saveRequested : null,
              recovery: typeof recoveryDrafts === 'undefined' ? null : recoveryDrafts.map(draft => draft.conflicts)
            })).catch(error => ({ error: error.message }));
            fs.writeFileSync('test-results/persistence-' + name + '-' + label + '-state.json', JSON.stringify({ errors, state }, null, 2));
            await page.screenshot({ path: 'test-results/persistence-' + name + '-' + label + '.png' }).catch(() => {});
          }
          await context.tracing.stop(failed ? { path: 'test-results/persistence-' + name + '-' + label + '-trace.zip' } : {});
          await context.close();
        }
      }
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

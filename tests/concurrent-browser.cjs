'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.IPC_TEST_URL || 'http://127.0.0.1:8000/';
const selectedEngines = process.env.IPC_TEST_ENGINES?.split(',') || ['chromium', 'webkit'];
fs.mkdirSync('test-results', { recursive: true });
(async () => {
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    if (!selectedEngines.includes(name)) continue;
    const browser = await engine.launch({ headless: true,
      ...(name === 'chromium' && process.env.IPC_CHROMIUM_EXECUTABLE ? { executablePath: process.env.IPC_CHROMIUM_EXECUTABLE } : {}) });
    const context = await browser.newContext({ serviceWorkers: 'block', locale: 'zh-TW' });
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await context.tracing.start({ screenshots: true, snapshots: true });
    const a = await context.newPage(), b = await context.newPage(), errors = [];
    for (const page of [a, b]) page.on('pageerror', error => errors.push(error.message));
    // Reproduce a suspended tab whose storage notification has not yet been delivered.
    await b.addInitScript(() => {
      window.addEventListener('storage', event => event.stopImmediatePropagation(), true);
      Object.defineProperty(window, 'BroadcastChannel', { value: undefined, configurable: true });
    });
    let failed = true;
    try {
      await Promise.all([a.goto(base), b.goto(base)]);
      for (const page of [a, b]) await page.locator('#grid .tile').first().waitFor();
      for (const page of [a, b]) assert.equal(await page.evaluate(() => stateReady), true);
      assert.ok(await a.evaluate(() => !!navigator.locks?.request), 'This browser must exercise the actual cross-tab write lock');
      await a.evaluate(async () => { showProduct('cream-cheek', '16'); add(); await flushState(); });
      assert.deepEqual(await b.evaluate(() => ({ ...cart })), {});
      await b.evaluate(async () => { toggleFav('cream-cheek'); await flushState(); });
      assert.equal(await b.evaluate(() => cart['cream-cheek::16']), 1);
      await a.waitForFunction(() => favorites.has('cream-cheek'));

      async function holdWrites() {
        await a.evaluate(() => {
          window.testLockAcquired = false;
          window.testHeldLock = navigator.locks.request(IPC_STATE.STORAGE_KEY, () => new Promise(resolve => {
            window.releaseTestLock = resolve; window.testLockAcquired = true;
          }));
        });
        await a.waitForFunction(() => window.testLockAcquired);
      }
      async function releaseWrites() {
        await a.evaluate(() => window.releaseTestLock());
        await Promise.all([a.evaluate(() => flushState()), b.evaluate(() => flushState())]);
      }
      await holdWrites();
      await a.evaluate(() => add());
      assert.ok((await a.locator('#productStorageStatus').innerText()).includes('正在儲存'));
      assert.equal(await a.evaluate(() => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event); return event.defaultPrevented;
      }), true, 'A real pending mutation must guard leaving before persistence finishes');
      await b.evaluate(() => { showProduct('cream-cheek', '16'); add(); });
      await releaseWrites();
      assert.equal(await a.locator('#productStorageStatus').isVisible(), false);
      assert.equal(await a.evaluate(() => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event); return event.defaultPrevented;
      }), false, 'Settled state must not interrupt normal navigation');
      await a.waitForFunction(() => cart['cream-cheek::16'] === 3);
      assert.equal(await b.evaluate(() => cart['cream-cheek::16']), 3);
      assert.equal(await b.evaluate(async () => (await readPersistedState()).cart['cream-cheek::16']), 3);

      const c = await context.newPage();
      c.on('pageerror', error => errors.push(error.message));
      await c.goto(base);
      assert.equal(await c.evaluate(() => stateReady), true);
      await c.evaluate(async () => { showProduct('cezanne-cheek-blush', '01'); await flushState(); });
      await a.waitForFunction(() => IPC_WORKSPACE.exportState().recent[0] === 'cezanne-cheek-blush::01');
      const settledRevision = await a.evaluate(async () => (await readPersistedState()).revision);
      await a.waitForTimeout(400);
      assert.equal(await a.evaluate(async () => (await readPersistedState()).revision), settledRevision,
        'Synchronizing two open product dialogs must not emit another user-selection event or cause a write loop');
      assert.equal(await a.evaluate(() => current.id), 'cream-cheek');
      assert.equal(await c.evaluate(() => current.id), 'cezanne-cheek-blush');
      await c.close();

      await holdWrites();
      await a.evaluate(() => { budget = 1000; save(); });
      await b.evaluate(() => {
        budget = 2000;
        saveObservation('cream-cheek::16', {store: 'Draft store', price: 500, trial: '已試用',
          note: 'A freshly entered note must remain recoverable.', date: new Date().toISOString()});
      });
      await releaseWrites();
      assert.equal(await b.evaluate(() => budget), 1000, 'A conflicting scalar edit must retain the value saved first');
      assert.ok((await b.locator('#syncMessage').innerText()).includes('相同項目'));
      assert.equal(await b.locator('#syncStatus').isVisible(), true);
      assert.equal(await b.evaluate(() => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event); return event.defaultPrevented;
      }), true, 'A rejected, unexported note must guard closing its only recovery copy');
      await b.evaluate(async () => { toggleFav('cezanne-cheek-blush'); await flushState(); });
      assert.equal(await b.evaluate(() => observations['cream-cheek::16']), undefined,
        'A later successful save must keep the current accepted snapshot unchanged');
      const recoveryDownload = b.waitForEvent('download');
      await b.locator('#productRecoverSync').click();
      const recovered = JSON.parse(fs.readFileSync(await (await recoveryDownload).path(), 'utf8'));
      assert.equal(recovered.schema, 2);
      assert.equal(recovered.budget, 2000);
      assert.equal(recovered.observations['cream-cheek::16'][0].note, 'A freshly entered note must remain recoverable.');
      assert.ok(recovered.recovery.conflicts.includes('budget'));
      assert.equal(await b.evaluate(async () => (await readPersistedState()).budget), 1000,
        'Downloading a rejected draft must not replace the accepted saved state');
      await b.locator('#productDismissSync').click();
      assert.equal(await b.locator('#syncStatus').isVisible(), false);

      // An authoritative import starts a new generation. A queued edit from the
      // previous generation must not repopulate the newly imported backup.
      await holdWrites();
      a.once('dialog', dialog => dialog.accept());
      await a.evaluate(() => {
        const payload = { schema: 2, favorites: [], cart: {}, purchased: {}, budget: 5000 };
        const text = JSON.stringify(payload);
        window.testImport = importBackup({ size: text.length, text: async () => text });
      });
      await a.waitForFunction(async () => (await navigator.locks.query()).pending.length > 0);
      assert.ok((await a.locator('#productStorageStatus').innerText()).includes('正在匯入'));
      assert.equal(await a.evaluate(() => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event); return event.defaultPrevented;
      }), true, 'A confirmed import awaiting another tab\'s lock must guard navigation');
      await b.evaluate(() => { toggleFav('cezanne-cheek-blush'); });
      await releaseWrites();
      assert.equal(await a.evaluate(() => window.testImport), true);
      assert.deepEqual(await b.evaluate(() => ({ ...cart })), {});
      assert.deepEqual(await b.evaluate(() => [...favorites]), []);
      assert.deepEqual(await b.evaluate(() => IPC_WORKSPACE.exportState().recent), []);
      assert.deepEqual(await a.evaluate(() => IPC_WORKSPACE.exportState().recent), []);
      assert.equal(await b.evaluate(() => budget), 5000);
      assert.ok((await b.locator('#syncMessage').innerText()).includes('匯入備份'));

      await holdWrites();
      a.once('dialog', dialog => dialog.accept());
      await a.evaluate(() => {
        const text = JSON.stringify({ schema: 2, favorites: [], cart: {}, purchased: {}, budget: 9000 });
        window.testImport = importBackup({ size: text.length, text: async () => text });
      });
      await a.waitForFunction(async () => (await navigator.locks.query()).pending.length > 0);
      await a.evaluate(() => { budget = 7777; save(); });
      await releaseWrites();
      assert.equal(await a.evaluate(() => window.testImport), false,
        'An edit made after import confirmation must cancel that waiting import');
      assert.equal(await a.evaluate(() => budget), 7777);
      assert.ok((await a.locator('#toast').innerText()).includes('保留後來的變更'));
      assert.deepEqual(errors, []);
      failed = false;
      console.log(name + ': stale-tab preservation, concurrent same-SKU additions, rejected-note recovery, pending import protection, and import-generation protection passed.');
    } finally {
      if (failed) {
        const pages = await Promise.all([a, b].map(async (page, index) => {
          try {
            return { page: index ? 'b' : 'a', ...(await page.evaluate(async () => ({
              current: snapshotState(), baseline: stateBaseline, stored: await readPersistedState(), mirror: IPC_STATE.read(localStorage),
              storageOK, savePending: !!savePending, saveRequested, stateEpoch,
              visibility: document.visibilityState, focused: document.hasFocus(),
              conflicts: recoveryDrafts.map(draft => draft.conflicts),
              locks: await navigator.locks.query()
            }))) };
          } catch (error) { return { page: index ? 'b' : 'a', error: error.message }; }
        }));
        fs.writeFileSync('test-results/concurrent-' + name + '-state.json', JSON.stringify({ errors, pages }, null, 2));
        // A 525-card catalog can exceed WebKit's full-page image size limit.
        await b.screenshot({ path: 'test-results/concurrent-' + name + '-failure.png' }).catch(() => {});
      }
      await context.tracing.stop(failed ? { path: 'test-results/concurrent-' + name + '-trace.zip' } : {});
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

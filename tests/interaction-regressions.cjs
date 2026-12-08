/* Real-browser regressions for the data-preservation and selection fixes. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const requestedEngines = (process.env.IPC_TEST_ENGINES || 'chromium,webkit').split(',');
if (!requestedEngines.length || requestedEngines.some(name => !['chromium', 'webkit'].includes(name))) throw Error('IPC_TEST_ENGINES must contain chromium and/or webkit');
const base = process.env.IPC_TEST_URL || 'http://127.0.0.1:8000/';
const results = path.resolve('test-results');
fs.mkdirSync(results, {recursive: true});

async function checkStorageMigration(browser, engineName) {
  for (const source of ['snapshot', 'split-keys']) {
    const context = await browser.newContext({serviceWorkers: 'block'});
    const page = await context.newPage(), errors = [];
    let failed = true;
    const fixture = {
      schema: 2, favorites: ['cream-cheek'], cart: {'cream-cheek::16': 3}, purchased: {'cream-cheek::16': 1}, budget: 32100,
      observations: {'cream-cheek::16': [{store: '移轉測試門市', price: 600, trial: '已試用', note: '保留現場紀錄',
        date: '2026-12-07T23:30:00.000Z', localDate: '2026-12-08', timeZone: 'Asia/Tokyo'}]},
      customPrices: {'cream-cheek::16': 600}, activeShop: 'tokyo', displayMode: 'list',
      visitPlan: {version: 2, stops: [{id: 'visit-1', name: '移轉測試門市', retailer: 'other'}],
        assignments: {'cream-cheek::16': 'visit-1'}, allocations: {'cream-cheek::16': {'visit-1': 2}}, purchases: {'cream-cheek::16': {'visit-1': 1}}},
      workspace: {compare: ['cream-cheek::16'], recent: ['cpb-lip-glorifier-n::ニュートラルピンク'], activeShop: 'tokyo', displayMode: 'list'}
    };
    const assertPreserved = snapshot => {
      for (const key of Object.keys(fixture)) assert.deepEqual(snapshot[key], fixture[key], source + ' migration must preserve ' + key);
    };
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await page.addInitScript(({source, fixture}) => {
      if (location.origin === 'null' || sessionStorage.getItem('ipc-migration-fixture')) return;
      sessionStorage.setItem('ipc-migration-fixture', 'seeded');
      if (source === 'snapshot') localStorage.setItem('ipc-state-v2', JSON.stringify(fixture));
      else {
        const keys = {'jpbeauty-favorites-v1': fixture.favorites, 'jpbeauty-cart-v1': fixture.cart, 'ipc-purchased': fixture.purchased,
          'ipc-budget': fixture.budget, 'ipc-observations': fixture.observations, 'ipc-custom-prices': fixture.customPrices,
          'ipc-visit-plan-v2': fixture.visitPlan, 'ipc-active-shop': fixture.activeShop, 'ipc-display-mode': fixture.displayMode,
          'ipc-compare-v2': fixture.workspace.compare, 'ipc-recent-v2': fixture.workspace.recent};
        for (const [key, value] of Object.entries(keys)) localStorage.setItem(key, JSON.stringify(value));
      }
    }, {source, fixture});
    await context.tracing.start({screenshots: true, snapshots: true});
    try {
      await page.goto(base);
      await page.evaluate(() => stateReady);
      assert.equal(await page.evaluate(() => flushState()), true);
      assertPreserved(await page.evaluate(() => snapshotState()));
      assertPreserved(await page.evaluate(() => readPersistedState()));
      assert.ok(await page.locator('#grid').evaluate(element => element.classList.contains('list-view')));
      await page.locator('#cartBtn').click();
      await page.locator('#budget').fill('32200');
      await page.locator('#budget').press('Tab');
      assert.equal(await page.evaluate(() => flushState()), true);
      fixture.budget = 32200;
      assertPreserved(await page.evaluate(() => readPersistedState()));

      // The compatibility mirror may lag behind another process. Once the
      // database exists, neither that stale snapshot nor an invalid mirror
      // may replace the complete canonical transaction on a later startup.
      for (const mirror of ['stale', 'invalid']) {
        await page.evaluate(mirror => localStorage.setItem(IPC_STATE.STORAGE_KEY, mirror === 'invalid' ? '{broken' : JSON.stringify({
          schema: 2, favorites: [], cart: {}, purchased: {}, budget: 7, stateEpoch: 'obsolete-mirror', revision: 999999
        })), mirror);
        await page.reload();
        await page.evaluate(() => stateReady);
        assert.equal(await page.evaluate(() => flushState()), true);
        assertPreserved(await page.evaluate(() => snapshotState()));
        assertPreserved(await page.evaluate(() => readPersistedState()));
      }
      assert.deepEqual(errors, []);
      failed = false;
    } finally {
      if (failed) {
        await page.screenshot({path: path.join(results, 'migration-' + engineName + '-' + source + '.png'), fullPage: true}).catch(() => {});
        fs.writeFileSync(path.join(results, 'migration-' + engineName + '-' + source + '-errors.json'), JSON.stringify(errors, null, 2));
      }
      await context.tracing.stop(failed ? {path: path.join(results, 'migration-' + engineName + '-' + source + '-trace.zip')} : {});
      await context.close();
    }
  }
}

(async () => {
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => requestedEngines.includes(name))) {
    const browser = await engine.launch({headless: true, ...(name === 'chromium' && process.env.IPC_CHROMIUM_EXECUTABLE ? {executablePath: process.env.IPC_CHROMIUM_EXECUTABLE} : {})});
    const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true,
      timezoneId: 'Asia/Tokyo', locale: 'zh-TW', acceptDownloads: true, serviceWorkers: 'block'});
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await context.tracing.start({screenshots: true, snapshots: true});
    let failed = true;
    try {
      await checkStorageMigration(browser, name);
      await page.goto(base);
      await page.evaluate(() => stateReady);
      await page.locator('#grid .tile').first().waitFor();

      // One series keeps its favorite status even if price sorting picks a
      // different underlying capacity as the card representative.
      const familyStar = page.locator('[data-family-fav^="cpb-skincare-h725-"]');
      assert.equal(await familyStar.count(), 1);
      await familyStar.click();
      assert.equal(await familyStar.getAttribute('aria-pressed'), 'true');
      const savedFavorite = await page.evaluate(() => [...favorites]);
      await page.locator('#sort').selectOption('asc');
      assert.equal(await familyStar.getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await page.evaluate(() => [...favorites]), savedFavorite);
      await familyStar.click();
      assert.equal(await familyStar.getAttribute('aria-pressed'), 'false');

      // An exact Japanese shade query carries its actual identity into the
      // product dialog, comparison, URL, and recent history.
      await page.locator('#reset').click();
      await page.locator('#search').fill('ニュートラルピンク');
      await page.locator('[data-open="cpb-lip-glorifier-n"]').click();
      assert.ok((await page.locator('.selected').innerText()).includes('ニュートラルピンク'));
      await page.waitForFunction(() => decodeURIComponent(location.hash).endsWith('/ニュートラルピンク'));
      await page.locator('[data-action="compare"]').click();
      await page.locator('[data-shade="0"]').focus();
      await page.locator('[data-shade="0"]').press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.shade), '0');
      assert.ok((await page.locator('.selected').innerText()).includes('[1]'));
      assert.equal(await page.evaluate(() => IPC_WORKSPACE.exportState().recent[0]), 'cpb-lip-glorifier-n::1');
      await page.locator('[data-action="compare"]').click();
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null);
      await page.locator('[data-route="mine"]').click();
      await page.locator('#page-mine').waitFor({state: 'visible'});
      assert.equal(await page.locator('.compare-card').count(), 2);
      const comparison = await page.locator('#comparison').innerText();
      assert.ok(comparison.includes('[ニュートラルピンク]'));
      assert.ok(comparison.includes('[1]'));
      assert.ok(comparison.includes('共 4 色'));

      await page.goto(base + '#product/cpb-translucent-loose-powder-n-m/2');
      await page.evaluate(() => stateReady);
      await page.locator('#productDialog').waitFor({state: 'visible'});
      await page.locator('[data-related="cpb-translucent-loose-powder-n-m-refill"]').click();
      await page.waitForFunction(() => location.hash === '#product/cpb-translucent-loose-powder-n-m-refill/2');
      assert.equal(await page.evaluate(() => flushState()), true);
      await page.reload();
      await page.evaluate(() => stateReady);
      await page.locator('#productDialog').waitFor({state: 'visible'});
      assert.equal(await page.evaluate(() => current.id), 'cpb-translucent-loose-powder-n-m-refill');
      assert.ok((await page.locator('.selected').innerText()).includes('[2]'));
      await page.evaluate(() => { location.hash = '#product/no-such-product/1'; });
      await page.locator('#productDialog').waitFor({state: 'hidden'});
      await page.waitForFunction(() => current === null && location.hash === '#catalog');

      // A Tokyo-morning record must keep its local date, even when the stored
      // ISO instant has the preceding UTC calendar date.
      await page.clock.install({time: new Date('2026-12-07T23:30:00.000Z')});
      await page.locator('[data-route="mine"]').click();
      await page.locator('#page-mine').waitFor({state: 'visible'});
      const recentOpener = page.locator('#recentProducts [data-work-product="cpb-lip-glorifier-n::1"]');
      await recentOpener.focus();
      await recentOpener.press('Enter');
      await page.locator('.product-extra summary').filter({hasText: '門市工具及現場紀錄'}).click();
      await page.locator('.obs-details summary').click();
      await page.locator('#obsStore').fill('回歸測試門市');
      await page.locator('#obsPrice').fill('3300');
      await page.locator('#obsNote').fill('東京上午日期測試');
      await page.locator('[data-action="saveObservation"]').click();
      await page.locator('#obsSaveStatus').filter({hasText: '已儲存現場紀錄'}).waitFor();
      const observation = await page.evaluate(() => observations['cpb-lip-glorifier-n::1'][0]);
      assert.equal(observation.localDate, '2026-12-08');
      assert.ok(observation.date.startsWith('2026-12-07'));
      assert.ok((await page.locator('.observation-row').innerText()).includes('2026-12-08'));
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null && location.hash === '#mine');
      assert.ok((await page.locator('#mineSummary').innerText()).includes('1 筆'));
      assert.ok(await recentOpener.evaluate(element => element === document.activeElement),
        'Closing after the Mine route refresh must restore the matching recent-product opener');

      // Already purchased quantities survive an additional quantity, and each
      // store can plan a portion of the remaining quantity without duplication.
      await page.locator('#recentProducts [data-work-product="cpb-lip-glorifier-n::1"]').click();
      for (let index = 0; index < 3; index++) await page.locator('[data-action="add"]').click();
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null);
      await page.locator('#cartBtn').click();
      const increase = page.locator('[data-key="cpb-lip-glorifier-n::1"][data-qty="1"]');
      await increase.focus();
      await increase.press('Enter');
      assert.equal(await page.evaluate(() => cart['cpb-lip-glorifier-n::1']), 4);
      assert.ok(await increase.evaluate(element => element === document.activeElement),
        'A quantity edit must restore keyboard focus after replacing the cart rows');
      const decrease = page.locator('[data-key="cpb-lip-glorifier-n::1"][data-qty="-1"]');
      await decrease.focus();
      await decrease.press('Enter');
      assert.equal(await page.evaluate(() => cart['cpb-lip-glorifier-n::1']), 3);
      assert.ok(await decrease.evaluate(element => element === document.activeElement));
      await page.locator('[data-purchased="cpb-lip-glorifier-n::1"]').check();
      await page.locator('#closeCart').click();
      await page.locator('#recentProducts [data-work-product="cpb-lip-glorifier-n::1"]').click();
      await page.locator('[data-action="add"]').click();
      assert.deepEqual(await page.evaluate(() => [cart['cpb-lip-glorifier-n::1'], purchasedQty('cpb-lip-glorifier-n::1')]), [4, 3]);
      await page.locator('[data-action="add"]').click();
      await page.locator('[data-action="add"]').click();
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null);
      await page.locator('[data-route="store"]').click();
      await page.locator('#page-store').waitFor({state: 'visible'});
      for (const [retailer, store] of [['cosme', '測試 TOKYO'], ['loft', '測試 LOFT']]) {
        await page.locator('#visitRetailer').selectOption(retailer);
        await page.locator('#visitName').fill(store);
        await page.locator('#visitForm button').click();
      }
      for (const [store, quantity] of [['visit-1', '1'], ['visit-2', '2']]) {
        const editor = page.locator('[data-visit-group=""] form[data-plan-allocation="cpb-lip-glorifier-n::1"]').locator('..');
        assert.equal(await editor.count(), 1, 'Use the pending-allocation form, independently of the purchased-attribution form');
        if (!await editor.evaluate(element => element.open)) await editor.locator('summary').click();
        await editor.locator('[name="store"]').selectOption(store);
        await editor.locator('[name="quantity"]').fill(quantity);
        await editor.locator('button[type="submit"]').click();
      }
      const storeTotals = await page.evaluate(() => {
        const groups = IPC_PLANNER.groups(visitPlan, entries(), purchased, effectivePrice);
        return {quantity: groups.reduce((sum, group) => sum + group.quantity, 0),
          remaining: groups.reduce((sum, group) => sum + group.remaining, 0),
          bought: groups.reduce((sum, group) => sum + group.purchased, 0),
          price: current?.price || IPC_CATALOG.get('cpb-lip-glorifier-n').price,
          allocations: visitPlan.allocations['cpb-lip-glorifier-n::1']};
      });
      assert.equal(storeTotals.quantity, 6);
      assert.equal(storeTotals.remaining, 3 * storeTotals.price);
      assert.equal(storeTotals.bought, 3 * storeTotals.price);
      assert.deepEqual(storeTotals.allocations, {'visit-1': 1, 'visit-2': 2});
      const storeOpener = page.locator('[data-visit-group="visit-2"] [data-visit-product="cpb-lip-glorifier-n::1"]');
      await storeOpener.focus();
      await storeOpener.press('Enter');
      await page.locator('#productDialog').waitFor({state: 'visible'});
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null && location.hash === '#store');
      assert.ok(await storeOpener.evaluate(element => element === document.activeElement),
        'Closing from the second store must restore that store opener, not another store with the same SKU');
      const boughtAtFirstStore = page.locator('[data-visit-group="visit-1"] [data-plan-purchased]');
      await boughtAtFirstStore.fill('1');
      await boughtAtFirstStore.press('Tab');
      assert.equal(await page.evaluate(() => purchasedQty('cpb-lip-glorifier-n::1')), 3);
      assert.equal(await page.evaluate(() => visitPlan.purchases['cpb-lip-glorifier-n::1']['visit-1']), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      // Export exactly through the app, then import its >1 MiB file through the
      // file input. This is the valid large-backup roundtrip that previously failed.
      await page.evaluate(() => {
        const keys = products.flatMap(product => product.shades.length ? product.shades.map(item => product.id + '::' + item.code) : [product.id + '::']).slice(0, 60);
        observations = cleanObservations(Object.fromEntries(keys.map(key => [key, Array.from({length: 20}, (_, index) => ({
          store: '備份測試門市', price: 1000 + index, trial: '已試用', note: '驗'.repeat(300),
          date: '2026-12-07T23:30:00.000Z', localDate: '2026-12-08', timeZone: 'Asia/Tokyo'
        }))])));
        save(); updateTotals();
      });
      await page.locator('#cartBtn').click();
      const downloadPromise = page.waitForEvent('download');
      await page.locator('#backupExport').click();
      const download = await downloadPromise;
      const bytes = fs.readFileSync(await download.path());
      assert.ok(bytes.length > 1024 * 1024, 'The regression backup must exceed the old import limit');
      const exported = JSON.parse(bytes.toString('utf8'));
      assert.equal(Object.values(exported.observations).reduce((sum, rows) => sum + rows.length, 0), 1200);
      assert.equal(exported.workspace.compare.length, 2);
      await page.evaluate(() => { observations = {}; IPC_WORKSPACE.restoreState({}); save(); updateTotals(); });
      page.once('dialog', dialog => dialog.accept());
      await page.locator('#backupFile').setInputFiles({name: 'ipc-backup.json', mimeType: 'application/json', buffer: bytes});
      await page.waitForFunction(() => Object.values(observations).reduce((sum, rows) => sum + rows.length, 0) === 1200);
      assert.equal(await page.evaluate(() => IPC_WORKSPACE.exportState().compare.length), 2);
      assert.equal(await page.evaluate(() => purchasedQty('cpb-lip-glorifier-n::1')), 3);
      assert.equal(await page.evaluate(() => visitPlan.purchases['cpb-lip-glorifier-n::1']['visit-1']), 1);
      assert.equal(await page.evaluate(async () => Object.values((await readPersistedState()).observations).reduce((sum, rows) => sum + rows.length, 0)), 1200);

      // Abort the authoritative transaction after its put request is queued.
      // Failed import must preserve both the runtime and saved snapshot.
      const quota = await page.evaluate(async () => {
        const saved = JSON.stringify(await readPersistedState()), before = JSON.stringify(snapshotState());
        const candidate = {...snapshotState(), budget: budget + 123};
        const originalPut = IDBObjectStore.prototype.put, originalConfirm = window.confirm;
        let imported, aborted = 0;
        try {
          IDBObjectStore.prototype.put = function (...args) {
            const request = originalPut.apply(this, args);
            if (this.name === 'snapshots' && this.transaction.db.name === 'ipc-state') { aborted++; this.transaction.abort(); }
            return request;
          };
          window.confirm = () => true;
          imported = await importBackup(new File([JSON.stringify(candidate)], 'valid-backup.json', {type: 'application/json'}));
        } finally { IDBObjectStore.prototype.put = originalPut; window.confirm = originalConfirm; }
        return {imported, aborted, memoryUnchanged: before === JSON.stringify(snapshotState()), storageUnchanged: saved === JSON.stringify(await readPersistedState())};
      });
      assert.deepEqual(quota, {imported: false, aborted: 1, memoryUnchanged: true, storageUnchanged: true});

      // Fully purchased items still allow a newly added store to be recorded.
      await page.locator('#closeCart').click();
      await page.locator('[data-route="store"]').click();
      await page.locator('#page-store').waitFor({state: 'visible'});
      await page.evaluate(() => { setPurchasedQty('cpb-lip-glorifier-n::1', 6); save(); updateTotals(); });
      await page.locator('#visitRetailer').selectOption('other');
      await page.locator('#visitName').fill('補記購買門市');
      await page.locator('#visitForm button').click();
      const attribution = page.locator('[data-purchase-attribution="cpb-lip-glorifier-n::1"]');
      await attribution.locator('..').locator('summary').click();
      await attribution.locator('[name="store"]').selectOption('visit-3');
      await attribution.locator('[name="quantity"]').fill('1');
      await attribution.locator('button[type="submit"]').click();
      assert.equal(await page.evaluate(() => purchasedQty('cpb-lip-glorifier-n::1')), 6);
      assert.equal(await page.evaluate(() => visitPlan.purchases['cpb-lip-glorifier-n::1']['visit-3']), 1);
      assert.equal(await page.evaluate(() => IPC_PLANNER.groups(visitPlan, entries(), purchased, effectivePrice).reduce((sum, group) => sum + group.remaining, 0)), 0);
      assert.deepEqual(errors, []);
      failed = false;
      console.log(name + ': storage migration, canonical startup, large backup, atomic failure, selections, focus, dates, purchases and split-store regressions passed');
    } finally {
      if (failed) {
        await page.screenshot({path: path.join(results, 'interaction-' + name + '.png'), fullPage: true}).catch(() => {});
        fs.writeFileSync(path.join(results, 'interaction-' + name + '-errors.json'), JSON.stringify(errors, null, 2));
      }
      await context.tracing.stop(failed ? {path: path.join(results, 'interaction-' + name + '-trace.zip')} : {});
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

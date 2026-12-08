/* Targeted v2.11 browser checks. Image fixtures verify UI states, not external-link health. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const requestedEngines = (process.env.IPC_TEST_ENGINES || 'chromium,webkit').split(',');
if (!requestedEngines.length || requestedEngines.some(name => !['chromium', 'webkit'].includes(name))) throw Error('IPC_TEST_ENGINES must contain chromium and/or webkit');
const base = process.env.IPC_TEST_URL || 'http://127.0.0.1:8000/';
const results = path.resolve('test-results');
const imageFixture = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#d5b6bb"/></svg>';
fs.mkdirSync(results, {recursive: true});
const isFocused = locator => locator.evaluate(element => element === document.activeElement);
const flush = async page => assert.equal(await page.evaluate(() => flushState()), true);

(async () => {
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => requestedEngines.includes(name))) {
    const browser = await engine.launch({headless: true, ...(name === 'chromium' && process.env.IPC_CHROMIUM_EXECUTABLE ? {executablePath: process.env.IPC_CHROMIUM_EXECUTABLE} : {})});
    const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true,
      hasTouch: true, locale: 'zh-TW', serviceWorkers: 'block'});
    const page = await context.newPage(), errors = [];
    let failedImage = '', failed = true;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const request = route.request(), url = request.url();
      if (url === failedImage) return route.fulfill({status: 503, body: 'image unavailable'});
      if (url.startsWith(base)) return route.continue();
      if (request.resourceType() === 'image') return route.fulfill({contentType: 'image/svg+xml', body: imageFixture});
      return route.abort();
    });
    await context.tracing.start({screenshots: true, snapshots: true});
    try {
      await page.goto(base + '#product/cpb-lip-glorifier-n/1');
      await page.evaluate(() => stateReady);
      const gallery = page.locator('#productDialog .gallery .photo');
      await page.waitForFunction(() => document.querySelector('#productDialog .gallery img')?.naturalWidth > 0);
      assert.equal(await gallery.locator('.fallbacktext').isVisible(), false);
      assert.doesNotMatch(await gallery.ariaSnapshot(), /圖片無法顯示/);
      assert.ok((await gallery.locator('img').getAttribute('alt')).trim(), 'The detailed product photo needs a useful alternative');
      failedImage = (await gallery.locator('img').getAttribute('src')) + '?ipc-a11y-failure=1';
      await gallery.locator('img').evaluate((element, url) => { element.src = url; }, failedImage);
      await gallery.locator('.fallbacktext').waitFor({state: 'visible'});
      assert.match(await gallery.ariaSnapshot(), /圖片無法顯示/);
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null);

      await page.locator('#search').fill('ニュートラルピンク');
      assert.equal(await page.evaluate(() => matchingDiscovery().length), 0);
      assert.equal(await page.locator('.discovery').isVisible(), false, 'The whole empty discovery section must disappear');
      if (await page.evaluate(() => discoveryItems.length === 0)) assert.doesNotMatch(await page.locator('#overview').innerText(), /0\s*項探索/);
      await page.locator('#reset').click();

      // The exact star remains focused, including when a favorites-only card disappears.
      const favoriteIds = await page.locator('[data-family-fav]').evaluateAll(elements => elements.slice(0, 2).map(element => element.dataset.familyFav));
      assert.equal(favoriteIds.length, 2);
      for (const id of favoriteIds) {
        const star = page.locator('[data-family-fav="' + id + '"]');
        await star.focus(); await star.press('Enter'); await flush(page);
        assert.equal(await star.getAttribute('aria-pressed'), 'true');
        assert.ok(await isFocused(star), 'Favoriting a card must preserve its keyboard focus');
      }
      await page.locator('#fav').click();
      const firstStar = page.locator('[data-family-fav="' + favoriteIds[0] + '"]');
      await firstStar.focus(); await firstStar.press('Enter'); await flush(page);
      const lastStar = page.locator('[data-family-fav="' + favoriteIds[1] + '"]');
      assert.ok(await isFocused(lastStar), 'Removing a favorite card must move to the remaining card');
      await lastStar.press('Enter'); await flush(page);
      assert.ok(await isFocused(page.locator('#search')), 'An empty favorites list must leave a useful keyboard destination');
      await page.locator('#reset').click();

      // Comparison fixtures avoid depending on changing catalog totals or FANCL records.
      await page.evaluate(async () => {
        IPC_WORKSPACE.restoreState({compare: ['cream-cheek::16', 'creamy-touch-liner::02'], recent: []}, {persist: false});
        save(); if (typeof flushState === 'function') await flushState();
      });
      const mineLink = page.locator('[data-route="mine"]');
      await mineLink.focus(); await mineLink.press('Enter');
      await page.waitForURL('**/#mine');
      assert.ok(await isFocused(page.locator('#page-mine .page-heading h2')), 'Route changes must announce a visible heading');
      const firstCompare = page.locator('[data-remove-compare="cream-cheek::16"]');
      await firstCompare.focus(); await firstCompare.press('Enter'); await flush(page);
      const lastCompare = page.locator('[data-remove-compare="creamy-touch-liner::02"]');
      assert.ok(await isFocused(lastCompare), 'Removing a comparison must focus the adjacent remove control');
      await lastCompare.press('Enter'); await flush(page);
      assert.ok(await isFocused(page.locator('[data-compare-empty]')), 'Removing the last comparison must focus its empty state');

      await page.evaluate(async () => {
        cart = {'cream-cheek::16': 6}; purchased = {'cream-cheek::16': 2}; customPrices = {};
        visitPlan = IPC_PLANNER.clean({}, cart, purchased);
        visitPlan = IPC_PLANNER.addStop(visitPlan, '鍵盤測試甲店', 'other');
        visitPlan = IPC_PLANNER.addStop(visitPlan, '鍵盤測試乙店', 'other');
        save(); updateTotals(); if (typeof flushState === 'function') await flushState();
      });
      const storeLink = page.locator('[data-route="store"]');
      await storeLink.focus(); await storeLink.press('Enter');
      await page.waitForURL('**/#store');
      assert.ok(await isFocused(page.locator('#page-store .page-heading h2')));

      const allocation = page.locator('[data-visit-group=""] form[data-plan-allocation="cream-cheek::16"]');
      await allocation.locator('..').locator('summary').click();
      await allocation.locator('[name="store"]').selectOption('visit-2');
      await allocation.locator('[name="quantity"]').fill('2');
      await allocation.locator('[name="quantity"]').focus();
      // A price change requires a real plan redraw while this allocation is still an unsaved draft.
      await page.evaluate(async () => { setCustomPrice('cream-cheek::16', '500'); if (typeof flushState === 'function') await flushState(); });
      assert.equal(await allocation.locator('..').evaluate(element => element.open), true);
      assert.equal(await allocation.locator('[name="store"]').inputValue(), 'visit-2');
      assert.equal(await allocation.locator('[name="quantity"]').inputValue(), '2');
      assert.ok(await isFocused(allocation.locator('[name="quantity"]')), 'A plan redraw must preserve the edited field and draft');

      await page.evaluate(() => {
        globalThis.a11yMutations = {brandProfiles: 0, visitGroups: 0, comparison: 0};
        for (const id of Object.keys(a11yMutations)) new MutationObserver(records => {
          a11yMutations[id] += records.filter(record => record.target.id === id).length;
        }).observe(document.getElementById(id), {childList: true});
      });
      const allocationSubmit = allocation.locator('button[type="submit"]');
      await allocationSubmit.focus(); await allocationSubmit.press('Enter'); await flush(page);
      assert.equal(await page.evaluate(() => visitPlan.allocations['cream-cheek::16']['visit-2']), 2);
      assert.equal(await allocation.locator('..').evaluate(element => element.open), true);
      assert.ok(await isFocused(allocationSubmit), 'Submitting an allocation must retain the open editor and submit focus');
      assert.deepEqual(await page.evaluate(() => a11yMutations), {brandProfiles: 0, visitGroups: 1, comparison: 0},
        'One allocation must redraw the plan once and leave unrelated workspaces untouched');

      const attribution = page.locator('[data-visit-group=""] form[data-purchase-attribution="cream-cheek::16"]');
      await attribution.locator('..').locator('summary').click();
      await attribution.locator('[name="store"]').selectOption('visit-1');
      await attribution.locator('[name="quantity"]').fill('1');
      const attributionSubmit = attribution.locator('button[type="submit"]');
      await attributionSubmit.focus(); await attributionSubmit.press('Enter'); await flush(page);
      assert.equal(await page.evaluate(() => purchasedQty('cream-cheek::16')), 2);
      assert.equal(await page.evaluate(() => visitPlan.purchases['cream-cheek::16']['visit-1']), 1);
      assert.equal(await attribution.locator('..').evaluate(element => element.open), true);
      assert.ok(await isFocused(attributionSubmit));
      assert.equal(await allocation.locator('..').evaluate(element => element.open), true);
      assert.equal(await allocation.locator('[name="quantity"]').inputValue(), '2');

      const opener = page.locator('[data-visit-group="visit-2"] [data-visit-product="cream-cheek::16"]');
      await opener.focus(); await opener.press('Enter');
      await page.locator('#productDialog').waitFor({state: 'visible'});
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null && location.hash === '#store');
      assert.ok(await isFocused(opener), 'Product close must preserve the exact store opener rather than route-heading focus');
      const unchanged = await page.evaluate(async () => {
        const before = {...a11yMutations};
        IPC_WORKSPACE.refresh(); IPC_RETAIL_UI.refresh(); IPC_WORKSPACE.refresh(); IPC_RETAIL_UI.refresh();
        await Promise.resolve();
        return Object.keys(before).every(key => before[key] === a11yMutations[key]);
      });
      assert.equal(unchanged, true, 'Repeated refresh notifications for identical data must not replace these regions');

      // A second tab can remove or replace a draft's destination. Preserve the
      // quantity, but require a new explicit store choice before submission.
      await allocation.locator('[name="store"]').selectOption('visit-2');
      await allocation.locator('[name="quantity"]').fill('1');
      await allocation.locator('[name="quantity"]').focus();
      const otherTab = await context.newPage();
      otherTab.on('pageerror', error => errors.push(error.message));
      await otherTab.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
      await otherTab.goto(base + '#store');
      await otherTab.evaluate(() => stateReady);
      otherTab.on('dialog', dialog => dialog.accept());
      await otherTab.locator('[data-remove-visit="visit-2"]').click(); await flush(otherTab);
      await page.waitForFunction(() => !visitPlan.stops.some(stop => stop.id === 'visit-2'));
      assert.equal(await allocation.locator('[name="quantity"]').inputValue(), '1');
      assert.equal(await allocation.locator('[name="store"]').inputValue(), '');
      assert.equal(await allocation.locator('[name="store"]').evaluate(element => element.selectedOptions[0]?.textContent), '原門市已變更，請重新選擇');
      assert.equal(await allocation.locator('[name="store"]').evaluate(element => element.validity.valueMissing), true);
      const beforeMissingStoreSubmit = await page.evaluate(() => JSON.stringify(visitPlan));
      await allocation.evaluate(element => element.requestSubmit());
      assert.equal(await page.evaluate(() => JSON.stringify(visitPlan)), beforeMissingStoreSubmit, 'A deleted store must not redirect a draft to the remaining store');
      await allocation.locator('[name="store"]').selectOption('visit-1');
      await allocation.locator('button[type="submit"]').click(); await flush(page);
      assert.equal(await page.evaluate(() => visitPlan.allocations['cream-cheek::16']['visit-1']), 1);

      const relocatedAllocation = page.locator('[data-visit-group="visit-1"] form[data-plan-allocation="cream-cheek::16"]');
      await relocatedAllocation.locator('..').locator('summary').click();
      await relocatedAllocation.locator('[name="quantity"]').fill('2');
      await relocatedAllocation.locator('[name="quantity"]').focus();
      await otherTab.waitForFunction(() => visitPlan.allocations['cream-cheek::16']?.['visit-1'] === 1);
      await otherTab.evaluate(async () => {
        visitPlan = IPC_PLANNER.removeStop(visitPlan, 'visit-1', cart, purchased);
        visitPlan = IPC_PLANNER.addStop(visitPlan, '替換後的新門市', 'other');
        save(); await flushState();
      });
      await page.waitForFunction(() => visitPlan.stops[0]?.name === '替換後的新門市');
      assert.equal(await allocation.locator('[name="quantity"]').inputValue(), '2', 'A disappearing store row must retain the focused editor draft in its remaining product row');
      assert.equal(await allocation.locator('[name="store"]').inputValue(), '', 'Reusing a visit ID for another store must still require reselection');
      assert.ok(await isFocused(allocation.locator('[name="quantity"]')));
      assert.equal(await page.evaluate(() => purchasedQty('cream-cheek::16')), 2, 'Deleting a store must retain the total already purchased');

      // Attribution uses the same destination protection without adding a purchase.
      await attribution.locator('[name="store"]').selectOption('visit-1');
      await attribution.locator('[name="quantity"]').fill('1');
      await attribution.locator('[name="quantity"]').focus();
      await otherTab.evaluate(async () => {
        visitPlan = IPC_PLANNER.removeStop(visitPlan, 'visit-1', cart, purchased);
        visitPlan = IPC_PLANNER.addStop(visitPlan, '再次替換的門市', 'loft');
        save(); await flushState();
      });
      await page.waitForFunction(() => visitPlan.stops[0]?.name === '再次替換的門市');
      assert.equal(await attribution.locator('[name="store"]').inputValue(), '');
      await attribution.evaluate(element => element.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));
      assert.equal(await page.evaluate(() => purchasedQty('cream-cheek::16')), 2);
      assert.equal(await page.evaluate(() => Object.keys(visitPlan.purchases).length), 0, 'Programmatic submission must also reject a missing attribution destination');
      await attribution.locator('[name="store"]').selectOption('visit-1');
      await attribution.locator('button[type="submit"]').click(); await flush(page);
      assert.equal(await page.evaluate(() => visitPlan.purchases['cream-cheek::16']['visit-1']), 1);
      assert.equal(await page.evaluate(() => purchasedQty('cream-cheek::16')), 2);
      await otherTab.close();
      await allocation.locator('[name="quantity"]').fill('3');
      await allocation.locator('[name="quantity"]').focus();
      page.once('dialog', dialog => dialog.accept());
      assert.equal(await page.evaluate(async () => importBackup(new File([JSON.stringify(snapshotState())], 'planning-backup.json', {type: 'application/json'}))), true);
      assert.equal(await allocation.locator('[name="quantity"]').inputValue(), '0', 'Explicit backup replacement must discard the previous unsaved plan draft');
      assert.equal(await allocation.locator('[name="store"]').inputValue(), 'visit-1');
      assert.ok(await isFocused(allocation.locator('[name="quantity"]')));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      failed = false;
      console.log(name + ': image accessibility, empty discovery, keyboard destinations, planning drafts, deleted/replaced destinations and stable rendering passed');
    } finally {
      if (failed) {
        await page.screenshot({path: path.join(results, 'accessibility-' + name + '.png'), fullPage: true}).catch(() => {});
        fs.writeFileSync(path.join(results, 'accessibility-' + name + '-errors.json'), JSON.stringify(errors, null, 2));
        await page.locator('body').ariaSnapshot().then(snapshot => fs.writeFileSync(path.join(results, 'accessibility-' + name + '-ax.txt'), snapshot)).catch(() => {});
      }
      await context.tracing.stop(failed ? {path: path.join(results, 'accessibility-' + name + '-trace.zip')} : {});
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

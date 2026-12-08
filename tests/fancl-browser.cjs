/* FANCL package identities and purchase guidance; fixtures do not certify image delivery. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, webkit} = require('playwright');
const base = process.env.IPC_TEST_URL || 'http://127.0.0.1:8000/';
const engines = (process.env.IPC_TEST_ENGINES || 'chromium,webkit').split(',');
if (!engines.length || engines.some(name => !['chromium', 'webkit'].includes(name))) throw Error('IPC_TEST_ENGINES must contain chromium and/or webkit');
const results = path.resolve('test-results');
fs.mkdirSync(results, {recursive: true});
const imageFixture = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#d5b6bb"/></svg>';

(async () => {
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]].filter(([name]) => engines.includes(name))) {
    const browser = await engine.launch({headless: true, ...(name === 'chromium' && process.env.IPC_CHROMIUM_EXECUTABLE ? {executablePath: process.env.IPC_CHROMIUM_EXECUTABLE} : {})});
    const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, locale: 'zh-TW', serviceWorkers: 'block'});
    const page = await context.newPage(), errors = [];
    let failed = true;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const request = route.request();
      if (request.url().startsWith(base)) return route.continue();
      return request.resourceType() === 'image' ? route.fulfill({contentType: 'image/svg+xml', body: imageFixture}) : route.abort();
    });
    await context.tracing.start({screenshots: true, snapshots: true});
    const flush = async () => assert.equal(await page.evaluate(() => flushState()), true);
    const open = async (id, code) => {
      await page.goto(base + '#product/' + id + (code ? '/' + code : ''));
      await page.evaluate(() => stateReady);
      await page.waitForFunction(({id, code}) => current?.id === id && (!code || current.shades[shade]?.code === code), {id, code});
      await page.locator('#productDialog').waitFor({state: 'visible'});
    };
    try {
      await page.goto(base + '#catalog');
      await page.evaluate(() => stateReady);
      await page.locator('#brand').selectOption('FANCL');
      await page.locator('#category').selectOption('粉底');
      for (const id of ['fancl-3913b', 'fancl-3700a', 'fancl-3209a']) assert.equal(await page.locator('#grid [data-open="' + id + '"]').count(), 1, id + ' belongs in the aggregate foundation filter');
      for (const id of ['fancl-3216-02', 'fancl-3216-04', 'fancl-3216-11', 'fancl-3217-01']) assert.equal(await page.locator('#grid [data-open="' + id + '"]').count(), 0, 'An empty case is not foundation');

      await open('fancl-3225a-refill', '12');
      assert.match(await page.locator('.selected').innerText(), /\[12\].*カフェブラウン/);
      // Shade 12 has a swatch; its refill photograph is explicitly the shared
      // shade-13 reference, not an invented shade-12 photograph or full holder.
      assert.equal(await page.locator('.shade-preview img').getAttribute('src'), 'https://www.fancl.co.jp/ItemImages/middle/3225-12.jpg');
      assert.equal(await page.locator('.gallery img').getAttribute('src'), 'https://www.fancl.co.jp/ItemImages/large/3225a.jpg');
      assert.match(await page.locator('.caption').innerText(), /系列代表照.*13/);
      assert.match(await page.locator('.purchase-guide').innerText(), /補充蕊.*另購.*筆管/s);
      await page.locator('[data-action="add"]').click();
      await page.locator('[data-related="fancl-3225a-holder-set"]').click();
      assert.match(await page.locator('.selected').innerText(), /\[12\].*カフェブラウン/);
      assert.match(page.url(), /#product\/fancl-3225a-holder-set\/12$/);
      assert.equal(await page.locator('.gallery img').getAttribute('src'), 'https://www.fancl.co.jp/ItemImages/middle/3226-12.jpg');
      assert.match(await page.locator('.caption').innerText(), /官方色號商品照/);
      assert.match(await page.locator('.purchase-guide').innerText(), /已含補充蕊與專用筆管.*不需再加購/s);
      await page.locator('[data-action="add"]').click(); await flush();
      const cartKeys = ['fancl-3225a-holder-set::12', 'fancl-3225a-refill::12'];
      assert.deepEqual(await page.evaluate(() => Object.keys(cart).sort()), cartKeys, 'Two packages remain separate lines, with no automatic holder purchase');
      await page.locator('[data-action="close"]').click();
      await page.waitForFunction(() => current === null);
      await page.locator('#cartBtn').click();
      assert.equal(await page.locator('#cartContent .listrow').count(), 2);
      await page.locator('[data-custom-price="fancl-3225a-refill::12"]').fill('700');
      await page.locator('[data-custom-price="fancl-3225a-refill::12"]').press('Tab'); await flush();
      assert.equal(await page.locator('[data-custom-price="fancl-3225a-holder-set::12"]').inputValue(), '', 'The complete set must retain its independent reference price');
      await page.locator('#closeCart').click();
      await page.reload();
      await page.evaluate(() => stateReady);
      assert.deepEqual(await page.evaluate(() => Object.keys(cart).sort()), cartKeys);
      assert.equal(await page.evaluate(() => customPrices['fancl-3225a-refill::12']), 700);

      await open('fancl-3917b', '12');
      assert.match(await page.locator('.spec').innerText(), /13\s*g/);
      assert.match(await page.locator('.purchase-guide').innerText(), /不相容舊款BB氣墊粉盒/);
      assert.equal(await page.locator('.purchase-guide [data-related="fancl-3216-04"]').count(), 1);
      assert.match(await page.locator('.purchase-total').innerText(), /¥5,390/);

      await open('fancl-3057-01');
      assert.match(await page.locator('.caption').innerText(), /官方組裝／套組參考圖/);
      assert.doesNotMatch(await page.locator('.caption').innerText(), /官方商品照/);
      assert.equal(await page.locator('.gallery img').getAttribute('src'), 'https://www.fancl.co.jp/ItemImages/large/3060-11.jpg');
      assert.match(await page.locator('#productContent').innerText(), /本筆僅為左側80 mL.*不含右側200 g/s);

      await open('fancl-3749-41');
      const singleMask = page.locator('[data-related="fancl-3749-41"]'), sixMasks = page.locator('[data-related="fancl-3749-42"]');
      assert.match(await singleMask.innerText(), /單片裝.*21 mL × 1 片/s);
      assert.match(await sixMasks.innerText(), /六片裝.*21 mL × 6 片/s);
      await sixMasks.click();
      assert.equal(await sixMasks.getAttribute('aria-pressed'), 'true');
      assert.match(await page.locator('.spec').innerText(), /21 mL × 6 片/);
      assert.deepEqual(await page.evaluate(() => Object.keys(cart).sort()), cartKeys, 'Viewing accessory and package choices must not add them to the cart');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      failed = false;
      console.log(name + ': FANCL foundation filters, exact shade/package photos, independent cart lines, case compatibility, reference-image labels and mask sizes passed');
    } finally {
      if (failed) {
        await page.screenshot({path: path.join(results, 'fancl-' + name + '.png'), fullPage: true}).catch(() => {});
        fs.writeFileSync(path.join(results, 'fancl-' + name + '-errors.json'), JSON.stringify(errors, null, 2));
      }
      await context.tracing.stop(failed ? {path: path.join(results, 'fancl-' + name + '-trace.zip')} : {});
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

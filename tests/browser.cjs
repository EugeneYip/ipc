/* Actual browser acceptance smoke test. Run with Playwright and a local server. */
const {chromium,webkit}=require('playwright');const assert=require('node:assert/strict');const base=process.env.IPC_TEST_URL||'http://127.0.0.1:8000/';(async()=>{for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]].filter(([name])=>!process.env.IPC_TEST_ENGINES||process.env.IPC_TEST_ENGINES.toLowerCase().split(',').includes(name.toLowerCase()))){const launch={headless:true};if(name==='Chromium'&&process.env.IPC_CHROMIUM_EXECUTABLE)launch.executablePath=process.env.IPC_CHROMIUM_EXECUTABLE;const browser=await engine.launch(launch);try{const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true,serviceWorkers:'block'});const page=await context.newPage();
// State commits use IndexedDB transactions. UI completion is not proof that
// the complete snapshot has reached storage; wait for the actual persistence
// promise before inspecting saved data or destroying the current document.
async function settleWrites(){
  assert.equal(await page.evaluate(()=>flushState()),true,'Pending state writes must complete successfully');
}
async function savedState(){
  await settleWrites();
  return page.evaluate(()=>readPersistedState());
}
async function gotoPage(url){
  if(page.url()!=='about:blank')await settleWrites();
  const response=await page.goto(url);
  await page.evaluate(()=>stateReady);
  return response;
}
async function reloadPage(){
  await settleWrites();
  const response=await page.reload();
  await page.evaluate(()=>stateReady);
  return response;
}
const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await gotoPage(base);await page.locator('#grid .tile').first().waitFor();assert.equal(await page.locator('#grid .tile').count(),525);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.locator('#awardQuick').click();assert.equal(await page.locator('#grid .tile').count(),5);await page.locator('#awardYear').selectOption('2026');assert.equal(await page.locator('#grid .tile').count(),2);await page.locator('#awardKind').selectOption('store');assert.equal(await page.locator('#grid .tile').count(),1);await page.locator('#awardQuick').click();assert.equal(await page.locator('#grid .tile').count(),525);await page.locator('#listView').click();assert.equal(await page.locator('#grid img').count(),0);assert.ok(await page.locator('#grid').evaluate(el=>el.classList.contains('list-view')));await reloadPage();await page.locator('#grid .tile').first().waitFor();assert.equal(await page.locator('#grid img').count(),0);await page.locator('#gridView').click();assert.ok(await page.locator('#grid img').count()>0);await page.locator('[data-route="brands"]').click();await page.locator('#page-brands').waitFor({state:'visible'});assert.equal(await page.locator('.brand-profile').count(),26);await page.locator('[data-brand="CANMAKE"]').click();await page.locator('#page-catalog').waitFor({state:'visible'});assert.equal(await page.locator('#brand').inputValue(),'CANMAKE');await page.locator('#reset').click();await page.locator('#category').selectOption('粉底');assert.equal(await page.locator('#grid .tile').count(),21);await page.locator('[data-open="esprique-lasting-serum-liquid"]').click();assert.equal(await page.locator('.swatch').count(),7);await page.locator('[data-shade="6"]').click();assert.ok((await page.locator('.selected').innerText()).includes('OC-415'));if(!await page.locator('.shade-chart').evaluate(el=>el.open))await page.locator('.shade-chart summary').click();await page.locator('.shade-chart .chart-fallback').waitFor({state:'visible'});assert.ok(await page.locator('.shade-chart').evaluate(el=>el.open));const chartURL=await page.locator('.shade-chart a').first().getAttribute('href');assert.ok(chartURL.includes('foundation_30_img03.png'));await page.route(chartURL,r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="pink"/></svg>'}));await page.locator('[data-shade="0"]').click();if(!await page.locator('.shade-chart').evaluate(el=>el.open))await page.locator('.shade-chart summary').click();await page.locator('.shade-chart img').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('.shade-chart img').naturalWidth>0);assert.ok(!(await page.locator('.shade-chart .chart-fallback').isVisible()));await page.locator('[data-action="close"]').click();await page.locator('#reset').click();await page.locator('#brand').selectOption('ESPRIQUE');await page.locator('[data-open="esprique-aquary-skinwear-cover"]').click();await page.locator('[data-shade="2"]').click();assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('MLYL002_main.png'));await page.locator('[data-related="esprique-aquary-skinwear"]').click();assert.equal(await page.locator('.swatch').count(),4);assert.ok((await page.locator('.selected').innerText()).includes('[02]'));assert.equal(await page.locator('.gallery img').getAttribute('src'),'https://maison.kose.co.jp/img/goods/1/MLYE002_main.png');await page.locator('[data-shade="3"]').click();assert.ok((await page.locator('.selected').innerText()).includes('[C20]'));assert.equal(await page.locator('.gallery img').getAttribute('src'),'https://maison.kose.co.jp/img/goods/L/MLYE020_main.png');assert.ok((await page.locator('.caption').first().innerText()).startsWith('官方色號商品照'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('#reset').click();await page.locator('#brand').selectOption('ESPRIQUE');await page.locator('[data-open="esprique-silky-longstay-powder"]').click();await page.locator('[data-shade="2"]').click();assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('MLDE002_main.png'));await page.locator('[data-related="esprique-face-powder-compact-case"]').click();assert.ok((await page.locator('#productTitle').innerText()).includes('粉盒'));assert.ok(await page.locator('[data-related="esprique-silky-longstay-powder"]').isVisible());await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('#reset').click();await page.locator('#brand').selectOption('ESPRIQUE');await page.locator('#category').selectOption('眉妝');assert.equal(await page.locator('#grid .tile').count(),2);await page.locator('[data-open="esprique-w-eyebrow-pencil-powder"]').click();assert.equal(await page.locator('.variant-options button').count(),5);await page.locator('[data-shade="2"]').click();assert.ok((await page.locator('.caption').first().innerText()).includes('共用商品照'));await page.locator('[data-related="esprique-w-eyebrow-pencil-refill"]').click();assert.ok((await page.locator('.selected').innerText()).includes('BR301'));assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('MHOA301_main.png'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('#reset').click();await page.locator('#brand').selectOption('ESPRIQUE');await page.locator('#category').selectOption('眼線');assert.equal(await page.locator('#grid .tile').count(),2);await page.locator('[data-open="esprique-beautiful-stay-liquid-liner"]').click();await page.locator('[data-shade="3"]').click();assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('MHIF302_main.png'));await page.locator('[data-related="esprique-beautiful-stay-liquid-liner-refill"]').click();assert.ok((await page.locator('.selected').innerText()).includes('BR302'));assert.ok((await page.locator('.caption').first().innerText()).includes('官方包裝參考圖'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('#reset').click();await page.locator('#brand').selectOption('ESPRIQUE');await page.locator('#category').selectOption('口紅');assert.equal(await page.locator('#grid .tile').count(),2);await page.locator('#category').selectOption('唇彩');assert.equal(await page.locator('#grid .tile').count(),5);await page.locator('[data-open="esprique-vinyl-glow-rouge"]').click();await page.locator('[data-shade="1"]').click();assert.ok((await page.locator('.selected').innerText()).includes('[SP002]'));assert.equal(await page.locator('.gallery img').getAttribute('src'),'https://maison.kose.co.jp/img/goods/L/MHOR002_main.png');assert.ok((await page.locator('.caption').first().innerText()).startsWith('官方色號商品照'));if(!await page.locator('.shade-chart').evaluate(el=>el.open))await page.locator('.shade-chart summary').click();assert.ok((await page.locator('.shade-chart a').last().getAttribute('href')).endsWith('Lip_02.jpg'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('#reset').click();await page.locator('#brand').selectOption('ESPRIQUE');await page.locator('#category').selectOption('腮紅');await page.locator('[data-open="esprique-purely-veil-cheek"]').click();assert.equal(await page.locator('.swatch').count(),7);await page.locator('[data-shade="1"]').click();assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('MHCQ002_main.png'));await page.locator('[data-related="esprique-face-color-case"]').click();assert.ok((await page.locator('#productTitle').innerText()).includes('粉盒'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('#reset').click();await page.locator('#brand').selectOption('FANCL');assert.equal(await page.locator('#grid .tile').count(),204);await page.locator('[data-open="fancl-toiro-balancing-milk-standard"]').click();await page.locator('[data-related="fancl-toiro-balancing-milk-refill"]').click();assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('3760-01.jpg'));assert.ok((await page.locator('#productContent').innerText()).includes('60 g'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('[data-open="fancl-fdr-sensitive-lotion-3pack"]').click();await page.locator('details summary').filter({hasText:'品牌使用順序'}).click();assert.ok(await page.locator('[data-related="fancl-fdr-sensitive-emulsion-3pack"]').isVisible());assert.ok(await page.locator('[data-related="fancl-fdr-sensitive-cream-18"]').isVisible());await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('[data-open="fancl-acne-care-total-set"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('通販限定'));await page.locator('details summary').filter({hasText:'品牌使用順序'}).click();await page.locator('[data-related="fancl-acne-care-lotion-30"]').click();assert.ok((await page.locator('#productTitle').innerText()).includes('化妝水'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('[data-open="fancl-brightening-lotion-i-30"]').click();assert.equal(await page.locator('.variant-options button').count(),6);await page.locator('[data-related="fancl-brightening-lotion-i-triple"]').click();assert.ok((await page.locator('.caption').first().innerText()).includes('官方單瓶參考照'));assert.ok((await page.locator('#productContent').innerText()).includes('日本醫藥部外品'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('[data-open="fancl-moist-refine-lotion-i-30"]').click();assert.equal(await page.locator('.variant-options button').count(),6);await page.locator('[data-related="fancl-moist-refine-lotion-ii-triple"]').click();assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('3742-33.jpg'));assert.ok((await page.locator('#productContent').innerText()).includes('¥4,767'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('[data-open="fancl-mild-cleansing-oil-120"]').click();await page.locator('[data-related="fancl-mild-cleansing-oil-refill"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('115 mL'));await page.locator('[data-related="fancl-mild-cleansing-oil-limited-140"]').click();assert.ok((await page.locator('#productTitle').innerText()).includes('限定增量瓶'));assert.ok((await page.locator('.gallery img').getAttribute('src')).includes('3726-63.jpg'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null);await page.locator('[data-open="fancl-deep-clear-washing-powder-z-30"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('¥2,057'));assert.ok((await page.locator('#productContent').innerText()).includes('歷史參考'));await page.locator('[data-action="close"]').click();await page.locator('#reset').click();await page.locator('#search').fill('ゴクブト');assert.equal(await page.locator('#grid .tile').count(),1);assert.equal(await page.locator('.discovery-row').count(),0);await page.locator('#reset').click();await page.locator('[data-open="creamy-touch-liner"]').click();assert.ok(await page.locator('#productDialog').isVisible());assert.equal(await page.locator('#productContent .swatch').count(),11);await page.locator('[data-shade="1"]').click();await page.locator('[data-action="add"]').click();await page.locator('[data-action="compare"]').click();await page.locator('[data-action="close"]').click();await page.locator('#cartBtn').click();assert.ok((await page.locator('#cartContent').innerText()).includes('02'));assert.equal(await page.locator('#total').innerText(),'¥715');await page.locator('[data-custom-price]').fill('600');await page.locator('[data-custom-price]').press('Tab');assert.equal(await page.locator('#total').innerText(),'¥600');await page.locator('#closeCart').click();await reloadPage();await page.locator('#grid .tile').first().waitFor();assert.equal(await page.locator('#total').innerText(),'¥600');await page.locator('[data-route="mine"]').click();await page.locator('#page-mine').waitFor({state:'visible'});assert.equal(await page.locator('.compare-card').count(),1);assert.ok((await page.locator('#recentProducts').innerText()).includes('クリーミータッチライナー'));assert.ok((await page.locator('#mineSummary').innerText()).includes('¥600'));await page.locator('[data-route="store"]').click();await page.locator('#page-store').waitFor({state:'visible'});assert.ok(await page.locator('#shopControls').isVisible());await page.locator('#visitRetailer').selectOption('cosme');await page.locator('#visitName').fill('@cosme TOKYO');await page.locator('#visitForm button').click();await page.locator('#visitRetailer').selectOption('loft');await page.locator('#visitName').fill('LOFT 渋谷');await page.locator('#visitForm button').click();assert.equal(await page.locator('.visit-group').count(),3);await page.locator('[data-plan-assign]').selectOption('visit-1');assert.ok((await page.locator('[data-visit-group="visit-1"]').innerText()).includes('¥600'));await reloadPage();await page.locator('#page-store').waitFor({state:'visible'});assert.equal(await page.locator('[data-plan-assign]').inputValue(),'visit-1');assert.ok((await page.locator('[data-visit-group="visit-1"]').innerText()).includes('¥600'));await page.locator('#barcodePanel summary').click();await page.locator('#janSearch').fill('4973167820193');await page.locator('#janFind').click();assert.ok((await page.locator('#productContent').innerText()).includes('陽炎'));await page.locator('[data-action="close"]').click();await page.locator('#productDialog').waitFor({state:'hidden'});await page.waitForFunction(()=>current===null);await gotoPage(base+'#product/creamy-touch-liner/02');await page.locator('#productDialog').waitFor({state:'visible'});assert.ok((await page.locator('#productContent .selected').innerText()).includes('[02]'));await page.locator('.product-extra summary').filter({hasText:'美妝大賞紀錄'}).click();assert.ok((await page.locator('.award-detail').innerText()).includes('2022 殿堂入選'));assert.equal(await page.locator('.award-detail .award-entry').count(),3);await page.locator('.product-extra summary').filter({hasText:'門市工具及現場紀錄'}).click();await page.locator('.obs-details summary').click();await page.locator('#obsStore').fill('@cosme TOKYO');await page.locator('#obsPrice').fill('590');await page.locator('#obsTrial').selectOption('已試用');await page.locator('#obsNote').fill('browser test');await page.locator('[data-action="saveObservation"]').click();await page.locator('#obsSaveStatus').filter({hasText:'已儲存現場紀錄'}).waitFor();await page.locator('.observation-row').filter({hasText:'¥590'}).waitFor();assert.equal((await savedState()).observations['creamy-touch-liner::02'][0].price,590);await page.locator('[data-action="close"]').click();await page.waitForURL('**/#catalog');assert.ok(page.url().endsWith('#catalog'));await page.locator('[data-route="mine"]').click();await page.locator('#page-mine').waitFor({state:'visible'});assert.ok((await page.locator('#mineVisitSummary').innerText()).includes('@cosme TOKYO'));await page.locator('#clearCompare').click();assert.equal(await page.locator('.compare-card').count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.locator('[data-route="store"]').click();await page.locator('#page-store').waitFor({state:'visible'});await page.locator('#observedProduct').selectOption('creamy-touch-liner::02');await page.locator('#observedPrices .observed-price').filter({hasText:'¥590'}).waitFor();assert.ok((await page.locator('#observedPrices').innerText()).includes('¥590'));page.once('dialog',d=>d.accept());await page.locator('[data-apply-observed]').click();assert.equal(await page.locator('#total').innerText(),'¥590');page.once('dialog',d=>d.accept());await page.locator('[data-remove-visit="visit-1"]').click();assert.equal(await page.locator('[data-plan-assign]').inputValue(),'');assert.equal(await page.locator('#total').innerText(),'¥590');await gotoPage(base+'#product/curel-face-cream-40');await page.locator('#productDialog').waitFor({state:'visible'});await page.locator('[data-related="curel-face-cream-70"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('70 g'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null&&location.hash==='#catalog');await gotoPage(base+'#product/cpb-correcting-cream-veil-n');await page.locator('#productDialog').waitFor({state:'visible'});await page.locator('[data-related="cpb-correcting-cream-veil-n-holiday-2026"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('4514254253946'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null&&location.hash==='#catalog');await gotoPage(base+'#product/cpb-radiant-fluid-foundation-natural');await page.locator('#productDialog').waitFor({state:'visible'});assert.equal(await page.locator('#productContent .swatch').count(),8);await page.locator('[data-shade="7"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('BO20'));assert.ok((await page.locator('#productContent .shade-preview img').getAttribute('src')).includes('16804_JJA_2.png'));await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null&&location.hash==='#catalog');await gotoPage(base+'#product/cpb-radiant-cushion-dewy-refill');await page.locator('#productDialog').waitFor({state:'visible'});assert.equal(await page.locator('#productContent .swatch').count(),6);assert.equal(await page.locator('[data-related="cpb-radiant-cushion-natural-case"]').count(),0);await page.locator('[data-related="cpb-radiant-cushion-dewy-case"]').click();assert.ok((await page.locator('#productContent').innerText()).includes('方形內槽'));await page.locator('[data-related="cpb-radiant-cushion-dewy-refill"]').click();assert.equal(await page.locator('#productContent .swatch').count(),6);await page.locator('[data-action="close"]').click();await page.waitForFunction(()=>current===null&&location.hash==='#catalog');await gotoPage(base+'#product/cpb-brightening-powder-foundation-refill');await page.locator('#productDialog').waitFor({state:'visible'});assert.equal(await page.locator('#productContent .swatch').count(),6);assert.ok((await page.locator('#productContent').innerText()).includes('官方補充蕊照片'));assert.equal(await page.locator('[data-related="cpb-radiant-powder-ii-case"]').count(),0);await page.locator('[data-action="close"]').click();
await page.waitForFunction(()=>current===null&&location.hash==='#catalog');
const cartBeforeCPB=(await savedState()).cart;
for(const [id,code,count,param,value] of [
  ['cpb-the-foundation-n','PO10',7,'dwvar_H07901_color','ピンクオークル10'],
  ['cpb-radiant-fluid-foundation-matte','O40',8,'dwvar_F04301_color','オークル40'],
  ['cpb-radiant-corrector-for-eyes','LO',4,'dwvar_H70201_color','LO']
]){
  await gotoPage(base+'#product/'+id+'/'+code);
  await page.locator('#productDialog').waitFor({state:'visible'});
  assert.equal(await page.locator('#productContent .swatch').count(),count);
  assert.ok((await page.locator('#productContent .selected').innerText()).includes('['+code+']'));
  assert.equal(await page.locator('.shade-source').count(),1);
  assert.equal(new URL(await page.locator('.shade-source').getAttribute('href')).searchParams.get(param),value);
  assert.equal(await page.locator('.jan-detail').count(),0);
  await page.locator('[data-action="add"]').click();
  assert.equal((await savedState()).cart[id+'::'+code],1);
  if(id==='cpb-radiant-corrector-for-eyes'){
    await page.locator('[data-shade="3"]').click();
    assert.equal(new URL(await page.locator('.shade-source').getAttribute('href')).searchParams.get(param),'M');
    await page.locator('[data-action="add"]').click();
  }
  await page.locator('[data-action="close"]').click();
  await page.waitForFunction(()=>current===null&&location.hash==='#catalog');
}
await reloadPage();
await page.locator('#grid .tile').first().waitFor();
const cartAfterCPB=(await savedState()).cart;
for(const [key,qty] of Object.entries(cartBeforeCPB))assert.equal(cartAfterCPB[key],qty);
for(const key of ['cpb-the-foundation-n::PO10','cpb-radiant-fluid-foundation-matte::O40','cpb-radiant-corrector-for-eyes::LO','cpb-radiant-corrector-for-eyes::M'])assert.equal(cartAfterCPB[key],1);
assert.equal((await savedState()).customPrices['creamy-touch-liner::02'],590);
// Full concealer category, exact shade/JAN lookup, and optional brush shopping.
await page.locator('#reset').click();
await page.locator('#brand').selectOption('Clé de Peau Beauté');
await page.locator('#category').selectOption('遮瑕');
assert.equal(await page.locator('#grid .tile').count(),2);
assert.equal(await page.locator('[data-open="cpb-radiant-corrector-for-eyes"]').count(),1);
assert.equal(await page.locator('[data-open="cpb-concealer-n"]').count(),1);
await gotoPage(base+'#product/cpb-concealer-n/LP');
await page.locator('#productDialog').waitFor({state:'visible'});
assert.equal(await page.locator('#productContent .swatch').count(),5);
assert.ok((await page.locator('.selected').innerText()).includes('[LP]'));
assert.equal(await page.locator('.shade-source').count(),1);
assert.equal(new URL(await page.locator('.shade-source').getAttribute('href')).searchParams.get('dwvar_G12301_color'),'LP');
assert.ok((await page.locator('.jan-detail').innerText()).includes('4514254105917'));
await page.locator('[data-shade="0"]').click();
assert.equal(await page.locator('.shade-source').count(),1);
assert.equal(new URL(await page.locator('.shade-source').getAttribute('href')).searchParams.get('dwvar_G12301_color'),'LO');
assert.ok((await page.locator('.jan-detail').innerText()).includes('4514254105399'));
await page.locator('[data-action="add"]').click();
await page.locator('[data-related="cpb-concealer-brush-n"]').click();
assert.equal(await page.locator('#productContent .swatch').count(),0);
assert.equal(await page.locator('.shade-source').count(),0);
assert.equal(await page.locator('[data-related="cpb-radiant-corrector-for-eyes"]').count(),0);
await page.locator('[data-action="add"]').click();
await page.locator('[data-related="cpb-concealer-n"]').click();
await page.locator('[data-shade="4"]').click();
await page.locator('[data-action="add"]').click();
await page.locator('[data-action="close"]').click();
await page.waitForFunction(()=>current===null&&location.hash==='#catalog');
await page.locator('[data-route="store"]').click();
await page.locator('#page-store').waitFor({state:'visible'});
if(!(await page.locator('#barcodePanel').evaluate(el=>el.open)))await page.locator('#barcodePanel summary').click();
await page.locator('#janSearch').fill('4514254105917');
await page.locator('#janFind').click();
await page.locator('#productDialog').waitFor({state:'visible'});
assert.ok((await page.locator('#productTitle').innerText()).includes('奢潤光采無瑕膏'));
assert.ok((await page.locator('.selected').innerText()).includes('[LP]'));
await page.locator('[data-action="close"]').click();
// Barcode lookup opens a modal from the store route; closing it returns to that route.
await page.waitForFunction(()=>current===null&&location.hash==='#store');
await reloadPage();
await page.locator('#page-store').waitFor({state:'visible'});
const cartAfterConcealer=(await savedState()).cart;
for(const [key,qty] of Object.entries(cartAfterCPB))assert.equal(cartAfterConcealer[key],qty);
for(const key of ['cpb-concealer-n::LO','cpb-concealer-n::LP','cpb-concealer-brush-n::'])assert.equal(cartAfterConcealer[key],1);
assert.equal((await savedState()).customPrices['creamy-touch-liner::02'],590);
// Broad CPB acceptance samples distinct purchase structures, rather than every catalog entry.
const broadExpectedCart={...cartAfterConcealer};
async function openBroadProduct(id,code){
  await gotoPage(base+'#product/'+id+(code===undefined?'':'/'+encodeURIComponent(code)));
  await page.locator('#productDialog').waitFor({state:'visible'});
  await page.waitForFunction(({id,code})=>current?.id===id&&(code===undefined||current.shades[shade]?.code===code),{id,code});
}
async function chooseBroadVariant(id){
  await page.locator('#productContent [data-related="'+id+'"][aria-pressed]').click();
  await page.waitForFunction(id=>current?.id===id,id);
}
async function closeBroadProduct(){
  await page.locator('[data-action="close"]').click();
  await page.waitForFunction(()=>current===null&&location.hash==='#catalog');
}
async function checkBroadProduct(price,photo){
  assert.equal((await page.locator('#productContent .detail > .price').innerText()).trim().split(/\s+/)[0],'¥'+price.toLocaleString('en-US'));
  assert.ok((await page.locator('#productContent .gallery img').getAttribute('src')).includes(photo));
}
async function addBroadProduct(id,code=''){
  await page.locator('[data-action="add"]').click();
  const key=id+'::'+code;
  broadExpectedCart[key]=(broadExpectedCart[key]||0)+1;
  assert.deepEqual((await savedState()).cart,broadExpectedCart,'Adding one purchase unit must not automatically add accessories');
}
const hydrationOptions=[
  ['cpb-skincare-h725-170ml',14300,'product-detail-H725-4514254213551_1.png'],
  ['cpb-skincare-h725-170ml-refill',13200,'product-detail-H725-4514254213667_1.png'],
  ['cpb-skincare-h725-75ml',6600,'product-detail-H725-4514254225059-75mL.png'],
  ['cpb-skincare-4514254253922-170ml',14300,'product-detail-4514254253922_1.png']
];
await openBroadProduct(hydrationOptions[0][0]);
assert.equal(await page.locator('#productContent .variant-options [data-related][aria-pressed]').count(),4);
for(const [id,price,photo] of hydrationOptions){
  await chooseBroadVariant(id);
  await checkBroadProduct(price,photo);
  await addBroadProduct(id);
}
await closeBroadProduct();
const powderOptions=[
  ['cpb-translucent-loose-powder-n-m',13200,'product-detail-H62202-4514254212707_1.png'],
  ['cpb-translucent-loose-powder-n-m-refill',9900,'product-detail-H62201-4514254213056_1.png'],
  ['cpb-translucent-loose-powder-n-m-mini',6930,'product-26SS_TranslucentLoosePowderMini_Stylized_2Medium.png']
];
await openBroadProduct(powderOptions[0][0],'2');
assert.equal(await page.locator('#productContent .variant-options [data-related][aria-pressed]').count(),3);
for(const [id,price,photo] of powderOptions){
  await chooseBroadVariant(id);
  assert.ok((await page.locator('#productContent .selected').innerText()).includes('[2]'));
  await checkBroadProduct(price,photo);
  if(id.endsWith('-refill')){
    assert.equal(await page.locator('.purchase-guide [data-related="cpb-translucent-loose-powder-n-m"]').count(),1);
    assert.equal(await page.locator('.purchase-guide [data-related="cpb-translucent-loose-powder-n-m-mini"]').count(),1);
    assert.equal(await page.locator('.purchase-total').count(),0);
  }
  await addBroadProduct(id,'2');
}
assert.equal(await page.locator('[data-related="cpb-translucent-loose-powder-n-m-mini-puff"]').count(),1);
assert.equal(await page.locator('[data-related="cpb-translucent-loose-powder-n-puff"]').count(),0);
await closeBroadProduct();
await openBroadProduct('cpb-intensifying-liquid-eyeliner','2');
assert.equal(await page.locator('#productContent .variant-options [data-related][aria-pressed]').count(),3);
for(const [id,price,photo] of [
  ['cpb-intensifying-liquid-eyeliner',5500,'product-detail-H70301-4514254210048_1.png'],
  ['cpb-intensifying-liquid-eyeliner-brush-refill',2200,'product-detail-H70401-4514254210192_1.png'],
  ['cpb-intensifying-liquid-eyeliner-tip-refill',2200,'product-detail-H70501-4514254210260_1.png']
]){
  await chooseBroadVariant(id);
  assert.ok((await page.locator('#productContent .selected').innerText()).includes('[2]'));
  await checkBroadProduct(price,photo);
  assert.equal(await page.locator('[data-related="cpb-eyeliner-pencil-holder"]').count(),0);
  if(id.endsWith('-refill')){
    assert.equal(await page.locator('.purchase-guide [data-related="cpb-intensifying-liquid-eyeliner"]').count(),1);
    assert.equal(await page.locator('.purchase-total').count(),0);
  }
  await addBroadProduct(id,'2');
}
await closeBroadProduct();
await openBroadProduct('cpb-eyeliner-pencil-refill','203');
await checkBroadProduct(2200,'product-detail-625501-4514254212479_1.png');
assert.ok((await page.locator('#productContent .shade-preview img').getAttribute('src')).includes('product-detail-cmk-pic-5b-203-0003.png'));
assert.equal(await page.locator('[data-related="cpb-eyeliner-pencil-holder"]').count(),1);
await addBroadProduct('cpb-eyeliner-pencil-refill','203');
await closeBroadProduct();
for(const [id,code,accessory,price,total,photo] of [
  ['cpb-eye-color-solo-refill','101','cpb-eye-color-solo-case',3300,5720,'product-detail-H23201-4514254136645_1.png'],
  ['cpb-eye-color-quad-refill','1','cpb-eye-color-quad-case',6820,10340,'product-detail-G73401-4514254127650_1.png']
]){
  await openBroadProduct(id,code);
  await checkBroadProduct(price,photo);
  assert.ok((await page.locator('.purchase-total').innerText()).includes('首次購買參考合計：¥'+total.toLocaleString('en-US')));
  assert.equal(await page.locator('.purchase-guide [data-related="'+accessory+'"]').count(),1);
  assert.equal(await page.locator('[data-related="'+accessory+'"]').count(),1);
  await addBroadProduct(id,code);
  await closeBroadProduct();
}
await openBroadProduct('cpb-eye-color-quad-holiday-2026','507');
await checkBroadProduct(10340,'product-detail-J09101-4514254284551_1.png');
assert.ok((await page.locator('#productContent').innerText()).includes('含限定盒'));
assert.equal(await page.locator('.purchase-guide').count(),1);
assert.equal(await page.locator('.purchase-total').count(),0);
await addBroadProduct('cpb-eye-color-quad-holiday-2026','507');
assert.equal(broadExpectedCart['cpb-eye-color-quad-case::'],undefined);
await closeBroadProduct();
const japaneseCode='ニュートラルピンク';
await openBroadProduct('cpb-lip-glorifier-n',japaneseCode);
assert.equal(await page.locator('#productContent .swatch').count(),4);
assert.ok((await page.locator('#productContent .selected').innerText()).includes('['+japaneseCode+']'));
await checkBroadProduct(4400,'product-detail-E67301-4514254121474_1.png');
assert.equal(new URL(await page.locator('.shade-source').getAttribute('href')).searchParams.get('dwvar_E67301_color'),japaneseCode);
await addBroadProduct('cpb-lip-glorifier-n',japaneseCode);
await reloadPage();
await page.locator('#productDialog').waitFor({state:'visible'});
await page.waitForFunction(code=>current?.id==='cpb-lip-glorifier-n'&&current.shades[shade]?.code===code,japaneseCode);
assert.equal(decodeURIComponent(new URL(page.url()).hash),'#product/cpb-lip-glorifier-n/'+japaneseCode);
await checkBroadProduct(4400,'product-detail-E67301-4514254121474_1.png');
assert.equal(await page.evaluate(()=>IPC_CATALOG.resolve('cpb-lip-glorifier-n','4')),null);
await closeBroadProduct();
await page.locator('#cartBtn').click();
for(const [key,price] of [['cpb-skincare-h725-170ml-refill::',12900],['cpb-translucent-loose-powder-n-m-refill::2',9500]]){
  const input=page.locator('[data-custom-price="'+key+'"]');
  await input.fill(String(price));
  await input.press('Tab');
  assert.equal((await savedState()).customPrices[key],price);
}
await page.locator('#closeCart').click();
await reloadPage();
await page.locator('#grid .tile').first().waitFor();
assert.deepEqual((await savedState()).cart,broadExpectedCart);
const broadPrices=await page.evaluate(()=>Object.fromEntries(entries().map(x=>[x.key,effectivePrice(x)])));
for(const [key,price] of [['cpb-skincare-h725-170ml-refill::',12900],['cpb-skincare-h725-170ml::',14300],['cpb-skincare-h725-75ml::',6600],['cpb-skincare-4514254253922-170ml::',14300],['cpb-translucent-loose-powder-n-m-refill::2',9500],['cpb-translucent-loose-powder-n-m::2',13200],['cpb-translucent-loose-powder-n-m-mini::2',6930],['creamy-touch-liner::02',590]])assert.equal(broadPrices[key],price,key);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errors,[]);console.log(name+' mobile browser smoke PASS (external requests blocked; not physical Safari/camera)')}finally{await browser.close()}}})().catch(e=>{console.error(e);process.exitCode=1});

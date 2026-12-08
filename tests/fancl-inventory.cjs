'use strict';
// Source-bound FANCL reconciliation: pages, purchasable order rows, exact images,
// refill compatibility and preservation of every pre-expansion product record.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const json = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const context = vm.createContext({});
for (const file of ['products.js', 'catalog-schema.js', 'catalog-coverage.js']) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
const runtime = JSON.parse(vm.runInContext('JSON.stringify({products, groups:IPC_SERIES_GROUPS, guides:IPC_PURCHASE_GUIDES, coverage:globalThis.IPC_COVERAGE.FANCL})', context));
const inventory = json('docs/fancl-inventory-v2.11.json');
const review = json('docs/fancl-review-v2.11.json');
const byId = new Map(runtime.products.map(p => [p.id, p]));
const fancl = runtime.products.filter(p => p.brand === 'FANCL');
const evidenceById = new Map(inventory.newRecords.map(e => [e.productId, e]));
const hash = value => assert.match(value, /^[a-f0-9]{64}$/);
const sameSet = (a, b, message) => assert.deepEqual([...new Set(a)].sort(), [...new Set(b)].sort(), message);
const official = url => assert.equal(new URL(url).origin, 'https://www.fancl.co.jp');
const stable = value => Array.isArray(value) ? value.map(stable) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k, stable(value[k])])) : value;
const checksum = value => crypto.createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');

assert.equal(inventory.status, 'complete-with-stated-gaps');
assert.equal(inventory.primaryDirectory.reportedTotal, null, 'do not turn an observed count into a brand-reported count');
assert.equal(inventory.primaryDirectory.distinctListingIds, 203);
assert.equal(inventory.primaryDirectory.paginationUrls.length, 0);
const primaryIds = inventory.primaryDirectory.sections.flatMap(s => s.listingIds);
assert.equal(primaryIds.length, 203);
assert.equal(new Set(primaryIds).size, 203);
hash(inventory.primaryDirectory.sourceHtmlSha256);
assert.equal(inventory.excludedListings.length, 5);
assert.equal(inventory.listings.length, 207);
sameSet(primaryIds, [...inventory.listings.filter(l => l.inPrimaryDirectory), ...inventory.excludedListings].map(l => l.listingId));
assert.equal(inventory.listings.filter(l => !l.inPrimaryDirectory).length, 9);
assert.equal(inventory.navigation.leaves.length, 61);
assert.equal(inventory.categoryDirectories.length, 52);
for (const category of inventory.categoryDirectories) {
  official(category.url);
  hash(category.sourceHtmlSha256);
  assert.equal(category.rowCount, category.entries.length);
  if (category.reportedTotal != null && !category.paginationUrls.length) assert.equal(category.rowCount, category.reportedTotal);
}
const outlet = inventory.categoryDirectories.filter(c => c.url.includes('/outlet/00/'));
assert.equal(outlet.length, 2, 'outlet next=61 page must not be lost');
assert.equal(outlet.reduce((n, c) => n + c.rowCount, 0), 79);
assert.equal(new Set(outlet.flatMap(c => c.entries.map(e => e.url))).size, 79);
assert.ok(inventory.scope.doesNotClaim.includes('all promotional trial landing-page bundles'));

const existing = inventory.existingReconciliation;
assert.equal(existing.baselineRecords, 135);
assert.equal(existing.preservedProductIds.length, 135);
assert.equal(Object.keys(existing.baselineRecordSha256).length, 135);
for (const id of existing.preservedProductIds) {
  assert.ok(byId.has(id), id);
  assert.equal(checksum(byId.get(id)), existing.baselineRecordSha256[id], `${id}: preserve the entire prior record`);
}
assert.equal(inventory.newRecords.length, 191);
assert.equal(fancl.length, 326);
sameSet(fancl.map(p => p.id), [...existing.preservedProductIds, ...evidenceById.keys()]);
const mappedCodes = new Set();
for (const listing of inventory.listings) {
  official(listing.canonicalUrl);
  hash(listing.sourceHtmlSha256);
  assert.equal(listing.orders.length, listing.orderCodes.length);
  sameSet(listing.orders.map(o => o.orderCode), listing.orderCodes);
  sameSet(listing.orders.map(o => o.mapping.productId), listing.recordIds);
  for (const order of listing.orders) {
    assert.ok(order.mapping, `${listing.listingId}/${order.orderCode}`);
    const product = byId.get(order.mapping.productId);
    assert.equal(product.brand, 'FANCL');
    assert.equal(product.url, listing.canonicalUrl);
    assert.equal(product.price, order.referencePriceJPY);
    assert.ok(!mappedCodes.has(order.orderCode), `duplicate ordinary order identity: ${order.orderCode}`);
    mappedCodes.add(order.orderCode);
    const option = order.mapping.shadeCode == null ? product : product.shades.find(s => s.code === order.mapping.shadeCode);
    assert.ok(option, `${product.id}/${order.mapping.shadeCode}`);
    assert.equal(option.sourceId, order.orderCode);
    if (order.mapping.shadeCode != null) assert.equal(option.image, order.orderImage);
    if (evidenceById.has(product.id) && order.currentOneTimePriceJPY < order.referencePriceJPY) {
      assert.equal(product.officialStoreOffer.amount, order.currentOneTimePriceJPY);
      assert.equal(product.officialStoreOffer.regularAmount, order.referencePriceJPY);
    }
  }
}
assert.equal(mappedCodes.size, 392);
assert.equal(inventory.unmappedOrders.length, 0);
for (const exclusion of inventory.excludedListings) for (const code of exclusion.orderCodes) assert.ok(!mappedCodes.has(code));

const images = new Map(inventory.images.map(i => [i.url, i]));
const newProducts = inventory.newRecords.map(e => byId.get(e.productId));
assert.equal(newProducts.reduce((n, p) => n + p.shades.length, 0), 93);
assert.equal(newProducts.reduce((n, p) => n + Math.max(1, p.shades.length), 0), 257);
for (const evidence of inventory.newRecords) {
  const p = byId.get(evidence.productId);
  assert.equal(p.jp, evidence.japaneseName);
  assert.equal(p.name, evidence.chineseName);
  assert.equal(p.category, evidence.category);
  assert.equal(p.subtype, evidence.subtype);
  assert.equal(p.volume || null, evidence.volume);
  assert.equal(p.volumeStatus, evidence.volumeStatus);
  assert.equal(p.nameTranslationStatus, 'provisional-translation');
  assert.equal(p.priceSource, p.url);
  assert.equal(p.priceVerified, '2026-12-08');
  assert.equal(p.imageVerified, '2026-12-08');
  assert.deepEqual(p.images, evidence.imageUrls);
  assert.ok(!p.jan && p.shades.every(s => !s.jan), 'official order numbers are not JAN evidence');
  assert.ok(!/フォーメン|メン\s|サプリメント/.test(p.jp));
  for (const url of [...p.images, ...p.shades.flatMap(s => [s.image, s.productPhoto]).filter(Boolean)]) {
    official(url);
    const proof = images.get(url);
    assert.ok(proof, `${p.id}: missing image proof ${url}`);
    assert.equal(proof.status, 200);
    assert.ok(proof.width > 0 && proof.height > 0);
    hash(proof.sha256);
  }
  if (p.volumeStatus === 'verified') {
    assert.equal(p.volumeSource, p.url);
    assert.equal(p.volumeVerified, '2026-12-08');
    assert.ok(p.volumeEvidenceText);
  }
}
assert.equal(newProducts.filter(p => p.volumeStatus === 'not-stated-in-reviewed-source').length, 24);
assert.equal(newProducts.filter(p => p.volumeStatus === 'not-applicable').length, 45);
assert.equal(newProducts.filter(p => p.volumeStatus === 'verified').length, 122);
assert.equal(review.imageReview.images.length, 93);
for (const image of review.imageReview.images) {
  const p = byId.get(image.productId), shade = p.shades.find(s => s.code === image.code);
  assert.equal(shade.image, image.url);
  assert.equal(shade.imageType, image.type);
  if (image.type === 'swatch') assert.notEqual(shade.productPhoto, image.url, `${p.id}: color sample must not become a product photo`);
}
assert.equal(byId.get('fancl-3749-42').variantLabel, '六片裝');
assert.equal(byId.get('fancl-3749-41').variantLabel, '單片裝');
for (const id of ['fancl-3749-42', 'fancl-3749-41']) assert.ok(!byId.get(id).netQuantity, 'sheet masks do not receive a volume unit-price denominator');
assert.equal(byId.get('fancl-3780-01').netQuantity, 18, 'temporary 6g bonus must not become the permanent unit-price denominator');
assert.equal(byId.get('fancl-3780-01').officialBonus.quantity, 6);
for (const id of ['fancl-3057-01', 'fancl-3058-01']) {
  assert.equal(byId.get(id).imageRole, 'official-assembly-reference');
  assert.match(byId.get(id).imageNote, /本筆僅/);
  assert.equal(byId.get(id).images[0], byId.get('fancl-3060-11').images[0]);
}
for (const p of newProducts.filter(p => p.officialOutlet)) {
  assert.equal(p.priceBasis, p.id === 'fancl-3097-30' ? 'official-store-reference-price' : 'historical-list-price');
  assert.equal(p.salePrice, p.officialStoreOffer.amount);
  assert.ok(p.salePrice < p.price);
}
assert.match(runtime.guides['fancl-3786-32'].note, /不相容舊款a/);
assert.match(runtime.guides['fancl-8702-25'].note, /補充一次/);
assert.match(runtime.guides['fancl-8703-35'].note, /補充兩次/);

assert.equal(inventory.groups.length, 33);
for (const group of inventory.groups) {
  const actual = runtime.groups.find(g => g.id === group.id);
  assert.deepEqual(actual, group);
  assert.equal(actual.review, 'verified');
  assert.equal(actual.verified, '2026-12-08');
  assert.ok(actual.sources.length);
  assert.ok(actual.productIds.every(id => actual.sources.includes(byId.get(id).url)));
}
assert.equal(Object.keys(inventory.guides).length, 29);
for (const [id, guide] of Object.entries(inventory.guides)) {
  assert.deepEqual(runtime.guides[id], guide);
  assert.ok(guide.sources.includes(byId.get(id).url));
  assert.ok(!(guide.requiredIds?.length && guide.alternativeIds?.length));
  for (const accessoryId of guide.requiredIds || []) {
    const accessory = byId.get(accessoryId);
    assert.equal(accessory.category, '彩妝工具');
    assert.ok(accessory.compatibleWith.includes(id));
    assert.ok(guide.sources.includes(accessory.url));
  }
  for (const alternativeId of guide.alternativeIds || []) assert.notEqual(byId.get(alternativeId).package, 'refill');
}
assert.equal(runtime.coverage.date, '2026-12-08');
assert.match(runtime.coverage.note, /207/);
assert.equal(review.freshSourceChecks.length, 24);
assert.ok(review.freshSourceChecks.every(e => e.sameContentIgnoringServerRenderTimestamp));
console.log('FANCL: 207 eligible source pages, 392 ordinary order codes, 135 unchanged + 191 new records, 93 exact options, 33 verified series groups and 29 purchase guides reconciled');

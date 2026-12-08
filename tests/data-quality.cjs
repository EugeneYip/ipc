'use strict';

// Reconcile the 2026-12-08 CANMAKE source snapshot with purchasable identities.
// This guards directory coverage, package/shade confusion, and quantity leakage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const readJs = (file, expression) => JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8') + '\n' + expression)));
const products = readJs('products.js', 'products');
const discovery = readJs('discovery.js', 'IPC_DISCOVERY');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/canmake-inventory.json'), 'utf8'));
const later = new Map(JSON.parse(fs.readFileSync(path.join(root, 'docs/source-gaps-review-v2.11.json'), 'utf8')).products.map(entry => [entry.id, entry]));
const byId = new Map(products.map(p => [p.id, p]));
const cm = products.filter(p => p.brand === 'CANMAKE');
const sameSet = (a, b, message) => assert.deepEqual([...new Set(a)].sort(), [...new Set(b)].sort(), message);
const hash = value => assert.match(value, /^[a-f0-9]{64}$/);
const brandUrl = value => assert.equal(new URL(value).origin, 'https://www.canmake.com');
const storeUrl = value => assert.equal(new URL(value).origin, 'https://www.make-up-solution.com');

assert.equal(manifest.brand, 'CANMAKE');
assert.equal(manifest.verified, '2026-12-08');
assert.equal(manifest.reconciliationStatus, 'complete-primary-directory');
assert.equal(manifest.directory.reportedTotal, null, 'observed totals must not be presented as brand-reported totals');
assert.equal(manifest.directory.observedLinks, 94);
assert.equal(manifest.directory.uniqueProductPages, 87);
assert.equal(manifest.directory.duplicateCrossListings, 7);
assert.equal(manifest.directory.hasMore, false);
assert.equal(manifest.directory.paginationControls, 0);
assert.equal(manifest.directory.pageCount, 1);
hash(manifest.directory.sourceHtmlSha256);
assert.equal(manifest.categoryDirectories.length, 21);
assert.equal(manifest.directory.categoryObservedLinks, 172);
sameSet(manifest.categoryDirectories.flatMap(c => c.productUrls), manifest.directory.productUrls, 'all category directories must reconcile to the primary catalog');
for (const category of manifest.categoryDirectories) {
  brandUrl(category.url);
  hash(category.sourceHtmlSha256);
  assert.equal(category.uniqueProductPages, new Set(category.productUrls).size);
  assert.equal(category.hasMore, false);
  assert.equal(category.paginationControls, 0);
}
assert.equal(manifest.entries.length, 87);
assert.equal(manifest.supplementary.length, 4);
assert.equal(cm.length, 91);
sameSet(manifest.entries.map(e => e.url), manifest.directory.productUrls);
sameSet([...manifest.entries, ...manifest.supplementary].map(e => e.id), cm.map(p => p.id));
assert.equal(new Set(manifest.entries.map(e => e.url)).size, 87);

for (const evidence of manifest.entries) {
  const product = byId.get(evidence.id);
  hash(evidence.sourceHtmlSha256);
  for (const field of ['name', 'jp', 'category', 'price', 'url']) assert.equal(product[field], evidence[field], `${product.id}: ${field}`);
  assert.equal(product.priceType, 'brand');
  assert.equal(product.priceSource, product.url);
  assert.equal(product.priceVerified, manifest.verified);
  assert.equal(product.verified, manifest.verified);
  assert.equal(product.lifecycleStatus, 'listed');
  assert.equal(product.lifecycleSource, manifest.primaryUrl);
  const expectedShades = evidence.shades.map(shade => {
    const update = later.get(product.id)?.shadePatches?.find(entry => entry.code === shade.code);
    const next = { ...shade, ...update?.patch };
    for (const field of update?.removeFields || []) delete next[field];
    return next;
  });
  assert.deepEqual(product.shades, expectedShades, `${product.id}: source-bound shade, photo and quantity identity with documented subsequent quantity evidence`);
  assert.equal(product.shades.length, evidence.selectedOptionCount);
  brandUrl(product.url);
}

assert.equal(manifest.preservedExistingIdentities.length, 39);
assert.equal(manifest.preservedExistingIdentities.reduce((n, p) => n + p.retainedShadeCodes.length, 0), 111);
for (const old of manifest.preservedExistingIdentities) {
  const product = byId.get(old.id);
  assert.ok(product, old.id);
  assert.equal(product.price, old.oldPrice, 'this source refresh found no price changes in the prior 39 records');
  for (const code of old.retainedShadeCodes) assert.ok(product.shades.some(s => s.code === code), `${old.id}/${code}: saved identities must survive`);
  if (product.name !== old.oldName) assert.ok(product.aliases?.includes(old.oldName), `${old.id}: retain previous search name`);
}
assert.equal(manifest.discoveryPromotions.length, 10);
assert.equal(discovery.length, 0);
for (const promotion of manifest.discoveryPromotions) {
  assert.ok(byId.has(promotion.productId));
  assert.equal(byId.get(promotion.productId).url, promotion.source);
}
assert.equal(byId.get('fit-styler-eyebrow').subtype, '眉粉');
assert.equal(byId.get('fit-styler-eyebrow').name, '服貼造型眉粉盤');
assert.equal(byId.get('concealer-brow-mascara').subtype, '染眉膏');
assert.equal(byId.get('star-lumiere-highlighter').subtype, '打亮液');
const puff = byId.get('marshmallow-finish-powder-puff');
assert.equal(puff.category, '彩妝工具');
assert.equal(puff.subtype, '粉撲');
assert.equal(puff.volume, '2 入');
assert.equal(puff.price, 330);
assert.equal(puff.onlineOnly, true);
assert.deepEqual(puff.compatibleWith, ['marshmallow-finish-powder']);

const refills = new Map(manifest.supplementary.map(e => [e.id, e]));
for (const evidence of refills.values()) {
  const product = byId.get(evidence.id);
  const standard = byId.get(evidence.standardId);
  assert.equal(product.package, 'refill');
  assert.equal(product.variantLabel, '補充蕊');
  assert.equal(product.standardProductId, standard.id);
  assert.equal(product.url, standard.url);
  assert.equal(product.price, evidence.price);
  assert.equal(product.priceType, 'brand');
  assert.equal(product.priceSource, standard.url);
  assert.equal(product.imageRole, 'official-retailer-product');
  assert.equal(product.imageSourceType, 'brand-linked-retailer');
  assert.deepEqual(product.shades.map(s => s.code), evidence.shadeCodes);
  assert.ok(evidence.sourcePriceText.length);
}
assert.equal(byId.get('marshmallow-finish-powder').volume, '10 g');
assert.equal(byId.get('marshmallow-finish-powder-refill').price, 770);
assert.equal(byId.get('fit-glow-cushion-refill').price, 1430);
assert.deepEqual(byId.get('fit-glow-cushion').shades.map(s => s.code), ['02', '03', '04']);
assert.deepEqual(byId.get('fit-glow-cushion-refill').shades.map(s => s.code), ['02', '03']);
assert.equal(manifest.storeEvidence.refillPhotoEvidence.length, 11);
for (const evidence of manifest.storeEvidence.refillPhotoEvidence) {
  const product = byId.get(evidence.id), shade = product.shades.find(s => s.code === evidence.code);
  brandUrl(evidence.brandSource);
  storeUrl(evidence.brandLinkedStoreUrl);
  storeUrl(evidence.source);
  storeUrl(evidence.image);
  hash(evidence.sourceHtmlSha256);
  assert.match(evidence.sourceTitle, /リフィル/);
  assert.equal(evidence.imageSourceType, 'brand-linked-retailer');
  assert.equal(shade.productPhoto, evidence.image);
  assert.equal(shade.productPhotoSource, evidence.source);
  assert.equal(shade.productPhotoSourceType, 'brand-linked-retailer');
}

assert.equal(manifest.quantityEvidence.length, 215);
assert.equal(new Set(manifest.quantityEvidence.map(e => e.source)).size, 215);
for (const evidence of manifest.quantityEvidence) {
  const product = byId.get(evidence.id);
  const option = evidence.code ? product.shades.find(s => s.code === evidence.code) : product;
  assert.ok(option, `${evidence.id}/${evidence.code}`);
  assert.equal(option.volume, evidence.volume);
  assert.equal(option.volumeSource, evidence.source);
  assert.equal(option.volumeVerified, manifest.verified);
  assert.ok(Number.isFinite(option.netQuantity) && option.netQuantity > 0);
  assert.ok(['g', 'mL'].includes(option.netUnit));
  storeUrl(evidence.source);
  brandUrl(evidence.brandSource);
  storeUrl(evidence.brandLinkedStoreUrl);
  hash(evidence.sourceHtmlSha256);
}
for (const product of cm) {
  if (product.volumeStatus === 'per-option') {
    assert.equal(product.volume, '依' + (product.optionLabel || '色號'));
    assert.equal(product.netQuantity, undefined, `${product.id}: unknown shades cannot inherit another shade's amount`);
    assert.equal(product.netUnit, undefined);
    assert.equal(product.volumeSource, undefined);
  }
  if (product.volumeStatus === 'verified-all-options') {
    assert.ok(product.shades.length > 0);
    for (const shade of product.shades) {
      assert.equal(shade.volume, product.volume);
      assert.ok(shade.volumeSource);
    }
    assert.equal(product.volumeSources.length, product.shades.length);
  }
  assert.ok(!product.jan && product.shades.every(s => !s.jan), 'a numeric shop item code is not explicit JAN evidence');
}
const cream = byId.get('cream-cheek');
assert.equal(cream.volume, '依色號');
assert.equal(cream.shades.find(s => s.code === '21').volume, '2.4 g');
assert.equal(cream.shades.find(s => s.code === '23').volume, '2.2 g');
assert.equal(cream.shades.find(s => s.code === '05').volume, undefined);
const liner = byId.get('creamy-touch-liner');
assert.equal(liner.shades.find(s => s.code === '07').netQuantity, 0.1);
assert.equal(liner.shades.find(s => s.code === '09').netQuantity, 0.08);
assert.equal(manifest.quantityConflicts.length, 1);
assert.equal(manifest.quantityConflicts[0].id, 'mermaid-skin-gel-uv');
assert.equal(manifest.quantityConflicts[0].code, '02');
assert.equal(byId.get('mermaid-skin-gel-uv').volume, '40 g');
assert.equal(byId.get('mermaid-skin-gel-uv').volumeSource, byId.get('mermaid-skin-gel-uv').url);
assert.equal(byId.get('mermaid-skin-gel-uv').shades.find(s => s.code === '02').volume, undefined);

assert.equal(manifest.nameEvidence.length, 40);
for (const evidence of manifest.nameEvidence) {
  const product = byId.get(evidence.id);
  assert.equal(product.name, evidence.name);
  assert.equal(product.nameSource, evidence.source);
  assert.equal(product.nameTranslationStatus, evidence.status);
  assert.equal(new URL(evidence.source).hostname, 'beautyfull.com.tw');
  assert.equal(new URL(evidence.taiwanBrandSource).hostname, 'www.canmake.com.tw');
  hash(evidence.sourceHtmlSha256);
}
for (const product of cm.filter(p => p.nameTranslationStatus === 'provisional-translation')) {
  assert.ok(product.note.includes('識別譯名'));
  assert.ok(product.nameEvidence.includes('尚未核實'));
}
for (const id of ['eau-de-toilette', 'nail-oil', 'dress-couture-perfume', 'hand-cream']) {
  const product = byId.get(id);
  assert.equal(product.optionLabel, '香調');
  assert.ok(product.shades.every(s => s.code === s.name), 'fragrance names remain exact official option identities');
}

const images = new Set(cm.flatMap(p => [...p.images, ...p.shades.flatMap(s => [s.image, s.productPhoto])]));
const checks = new Map(manifest.imageVerification.checks.map(e => [e.url, e]));
assert.equal(images.size, 594);
sameSet([...images], [...checks.keys()]);
for (const url of images) {
  const evidence = checks.get(url);
  assert.equal(evidence.status, 200, url);
  assert.match(evidence.type, /^image\//);
}
assert.equal(manifest.proposedSeriesGroups.length, 4);
for (const group of manifest.proposedSeriesGroups) {
  assert.ok(group.productIds.length >= 2 && group.displayName);
  for (const id of group.productIds) assert.ok(byId.has(id));
  assert.ok(group.productIds.some(id => byId.get(id).package === 'refill'));
  assert.ok(group.proof.every(e => new URL(e.url).hostname === 'www.canmake.com'));
}
assert.equal(manifest.counts.allProducts, 548, 'Preserve the historical audit totals; the current release is checked separately');
assert.equal(manifest.counts.allShadeOptions, 681);
assert.equal(manifest.counts.allPurchaseVariants, 1060);
assert.equal(products.flatMap(p => [p, ...p.shades]).filter(p => p.jan).length, 135);
console.log('CANMAKE source audit passed: 87 directory pages + 4 refills; 21 directories; 261 options; 215 exact SKU quantities; 40 Taiwan family names; 594 working images; all prior identities retained.');

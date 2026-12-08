'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const review = JSON.parse(fs.readFileSync('docs/source-gaps-review-v2.11.json', 'utf8'));
const { products, metadata, catalog } = new Function(['products.js', 'catalog.js', 'catalog-schema.js'].map(file => fs.readFileSync(file, 'utf8')).join('\n') +
  '\nreturn {products,metadata:IPC_METADATA,catalog:IPC_CATALOG}')();
const byId = new Map(products.map(product => [product.id, product]));
assert.equal(review.products.length, 15);
assert.equal(review.products.reduce((count, entry) => count + entry.shadePatches.length, 0), 39);
assert.equal(review.products.filter(entry => entry.patch.jan).length, 7);
for (const entry of review.products) {
  const product = byId.get(entry.id);
  assert.ok(entry.checked && product);
  for (const [field, value] of Object.entries(entry.patch)) assert.deepEqual(product[field], value, entry.id + '.' + field);
  for (const field of entry.removeFields) assert.equal(product[field], undefined);
  if (entry.patch.jan) {
    assert.equal(entry.evidence.fields.heading, 'JANコード');
    assert.equal(entry.evidence.fields.JAN, product.jan);
    assert.equal(entry.evidence.url, product.janSource);
    assert.equal(new URL(product.janSource).hostname, 'jp.rohto.com');
    assert.equal(catalog.validJan(product.jan), true);
    assert.match(entry.evidence.sha256, /^[a-f0-9]{64}$/);
  }
  for (const option of entry.shadePatches) {
    const shade = product.shades.find(shade => shade.code === option.code);
    const evidence = entry.evidence.skuPages.find(page => page.code === option.code && page.url === option.patch.volumeSource);
    assert.ok(evidence?.checked, entry.id + '/' + option.code + ': exact SKU quantity evidence');
    assert.equal(new URL(evidence.url).hostname, 'www.make-up-solution.com');
    assert.ok(entry.evidence.brandLink.storeLinks.some(link => new URL(link.url).hostname === 'www.make-up-solution.com'));
    assert.ok(evidence.fields['サイズ/容量']);
    assert.match(evidence.sha256, /^[a-f0-9]{64}$/);
    for (const [field, value] of Object.entries(option.patch)) assert.deepEqual(shade[field], value);
  }
  if (entry.patch.volume) assert.ok(!metadata.record(entry.id).flags.includes('quantity-unavailable'));
}
const tint = byId.get('muchi-puru-tint');
assert.equal(tint.netQuantity, undefined);
assert.equal(tint.shades.find(shade => shade.code === '05').netQuantity, 2.7);
assert.ok(tint.shades.filter(shade => shade.code !== '05').every(shade => shade.netQuantity === 2.5));
const cheek = byId.get('cezanne-cheek-blush');
assert.equal(cheek.netQuantity, undefined);
assert.equal(cheek.shades.find(shade => shade.code === '06').netQuantity, 2);
assert.ok(cheek.shades.filter(shade => shade.code !== '06').every(shade => shade.netQuantity === 2.2));
const watery = byId.get('cezanne-watery-tint-lip');
assert.equal(watery.netQuantity, undefined);
for (const code of ['06', '07']) assert.equal(watery.shades.find(shade => shade.code === code).netQuantity, undefined);
const remaining = review.unresolved.filter(entry => entry.id !== watery.id);
assert.equal(remaining.length, 9);
for (const entry of remaining) assert.ok(metadata.record(entry.id).flags.includes('quantity-unavailable'), entry.id + ': retain explicit unresolved evidence');
console.log('39 exact shade quantities, 7 explicit manufacturer JANs, mixed quantities, and 9 retained baseline capacity gaps passed.');

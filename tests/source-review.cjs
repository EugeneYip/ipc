const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = path => fs.readFileSync(path, 'utf8');
const { products, groups, metadata, make } = new Function(read('products.js') + '\n' + read('catalog-schema.js') + '\nreturn {products, groups:IPC_SERIES_GROUPS, metadata:IPC_METADATA, make:createCatalogMetadata}')();
const byId = new Map(products.map(product => [product.id, product]));
const legacy = JSON.parse(read('docs/legacy-data-review-v2.10.json'));
const later = new Map(JSON.parse(read('docs/source-gaps-review-v2.11.json')).products.map(entry => [entry.id, entry]));
assert.equal(legacy.products.length, 61);
assert.equal(legacy.series.length, 8);
for (const entry of legacy.products) {
  const product = byId.get(entry.id);
  assert.ok(entry.checked && product, entry.id);
  const update = later.get(entry.id);
  for (const [field, value] of Object.entries(entry.patch)) {
    const expected = update?.removeFields?.includes(field) ? undefined : Object.prototype.hasOwnProperty.call(update?.patch || {}, field) ? update.patch[field] : value;
    assert.deepEqual(product[field], expected, entry.id + '.' + field);
  }
  const price = entry.evidence.find(evidence => evidence.field === 'price');
  assert.equal(product.price, price.observed.amount, entry.id + ' reviewed amount');
  assert.equal(product.priceVerified, '2026-12-08');
  for (const shadePatch of entry.shadePatches || []) {
    const shade = product.shades.find(shade => shade.code === shadePatch.code);
    for (const [field, value] of Object.entries(shadePatch.patch)) assert.deepEqual(shade[field], value, entry.id + '/' + shade.code + '.' + field);
  }
}
for (const entry of legacy.series) {
  const group = groups.find(group => group.id === entry.id);
  assert.deepEqual(group.productIds, entry.productIds);
  for (const [field, value] of Object.entries(entry.patch)) assert.deepEqual(group[field], value);
  assert.equal(metadata.family(entry.productIds[0]).review, 'verified');
}
assert.throws(() => make(products, [{ ...groups[0], verified: '2026-02-30' }]));
assert.throws(() => make(products, [{ ...groups[0], sources: [] }]));
assert.equal(byId.get('cezanne-cheek-blush').shades.find(shade => shade.code === '06').jan, undefined);
for (const id of legacy.summary.priceEvidenceWithIndexedLimitation) assert.match(byId.get(id).priceEvidence, /已索引.*動態載入/);
const ipsa = byId.get('ipsa-time-r-aqua-e-200');
assert.equal(new URL(ipsa.url).searchParams.get('size'), '200mL');
assert.equal(new URL(ipsa.url).searchParams.get('pid'), '43828');
assert.equal(ipsa.sourceId, '43828');
assert.equal(ipsa.images[0], 'https://img.ipsa.co.jp/products/43828_01_l.jpg');
const photos = JSON.parse(read('docs/esprique-photo-review-v2.10.json'));
assert.equal(photos.entries.length, 21);
assert.equal(new Set(photos.entries.map(entry => entry.imageEvidence.sha256)).size, 21);
for (const entry of photos.entries) {
  const shade = byId.get(entry.id).shades.find(shade => shade.code === entry.code);
  const official = entry.apiEvidence.item;
  assert.equal(official.goods, entry.officialSku);
  assert.equal(official.variation_name2.split(' ')[0], entry.code);
  assert.equal(entry.pageEvidence.selectedSku, entry.officialSku);
  assert.equal(new URL(official.src_l, 'https://maison.kose.co.jp').href, entry.patch.productPhoto);
  assert.equal(new URL(official.goods_path, 'https://maison.kose.co.jp').href, entry.patch.url);
  for (const [field, value] of Object.entries(entry.patch)) assert.equal(shade[field], value);
  assert.equal(shade.imageType, 'swatch');
  assert.notEqual(shade.image, shade.productPhoto);
  assert.equal(entry.imageEvidence.status, 200);
  assert.equal(entry.imageEvidence.mime, 'image/png');
  assert.equal(entry.imageEvidence.visuallyInspected, true);
}
assert.match(byId.get('esprique-purely-veil-cheek').shades.find(shade => shade.code === 'RO-7c').productPhotoNote, /粉盒需另購/);
assert.equal(metadata.stats.priceDates, products.length);
assert.equal(metadata.stats.imageDates, products.length);
assert.equal(metadata.stats.jan, 135);
console.log('61 legacy source reviews, 8 verified package families, 16 explicit JAN additions, IPSA capacity/photo identity, and 21 exact ESPRIQUE SKU photos passed');

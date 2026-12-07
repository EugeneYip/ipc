'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const data = JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(path.join(root, 'products.js'), 'utf8') + '\nproducts')));
const manifest = read('docs/cpb-inventory.json');
const canonical = value => JSON.stringify(sortKeys(value));
function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortKeys(value[key])]));
  return value;
}
const digest = value => crypto.createHash('sha256').update(canonical(value)).digest('hex');
const sameSet = (actual, expected, message) => assert.deepEqual([...new Set(actual)].sort(), [...new Set(expected)].sort(), message);
const hash = value => assert.match(value, /^[a-f0-9]{64}$/);
const normalizeVolume = value => value == null ? null : value.normalize('NFKC').replace(/\s+/g, '');
const official = value => {
  assert.equal(new URL(value).origin, 'https://www.cledepeau-beaute.com', value);
};

assert.equal(manifest.brand, 'Clé de Peau Beauté');
assert.equal(manifest.version, '2.9.0');
assert.equal(manifest.verified, '2026-12-07');
assert.equal(manifest.listingIdentityCount, 134);
assert.equal(manifest.categoryCount, 43);
assert.equal(manifest.categories.length, 43);
assert.equal(manifest.listings.length, 134);
assert.equal(new Set(manifest.categories.map(c => c.url)).size, 43);
assert.equal(new Set(manifest.listings.map(l => l.sourceId)).size, 134);
hash(manifest.navigationHtmlSha256);

const listings = new Map(manifest.listings.map(l => [l.sourceId, l]));
const categories = new Map(manifest.categories.map(c => [c.url, c]));
const directoryUnion = new Set();
for (const c of manifest.categories) {
  official(c.url);
  assert.equal(c.reconciled, true, c.url);
  assert.equal(c.pageCount, c.pages.length, c.url);
  assert.equal(c.listedTotal, c.reportedTotal, c.url);
  assert.equal(c.pages[0].url, c.url);
  const ids = [];
  c.pages.forEach((page, index) => {
    official(page.url);
    hash(page.htmlSha256);
    assert.equal(page.count, page.sourceIds.length, page.url);
    assert.equal(page.viewMoreButtonCount, index + 1 < c.pages.length ? 1 : 0, page.url);
    sameSet(page.nextUrls, index + 1 < c.pages.length ? [c.pages[index + 1].url] : [], page.url);
    for (const id of page.sourceIds) {
      assert.ok(listings.has(id), `${c.url}: unknown listing ${id}`);
      assert.ok(listings.get(id).categories.includes(c.url), `${id}: missing category membership`);
      ids.push(id);
      directoryUnion.add(id);
    }
  });
  assert.equal(ids.length, c.reportedTotal, c.url);
  assert.equal(new Set(ids).size, c.reportedTotal, `${c.url}: duplicate page identity`);
}
sameSet([...directoryUnion], [...listings.keys()], 'directory union');
assert.equal(categories.get('https://www.cledepeau-beaute.com/jp/products/').reportedTotal, 11, 'the product landing page is not the global catalog');
assert.equal(categories.get('https://www.cledepeau-beaute.com/jp/products/skincare/').reportedTotal, 56);
assert.equal(categories.get('https://www.cledepeau-beaute.com/jp/products/skincare/').pageCount, 7);

const shards = manifest.sourceInventories.map(file => ({file, ...read(file)}));
assert.equal(shards.length, 3);
const evidence = shards.flatMap(s => s.records);
assert.equal(evidence.length, 168);
assert.equal(new Set(evidence.map(e => e.id)).size, 168);
const evidenceById = new Map(evidence.map(e => [e.id, e]));
const cpb = data.filter(p => p.brand === manifest.brand);
const productById = new Map(cpb.map(p => [p.id, p]));
sameSet(cpb.map(p => p.id), evidence.map(e => e.id), 'every CPB record must have evidence, with no orphan evidence');
sameSet(manifest.listings.flatMap(l => l.recordIds), cpb.map(p => p.id), 'every CPB record must map to the official directory');
assert.equal(cpb.length, manifest.catalogRecordCount);
assert.equal(cpb.length, 168);
assert.equal(cpb.reduce((n, p) => n + p.shades.length, 0), manifest.shadeCount);
assert.equal(manifest.shadeCount, 217);
assert.equal(cpb.reduce((n, p) => n + Math.max(1, p.shades.length), 0), manifest.selectableVariantCount);
assert.equal(manifest.selectableVariantCount, 346);
for (const l of manifest.listings) {
  official(l.url);
  assert.ok(l.name && l.recordIds.length && l.categories.length, l.sourceId);
  assert.equal(new Set(l.recordIds).size, l.recordIds.length, l.sourceId);
  for (const id of l.recordIds) {
    assert.ok(productById.has(id), `${l.sourceId}: unrepresented ${id}`);
    assert.ok(evidenceById.get(id).listingSourceIds.includes(l.sourceId));
  }
  for (const url of l.categories) {
    assert.ok(categories.has(url), url);
    assert.ok(categories.get(url).pages.some(p => p.sourceIds.includes(l.sourceId)), `${l.sourceId}: incorrect reverse category link`);
  }
}
sameSet(listings.get('F473').recordIds, listings.get('4514254976685').recordIds, 'master/child duplicate must reuse the same records');
assert.equal(listings.get('F473').recordIds.length, 2);
assert.equal(listings.get('4514254976685').duplicateOf, 'F473');

let currentCount = 0;
let legacyCount = 0;
for (const shard of shards) {
  assert.equal(shard.brand, manifest.brand);
  assert.equal(shard.recordCount, shard.records.length);
  assert.equal(shard.currentSourceRecordCount, shard.records.filter(e => e.evidenceLevel === 'current-source-check').length);
  const images = new Map(shard.photos.map(p => [p.url, p]));
  assert.equal(images.size, shard.photos.length, shard.file);
  for (const image of shard.photos) {
    official(image.url);
    assert.equal(image.status, 200, image.url);
    assert.ok(Number.isInteger(image.width) && image.width > 0 && Number.isInteger(image.height) && image.height > 0, image.url);
    assert.ok(Number.isInteger(image.bytes) && image.bytes > 0, image.url);
    hash(image.sha256);
    assert.equal(image.visuallyInspected, true, image.url);
    assert.equal(image.checkedAt, manifest.verified);
  }
  for (const e of shard.records) {
    const p = productById.get(e.id);
    assert.equal(p.jp, e.officialJapaneseName, `${e.id}: Japanese name must retain the source heading`);
    assert.equal(p.jp, e.jp, e.id);
    assert.equal(p.sourceId, e.sourceId, e.id);
    assert.equal(p.url, e.url, e.id);
    assert.equal(p.price, e.priceJPY, e.id);
    assert.equal(p.priceSource || p.url, e.priceSource, e.id);
    assert.equal(e.taxIncluded, true, e.id);
    assert.equal(normalizeVolume(p.volume), normalizeVolume(e.volume), `${e.id}: volume`);
    assert.equal(p.package || null, e.package || null, e.id);
    assert.deepEqual(p.images, e.images, `${e.id}: product photos`);
    assert.deepEqual(p.shades.map(s => s.code), e.shades.map(s => s.code), `${e.id}: shade order and identity`);
    sameSet(e.listingSourceIds, manifest.listings.filter(l => l.recordIds.includes(e.id)).map(l => l.sourceId), e.id);
    for (const s of e.shades) {
      const shade = p.shades.find(x => x.code === s.code);
      assert.equal(shade.name, s.officialLabel, `${e.id}/${s.code}: official label`);
      assert.equal(shade.url || null, s.source || null, `${e.id}/${s.code}: official variant URL`);
      assert.equal(shade.image, s.image, `${e.id}/${s.code}: swatch`);
      assert.equal(shade.imageType || null, s.imageType || null, e.id);
      assert.equal(shade.productPhoto || null, s.productPhoto || null, `${e.id}/${s.code}: product photo`);
    }
    if (e.evidenceLevel === 'preserved-v2.8.1') {
      legacyCount++;
      assert.equal(digest(p), e.legacyRecordSha256, `${e.id}: prior product changed`);
      assert.ok(e.priorInventoryReferences.length, e.id);
      for (const file of e.priorInventoryReferences) {
        assert.ok(manifest.priorInventories.includes(file), file);
        const prior = read(file);
        const record = [...prior.entries, ...(prior.accessories || [])].find(x => x.id === e.id);
        assert.ok(record, `${file}: missing preserved record ${e.id}`);
        assert.equal(record.url, p.url);
        if (record.price != null) assert.equal(record.price, p.price);
        if (record.volume != null) assert.equal(normalizeVolume(record.volume), normalizeVolume(p.volume));
        const image = record.officialPhoto || record.officialRepresentativePhoto || record.image;
        if (image) assert.equal(image, p.images[0]);
        for (const oldShade of record.shades || []) {
          const shade = p.shades.find(x => x.code === oldShade.code);
          assert.ok(shade);
          assert.equal(shade.image, oldShade.image);
          assert.equal(shade.url, oldShade.source);
        }
      }
      continue;
    }
    currentCount++;
    assert.equal(e.evidenceLevel, 'current-source-check', e.id);
    official(e.sourceCheck.url);
    assert.equal(e.sourceCheck.status, 200, e.id);
    hash(e.sourceCheck.sha256);
    assert.equal(e.sourceCheck.checkedAt, manifest.verified);
    assert.ok(e.nameEvidence, e.id);
    assert.ok(!p.jan && !p.shades.some(s => s.jan), `${e.id}: no newly inferred JAN`);
    for (const url of p.images) assert.ok(images.has(url), `${e.id}: missing image audit ${url}`);
    for (const s of e.shades) {
      official(s.source);
      assert.equal(s.selectedCode, s.code, `${e.id}/${s.code}: selected source code`);
      assert.equal(s.variantPriceJPY, p.price, `${e.id}/${s.code}: source price`);
      hash(s.variantHtmlSha256);
      assert.ok(images.has(s.image), `${e.id}/${s.code}: missing swatch audit`);
      if (s.productPhoto) assert.ok(images.has(s.productPhoto), `${e.id}/${s.code}: missing product-photo audit`);
      const selectedColor = [...new URL(s.source).searchParams].find(([key]) => /_color$/.test(key));
      assert.ok(selectedColor, s.source);
      assert.equal(selectedColor[1], s.code, `${e.id}/${s.code}: URL color`);
    }
    for (const v of e.selectedVariants || []) {
      official(v.url);
      hash(v.htmlSha256);
      assert.equal(v.priceJPY, p.price, `${e.id}: selected size price`);
      assert.equal(v.heading, p.jp, `${e.id}: selected heading`);
      assert.ok(e.officialSizeLabels.includes(v.sizeLabel), `${e.id}: literal size label`);
      assert.ok(images.has(v.image), `${e.id}: selected-size photo`);
    }
  }
}
assert.equal(currentCount, 143);
assert.equal(legacyCount, 25);
assert.equal(manifest.newRecordCount, currentCount);
assert.equal(manifest.preservedRecordCount, legacyCount);

const skin = shards.find(s => s.file.endsWith('cpb-skincare-inventory.json'));
assert.equal(skin.records.length, 90);
const childIds = skin.records.flatMap(e => e.actualVariantSourceIds);
assert.equal(childIds.length, 92);
assert.equal(new Set(childIds).size, 92, 'the 92 actual skincare child identities must map once each');
assert.equal(skin.actualVariantCount, 92);
for (const e of skin.records) sameSet(e.actualVariantSourceIds, e.selectedVariants.map(v => v.sourceId), e.id);
const tinted = productById.get('cpb-skincare-764701-30ml');
assert.deepEqual(tinted.shades.map(s => s.code), ['アイボリー', 'オークル', 'ピンク']);
assert.ok(tinted.shades.every(s => !s.productPhoto), 'shared tinted-UV packaging must not be fabricated as shade-specific photos');
const neutral = productById.get('cpb-lip-glorifier-n').shades.find(s => s.code === 'ニュートラルピンク');
assert.ok(neutral, 'retain the literal Japanese shade identity');
assert.equal(neutral.name, 'ニュートラルピンク');
assert.equal(new URL(neutral.url).searchParams.get('dwvar_E67301_color'), 'ニュートラルピンク');
const brow = evidence.find(e => e.sourceId === '625501').shades.find(s => s.code === '203');
assert.equal(brow.swatchGalleryIndex, 1, '625501/203 has a different gallery order');
assert.equal(brow.productGalleryIndex, 2, 'the refill photo is distinct from the assembled pencil');
assert.notEqual(brow.image, brow.productPhoto);

for (const file of ['docs/cpb-inventory.json', ...manifest.sourceInventories]) {
  const raw = fs.readFileSync(path.join(root, file), 'utf8');
  assert.ok(!/\/workspace\/|\/tmp\/|turn\d+(?:view|search|fetch)|"(?:localHtml|localImage|contactSheet|sourceRef|imageRef)"/.test(raw), `${file}: ephemeral evidence leaked into durable manifest`);
  assert.ok(!/"status"\s*:\s*"(?:draft|new|cataloged-draft)"/.test(raw), file);
}
console.log('CPB full inventory: 43 directories, 134 listing identities, 168 records, 217 shades, 346 variants; 143 source-checked additions and 25 preserved records passed');

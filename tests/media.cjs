/* Every actual product/gallery/chart URL must reach the source audit. */
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const media = require('../catalog-media.js');
const { targetsFor, reportFor, main } = require('../scripts/audit-links.cjs');
const products = vm.runInNewContext(fs.readFileSync('products.js', 'utf8') + '\nproducts');
const targets = targetsFor(products);
const auditedImages = new Set(targets.filter(item => item.type === 'image').map(item => item.url));
for (const product of products) {
  for (const shade of product.shades.length ? product.shades : [null]) {
    for (let index = 0; index < product.images.length; index++) {
      assert.ok(auditedImages.has(media.galleryImage(product, shade, index)), product.id + ': gallery image missing from audit');
    }
    if (shade) assert.ok(auditedImages.has(shade.image));
  }
  for (const key of ['shadeChart', 'shadeChartExtra']) if (product[key]) assert.ok(auditedImages.has(product[key]));
}
const p = { id: 'synthetic', url: 'https://example.test/p', images: ['https://example.test/main.png'], shadeChart: 'https://example.test/chart.png', shadeChartExtra: 'https://example.test/chart-extra.png', shades: [{ code: 'A', image: 'https://example.test/swatch.png', productPhoto: 'https://example.test/photo.png', imageType: 'swatch', url: 'https://example.test/p?A' }, { code: 'B', image: 'https://example.test/package.png', imageType: 'package' }] };
assert.equal(media.galleryImage(p, p.shades[0]), p.shades[0].productPhoto);
assert.equal(media.galleryImage(p, p.shades[1]), p.shades[1].image);
assert.equal(media.productImages(p).length, 6);
assert.equal(targetsFor([p]).length, 8);
assert.equal(targetsFor([p, p]).length, 8, 'duplicate references retain one HTTP target');
assert.equal(reportFor(targets, [], '2026-12-08').complete, false);
assert.equal(reportFor([], [], '2026-12-08').complete, true);
console.log('Media checks passed: ' + auditedImages.size + ' unique image URLs, all gallery and chart sources included.');

(async () => {
  const os = require('node:os'), path = require('node:path');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ipc-link-audit-test-'));
  const output = path.join(directory, 'report.json');
  const originalFetch = global.fetch;
  let calls = 0;
  global.fetch = async url => { calls++; return new Response('fixture', { headers: { 'content-type': /\.(?:png|jpg|jpeg|webp)(?:\?|$)/i.test(url) ? 'image/png' : 'text/html' } }); };
  try {
    await main([output, '--brand', 'IPSA', '--limit', '1']);
    const first = JSON.parse(fs.readFileSync(output));
    assert.equal(first.checkedTargets, 1);
    assert.equal(first.complete, false);
    assert.ok(first.rows[0].checkedAt);
    await main([output, '--brand', 'IPSA', '--resume']);
    const second = JSON.parse(fs.readFileSync(output));
    assert.equal(second.complete, true);
    assert.equal(calls, second.totalTargets, 'resume avoids already checked URLs');
    assert.equal(second.rows[0].checkedAt, first.rows[0].checkedAt);
    await main([output, '--brand', 'IPSA', '--resume']);
    assert.equal(calls, second.totalTargets, 'completed resume makes no requests');
    console.log('Link-audit checkpoint/resume checks passed (mock HTTP only).');
  } finally {
    global.fetch = originalFetch;
    fs.rmSync(directory, { recursive: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

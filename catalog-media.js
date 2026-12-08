/* Media identity shared by the product gallery and read-only source audit. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IPC_MEDIA = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function galleryImage(product, shade, index = 0) {
    return index === 0 && (shade?.productPhoto || shade?.imageType === 'package' && shade.image)
      ? shade.productPhoto || shade.image : product.images?.[index] || '';
  }
  function productImages(product) {
    const rows = [];
    const add = (url, role, key = product.id) => {
      if (typeof url === 'string' && url) rows.push({ url, role, key });
    };
    for (const url of product.images || []) add(url, 'product');
    for (const shade of product.shades || []) {
      const key = product.id + '::' + shade.code;
      add(shade.image, 'shade', key);
      add(shade.productPhoto, 'shade-product', key);
    }
    add(product.shadeChart, 'shade-chart');
    add(product.shadeChartExtra, 'shade-chart-extra');
    return rows;
  }
  return { galleryImage, productImages };
});

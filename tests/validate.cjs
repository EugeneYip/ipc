const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const p=vm.runInNewContext(fs.readFileSync('products.js','utf8')+'\nproducts');assert.ok(Array.isArray(p)&&p.length>0);assert.equal(new Set(p.map(x=>x.id)).size,p.length);for(const x of p){for(const k of ['id','name','jp','brand','category','verified'])assert.ok(typeof x[k]==='string'&&x[k].length,k);assert.ok(Number.isInteger(x.price)&&x.price>0);assert.ok(x.images.length);assert.equal(new Set(x.shades.map(s=>s.code)).size,x.shades.length);for(const u of [x.url,...x.images,...x.shades.map(s=>s.image)])assert.match(u,/^https:\/\/(?:www\.(?:canmake\.com|make-up-solution\.com|cezanne\.co\.jp|shop\.rohto\.co\.jp|shiseido\.co\.jp|kao-kirei\.com|decorte\.com|nomorerules\.net|isehan\.co\.jp|opera-net\.jp|imju\.jp|ipsa\.co\.jp|fancl\.co\.jp|cledepeau-beaute\.com)|www\.daiichisankyo-hc\.co\.jp|online\.daiichisankyo-hc\.co\.jp|jp\.rohto\.com|noevirgroup\.jp|onlinestore\.isehangroup\.jp|maison\.kose\.co\.jp|kose\.co\.jp|imagecdn\.shiseido\.co\.jp|img\.ipsa\.co\.jp|delivery-p179456-e1885092\.adobeaemcloud\.com)\//);assert.ok(!x.fallback);assert.match(x.id,/^[a-z0-9-]+$/);if(x.priceType==='official-store'){assert.ok(x.sourceId);assert.ok(x.url.startsWith('https://maison.kose.co.jp/')||x.url.startsWith('https://online.daiichisankyo-hc.co.jp/')||x.url.startsWith('https://www.shop.rohto.co.jp/')||x.url.startsWith('https://noevirgroup.jp/')||x.url.startsWith('https://www.kao-kirei.com/')||x.url.startsWith('https://www.decorte.com/')||x.url.startsWith('https://www.nomorerules.net/')||x.url.startsWith('https://onlinestore.isehangroup.jp/')||x.url.startsWith('https://www.fancl.co.jp/')||x.url.startsWith('https://www.ipsa.co.jp/'))}if(x.package)assert.ok(['standard','refill','large'].includes(x.package));};console.log(p.length+' products; '+p.reduce((n,x)=>n+x.shades.length,0)+' shades; validation passed');
const seen=new Set();for(const x of p)for(const v of [x,...x.shades])if(v.jan){assert.match(v.jan,/^(?:\d{8}|\d{13})$/);assert.equal([...v.jan].reverse().reduce((a,d,i)=>a+Number(d)*(i%2?3:1),0)%10,0);assert.ok(!seen.has(v.jan));seen.add(v.jan);if(v!==x){assert.match(v.url||x.url,/^https:\/\/(?:www\.kao-kirei\.com|onlinestore\.isehangroup\.jp|www\.shiseido\.co\.jp|maison\.kose\.co\.jp|www\.cledepeau-beaute\.com|www\.cezanne\.co\.jp)\//);if(v.url?.startsWith('https://maison.kose.co.jp/'))assert.match(v.janSource,/^https:\/\/www\.matsukiyococokara-online\.com\/store\/catalog\/product\/view\/id\//);if(v.url?.startsWith('https://www.shiseido.co.jp/'))assert.match(v.janSource,/^https:\/\/(?:www\.matsukiyococokara-online\.com|www\.nanohana-mall\.jp|ainz-tulpe\.jp)\//)}}console.log(seen.size+' source-linked JANs validated');
const discovery=vm.runInNewContext(fs.readFileSync('discovery.js','utf8')+'\nIPC_DISCOVERY');assert.equal(new Set(discovery.map(x=>x.id)).size,discovery.length);for(const x of discovery){assert.ok(!p.some(y=>y.id===x.id||y.jp===x.jp));assert.equal(x.status,'listing-only');assert.ok(Number.isInteger(x.price)&&x.price>0);assert.match(x.source,/^https:\/\/www\.canmake\.com\/item\/category\//);assert.match(x.url,/^https:\/\/www\.canmake\.com\/item\//);assert.ok(!x.images&&!x.shades&&!x.jan)}console.log(discovery.length+' separate discovery records validated');
for(const x of p)if(x.priceSource){assert.match(x.priceSource,/^https:\/\/[a-z0-9.-]+\//i);const sourceHost=new URL(x.priceSource).hostname,productHost=new URL(x.url).hostname;assert.ok(sourceHost===productHost||(productHost==='www.kao-kirei.com'&&sourceHost==='webmember.kao-kirei.com'),x.id+' price source host')}
for(const x of p)if(x.janSource){assert.ok(x.jan);assert.match(x.janSource,/^https:\/\/(?:www\.daiichisankyo-hc\.co\.jp|jp\.rohto\.com|www\.shiseido\.co\.jp|ainz-tulpe\.jp|www\.askul\.co\.jp|www\.matsukiyococokara-online\.com|www\.cosme\.com|www\.cosme\.net|shop\.aeon\.com|aeonretail\.com)\//);assert.ok(x.priceVerified);}

const fanclNewEvidence=new Map(JSON.parse(fs.readFileSync('docs/fancl-inventory-v2.11.json','utf8')).newRecords.map(entry=>[entry.productId,entry]));
const fancl=p.filter(x=>x.brand==='FANCL');assert.equal(fancl.length,326);for(const x of fancl){if(x.jan)assert.match(x.janSource,/^https:\/\/(?:www\.cosme\.com\/products\/detail\.php\?product_id=\d+|www\.askul\.co\.jp\/p\/[A-Z0-9]+\/)$/);assert.match(x.url,/^https:\/\/www\.fancl\.co\.jp\/beauty\/item\//);if(!fanclNewEvidence.has(x.id))assert.ok(x.images[0].endsWith('/'+(x.imageRole==='official-single-unit-reference'?x.imageReferenceSourceId:x.sourceId)+'.jpg'));else assert.deepEqual(Array.from(x.images),fanclNewEvidence.get(x.id).imageUrls);}

for(const x of p.filter(x=>x.shadeChart)){assert.match(x.shadeChart,/^https:\/\/maison\.kose\.co\.jp\/img\/(?:esprique\/|goods\/other\/Lip_01\.jpg$)/);assert.equal(x.shades.length,x.id==='esprique-vinyl-glow-rouge'?10:7)}

for(const x of p)for(const shade of x.shades)if(shade.productPhoto){
 if(x.brand==='Clé de Peau Beauté')assert.match(shade.productPhoto,/^https:\/\/www\.cledepeau-beaute\.com\/dw\/image\/v2\/BBSC_PRD\//);
 else if(x.brand==='CANMAKE'){
  assert.match(shade.productPhoto,/^https:\/\/www\.(?:canmake\.com\/wp-content\/uploads\/|make-up-solution\.com\/ec\/img\/)/);
  if(shade.productPhotoSourceType==='brand-linked-retailer')assert.match(shade.productPhotoSource,/^https:\/\/www\.make-up-solution\.com\/ec\/pro\/disp\/1\/\d+$/);
 }else if(x.brand==='FANCL'){
  assert.match(shade.productPhoto,/^https:\/\/www\.fancl\.co\.jp\/ItemImages\/(?:large|middle)\/[a-z0-9-]+\.jpg$/);
  assert.match(shade.productPhotoSource,/^https:\/\/www\.fancl\.co\.jp\/beauty\/item\//);
 }else assert.match(shade.productPhoto,/^https:\/\/maison\.kose\.co\.jp\/img\/goods\/(?:L|1)\/[A-Z0-9]+_main\.png$/);
 if(x.brand==='FANCL')assert.ok(['swatch','refill','product'].includes(shade.imageType));
 else assert.equal(shade.imageType,'swatch');
}

for(const x of p.filter(x=>x.compatibleWith)){assert.equal(x.category,'彩妝工具');for(const id of x.compatibleWith){assert.ok(p.some(q=>q.id===id&&q.brand===x.brand&&q.id!==x.id));}}

for(const x of p.filter(x=>x.imageRole==='official-packaging-reference')){assert.equal(x.package,'refill');assert.match(x.images[0],/^https:\/\/maison\.kose\.co\.jp\/img\/esprique\//);assert.ok(x.note.includes('現行'));}

for(const x of p.filter(x=>x.representativeShade)){const s=x.shades.find(s=>s.code===x.representativeShade);assert.ok(s);assert.equal(x.images[0],s.productPhoto);if(x.shadeChartExtra)assert.equal(x.shadeChartExtra,'https://maison.kose.co.jp/img/goods/other/Lip_02.jpg');}

const inventory=JSON.parse(fs.readFileSync('docs/esprique-inventory.json','utf8'));const manifestIds=inventory.pages.flatMap(x=>x.productIds);assert.equal(manifestIds.length,45);assert.equal(new Set(manifestIds).size,45);assert.deepEqual([...manifestIds].sort(),Array.from(p.filter(x=>x.brand==='ESPRIQUE'),x=>x.id).sort());for(const page of inventory.pages){assert.equal(page.productIds.length,page.last-page.first+1);assert.equal(page.reportedTotal,45);}

assert.equal(new Set(fancl.map(x=>x.sourceId)).size,326);for(const x of fancl.filter(x=>x.netQuantity)){assert.ok(Number.isFinite(x.netQuantity)&&x.netQuantity>0);assert.ok(['g','mL'].includes(x.netUnit));}for(const x of fancl.filter(x=>x.officialShopOffer)){assert.ok(!x.jan);}

const wash=JSON.parse(fs.readFileSync('docs/fancl-face-wash-inventory.json','utf8'));assert.equal(wash.entries.length,wash.reportedTotal);const washIds=wash.entries.flatMap(x=>x.orderIds);assert.equal(washIds.length,27);assert.equal(new Set(washIds).size,27);for(const entry of [...wash.entries,...wash.supplementary])for(const id of entry.orderIds){assert.ok(p.some(x=>x.id===id&&x.brand==='FANCL'&&x.url===entry.url));}for(const x of p.filter(x=>x.salePrice)){assert.ok(Number.isInteger(x.salePrice)&&x.salePrice>0&&x.salePrice<x.price);assert.ok(x.saleVerified);if(x.id==='fancl-3097-30'){assert.equal(x.priceBasis,'official-store-reference-price');assert.match(x.pricePeriodEvidence,/販売中$/);}else assert.equal(x.priceBasis,'historical-list-price');}

const moistAudit=JSON.parse(fs.readFileSync('docs/fancl-moist-refine-inventory.json','utf8'));const moistIds=moistAudit.categories.flatMap(c=>c.entries.flatMap(e=>e.orderIds));assert.equal(moistIds.length,15);assert.equal(new Set(moistIds).size,15);for(const c of moistAudit.categories){assert.equal(c.entries.length,c.reportedTotal);for(const e of c.entries){for(const id of e.orderIds){assert.ok(p.some(x=>x.id===id&&x.url===e.url&&x.brand==='FANCL'));}assert.equal(e.orderIds.length,c.name==='Moist Refine'?3:1);}}

const eb=JSON.parse(fs.readFileSync('docs/fancl-enrich-brightening-inventory.json','utf8'));const ebIds=eb.categories.flatMap(c=>c.entries.flatMap(e=>e.orderIds));assert.equal(ebIds.length,28);assert.equal(new Set(ebIds).size,28);for(const c of eb.categories){assert.equal(c.entries.length,c.reportedTotal);for(const e of c.entries)for(const id of e.orderIds){const x=p.find(q=>q.id===id);assert.ok(x&&x.url===e.url&&x.brand==='FANCL'&&x.regulatoryClass==='JP-quasi-drug');}}for(const x of p.filter(x=>x.imageRole==='official-single-unit-reference')){assert.ok(x.officialShopOffer);assert.ok(p.some(q=>q.brand===x.brand&&q.sourceId===x.imageReferenceSourceId&&q.url===x.url&&q.images[0]===x.images[0]));assert.ok(x.officialOrderImage.endsWith('/'+x.sourceId+'.jpg'));assert.ok(x.note.includes('單瓶'));}

const ab=JSON.parse(fs.readFileSync('docs/fancl-acne-bc-inventory.json','utf8'));const abIds=ab.categories.flatMap(c=>c.entries.flatMap(e=>e.orderIds));assert.equal(abIds.length,17);assert.equal(new Set(abIds).size,17);for(const c of ab.categories){assert.equal(c.entries.length,c.reportedTotal);for(const e of c.entries)for(const id of e.orderIds){const x=p.find(q=>q.id===id);assert.ok(x&&x.url===e.url&&x.brand==='FANCL'&&x.routineText&&x.routineSource);}}const acneSet=p.find(x=>x.id==='fancl-acne-care-total-set');assert.equal(acneSet.setContents.length,4);assert.ok(acneSet.onlineOnly);assert.equal(acneSet.setContents.reduce((n,id)=>n+p.find(x=>x.id===id).price,0),acneSet.price);for(const x of p.filter(x=>x.id.startsWith('fancl-bc-')))assert.ok(!x.regulatoryClass);

const st=JSON.parse(fs.readFileSync('docs/fancl-sensitive-toiro-inventory.json','utf8'));const stIds=st.categories.flatMap(c=>c.entries.flatMap(e=>e.orderIds));assert.equal(stIds.length,26);assert.equal(new Set(stIds).size,26);for(const c of st.categories){assert.equal(c.entries.length,c.reportedTotal);for(const e of c.entries)for(const id of e.orderIds){const x=p.find(q=>q.id===id);assert.ok(x&&x.url===e.url&&x.brand==='FANCL');assert.equal(x.regulatoryClass??null,c.name==='TOIRO'?'JP-quasi-drug':null);}}assert.equal(p.find(x=>x.id==='fancl-toiro-balancing-milk-standard').sourceId,'3760-11');assert.equal(p.find(x=>x.id==='fancl-toiro-balancing-milk-refill').sourceId,'3760-01');

const cpb=JSON.parse(fs.readFileSync('docs/cpb-primer-inventory.json','utf8'));assert.equal(cpb.entries.length,cpb.reportedTotal);assert.equal(cpb.pageCount,1);assert.equal(p.filter(x=>x.brand==='Clé de Peau Beauté'&&x.subtype==='妝前乳').length,6);for(const e of cpb.entries){const x=p.find(q=>q.id===e.id);assert.ok(x&&x.url===e.url&&x.brand===cpb.brand);assert.equal(x.jan,e.jan);assert.equal(x.janSource,e.janSource);assert.equal(x.images[0],e.officialPhoto);assert.equal(x.subtype,'妝前乳');assert.match(x.url,/^https:\/\/www\.cledepeau-beaute\.com\/jp\/products\/makeup\/face\/primers\//);assert.ok(x.aliases.includes('隔離'));}assert.ok(!p.some(x=>x.id.startsWith('fancl-men-')));

const cf=JSON.parse(fs.readFileSync('docs/cpb-foundation-inventory.json','utf8'));assert.equal(cf.reportedTotal,9);assert.equal(cf.visibleFirstBatch,8);const complete=cf.entries.filter(e=>e.status==='cataloged');assert.equal(complete.length,9);for(const e of complete){const x=p.find(q=>q.id===e.id);assert.ok(x&&x.url===e.url&&x.brand===cf.brand);assert.equal(x.shades.length,e.shadeCount);assert.equal(x.images.length,1);for(const v of e.shades){const y=x.shades.find(z=>z.code===v.code);assert.ok(y&&y.name===v.officialLabel&&y.image===v.image&&y.url===v.source&&!y.jan);assert.equal(y.imageType,v.imageType||'swatch');}assert.equal(new Set(x.shades.map(z=>z.image)).size,e.shadeCount);}

assert.equal(cf.accessories.length,8);for(const e of cf.accessories){const x=p.find(q=>q.id===e.id);assert.ok(x&&x.url===e.url&&x.price===e.price&&x.images[0]===e.image);assert.deepEqual(Array.from(x.compatibleWith),e.compatibleWith);}const dewy=p.find(x=>x.id==='cpb-radiant-cushion-dewy-refill'),natural=p.find(x=>x.id==='cpb-radiant-cushion-natural-refill');assert.equal(dewy.package,'refill');assert.equal(natural.package,'refill');assert.equal(dewy.price+p.find(x=>x.id==='cpb-radiant-cushion-dewy-case').price,11550);assert.equal(natural.price+p.find(x=>x.id==='cpb-radiant-cushion-natural-case').price,11550);assert.ok(!p.find(x=>x.id==='cpb-radiant-cushion-dewy-case').compatibleWith.includes(natural.id));assert.ok(!p.find(x=>x.id==='cpb-radiant-cushion-natural-case').compatibleWith.includes(dewy.id));

const powderII=p.find(x=>x.id==='cpb-radiant-powder-foundation-ii-refill'),blanc=p.find(x=>x.id==='cpb-brightening-powder-foundation-refill');assert.equal(powderII.price+3300+550,14850);assert.equal(blanc.price+3300+550,14300);assert.equal(blanc.regulatoryClass,'JP-quasi-drug');assert.ok(blanc.shades.every(x=>x.imageType==='refill'));assert.deepEqual(Array.from(p.find(x=>x.id==='cpb-powder-foundation-brush').compatibleWith),[powderII.id,blanc.id]);

// Reconcile every page of the official CPB directory, including its cross-listed concealer.
assert.equal(cf.reconciliationStatus,'complete');
assert.equal(cf.pageCount,2);
assert.equal(cf.pagination.length,cf.pageCount);
assert.equal(cf.hasMore,false);
assert.equal(cf.pagination[0].count,cf.visibleFirstBatch);
assert.equal(cf.pagination[0].nextUrl,cf.pagination[1].url);
assert.equal(cf.pagination[1].start,8);
assert.equal(cf.pagination[1].hasMore,false);
assert.deepEqual(cf.pagination[1].sourceIds,['F04301']);
const listedCpbIds=cf.pagination.flatMap(page=>{assert.equal(page.sourceIds.length,page.count);return page.sourceIds});
assert.equal(listedCpbIds.length,cf.reportedTotal);
assert.equal(new Set(listedCpbIds).size,cf.reportedTotal);
assert.deepEqual([...listedCpbIds].sort(),cf.entries.map(e=>e.sourceId).sort());
assert.equal(complete.filter(e=>p.find(x=>x.id===e.id).category==='底妝').length,8);
assert.equal(complete.filter(e=>p.find(x=>x.id===e.id).category==='遮瑕').length,1);
for(const e of complete)for(const shade of e.shades){
 const u=new URL(shade.source);
 assert.equal(u.origin,'https://www.cledepeau-beaute.com');
 assert.equal(u.searchParams.get('pid'),e.sourceId);
 assert.equal(u.searchParams.get(`dwvar_${e.sourceId}_color`),e.sourceId==='H70201'?shade.code:shade.officialLabel);
}
for(const sourceId of ['H07901','F04301','H70201']){
 const e=complete.find(x=>x.sourceId===sourceId),x=p.find(x=>x.id===e.id);
 assert.equal(new URL(e.taiwanNameSource).hostname,'www.cledepeau-beaute.com.tw');
 assert.equal(x.price,e.price);
 assert.equal(x.volume,e.volume);
 assert.equal(x.name,e.name);
 assert.equal(x.category,e.category);
 assert.equal(x.subtype,e.subtype);
 assert.equal(x.images[0],e.officialRepresentativePhoto);
 assert.ok(!x.jan&&x.shades.every(shade=>!shade.jan));
}
assert.ok(!p.find(x=>x.id==='cpb-radiant-corrector-for-eyes').spf);
console.log('CPB directory reconciled: 9 identities across 2 batches; 8 foundations and 1 eye concealer');

// Exact directory and explicit per-shade JAN evidence for the CPB concealer range.
const cc=JSON.parse(fs.readFileSync('docs/cpb-concealer-inventory.json','utf8'));
assert.equal(cc.reconciliationStatus,'complete');
assert.equal(cc.reportedTotal,2);
assert.equal(cc.visibleFirstBatch,2);
assert.equal(cc.pageCount,1);
assert.equal(cc.hasMore,false);
assert.equal(cc.entries.length,cc.reportedTotal);
assert.equal(cc.pagination.length,cc.pageCount);
assert.equal(cc.pagination[0].count,2);
assert.equal(cc.pagination[0].hasMore,false);
assert.deepEqual(cc.pagination[0].sourceIds,['H70201','G12301']);
assert.deepEqual(cc.entries.map(e=>e.sourceId),cc.pagination[0].sourceIds);
assert.equal(cc.paginationEvidence.productNameLinkCount,2);
assert.deepEqual(cc.paginationEvidence.dataGridUrls,[]);
assert.equal(cc.paginationEvidence.viewMoreButtonCount,0);
for(const e of cc.entries){
 const x=p.find(q=>q.id===e.id);
 assert.ok(x&&x.brand===cc.brand&&x.url===e.url);
 for(const key of ['name','jp','category','subtype','price','volume'])assert.equal(x[key],e[key]);
 assert.equal(x.category,'遮瑕');
 assert.equal(x.shades.length,e.shadeCount);
 assert.equal(new Set(x.shades.map(s=>s.image)).size,e.shadeCount);
 assert.equal(x.images[0],e.officialRepresentativePhoto);
 for(const sourceShade of e.shades){
  const shade=x.shades.find(y=>y.code===sourceShade.code);
  assert.ok(shade);
  assert.equal(shade.name,sourceShade.officialLabel);
  assert.equal(shade.url,sourceShade.source);
  assert.equal(shade.image,sourceShade.image);
  assert.equal(shade.imageType,'swatch');
  assert.equal(shade.jan,sourceShade.jan);
  assert.equal(shade.janSource,sourceShade.janSource);
  const url=new URL(shade.url);
  assert.equal(url.origin,'https://www.cledepeau-beaute.com');
  assert.equal(url.searchParams.get('pid'),e.sourceId);
  assert.equal(url.searchParams.get(`dwvar_${e.sourceId}_color`),shade.code);
 }
}
const stickEntry=cc.entries.find(e=>e.sourceId==='G12301');
assert.deepEqual(stickEntry.shades.map(s=>s.code),['LO','DO','PO','NO','LP']);
assert.equal(stickEntry.janEvidence.length,5);
for(const e of stickEntry.janEvidence){
 const shade=stickEntry.shades.find(s=>s.code===e.code);
 assert.equal(shade.jan,e.jan);
 assert.equal(shade.janSource,e.janSource);
 assert.equal(e.volume,'5g');
 assert.equal(e.productName,'コレクチュールヴィサージュ n');
 assert.equal(e.extractedLabel,`カラー\n${e.code}\nサイズ\n5g`);
 assert.equal(e.extractedJanLabel,`JANコード\n${e.jan}`);
 assert.equal(e.checked,cc.verified);
 assert.match(e.janSource,/^https:\/\/www\.cosme\.com\/products\/detail\.php\?product_id=\d+$/);
}
for(const x of p.filter(x=>x.brand===cc.brand))for(const shade of x.shades)if(shade.jan){
 assert.match(shade.janSource,/^https:\/\/www\.cosme\.com\/products\/detail\.php\?product_id=\d+$/);
 assert.ok(cc.entries.some(e=>e.id===x.id&&e.janEvidence?.some(j=>j.code===shade.code&&j.jan===shade.jan&&j.janSource===shade.janSource)));
}
assert.equal(cc.accessories.length,1);
const brushEntry=cc.accessories[0],concealerBrush=p.find(x=>x.id===brushEntry.id);
assert.ok(concealerBrush&&concealerBrush.category==='彩妝工具'&&concealerBrush.subtype==='刷具');
assert.equal(concealerBrush.url,brushEntry.url);
assert.equal(concealerBrush.price,brushEntry.price);
assert.equal(concealerBrush.images[0],brushEntry.image);
assert.deepEqual(Array.from(concealerBrush.compatibleWith),['cpb-concealer-n']);
assert.equal(brushEntry.recommendationSource,stickEntry.url);
assert.equal(concealerBrush.shades.length,0);
assert.ok(!concealerBrush.jan);
console.log('CPB concealer directory reconciled: 2 products, 9 shades, 5 explicit shade JANs, 1 optional brush');

// Full official CPB directory and source snapshots, including every selected package and shade.
require('./cpb-inventory.cjs');
const purchaseGuides=vm.runInNewContext(fs.readFileSync('products.js','utf8')+'\n'+fs.readFileSync('catalog-schema.js','utf8')+'\nIPC_PURCHASE_GUIDES');
assert.equal(Object.keys(purchaseGuides).length,50);
for(const [id,guide] of Object.entries(purchaseGuides)){
 const product=p.find(x=>x.id===id);
 assert.ok(product&&['Clé de Peau Beauté','CANMAKE','FANCL'].includes(product.brand),id);
 assert.ok(guide.note&&guide.sources.includes(product.url),id);
 assert.ok(!(guide.requiredIds?.length&&guide.alternativeIds?.length),id);
 for(const relatedId of [...guide.requiredIds||[],...guide.alternativeIds||[],...guide.toolChoiceIds||[]]){
  const related=p.find(x=>x.id===relatedId);
  assert.ok(related&&related.brand===product.brand&&related.id!==id,relatedId);
  assert.ok(guide.sources.includes(related.url),relatedId);
  if(guide.requiredIds?.includes(relatedId)){
   assert.equal(related.category,'彩妝工具');
   assert.ok(related.compatibleWith?.includes(id),id+' must have official accessory compatibility');
  }else if(guide.alternativeIds?.includes(relatedId))assert.notEqual(related.package,'refill',relatedId+' must be a complete-product alternative');else{assert.equal(related.category,'彩妝工具');assert.ok(related.compatibleWith?.includes(id));}
 }
 for(const source of guide.sources)assert.match(source,/^https:\/\/www\.(?:cledepeau-beaute\.com|shiseido\.co\.jp|canmake\.com|fancl\.co\.jp)\//);
}
console.log('50 official-source purchase guides validated; required accessories and complete-product alternatives remain distinct');

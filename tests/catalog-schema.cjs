const fs=require('node:fs'),assert=require('node:assert/strict');const {p,m,make,stage,groups}=new Function(fs.readFileSync('products.js','utf8')+'\n'+fs.readFileSync('catalog-schema.js','utf8')+'\nreturn {p:products,m:IPC_METADATA,make:createCatalogMetadata,stage:stageCatalogPrices,groups:IPC_SERIES_GROUPS}')();
assert.equal(m.stats.products,739);assert.equal(m.stats.series,525);assert.equal(m.stats.groupedFamilies,136);assert.equal(m.stats.jan,135);assert.equal(m.stats.variants,p.reduce((n,x)=>n+Math.max(1,x.shades.length),0));assert.equal(m.related('curel-face-cream-40')[0].id,'curel-face-cream-70');assert.equal(m.related('ipsa-time-r-aqua-e-200').length,0);assert.equal(m.related('cream-cheek').length,0);assert.equal(m.variant('kate-lip-monster::03').jan,'4973167820193');assert.equal(m.record('cezanne-deep-moisture-hydro-mask').quantity,null);assert.equal(m.record('curel-face-cream-40').quantity.amount,40);assert.equal(m.record('cream-cheek').price.type,'brand');assert.equal(m.record('cream-cheek').price.checkedAt,'2026-12-08');assert.equal(m.record('heroine-lash-lift').lifecycle.state,'limited-marked');assert.throws(()=>make(p,[...groups,groups[0]]));assert.throws(()=>make(p,[{id:'bad',productIds:['cream-cheek','curel-face-cream-40'],review:'provisional'}]));const patch={id:'cream-cheek',expectedPrice:638,price:660,priceType:'brand',source:'https://www.canmake.com/item/detail/cream-cheek/',checkedAt:'2026-01-01',note:'Synthetic test only; not a price claim'};const changed=stage(p,[patch]);assert.equal(changed[0].price,660);assert.equal(p[0].price,638);assert.equal(changed[0].id,p[0].id);assert.equal(JSON.stringify(changed[0].shades),JSON.stringify(p[0].shades));assert.equal(changed[1],p[1]);assert.equal(make(changed).record('cream-cheek').price.checkedAt,'2026-01-01');assert.throws(()=>stage(p,[{...patch,expectedPrice:1}]));assert.throws(()=>stage(p,[patch,patch]));assert.throws(()=>stage(p,[{...patch,source:'https://example.com/'}]));assert.throws(()=>stage(p,[{...patch,checkedAt:'2026-02-30'}]));assert.throws(()=>stage(p,[{...patch,shades:[]} ]));assert.throws(()=>stage(p,[{...patch,note:''}]));assert.equal(m.variant('carecera-body-milk-200::').janSource,'https://jp.rohto.com/carecera/body-milk/');assert.equal(m.related('elixir-advanced-lotion-ii')[0].id,'elixir-advanced-lotion-ii-refill');assert.equal(m.variant('elixir-advanced-lotion-ii-refill::').janSource,'https://www.shiseido.co.jp/elixir/announcement08/');assert.equal(m.record('elixir-warm-cleanser').price.amount,2090);assert.equal(m.variant('maquillage-essence-rouge::PK700').janSource,'https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4909978237813');assert.equal(m.variant('maquillage-skin-sensor-neo::mint').jan,'4909978201227');assert.equal(m.variant('visee-nenmaku-fake-rouge-ii::BE352').janSource,'https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4971710621914');assert.equal(m.variant('esprique-lasting-serum-base::02').jan,'4971710624328');console.log('Catalog metadata and guarded price staging passed');
assert.equal(m.related('fancl-mild-cleansing-oil-120').length,9);assert.equal(m.related('fancl-black-smooth-cleansing-oil-120')[0].id,'fancl-black-smooth-cleansing-oil-refill');assert.equal(m.variant('fancl-mild-cleansing-oil-refill::').jan,'4908049688837');

assert.equal(m.cards(p).length,525);assert.equal(m.cards(p.filter(x=>x.brand==='FANCL')).length,204);assert.equal(m.related('esprique-lasting-serum-base')[0].id,'esprique-lasting-serum-base-mini');assert.equal(m.variant('esprique-lasting-serum-liquid::OC-415').jan,null);

assert.equal(m.family('esprique-aquary-skinwear-cover').productIds.length,2);assert.equal(m.cards(p.filter(x=>x.brand==='ESPRIQUE')).length,34);assert.equal(m.variant('esprique-aquary-skinwear::C10').jan,null);

assert.equal(m.variant('esprique-silky-longstay-powder::02').jan,'4971710580792');assert.equal(m.related('esprique-face-powder-compact-case').length,0);

assert.equal(m.family('esprique-w-eyebrow-pencil-refill').productIds.length,5);assert.equal(m.family('esprique-styling-eyebrow-mascara-cover').productIds.length,2);assert.equal(m.cards(p.filter(x=>x.brand==='ESPRIQUE'&&x.category==='眉妝')).length,2);assert.equal(m.variant('esprique-w-eyebrow-pencil-refill::BR301').jan,null);

assert.equal(m.cards(p.filter(x=>x.brand==='ESPRIQUE'&&x.category==='眼線')).length,2);assert.equal(m.cards(p.filter(x=>x.brand==='ESPRIQUE'&&x.category==='睫毛膏')).length,1);assert.equal(m.variant('esprique-full-impression-mascara::BK001').jan,null);

assert.equal(m.cards(p.filter(x=>x.brand==='ESPRIQUE'&&x.category==='唇彩')).length,5);assert.equal(m.variant('esprique-prime-tint-rouge::BE850').jan,null);

assert.equal(m.family('esprique-aquary-skinwear-kit-2').productIds.length,1);assert.equal(m.family('esprique-melty-serum-glow-powder-kit-ii').productIds.length,1);

assert.equal(m.family('fancl-mild-cleansing-oil-120').productIds.length,10);assert.equal(m.family('fancl-black-smooth-cleansing-oil-120').productIds.length,8);assert.equal(m.family('fancl-pure-moist-foaming-wash-150').productIds.length,5);assert.equal(m.variant('fancl-mild-cleansing-oil-refill-double::').jan,null);

assert.equal(m.family('fancl-rich-moisture-washing-powder-50').productIds.length,3);assert.equal(m.family('fancl-deep-clear-washing-powder-z-30').productIds.length,2);assert.equal(m.variant('fancl-mud-gel-wash-double::').jan,null);

assert.equal(m.family('fancl-moist-refine-lotion-i-30').productIds.length,6);assert.equal(m.family('fancl-moist-refine-emulsion-ii-30').productIds.length,6);assert.ok(m.family('fancl-moist-refine-lotion-i-30').id!==m.family('fancl-moist-refine-emulsion-i-30').id);assert.equal(m.variant('fancl-moist-refine-lotion-ii-triple::').jan,null);

assert.equal(m.family('fancl-enrich-plus-lotion-i-30').productIds.length,6);assert.equal(m.family('fancl-brightening-emulsion-ii-30').productIds.length,6);assert.equal(m.family('fancl-brightening-essence-18').productIds.length,2);

assert.equal(m.family('fancl-acne-care-lotion-30').productIds.length,3);assert.equal(m.family('fancl-acne-care-total-set').productIds.length,1);assert.equal(m.family('fancl-bc-lotion').productIds.length,1);

assert.equal(m.family('fancl-fdr-sensitive-lotion-3pack').productIds.length,2);assert.equal(m.family('fancl-toiro-balancing-milk-standard').productIds.length,2);assert.ok(m.family('fancl-toiro-balancing-milk-standard').id!==m.family('fancl-toiro-vitalizing-milk-standard').id);assert.equal(m.family('fancl-fdr-sensitive-trial-kit').productIds.length,1);

assert.equal(m.cards(p.filter(x=>x.brand==='Clé de Peau Beauté')).length,117);assert.equal(m.related('cpb-correcting-cream-veil-n')[0].id,'cpb-correcting-cream-veil-n-holiday-2026');assert.equal(m.stats.variants,1317);

assert.equal(m.variant('cpb-radiant-cream-foundation-n::O00').jan,null);assert.equal(m.family('cpb-radiant-fluid-foundation-natural').productIds.length,1);

assert.equal(m.variant('cpb-radiant-cushion-dewy-refill::O10').jan,null);assert.equal(m.family('cpb-radiant-cushion-natural-case').productIds.length,1);

// Natural, Matte, and the luxury cream retain independent shopping identities.
assert.notEqual(m.family('cpb-radiant-fluid-foundation-natural').id,m.family('cpb-radiant-fluid-foundation-matte').id);
assert.notEqual(m.family('cpb-radiant-cream-foundation-n').id,m.family('cpb-the-foundation-n').id);
for(const id of ['cpb-the-foundation-n','cpb-radiant-fluid-foundation-matte','cpb-radiant-corrector-for-eyes']){
  assert.deepEqual(m.family(id).productIds,[id]);
  for(const shade of p.find(x=>x.id===id).shades)assert.equal(m.variant(id+'::'+shade.code).jan,null);
}
console.log('New CPB variants retain separate product identities and unverified JANs');

assert.notEqual(m.family('cpb-concealer-n').id,m.family('cpb-radiant-corrector-for-eyes').id);
assert.deepEqual(m.family('cpb-concealer-n').productIds,['cpb-concealer-n']);
assert.deepEqual(m.family('cpb-concealer-brush-n').productIds,['cpb-concealer-brush-n']);
assert.equal(m.related('cpb-concealer-n').length,0);
assert.ok(m.variant('cpb-concealer-n::LO'));
assert.ok(m.variant('cpb-radiant-corrector-for-eyes::LO'));
assert.ok(m.variant('cpb-concealer-brush-n::'));
console.log('Concealer and accessory remain separate purchase families');

for(const [code,jan] of Object.entries({LO:'4514254105399',DO:'4514254105832',PO:'4514254105887',NO:'4514254105894',LP:'4514254105917'})){
 const variant=m.variant('cpb-concealer-n::'+code);
 assert.equal(variant.jan,jan);
 assert.match(variant.janSource,/^https:\/\/www\.cosme\.com\/products\/detail\.php\?product_id=\d+$/);
}
assert.equal(m.variant('cpb-concealer-brush-n::').jan,null);

// Families may share shade codes while retaining exact product and price identities.
const hydrationFamily=['cpb-skincare-h725-170ml','cpb-skincare-h725-170ml-refill','cpb-skincare-h725-75ml','cpb-skincare-4514254253922-170ml'];
assert.deepEqual(new Set(m.family(hydrationFamily[0]).productIds),new Set(hydrationFamily));
assert.equal(m.cards(p.filter(x=>hydrationFamily.includes(x.id))).length,1);
for(const [id,price,amount] of [[hydrationFamily[0],14300,170],[hydrationFamily[1],13200,170],[hydrationFamily[2],6600,75],[hydrationFamily[3],14300,170]]){
 assert.equal(m.record(id).price.amount,price);
 assert.equal(m.record(id).quantity.amount,amount);
 assert.equal(m.variant(id+'::').productId,id);
 assert.equal(m.variant(id+'::').jan,null);
}
assert.equal(m.variant(hydrationFamily[3]+'::').limited,true);
const powderFamily=['cpb-translucent-loose-powder-n-m','cpb-translucent-loose-powder-n-m-refill','cpb-translucent-loose-powder-n-m-mini'];
assert.deepEqual(new Set(m.family(powderFamily[0]).productIds),new Set(powderFamily));
assert.equal(m.cards(p.filter(x=>powderFamily.includes(x.id))).length,1);
assert.equal(m.record(powderFamily[0]).quantity.amount,24);
assert.equal(m.record(powderFamily[1]).price.amount,9900);
assert.equal(m.record(powderFamily[2]).quantity.amount,8);
for(const id of powderFamily)assert.equal(m.variant(id+'::2').productId,id);
const liquidLinerFamily=['cpb-intensifying-liquid-eyeliner','cpb-intensifying-liquid-eyeliner-brush-refill','cpb-intensifying-liquid-eyeliner-tip-refill'];
assert.deepEqual(new Set(m.family(liquidLinerFamily[0]).productIds),new Set(liquidLinerFamily));
for(const id of liquidLinerFamily){
 assert.equal(m.variant(id+'::2').productId,id);
 assert.notEqual(m.family(id).id,m.family('cpb-eyeliner-pencil-refill').id);
 assert.notEqual(m.family(id).id,m.family('cpb-eyeliner-pencil-holder').id);
}
assert.equal(m.record(liquidLinerFamily[0]).quantity.amount,0.8);
assert.equal(m.record(liquidLinerFamily[1]).quantity.amount,0.4);
assert.equal(m.record(liquidLinerFamily[2]).quantity.amount,0.4);
assert.equal(m.variant('cpb-lip-glorifier-n::ニュートラルピンク').shadeCode,'ニュートラルピンク');
assert.equal(m.variant('cpb-lip-glorifier-n::4'),undefined);
assert.equal(m.variant('cpb-lip-glorifier-n::ニュートラルピンク').jan,null);
assert.deepEqual(new Set(m.family('cpb-eye-color-quad-refill').productIds),new Set(['cpb-eye-color-quad-refill','cpb-eye-color-quad-holiday-2026']));
assert.notEqual(m.family('cpb-eye-color-quad-refill').id,m.family('cpb-eye-color-quad-case').id);
console.log('CPB skincare, powder, lip, and eye families retain separate shopping keys');

const reversedHydration=m.cards(p.filter(x=>hydrationFamily.includes(x.id)).sort((a,b)=>a.price-b.price));
assert.equal(reversedHydration[0].p.id,hydrationFamily[0]);
assert.equal(m.family('marshmallow-finish-powder').productIds.length,3);
assert.equal(m.family('fit-glow-cushion-refill').productIds.length,2);
assert.equal(m.record('fancl-mud-gel-wash-triple').quantity.amount,360);
assert.ok(!m.record('fancl-mud-gel-wash-triple').flags.includes('quantity-unavailable'));
assert.ok(!m.record('marshmallow-finish-powder-puff').flags.includes('quantity-unavailable'));
assert.equal(m.variant('cream-cheek::21').quantity.amount,2.4);
assert.equal(m.variant('cream-cheek::23').quantity.amount,2.2);
console.log('Stable family representative, real per-shade capacities and correct quantity-gap types passed');

// A hair brush has no net cosmetic quantity; its explicit not-applicable status is not a missing-capacity claim.
for(const id of ['fancl-3930-01','fancl-3930-02'])assert.ok(!m.record(id).flags.includes('quantity-unavailable'));

const fs=require('node:fs'),assert=require('node:assert/strict');const source=['products.js','discovery.js','catalog.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');const c=new Function(source+'\nreturn IPC_CATALOG')();assert.equal(c.stats.products,739);assert.equal(c.stats.shades,774);assert.equal(c.stats.jan,135);assert.equal(c.stats.brands,26);assert.equal(c.stats.discovery,0);assert.equal(c.select({brand:'CANMAKE'}).length,91);assert.equal(c.select({query:'Ｓｕｐｅｒ Ｓｌｉｍ'}).length,1);assert.equal(c.select({brand:'unknown'}).length,0);assert.equal(c.select({favorites:new Set(['cream-cheek'])})[0].id,'cream-cheek');assert.equal(c.findJan('４９７３１６７８２０１９３').p.id,'kate-lip-monster');assert.equal(c.resolve('creamy-touch-liner','02').index,1);assert.equal(c.resolve('creamy-touch-liner','unknown'),null);assert.ok(!c.keyValid('cream-cheek::unknown'));assert.ok(c.keyValid('cream-cheek::16'));assert.equal(c.select({sort:'asc'})[0].price,110);assert.equal(c.select({listed:new Set(['cream-cheek'])}).length,1);assert.equal(c.findJan('4987241199921').p.id,'obagi-c5');assert.equal(c.findJan('4987241190867').p.id,'skin-aqua-gel-140');assert.equal(c.select({brand:'Obagi'}).length,8);assert.equal(c.findJan('4987107626875').p.id,'minon-acne-lotion-refill');assert.equal(c.findJan('4987241192687').p.id,'carecera-body-milk-400');assert.equal(c.select({brand:'MINON'}).length,3);assert.equal(c.select({brand:'CareCera'}).length,5);assert.equal(c.findJan('4901872976928').p.id,'elixir-advanced-lotion-ii-refill');assert.equal(c.findJan('4901872976997').p.id,'elixir-advanced-emulsion-iii-refill');assert.equal(c.select({brand:'ELIXIR'}).length,16);assert.equal(c.select({brand:'ELIXIR',package:'refill'}).length,7);assert.equal(c.findJan('4909978237837').p.id,'maquillage-essence-rouge');assert.equal(c.findJan('4909978237837').index,2);assert.equal(c.findJan('4909978201227').index,2);assert.equal(c.findJan('4909978146207').p.id,'integrate-suppin-tone-up-uv');assert.equal(c.select({category:'底妝'}).length,44);assert.equal(c.findJan('4971710621914').p.id,'visee-nenmaku-fake-rouge-ii');assert.equal(c.findJan('4971710621914').index,1);assert.equal(c.findJan('4971710624328').index,1);assert.equal(c.findJan('4971710642612').p.id,'fasio-mascara-base-clear');assert.equal(c.select({brand:'FASIO'}).length,3);console.log('37 catalog-domain assertions passed');
assert.equal(c.select({brand:'FANCL'}).length,326);assert.equal(c.findJan('4908049688837').p.id,'fancl-mild-cleansing-oil-refill');assert.equal(c.findJan('4908049688943').p.id,'fancl-black-smooth-cleansing-oil-120');

assert.equal(c.select({category:'粉底'}).length,23);assert.equal(c.select({category:'面膜'}).length,15);assert.equal(c.select({category:'口紅'}).length,19);assert.ok(!c.select({category:'口紅'}).some(p=>p.id==='cezanne-watery-tint-lip'));assert.equal(c.resolve('esprique-lasting-serum-liquid','OC-415').index,6);

assert.equal(c.resolve('esprique-aquary-skinwear','C20').index,3);assert.equal(c.resolve('esprique-aquary-skinwear-cover','00').index,0);assert.equal(c.resolve('esprique-speed-finish-serum-bb-natural','').p.shades.length,0);assert.ok(!c.get('esprique-syncro-fit-liquid-uv'));

assert.equal(c.findJan('4971710580785').p.id,'esprique-silky-longstay-powder');assert.equal(c.findJan('4971710580785').index,1);assert.equal(c.findJan('4971710292992').p.id,'esprique-multi-cover-concealer');assert.equal(c.findJan('4971710637243').p.id,'esprique-aquary-skinwear-case-b');assert.equal(c.select({brand:'ESPRIQUE',category:'彩妝工具'}).length,10);

assert.equal(c.select({brand:'ESPRIQUE',category:'眉妝'}).length,7);assert.equal(c.select({brand:'ESPRIQUE',category:'眉妝',package:'refill'}).length,3);assert.equal(c.resolve('esprique-w-eyebrow-pencil-refill','BR301').index,2);assert.equal(c.resolve('esprique-styling-eyebrow-mascara-cover','BR31c').index,1);

assert.equal(c.select({brand:'ESPRIQUE',category:'眼影'}).length,1);assert.equal(c.select({brand:'ESPRIQUE',category:'眼線'}).length,4);assert.equal(c.select({brand:'ESPRIQUE',category:'睫毛膏'}).length,2);assert.equal(c.resolve('esprique-beautiful-stay-liquid-liner-refill','BR302').index,3);assert.equal(c.resolve('esprique-full-impression-mascara','BK001').index,0);

assert.equal(c.select({brand:'ESPRIQUE',category:'唇彩'}).length,5);assert.equal(c.select({brand:'ESPRIQUE',category:'口紅'}).length,2);assert.equal(c.select({brand:'ESPRIQUE',category:'唇彩',subtype:'唇釉'}).length,2);assert.equal(c.select({brand:'ESPRIQUE',category:'唇彩',subtype:'唇蜜'}).length,1);assert.equal(c.resolve('esprique-prime-tint-rouge','BE850').index,9);assert.equal(c.resolve('esprique-prime-tint-rouge','PK850'),null);

assert.equal(c.select({brand:'ESPRIQUE'}).length,45);assert.equal(c.resolve('esprique-purely-veil-cheek','RO-7c').index,6);assert.equal(c.get('esprique-melty-serum-glow-powder-kit-ii').officialShopStatus,'unavailable');

assert.equal(c.select({brand:'FANCL',subtype:'卸妝'}).length,22);assert.equal(c.get('fancl-mild-cleansing-oil-sachets').price,583);assert.equal(c.get('fancl-pure-moist-foaming-wash-kit').netQuantity,410);assert.ok(c.get('fancl-black-smooth-cleansing-oil-limited-140').limited);

assert.equal(c.findJan('4908049697792').p.id,'fancl-skin-conditioning-black-smooth-90');assert.equal(c.findJan('4908049587598').p.id,'fancl-mud-gel-wash-120');assert.equal(c.get('fancl-deep-clear-washing-powder-z-30').salePrice,2057);

assert.equal(c.select({brand:'FANCL',subtype:'化妝水'}).length,34);assert.equal(c.select({brand:'FANCL',subtype:'乳液'}).length,30);assert.equal(c.select({brand:'FANCL',category:'彩妝工具'}).length,47);assert.equal(c.get('fancl-moist-refine-lotion-ii-triple').netQuantity,90);assert.equal(c.get('fancl-foaming-ball').price,110);

assert.equal(c.select({brand:'FANCL',category:'面膜'}).length,10);assert.equal(c.get('fancl-brightening-mask-6').volume,'21 mL × 6 片');assert.equal(c.get('fancl-brightening-cream-extra-moist-30').limited,true);assert.equal(c.get('fancl-enrich-plus-lotion-ii-triple').price,5280);

assert.equal(c.get('fancl-acne-care-gel-emulsion-18').volume,'18 g');assert.equal(c.get('fancl-acne-care-total-set').price,6820);assert.equal(c.get('fancl-bc-night-intensive-cream').price,9428);

assert.equal(c.get('fancl-fdr-sensitive-lotion-3pack').volume,'10 mL × 3');assert.equal(c.get('fancl-fdr-sensitive-lotion-6pack').netQuantity,60);assert.equal(c.get('fancl-fdr-sensitive-trial-kit').onlineOnly,true);assert.equal(c.get('fancl-toiro-balancing-milk-refill').volume,'60 g');assert.equal(c.select({brand:'FANCL',category:'防曬'}).length,5);assert.equal(c.select({brand:'FANCL',package:'refill',query:'TOIRO'}).length,4);

assert.equal(c.select({brand:'Clé de Peau Beauté',query:'隔離'}).length,6);assert.equal(c.findJan('4514254212066').p.id,'cpb-correcting-cream-veil-n');assert.equal(c.findJan('4514254253946').p.id,'cpb-correcting-cream-veil-n-holiday-2026');assert.equal(c.select({query:'CPB 造光霜'}).length,2);

assert.equal(c.select({brand:'Clé de Peau Beauté',category:'粉底'}).length,8);assert.equal(c.resolve('cpb-radiant-cream-foundation-n','O40').p.shades.length,8);assert.equal(c.resolve('cpb-radiant-fluid-foundation-natural','BO20').index,7);assert.equal(c.resolve('cpb-radiant-fluid-foundation-natural','O50'),null);

assert.equal(c.select({brand:'Clé de Peau Beauté',category:'彩妝工具'}).length,32);assert.equal(c.select({brand:'Clé de Peau Beauté',package:'refill'}).length,42);assert.equal(c.resolve('cpb-radiant-cushion-dewy-refill','PO10').index,5);

assert.equal(c.resolve('cpb-brightening-powder-foundation-refill','BO20').index,5);assert.equal(c.resolve('cpb-radiant-powder-foundation-ii-refill','PO00'),null);

// The eye corrector is cross-listed by the brand, but is not a full-face foundation.
assert.equal(c.select({brand:'Clé de Peau Beauté'}).length,168);
assert.deepEqual(c.get('cpb-the-foundation-n').shades.map(s=>s.code),['O00','O10','O20','O30','PO00','PO10','BO20']);
assert.equal(c.resolve('cpb-the-foundation-n','O40'),null);
assert.equal(c.resolve('cpb-radiant-fluid-foundation-matte','O40').index,4);
assert.equal(c.get('cpb-radiant-fluid-foundation-matte').shades.length,8);
assert.deepEqual(c.get('cpb-radiant-corrector-for-eyes').shades.map(s=>s.code),['LO','NO','PO','M']);
assert.equal(c.resolve('cpb-radiant-corrector-for-eyes','LO').index,0);
assert.equal(c.resolve('cpb-radiant-corrector-for-eyes','O00'),null);
assert.ok(c.select({category:'遮瑕'}).some(p=>p.id==='cpb-radiant-corrector-for-eyes'));
assert.ok(!c.select({category:'粉底'}).some(p=>p.id==='cpb-radiant-corrector-for-eyes'));
assert.equal(c.get('cpb-radiant-corrector-for-eyes').name,'光采飾妍筆');
console.log('CPB foundation and eye-concealer classification passed');

// Concealer codes overlap between formulas; they must resolve within their own product.
assert.equal(c.select({brand:'Clé de Peau Beauté',category:'遮瑕'}).length,2);
const stick=c.get('cpb-concealer-n'),concealerBrush=c.get('cpb-concealer-brush-n');
assert.equal(stick.name,'奢潤光采無瑕膏');
assert.equal(stick.category,'遮瑕');
assert.equal(stick.subtype,'遮瑕棒');
assert.deepEqual(stick.shades.map(s=>s.code),['LO','DO','PO','NO','LP']);
assert.equal(c.resolve(stick.id,'LP').index,4);
assert.equal(c.resolve(stick.id,'M'),null);
assert.equal(c.resolve('cpb-radiant-corrector-for-eyes','LP'),null);
assert.ok(c.keyValid(stick.id+'::LO'));
assert.ok(c.keyValid('cpb-radiant-corrector-for-eyes::LO'));
assert.ok(!c.select({category:'粉底'}).some(p=>p.id===stick.id));
assert.equal(concealerBrush.category,'彩妝工具');
assert.equal(concealerBrush.shades.length,0);
assert.deepEqual(concealerBrush.compatibleWith,[stick.id]);
console.log('CPB stick/liquid concealer identities and optional brush classification passed');

const stickJans={LO:'4514254105399',DO:'4514254105832',PO:'4514254105887',NO:'4514254105894',LP:'4514254105917'};
for(const [code,jan] of Object.entries(stickJans)){
 const match=c.findJan(jan);
 assert.equal(match.p.id,'cpb-concealer-n');
 assert.equal(match.p.shades[match.index].code,code);
}
console.log('Five independently sourced concealer JANs resolve to exact shades');

// Broad CPB release: exact Japanese shade identifiers and independent order units.
const lipGlorifier=c.get('cpb-lip-glorifier-n');
assert.deepEqual(lipGlorifier.shades.map(s=>s.code),['1','2','3','ニュートラルピンク']);
assert.equal(c.resolve(lipGlorifier.id,'ニュートラルピンク').index,3);
assert.equal(c.resolve(lipGlorifier.id,'4'),null);
assert.ok(c.keyValid(lipGlorifier.id+'::ニュートラルピンク'));
assert.ok(!c.keyValid(lipGlorifier.id+'::4'));
assert.equal(c.findJan('4514254121474'),null); // An image filename is not JAN evidence.
const eyeIds=['cpb-eye-color-quad-holiday-2026','cpb-intensifying-liquid-eyeliner','cpb-eye-color-solo-refill','cpb-intensifying-liquid-eyeliner-tip-refill','cpb-perfect-lash-mascara','cpb-eye-color-quad-refill','cpb-eyebrow-pencil-refill','cpb-eyeliner-pencil-refill','cpb-intensifying-liquid-eyeliner-brush-refill'];
const eyeShades=eyeIds.flatMap(id=>c.get(id).shades);
assert.equal(eyeShades.length,35);
assert.equal(eyeShades.filter(s=>s.productPhoto&&s.imageType==='swatch'&&s.productPhoto!==s.image).length,35);
for(const id of eyeIds){
 const product=c.get(id);
 assert.equal(product.images[0],product.shades.find(s=>s.code===product.representativeShade).productPhoto);
}
const pencil203=c.resolve('cpb-eyeliner-pencil-refill','203');
assert.match(pencil203.p.shades[pencil203.index].image,/product-detail-cmk-pic-5b-203-0003\.png/);
assert.match(pencil203.p.shades[pencil203.index].productPhoto,/product-detail-625501-4514254212479_1\.png/);
assert.deepEqual(c.get('cpb-eyeliner-pencil-holder').compatibleWith,['cpb-eyeliner-pencil-refill']);
assert.deepEqual(c.get('cpb-eyebrow-pencil-holder').compatibleWith,['cpb-eyebrow-pencil-refill']);
assert.ok(!c.get('cpb-cream-powder-foundation-sponge').compatibleWith);
assert.equal(c.get('cpb-eye-color-quad-holiday-2026').package,'standard');
assert.equal(c.get('cpb-eye-color-quad-holiday-2026').price,10340);
assert.equal(c.get('cpb-eye-color-quad-refill').package,'refill');
assert.equal(c.get('cpb-eye-color-quad-refill').price+c.get('cpb-eye-color-quad-case').price,10340);
console.log('Broad CPB shade identifiers, 35 selected-shade photos, and separate tools passed');

assert.equal(c.matchShade(c.get('cpb-lip-glorifier-n'),'ニュートラルピンク'),'ニュートラルピンク');
assert.equal(c.matchShade(c.get('cpb-lip-glorifier-n'),'CPB ニュートラルピンク'),'ニュートラルピンク');
assert.equal(c.matchShade(c.get('cpb-lip-glorifier-n'),'粉漾'),undefined);
assert.equal(c.matchShade(c.get('cpb-lip-glorifier-n'),'1 2'),undefined);
assert.equal(c.matchShade(c.get('kate-lip-monster'),'4973167820193'),'03');
console.log('Exact shade selection and ambiguous-query protection passed');

// Aggregate foundation filters include source-specific FANCL cream and powder formats.
for(const id of ['fancl-3913b','fancl-3700a','fancl-3209a'])assert.ok(c.select({category:'粉底'}).some(p=>p.id===id),id);
assert.ok(!c.select({category:'粉底'}).some(p=>p.id==='fancl-3217-01'),'A separately sold powder case is not foundation');

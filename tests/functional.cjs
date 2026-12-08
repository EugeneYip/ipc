const fs=require('node:fs'),assert=require('node:assert/strict');const data=fs.readFileSync('products.js','utf8'),app=fs.readFileSync('discovery.js','utf8')+'\n'+fs.readFileSync('stores.js','utf8')+'\n'+fs.readFileSync('catalog.js','utf8')+'\n'+fs.readFileSync('awards-data.js','utf8')+'\n'+fs.readFileSync('awards.js','utf8')+'\n'+fs.readFileSync('retail-plan.js','utf8')+'\n'+fs.readFileSync('catalog-schema.js','utf8')+'\n'+fs.readFileSync('catalog-media.js','utf8')+'\n'+fs.readFileSync('app-state.js','utf8')+'\n'+fs.readFileSync('app.js','utf8');const makeNode=()=>({value:'',innerHTML:'',textContent:'',open:false,isConnected:true,handlers:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},querySelectorAll(){return []},querySelector(){return null},addEventListener(k,f){this.handlers[k]=f},showModal(){this.open=true},close(){this.open=false;this.handlers.close?.()},focus(){}});const map=new Map(),store=new Map(),doc={getElementById(id){if(!map.has(id))map.set(id,makeNode());return map.get(id)},body:makeNode(),activeElement:makeNode()},localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};const run=new Function('document','localStorage','navigator','location','setTimeout','clearTimeout',data+'\n'+app+'\nreturn {products,render,visible:()=>visible,showProduct,add,entries,drawCart,toggleFav,setFav,favorites,cleanState,assignVisit,plan:()=>visitPlan,addVisit:(name,retailer)=>{visitPlan=IPC_PLANNER.addStop(visitPlan,name,retailer);save()},setDisplayMode,matchingDiscovery,setCustomPrice,effectivePrice,findJan,validJan,unitPrice,cleanObservations,saveObservation,staffText,observations:()=>observations,setShop:s=>{activeShop=s;drawShop();render()},selectShade:n=>{shade=n;drawProduct()}};');const a=run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{});assert.equal(a.visible().length,a.products.length);doc.getElementById('brand').value='CEZANNE';a.render();assert.equal(a.visible().length,a.products.filter(p=>p.brand==='CEZANNE').length);doc.getElementById('brand').value='肌研';a.render();assert.equal(a.visible().length,12);doc.getElementById('package').value='refill';a.render();assert.equal(a.visible().length,5);doc.getElementById('package').value='';doc.getElementById('subtype').value='化妝水';a.render();assert.equal(a.visible().length,7);doc.getElementById('subtype').value='';doc.getElementById('brand').value='';doc.getElementById('category').value='遮瑕';a.render();assert.ok(a.visible().every(p=>p.category==='遮瑕'));doc.getElementById('category').value='';doc.getElementById('search').value='Ｓｕｐｅｒ Ｓｌｉｍ';a.render();assert.equal(a.visible()[0].id,'cezanne-super-slim-eyebrow');doc.getElementById('search').value='';a.render();a.showProduct('cream-cheek');a.selectShade(1);a.add();a.add();assert.equal(a.entries()[0].qty,2);assert.equal(doc.getElementById('total').textContent,'¥1,276');a.drawCart();const c=doc.getElementById('cartContent');c.handlers.change({target:{id:'budget',value:'1000',dataset:{}}});assert.ok(c.innerHTML.includes('超出預算 ¥276'));c.handlers.change({target:{dataset:{purchased:'cream-cheek::16'},checked:true}});assert.ok(c.innerHTML.includes('尚未購買：¥0'));a.add();a.drawCart();assert.ok(c.innerHTML.includes('尚未購買：¥638'));const backup=a.cleanState({schema:1,favorites:['cream-cheek','unknown'],cart:{'cream-cheek::16':2,'cream-cheek::bad':3,'cream-cheek::':2},purchased:{'cream-cheek::16':true},budget:1000});assert.equal(backup.dropped,3);assert.equal(Object.keys(backup.cart).length,1);assert.throws(()=>a.cleanState({schema:2}));assert.equal(run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{}).entries()[0].qty,3);a.setShop('tokyo');doc.getElementById('listedOnly').checked=true;a.render();assert.equal(a.visible().length,10);a.setShop('osaka');assert.equal(a.visible().length,a.products.length);const key='cream-cheek::16',o={store:'@cosme TOKYO',price:600,trial:'已試用',note:'試色',date:'2026-12-06T00:00:00Z'};assert.ok(a.saveObservation(key,o));assert.equal(a.observations()[key][0].price,600);assert.ok(!a.saveObservation('invalid',o));assert.ok(!a.saveObservation(key,{...o,price:-1}));assert.equal(run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{}).observations()[key][0].note,'試色');assert.ok(a.staffText(a.products[0],a.products[0].shades[1]).includes('[16]'));assert.equal(Object.keys(a.cleanState({schema:1,favorites:[],cart:{},purchased:{},budget:0,observations:{[key]:[o]}}).observations).length,1);assert.equal(a.findJan('４９０１３０１２３６２１０').p.id,'curel-face-cream-40');assert.equal(a.findJan('4973167820193').index,1);assert.ok(!a.validJan('4973167820194'));assert.equal(a.findJan('4901301236217'),null);assert.equal(a.unitPrice(a.findJan('4901301236210').p),'約 ¥7,425 / 100 g');doc.getElementById('priceBand').value='high';a.render();assert.equal(a.visible().length,153);assert.ok(a.visible().every(x=>x.price>=6000));doc.getElementById('priceBand').value='';a.render();assert.equal(a.findJan('4901433127233').p.id,'heroine-long-up-wp-n');assert.equal(a.findJan('4901433127257').index,2);assert.equal(a.findJan('4901433081641').p.id,'heroine-speedy-remover');assert.equal(a.products.find(p=>p.id==='opera-lip-tint-n').shades.length,9);assert.ok(a.products.find(p=>p.id==='heroine-lash-lift').limited);assert.equal(a.products.length,739);assert.equal(a.products.find(x=>x.id==='creamy-touch-liner').shades.length,11);assert.equal(a.matchingDiscovery().length,0);doc.getElementById('search').value='ゴクブト';a.render();assert.equal(a.visible().length,1);assert.equal(a.matchingDiscovery().length,0);doc.getElementById('search').value='';a.render();assert.ok(a.setCustomPrice(key,'550'));assert.equal(a.effectivePrice(a.entries()[0]),550);a.drawCart();assert.ok(c.innerHTML.includes('¥1,650'));assert.ok(!a.setCustomPrice(key,'-1'));assert.equal(run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{}).effectivePrice(a.entries()[0]),550);assert.equal(a.cleanState({schema:1,favorites:[],cart:{[key]:3},purchased:{},budget:0,customPrices:{[key]:550,unknown:1}}).customPrices[key],550);assert.ok(a.setCustomPrice(key,''));assert.equal(a.effectivePrice(a.entries()[0]),638);a.setDisplayMode('list');assert.ok(!doc.getElementById('grid').innerHTML.includes('<img'));assert.ok(doc.getElementById('grid').innerHTML.includes('クリームチーク'));a.setDisplayMode('grid');assert.ok(doc.getElementById('grid').innerHTML.includes('<img'));assert.equal(a.findJan('4901301236197').p.id,'curel-lotion-ii');assert.equal(a.findJan('4901301379924').p.id,'curel-deep-moisture-spray-250');doc.getElementById('awardYear').value='2026';a.render();assert.equal(a.visible().length,3);assert.equal(a.matchingDiscovery().length,0);doc.getElementById('awardKind').value='store';a.render();assert.equal(a.visible().length,2);assert.ok(a.visible().every(p=>p.brand==='DECORTÉ'));doc.getElementById('awardYear').value='2020';a.render();assert.equal(a.visible().length,0);doc.getElementById('awardYear').value='';doc.getElementById('awardKind').value='';a.render();assert.equal(a.visible().length,739);a.showProduct('ipsa-time-r-aqua-e-200');assert.ok(doc.getElementById('productContent').innerHTML.includes('2026 最佳化妝水 第2名'));assert.ok(!doc.getElementById('productContent').innerHTML.includes('2022 殿堂入選'));a.addVisit('@cosme TOKYO','cosme');assert.ok(a.assignVisit(key,'visit-1'));assert.equal(a.plan().assignments[key],'visit-1');assert.ok(!a.assignVisit(key,'missing'));assert.equal(run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{}).plan().assignments[key],'visit-1');assert.equal(a.cleanState({schema:1,favorites:[],cart:{[key]:3},purchased:{},budget:0,visitPlan:a.plan()}).visitPlan.stops.length,1);assert.equal(a.cleanState({schema:1,favorites:[],cart:{},purchased:{},budget:0,visitPlan:a.plan()}).visitPlan.assignments[key],undefined);a.drawCart();assert.ok(c.innerHTML.includes('計畫購買門市'));a.showProduct('curel-face-cream-40');assert.ok(doc.getElementById('productContent').innerHTML.includes('curel-face-cream-70'));assert.ok(doc.getElementById('productContent').innerHTML.includes('<dt>獨立價格查核日期</dt><dd>2026-12-08</dd>'));assert.match(doc.getElementById('productContent').innerHTML,/<a class="small" href="https:\/\/www\.kao-kirei\.com\/ja\/item\/kbb\/curel\/4901301236210\/"[^>]*>參考價來源/);console.log('IPC functional checks passed (DOM stub)');
a.showProduct('esprique-aquary-skinwear-cover','02');assert.ok(doc.getElementById('productContent').innerHTML.includes('MLYL002_main.png'));a.showProduct('esprique-aquary-skinwear','C20');assert.equal(doc.getElementById('productContent').innerHTML.match(/<div class="gallery">[\s\S]*?<img\b[^>]*src="([^"]+)"/)[1],'https://maison.kose.co.jp/img/goods/L/MLYE020_main.png');assert.ok(doc.getElementById('productContent').innerHTML.includes('<div class="caption">官方色號商品照'));a.add();assert.ok(a.entries().some(x=>x.key==='esprique-aquary-skinwear::C20'));

a.showProduct('esprique-silky-longstay-powder','02');assert.ok(doc.getElementById('productContent').innerHTML.includes('MLDE002_main.png'));assert.ok(doc.getElementById('productContent').innerHTML.includes('esprique-face-powder-compact-case'));a.showProduct('esprique-face-powder-compact-case');assert.ok(doc.getElementById('productContent').innerHTML.includes('esprique-silky-longstay-powder'));

a.showProduct('esprique-w-eyebrow-pencil-powder','BR300');assert.ok(doc.getElementById('productContent').innerHTML.includes('MHOG300_main.png'));assert.ok(doc.getElementById('productContent').innerHTML.includes('esprique-w-eyebrow-powder-refill'));a.showProduct('esprique-w-eyebrow-liquid-refill','BR301');assert.ok(doc.getElementById('productContent').innerHTML.includes('共用商品照'));a.add();assert.ok(a.entries().some(x=>x.key==='esprique-w-eyebrow-liquid-refill::BR301'));

a.showProduct('esprique-mellow-feeling-eyes','BR372');assert.ok(doc.getElementById('productContent').innerHTML.includes('MHYU372_main.png'));a.showProduct('esprique-beautiful-stay-liquid-liner-refill','BR302');assert.ok(doc.getElementById('productContent').innerHTML.includes('官方包裝參考圖'));a.add();assert.ok(a.entries().some(x=>x.key==='esprique-beautiful-stay-liquid-liner-refill::BR302'));

a.showProduct('esprique-vinyl-glow-rouge','SP002');assert.equal(doc.getElementById('productContent').innerHTML.match(/<div class="gallery">[\s\S]*?<img\b[^>]*src="([^"]+)"/)[1],'https://maison.kose.co.jp/img/goods/L/MHOR002_main.png');assert.ok(doc.getElementById('productContent').innerHTML.includes('<div class="caption">官方色號商品照'));assert.ok(doc.getElementById('productContent').innerHTML.includes('Lip_02.jpg'));a.showProduct('esprique-prime-tint-rouge','BE850');assert.ok(doc.getElementById('productContent').innerHTML.includes('MHVL850_main.png'));a.add();assert.ok(a.entries().some(x=>x.key==='esprique-prime-tint-rouge::BE850'));

a.showProduct('esprique-purely-veil-cheek','PK-2c');assert.ok(doc.getElementById('productContent').innerHTML.includes('MHCQ002_main.png'));assert.ok(doc.getElementById('productContent').innerHTML.includes('esprique-face-color-case'));a.showProduct('esprique-melty-serum-glow-powder-kit-ii','OC-410');assert.ok(doc.getElementById('productContent').innerHTML.includes('目前不可購買'));assert.ok(doc.getElementById('productContent').innerHTML.includes('MLPR410_sub.png'));

a.showProduct('fancl-pure-moist-foaming-wash-kit');assert.ok(doc.getElementById('productContent').innerHTML.includes('3730-46.jpg'));assert.equal(a.unitPrice(a.products.find(x=>x.id==='fancl-pure-moist-foaming-wash-kit')),'約 ¥821 / 100 mL');assert.equal(a.unitPrice(a.products.find(x=>x.id==='fancl-mild-cleansing-oil-sachets')),'');

a.showProduct('fancl-deep-clear-washing-powder-z-30');assert.ok(doc.getElementById('productContent').innerHTML.includes('¥2,057'));assert.ok(doc.getElementById('productContent').innerHTML.includes('歷史參考'));a.showProduct('fancl-skin-conditioning-black-smooth-90');assert.ok(doc.getElementById('productContent').innerHTML.includes('4908049697792'));assert.equal(a.unitPrice(a.products.find(x=>x.id==='fancl-mud-gel-wash-triple')),'約 ¥1,045 / 100 g');

a.showProduct('fancl-moist-refine-lotion-ii-triple');assert.ok(doc.getElementById('productContent').innerHTML.includes('3742-33.jpg'));assert.ok(doc.getElementById('productContent').innerHTML.includes('I 清爽型'));assert.equal(a.unitPrice(a.products.find(x=>x.id==='fancl-moist-refine-lotion-ii-triple')),'約 ¥4,767 / 100 mL');a.showProduct('fancl-foaming-ball');assert.ok(doc.getElementById('productContent').innerHTML.includes('不直接用球洗臉'));

a.showProduct('fancl-brightening-lotion-i-triple');assert.ok(doc.getElementById('productContent').innerHTML.includes('官方單瓶參考照'));assert.ok(doc.getElementById('productContent').innerHTML.includes('日本醫藥部外品'));assert.ok(doc.getElementById('productContent').innerHTML.includes('3751-31.jpg'));assert.equal(a.unitPrice(a.products.find(x=>x.id==='fancl-brightening-lotion-i-triple')),'約 ¥5,867 / 100 mL');

a.showProduct('fancl-acne-care-total-set');assert.ok(doc.getElementById('productContent').innerHTML.includes('通販限定'));assert.ok(doc.getElementById('productContent').innerHTML.includes('fancl-acne-care-lotion-30'));a.showProduct('fancl-bc-night-intensive-cream');assert.ok(doc.getElementById('productContent').innerHTML.includes('品牌使用順序'));assert.ok(doc.getElementById('productContent').innerHTML.includes('fancl-bc-emulsion'));assert.ok(!doc.getElementById('productContent').innerHTML.includes('日本醫藥部外品'));

a.showProduct('fancl-fdr-sensitive-lotion-3pack');assert.ok(doc.getElementById('productContent').innerHTML.includes('3011-23.jpg'));assert.ok(doc.getElementById('productContent').innerHTML.includes('fancl-fdr-sensitive-emulsion-3pack'));assert.ok(doc.getElementById('productContent').innerHTML.includes('fancl-fdr-sensitive-cream-18'));a.showProduct('fancl-fdr-sensitive-body-milk-60');assert.ok(doc.getElementById('productContent').innerHTML.includes('fancl-fdr-sensitive-barrier-gel-oil-10'));a.showProduct('fancl-toiro-balancing-milk-refill');assert.ok(doc.getElementById('productContent').innerHTML.includes('3760-01.jpg'));assert.equal(a.unitPrice(a.products.find(x=>x.id==='fancl-toiro-balancing-milk-refill')),'約 ¥5,867 / 100 g');assert.ok(doc.getElementById('productContent').innerHTML.includes('日本醫藥部外品'));

a.showProduct('cpb-correcting-cream-veil-n');assert.ok(doc.getElementById('productContent').innerHTML.includes('2026 星願奇蹟限定包裝'));assert.equal(a.findJan('4514254253946').p.id,'cpb-correcting-cream-veil-n-holiday-2026');a.showProduct('cpb-brightening-enhancer-veil');assert.ok(doc.getElementById('productContent').innerHTML.includes('日本醫藥部外品'));

a.showProduct('cpb-radiant-cream-foundation-n');assert.ok(doc.getElementById('productContent').innerHTML.includes('17730_JJA_2.png'));assert.ok(doc.getElementById('productContent').innerHTML.includes('官網色票'));assert.ok(doc.getElementById('productContent').innerHTML.includes('BO20'));

a.showProduct('cpb-radiant-cushion-dewy-refill');assert.ok(doc.getElementById('productContent').innerHTML.includes('cpb-radiant-cushion-dewy-case'));assert.ok(doc.getElementById('productContent').innerHTML.includes('cpb-radiant-cushion-puff-n'));assert.ok(!doc.getElementById('productContent').innerHTML.includes('cpb-radiant-cushion-natural-case'));a.showProduct('cpb-radiant-cushion-natural-case');assert.ok(doc.getElementById('productContent').innerHTML.includes('cpb-radiant-cushion-natural-refill'));

a.showProduct('cpb-brightening-powder-foundation-refill');assert.ok(doc.getElementById('productContent').innerHTML.includes('官方補充蕊照片（非肌膚試色）'));assert.ok(doc.getElementById('productContent').innerHTML.includes('cpb-brightening-powder-case'));assert.ok(doc.getElementById('productContent').innerHTML.includes('cpb-powder-foundation-brush'));assert.ok(!doc.getElementById('productContent').innerHTML.includes('cpb-radiant-powder-ii-case'));

// Shade-source links must work even when the selected shade has no verified JAN.
const previousCart=new Map(a.entries().map(x=>[x.key,x.qty]));
function selectedOfficialSource(){
  const links=(doc.getElementById('productContent').innerHTML.match(/<a\b[^>]*>[\s\S]*?<\/a>/g)||[]).filter(x=>/class="[^"]*\bshade-source\b/.test(x));
  assert.equal(links.length,1);
  assert.ok(links[0].includes('所選色號官網 ↗'));
  return links[0].match(/href="([^"]+)"/)[1].replaceAll('&amp;','&');
}
for(const [id,code] of [['cpb-the-foundation-n','PO10'],['cpb-radiant-fluid-foundation-matte','O40'],['cpb-radiant-corrector-for-eyes','LO']]){
  assert.equal(a.showProduct(id,code),true);
  const p=a.products.find(x=>x.id===id),s=p.shades.find(x=>x.code===code);
  assert.equal(selectedOfficialSource(),s.url);
  assert.ok(!doc.getElementById('productContent').innerHTML.includes('class="jan-detail"'));
  a.add();
  assert.equal(a.entries().find(x=>x.key===id+'::'+code).qty,1);
}
a.selectShade(3);
assert.equal(selectedOfficialSource(),a.products.find(x=>x.id==='cpb-radiant-corrector-for-eyes').shades[3].url);
a.add();
assert.equal(a.entries().find(x=>x.key==='cpb-radiant-corrector-for-eyes::LO').qty,1);
assert.equal(a.entries().find(x=>x.key==='cpb-radiant-corrector-for-eyes::M').qty,1);
for(const [key,qty] of previousCart)assert.equal(a.entries().find(x=>x.key===key).qty,qty);
const reloadedCart=run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{}).entries();
for(const x of a.entries())assert.equal(reloadedCart.find(y=>y.key===x.key).qty,x.qty);
console.log('CPB shade-source links and persisted shopping identities passed');

// A verified JAN must not duplicate or suppress the official shade-source link.
for(const [code,jan] of Object.entries({LO:'4514254105399',DO:'4514254105832',PO:'4514254105887',NO:'4514254105894',LP:'4514254105917'})){
 assert.equal(a.showProduct('cpb-concealer-n',code),true);
 const hit=a.findJan(jan),selected=hit.p.shades[hit.index];
 assert.equal(selected.code,code);
 assert.equal(selectedOfficialSource(),selected.url);
 const content=doc.getElementById('productContent').innerHTML;
 assert.equal((content.match(/class="jan-detail"/g)||[]).length,1);
 assert.ok(content.includes('JAN：'+jan));
 assert.ok(content.includes('JAN 查核來源'));
}
const cartBeforeConcealer=new Map(a.entries().map(x=>[x.key,x.qty]));
assert.equal(a.showProduct('cpb-concealer-n','LO'),true);
const concealer=a.products.find(x=>x.id==='cpb-concealer-n');
assert.equal(selectedOfficialSource(),concealer.shades[0].url);
assert.ok(doc.getElementById('productContent').innerHTML.includes('data-related="cpb-concealer-brush-n"'));
assert.ok(!doc.getElementById('productContent').innerHTML.includes('data-related="cpb-radiant-corrector-for-eyes"'));
a.add();
a.selectShade(4);
assert.equal(selectedOfficialSource(),concealer.shades[4].url);
a.add();
assert.equal(a.showProduct('cpb-concealer-brush-n'),true);
assert.ok(doc.getElementById('productContent').innerHTML.includes('data-related="cpb-concealer-n"'));
assert.ok(!doc.getElementById('productContent').innerHTML.includes('shade-source'));
a.add();
assert.ok(a.setCustomPrice('cpb-concealer-n::LO','6200'));
const stickLine=a.entries().find(x=>x.key==='cpb-concealer-n::LO');
const liquidLine=a.entries().find(x=>x.key==='cpb-radiant-corrector-for-eyes::LO');
assert.equal(a.effectivePrice(stickLine),6200);
assert.equal(a.effectivePrice(liquidLine),6600);
for(const [key,qty] of cartBeforeConcealer)assert.equal(a.entries().find(x=>x.key===key).qty,qty);
const concealerReloaded=run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{});
for(const key of ['cpb-concealer-n::LO','cpb-concealer-n::LP','cpb-concealer-brush-n::'])assert.equal(concealerReloaded.entries().find(x=>x.key===key).qty,1);
assert.equal(concealerReloaded.effectivePrice(concealerReloaded.entries().find(x=>x.key==='cpb-concealer-n::LO')),6200);
assert.equal(concealerReloaded.effectivePrice(concealerReloaded.entries().find(x=>x.key==='cpb-radiant-corrector-for-eyes::LO')),6600);
console.log('Concealer shade sources, optional brush, and isolated cart prices passed');

// A representative set of CPB package, shade, and accessory choices shares one cart.
const cartBeforeBroadCPB=new Map(a.entries().map(x=>[x.key,x.qty]));
const expectedBroadCPB=new Map(cartBeforeBroadCPB);
const productContent=()=>doc.getElementById('productContent').innerHTML;
function purchaseMarkup(){
 const match=productContent().match(/<section class="variant-picker purchase-guide">([\s\S]*?)<\/section>/);
 assert.ok(match,'Packaging that needs explanation must render its purchase guide');
 return match[1];
}
function gallerySource(){
 const match=productContent().match(/<div class="gallery">[\s\S]*?<img\b[^>]*src="([^"]+)"/);
 assert.ok(match,'A selected product must render its official photo');
 return match[1].replaceAll('&amp;','&');
}
function addOnlySelected(id,code=''){
 a.add();
 const key=id+'::'+code;
 expectedBroadCPB.set(key,(expectedBroadCPB.get(key)||0)+1);
 assert.deepEqual(new Map(a.entries().map(x=>[x.key,x.qty])),expectedBroadCPB,'Adding a product must not silently add its accessories');
}
const hydrationOptions=[
 ['cpb-skincare-h725-170ml',14300,'product-detail-H725-4514254213551_1.png'],
 ['cpb-skincare-h725-170ml-refill',13200,'product-detail-H725-4514254213667_1.png'],
 ['cpb-skincare-h725-75ml',6600,'product-detail-H725-4514254225059-75mL.png'],
 ['cpb-skincare-4514254253922-170ml',14300,'product-detail-4514254253922_1.png']
];
for(const [id,price,photo] of hydrationOptions){
 assert.equal(a.showProduct(id),true);
 assert.ok(gallerySource().includes(photo));
 assert.ok(productContent().includes('<div class="price">¥'+price.toLocaleString('en-US')));
 for(const [related] of hydrationOptions)assert.ok(productContent().includes('data-related="'+related+'"'));
 addOnlySelected(id);
}
const powderOptions=[
 ['cpb-translucent-loose-powder-n-m',13200,'product-detail-H62202-4514254212707_1.png'],
 ['cpb-translucent-loose-powder-n-m-refill',9900,'product-detail-H62201-4514254213056_1.png'],
 ['cpb-translucent-loose-powder-n-m-mini',6930,'product-26SS_TranslucentLoosePowderMini_Stylized_2Medium.png']
];
for(const [id,price,photo] of powderOptions){
 assert.equal(a.showProduct(id,'2'),true);
 assert.ok(gallerySource().includes(photo));
 assert.ok(productContent().includes('<div class="price">¥'+price.toLocaleString('en-US')));
 assert.equal(selectedOfficialSource(),a.products.find(p=>p.id===id).shades[1].url);
 if(id.endsWith('-refill')){
  assert.ok(purchaseMarkup().includes('data-related="cpb-translucent-loose-powder-n-m"'));
  assert.ok(purchaseMarkup().includes('data-related="cpb-translucent-loose-powder-n-m-mini"'));
  assert.ok(!productContent().includes('class="purchase-total"'));
 }
 addOnlySelected(id,'2');
}
assert.ok(productContent().includes('data-related="cpb-translucent-loose-powder-n-m-mini-puff"'));
assert.ok(!productContent().includes('data-related="cpb-translucent-loose-powder-n-puff"'));
for(const id of ['cpb-intensifying-liquid-eyeliner','cpb-intensifying-liquid-eyeliner-brush-refill','cpb-intensifying-liquid-eyeliner-tip-refill']){
 assert.equal(a.showProduct(id,'2'),true);
 const selected=a.products.find(p=>p.id===id).shades[1];
 assert.equal(gallerySource(),selected.productPhoto);
 assert.equal(selectedOfficialSource(),selected.url);
 assert.ok(!productContent().includes('data-related="cpb-eyeliner-pencil-holder"'));
 if(id.endsWith('-refill')){
  assert.ok(purchaseMarkup().includes('data-related="cpb-intensifying-liquid-eyeliner"'));
  assert.ok(!productContent().includes('class="purchase-total"'));
 }
 addOnlySelected(id,'2');
}
assert.equal(a.showProduct('cpb-eyeliner-pencil-refill','203'),true);
assert.match(gallerySource(),/product-detail-625501-4514254212479_1\.png/);
assert.ok(productContent().includes('product-detail-cmk-pic-5b-203-0003.png'));
assert.ok(productContent().includes('data-related="cpb-eyeliner-pencil-holder"'));
addOnlySelected('cpb-eyeliner-pencil-refill','203');
for(const [id,code,accessory,price,total] of [
 ['cpb-eye-color-solo-refill','101','cpb-eye-color-solo-case',3300,5720],
 ['cpb-eye-color-quad-refill','1','cpb-eye-color-quad-case',6820,10340]
]){
 assert.equal(a.showProduct(id,code),true);
 assert.ok(productContent().includes('<div class="price">¥'+price.toLocaleString('en-US')));
 assert.ok(purchaseMarkup().includes('首次購買參考合計：¥'+total.toLocaleString('en-US')));
 assert.ok(purchaseMarkup().includes('data-related="'+accessory+'"'));
 assert.equal((productContent().match(new RegExp('data-related="'+accessory+'"','g'))||[]).length,1);
 addOnlySelected(id,code);
}
assert.equal(a.showProduct('cpb-eye-color-quad-holiday-2026','507'),true);
assert.ok(productContent().includes('含限定盒'));
assert.ok(productContent().includes('<div class="price">¥10,340'));
assert.match(gallerySource(),/product-detail-J09101-4514254284551_1\.png/);
assert.ok(purchaseMarkup().includes('購買前確認'));
assert.ok(!productContent().includes('class="purchase-total"'));
addOnlySelected('cpb-eye-color-quad-holiday-2026','507');
assert.ok(!a.entries().some(x=>x.p.id==='cpb-eye-color-quad-case'));
assert.equal(a.showProduct('cpb-lip-glorifier-n','ニュートラルピンク'),true);
assert.match(gallerySource(),/product-detail-E67301-4514254121474_1\.png/);
assert.equal(new URL(selectedOfficialSource()).searchParams.get('dwvar_E67301_color'),'ニュートラルピンク');
assert.equal(a.showProduct('cpb-lip-glorifier-n','4'),false);
addOnlySelected('cpb-lip-glorifier-n','ニュートラルピンク');
assert.ok(a.setCustomPrice('cpb-skincare-h725-170ml-refill::','12900'));
assert.ok(a.setCustomPrice('cpb-translucent-loose-powder-n-m-refill::2','9500'));
const broadReloaded=run(doc,localStorage,{}, {protocol:'http:'},()=>0,()=>{});
assert.deepEqual(new Map(broadReloaded.entries().map(x=>[x.key,x.qty])),expectedBroadCPB);
for(const [key,price] of [['cpb-skincare-h725-170ml-refill::',12900],['cpb-skincare-h725-170ml::',14300],['cpb-skincare-h725-75ml::',6600],['cpb-skincare-4514254253922-170ml::',14300],['cpb-translucent-loose-powder-n-m-refill::2',9500],['cpb-translucent-loose-powder-n-m::2',13200],['cpb-translucent-loose-powder-n-m-mini::2',6930],['cpb-concealer-n::LO',6200]]){
 assert.equal(broadReloaded.effectivePrice(broadReloaded.entries().find(x=>x.key===key)),price,key);
}
const japaneseKey='cpb-lip-glorifier-n::ニュートラルピンク';
const japaneseBackup=a.cleanState({schema:1,favorites:[],cart:{[japaneseKey]:1,'cpb-lip-glorifier-n::4':2},purchased:{},budget:0,customPrices:{[japaneseKey]:4200,'cpb-lip-glorifier-n::4':3900}});
assert.deepEqual({...japaneseBackup.cart},{[japaneseKey]:1});
assert.deepEqual({...japaneseBackup.customPrices},{[japaneseKey]:4200});
console.log('Broad CPB choices, Japanese shade key, no forced extras, and isolated persistent prices passed');

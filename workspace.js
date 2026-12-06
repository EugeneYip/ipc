/* IPC v2.0 — navigation, comparison and personal workspace. */
(()=>{'use strict';
  const routes=['catalog','brands','store','mine'];
  let route='catalog',closingForRoute=false,deepLink=false;
  const cleanIds=(value,max)=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&IPC_CATALOG.get(x)))].slice(0,max):[];
  let recent=cleanIds(load('ipc-recent-v2',[]),12),compare=cleanIds(load('ipc-compare-v2',[]),3);
  const persist=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){storageOK=false}};
  const itemLink=p=>`<button class="workspace-product" data-work-product="${h(p.id)}"><span><strong>${h(p.name)}</strong><small>${h(p.brand)} · ${h(p.jp)}</small></span><b>${yen(p.price)} ›</b></button>`;
  function recordRecent(id){recent=[id,...recent.filter(x=>x!==id)].slice(0,12);persist('ipc-recent-v2',recent);refresh()}
  function hasCompare(id){return compare.includes(id)}
  function toggleCompare(id){if(!IPC_CATALOG.get(id))return;if(compare.includes(id))compare=compare.filter(x=>x!==id);else if(compare.length>=3){notify('最多比較三項，請先移除一項');return}else compare.push(id);persist('ipc-compare-v2',compare);refresh();notify(compare.includes(id)?'已加入比較':'已移除比較')}
  function refresh(){
    const e=entries(),qty=e.reduce((n,x)=>n+x.qty,0),total=e.reduce((n,x)=>n+x.qty*effectivePrice(x),0),remaining=e.filter(x=>!purchased[x.key]).reduce((n,x)=>n+x.qty*effectivePrice(x),0);
    $('mineSummary').innerHTML=[['收藏商品',favorites.size+' 項'],['清單件數',qty+' 件'],['預估總額',yen(total)],['尚未購買',yen(remaining)],['預算餘額',budget?yen(budget-total):'未設定'],['試用／價格紀錄',Object.values(observations).reduce((n,x)=>n+x.length,0)+' 筆']].map(([label,value])=>`<div><span>${h(label)}</span><strong>${h(value)}</strong></div>`).join('');
    $('recentProducts').innerHTML=recent.length?recent.map(id=>itemLink(IPC_CATALOG.get(id))).join(''):'<p class="small">尚未瀏覽商品。</p>';
    const items=compare.map(id=>IPC_CATALOG.get(id));
    $('comparison').innerHTML=items.length?`<div class="comparison-grid">${items.map(p=>`<article class="compare-card"><button class="outline compare-remove" data-remove-compare="${h(p.id)}" aria-label="移除 ${h(p.name)}">移除</button>${itemLink(p)}<dl><dt>分類</dt><dd>${h(p.subtype||p.category)}</dd><dt>容量</dt><dd>${h(p.volume||'未收錄')}</dd><dt>色號</dt><dd>${p.shades.length||'不適用／無色號'}</dd><dt>單位參考價</dt><dd>${h(unitPrice(p)||'不適用／未收錄')}</dd></dl><a href="${h(p.url)}" target="_blank" rel="noopener noreferrer">官方商品頁 ↗</a></article>`).join('')}</div>${new Set(items.map(p=>p.subtype||p.category)).size>1?'<p class="small">比較項目屬不同分類，不應直接比較效用或單位價值。</p>':''}`:'<p class="small">尚未加入商品。於詳細頁點選「加入比較」。</p>';
    $('brandProfiles').innerHTML=IPC_CATALOG.brands.map(b=>`<article class="brand-profile"><div class="eyebrow">BRAND INDEX</div><h3>${h(b.name)}</h3><p><strong>${b.items}</strong> 項商品 · ${b.shades} 個色號</p><div class="small">${h(b.categories.join(' · '))}</div><p>${yen(b.min)}${b.max!==b.min?'–'+yen(b.max):''}</p><button class="outline" data-profile-brand="${h(b.name)}">瀏覽商品 ›</button></article>`).join('');
  }
  function showRoute(next){
    route=routes.includes(next)?next:'catalog';
    if(route!=='store'){document.dispatchEvent(new Event('ipc:leave-store'))}
    for(const id of routes)$('page-'+id).hidden=id!==route;
    document.querySelectorAll('[data-route]').forEach(a=>{if(a.dataset.route===route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    if(route==='store'){$('shopControls').hidden=false;$('shopToggle').setAttribute('aria-expanded','true')}
    refresh();globalThis.IPC_RETAIL_UI?.refresh();
    document.title='IPC｜'+({catalog:'探索商品',brands:'品牌目錄',store:'實體店購物',mine:'我的美妝清單'}[route]);
  }
  function readRoute(){
    const raw=location.hash.slice(1);
    if(raw.startsWith('product/')){
      let hit=null;try{const [id,code]=raw.slice(8).split('/').map(decodeURIComponent);hit=IPC_CATALOG.resolve(id,code)}catch(e){}
      showRoute('catalog');
      if(hit){deepLink=true;showProduct(hit.p.id,hit.p.shades[hit.index]?.code);return}
      deepLink=false;notify('此商品連結無效或色號尚未收錄');history.replaceState(null,'','#catalog');return;
    }
    if(raw==='main')return;
    deepLink=false;
    if($('productDialog').open){closingForRoute=true;$('productDialog').close()}
    showRoute(routes.includes(raw)?raw:'catalog');
  }
  function navigate(next){if(!routes.includes(next))return;const hash='#'+next;if(location.hash!==hash)location.hash=hash;else showRoute(next);window.scrollTo(0,0)}
  function productClosed(){if(closingForRoute){closingForRoute=false;return}if(deepLink){deepLink=false;history.replaceState(null,'','#catalog')}}
  function share(p,s){const url=location.href.split('#')[0]+'#product/'+encodeURIComponent(p.id)+(s?'/'+encodeURIComponent(s.code):'');if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>notify('已複製商品連結')).catch(()=>window.prompt('請手動複製商品連結',url));else window.prompt('請手動複製商品連結',url)}
  function chooseBrand(name){$('reset').click();$('brand').value=name;render();navigate('catalog')}
  $('brandProfiles').addEventListener('click',e=>{const b=e.target.closest('[data-profile-brand]');if(b)chooseBrand(b.dataset.profileBrand)});
  $('mineCart').onclick=()=>$('cartBtn').click();
  $('mineFavorites').onclick=()=>{$('reset').click();setFav(true);navigate('catalog')};
  $('storeListMode').onclick=()=>{setDisplayMode('list');navigate('catalog')};
  $('clearRecent').onclick=()=>{recent=[];persist('ipc-recent-v2',recent);refresh()};
  $('clearCompare').onclick=()=>{compare=[];persist('ipc-compare-v2',compare);refresh()};
  $('comparison').addEventListener('click',e=>{const b=e.target.closest('[data-remove-compare]');if(b)toggleCompare(b.dataset.removeCompare)});
  $('page-mine').addEventListener('click',e=>{const b=e.target.closest('[data-work-product]');if(b)showProduct(b.dataset.workProduct)});
  document.querySelectorAll('[data-route]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();navigate(a.dataset.route)}));
  window.addEventListener('hashchange',readRoute);
  globalThis.IPC_WORKSPACE={refresh,recordRecent,hasCompare,toggleCompare,navigate,productClosed,share};
  readRoute();
})();

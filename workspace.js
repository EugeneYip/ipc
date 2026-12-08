/* IPC v2.11: selected variants, keyboard navigation, and stable workspaces. */
(() => {
  'use strict';
  const routes = ['catalog', 'brands', 'store', 'mine'];
  let route = 'catalog', returnRoute = 'catalog', closingForRoute = false, deepLink = false;
  const rendered = new Map();
  let brandsRendered = false;
  function updateHTML(id, markup) {
    if (rendered.get(id) === markup) return false;
    $(id).innerHTML = markup;
    rendered.set(id, markup);
    return true;
  }
  function comparisonFocus() {
    const root = $('comparison'), active = document.activeElement;
    if (!root.contains?.(active)) return null;
    return {
      control: typeof captureControl === 'function' ? captureControl(root) : null,
      index: [...root.querySelectorAll('.compare-card')].indexOf(active.closest?.('.compare-card'))
    };
  }
  function restoreComparisonFocus(state) {
    if (!state) return;
    const root = $('comparison');
    if (typeof restoreControl === 'function' && restoreControl(root, state.control)) return;
    const buttons = [...root.querySelectorAll('[data-remove-compare]')];
    const target = buttons[Math.min(Math.max(0, state.index), buttons.length - 1)] || root.querySelector('[data-compare-empty]');
    target?.focus({preventScroll: true});
  }

  function selectionKey(id, code) {
    if (typeof id !== 'string') return null;
    if (id.includes('::')) return IPC_CATALOG.keyValid(id) ? id : null;
    if (code == null && typeof current !== 'undefined' && current?.id === id) code = current.shades[shade]?.code;
    const hit = IPC_CATALOG.resolve(id, code);
    return hit ? hit.p.id + '::' + (hit.p.shades[hit.index]?.code || '') : null;
  }
  function cleanSelections(value, max) {
    if (!Array.isArray(value)) return [];
    // Legacy preferences contained only product IDs. Keep the product and
    // choose its valid default shade without changing catalog identifiers.
    return [...new Set(value.map(value => {
      if (typeof value !== 'string') return null;
      if (value.includes('::')) return IPC_CATALOG.keyValid(value) ? value : null;
      const hit = IPC_CATALOG.resolve(value);
      return hit ? hit.p.id + '::' + (hit.p.shades[hit.index]?.code || '') : null;
    }).filter(Boolean))].slice(0, max);
  }
  function sanitizeState(raw = {}) {
    return {
      recent: cleanSelections(raw?.recent, 12), compare: cleanSelections(raw?.compare, 3),
      activeShop: retail.stores.some(store => store.id === raw?.activeShop) ? raw.activeShop : '',
      displayMode: raw?.displayMode === 'list' ? 'list' : 'grid'
    };
  }
  const resolveKey = key => {
    const [id, code] = key.split('::'), hit = IPC_CATALOG.resolve(id, code);
    return {key, p: hit.p, s: hit.p.shades[hit.index]};
  };
  const initialPreferences = globalThis.IPC_SAVED_WORKSPACE != null ? sanitizeState(globalThis.IPC_SAVED_WORKSPACE) : sanitizeState({
    recent: load('ipc-recent-v2', []), compare: load('ipc-compare-v2', []), activeShop, displayMode
  });
  let recent = initialPreferences.recent, compare = initialPreferences.compare;
  const persist = () => save();
  const selectionLabel = ({p, s}) => p.name + (s ? ' [' + s.code + ']' + (s.name !== s.code ? ' ' + s.name : '') : '');
  const itemLink = item => `<button class="workspace-product" data-work-product="${h(item.key)}"><span><strong>${h(selectionLabel(item))}</strong><small>${h(item.p.brand)} · ${h(item.p.jp)}</small></span><b>${yen(item.p.price)} ›</b></button>`;

  function recordRecent(id, code) {
    const key = selectionKey(id, code);
    if (!key || recent[0] === key) return;
    recent = [key, ...recent.filter(value => value !== key)].slice(0, 12);
    persist();
  }
  function hasCompare(id, code) { return compare.includes(selectionKey(id, code)); }
  function toggleCompare(id, code) {
    const key = selectionKey(id, code);
    if (!key) return;
    if (compare.includes(key)) compare = compare.filter(value => value !== key);
    else if (compare.length >= 3) { notify('最多比較三項，請先移除一項'); return; }
    else compare.push(key);
    persist();
    notify(compare.includes(key) ? '已加入比較' : '已移除比較');
  }
  function boughtCount(key, quantity) {
    if (typeof purchasedQty === 'function') return purchasedQty(key);
    return purchased[key] === true ? quantity : Math.max(0, Math.min(quantity, Number(purchased[key]) || 0));
  }
  function refresh() {
    const items = entries();
    const quantity = items.reduce((sum, item) => sum + item.qty, 0);
    const total = items.reduce((sum, item) => sum + item.qty * effectivePrice(item), 0);
    const remaining = items.reduce((sum, item) => sum + (item.qty - boughtCount(item.key, item.qty)) * effectivePrice(item), 0);
    updateHTML('mineSummary', [
      ['收藏系列', (typeof favoriteSeriesCount==='function'?favoriteSeriesCount():favorites.size) + ' 個'], ['清單件數', quantity + ' 件'],
      ['預估總額', yen(total)], ['尚未購買', yen(remaining)],
      ['預算餘額', budget ? yen(budget - total) : '未設定'],
      ['試用／價格紀錄', Object.values(observations).reduce((sum, rows) => sum + rows.length, 0) + ' 筆']
    ].map(([label, value]) => `<div><span>${h(label)}</span><strong>${h(value)}</strong></div>`).join(''));
    updateHTML('recentProducts', recent.length ? recent.map(key => itemLink(resolveKey(key))).join('') : '<p class="small">尚未瀏覽商品。</p>');
    const comparisons = compare.map(resolveKey);
    const focusedComparison = comparisonFocus();
    const changedComparison = updateHTML('comparison', comparisons.length ? `<div class="comparison-grid">${comparisons.map(item => {
      const {p, s, key} = item;
      const shadeLabel = s ? '[' + s.code + ']' + (s.name !== s.code ? ' ' + s.name : '') : '無色號';
      return `<article class="compare-card"><button class="outline compare-remove" data-remove-compare="${h(key)}" aria-label="移除 ${h(selectionLabel(item))}">移除</button>${itemLink(item)}<dl><dt>分類</dt><dd>${h(p.subtype || p.category)}</dd><dt>容量／規格</dt><dd>${h([p.variantLabel, s?.volume || p.volume].filter(Boolean).join(' · ') || '未收錄')}</dd><dt>所選${h(p.optionLabel || '色號')}</dt><dd>${h(shadeLabel)}</dd><dt>${p.optionLabel === '香調' ? '香調選項' : '系列色數'}</dt><dd>${p.shades.length ? '共 ' + p.shades.length + (p.optionLabel === '香調' ? ' 種香調' : ' 色') : '無色號'}</dd><dt>單位參考價</dt><dd>${h(unitPrice(p, s) || '不適用／未收錄')}</dd></dl><a href="${h(s?.url || p.url)}" target="_blank" rel="noopener noreferrer">所選商品官網 ↗</a></article>`;
    }).join('')}</div>${new Set(comparisons.map(({p}) => p.subtype || p.category)).size > 1 ? '<p class="small">比較項目屬不同分類，不應直接比較效用或單位價值。</p>' : ''}` : '<p class="small" data-compare-empty tabindex="-1">尚未加入商品。於詳細頁選擇規格與色號後，點選「加入比較」。</p>');
    if (changedComparison) restoreComparisonFocus(focusedComparison);
    if (!brandsRendered) {
      const coverageMarkup = brand => {
      const info = typeof IPC_COVERAGE !== 'undefined' ? IPC_COVERAGE[brand] : null;
      return `<div class="brand-coverage"><strong>${h(info?.label || '部分收錄')}</strong>${info?.date ? `<span> · ${h(info.date)} 查核</span>` : ''}<p class="small">${h(info?.note || '尚未完成全品牌官方目錄對照。')}</p>${info?.source ? `<a class="small" href="${h(info.source)}" target="_blank" rel="noopener noreferrer">涵蓋範圍與來源 ↗</a>` : ''}</div>`;
      };
      updateHTML('brandProfiles', IPC_CATALOG.brands.map(brand => `<article class="brand-profile"><div class="eyebrow">BRAND INDEX</div><h3>${h(brand.name)}</h3>${coverageMarkup(brand.name)}<p><strong>${brand.items}</strong> 項商品 · ${brand.shades} 個色號與其他選項</p><div class="small">${h(brand.categories.join(' · '))}</div><p>${yen(brand.min)}${brand.max !== brand.min ? '–' + yen(brand.max) : ''}</p><button class="outline" data-profile-brand="${h(brand.name)}">瀏覽商品 ›</button></article>`).join(''));
      brandsRendered = true;
    }
  }
  function showRoute(next, moveFocus = false) {
    route = routes.includes(next) ? next : 'catalog';
    if (route !== 'store') document.dispatchEvent(new Event('ipc:leave-store'));
    for (const id of routes) $('page-' + id).hidden = id !== route;
    document.querySelectorAll('[data-route]').forEach(link => {
      if (link.dataset.route === route) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (route === 'store') { $('shopControls').hidden = false; $('shopToggle').setAttribute('aria-expanded', 'true'); }
    refresh();
    globalThis.IPC_RETAIL_UI?.refresh();
    document.title = 'IPC｜' + ({catalog: '探索商品', brands: '品牌目錄', store: '實體店購物', mine: '我的美妝清單'}[route]);
    if (moveFocus) $('page-' + route).querySelector?.('.page-heading h2')?.focus({preventScroll: true});
  }
  function closeForRoute() {
    if ($('productDialog').open) { closingForRoute = true; $('productDialog').close(); }
  }
  function readRoute(event) {
    const raw = location.hash.slice(1);
    if (raw.startsWith('product/')) {
      let hit = null;
      try {
        const parts = raw.slice(8).split('/').map(decodeURIComponent);
        if (parts.length <= 2) hit = IPC_CATALOG.resolve(parts[0], parts[1]);
      } catch (error) {}
      if (hit) {
        returnRoute = 'catalog'; deepLink = true;
        showRoute('catalog'); showProduct(hit.p.id, hit.p.shades[hit.index]?.code);
        return;
      }
      deepLink = false; closeForRoute(); showRoute('catalog');
      notify('此商品連結無效或色號尚未收錄'); history.replaceState(null, '', '#catalog');
      return;
    }
    if (raw === 'main') return;
    deepLink = false; closeForRoute(); showRoute(routes.includes(raw) ? raw : 'catalog', event?.type === 'hashchange');
  }
  function syncProduct(detail) {
    const hit = IPC_CATALOG.resolve(detail?.id, detail?.code);
    if (!hit) return;
    // A route-close callback may still be queued when a new product opens.
    // That old callback must not consume the next legitimate product close.
    closingForRoute = false;
    if (!deepLink) returnRoute = route;
    deepLink = true;
    const code = hit.p.shades[hit.index]?.code;
    recordRecent(hit.p.id, code);
    const hash = '#product/' + encodeURIComponent(hit.p.id) + (code ? '/' + encodeURIComponent(code) : '');
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  function navigate(next) {
    if (!routes.includes(next)) return;
    const hash = '#' + next;
    if (location.hash !== hash) location.hash = hash; else showRoute(next, true);
    window.scrollTo(0, 0);
  }
  function productClosed() {
    if ($('productDialog').open) return;
    if (closingForRoute) { closingForRoute = false; return; }
    if (deepLink) { deepLink = false; history.replaceState(null, '', '#' + returnRoute); showRoute(returnRoute); }
  }
  function share(product, selectedShade) {
    const url = location.href.split('#')[0] + '#product/' + encodeURIComponent(product.id) + (selectedShade ? '/' + encodeURIComponent(selectedShade.code) : '');
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => notify('已複製商品連結')).catch(() => window.prompt('請手動複製商品連結', url));
    else window.prompt('請手動複製商品連結', url);
  }
  function chooseBrand(name) { $('reset').click(); $('brand').value = name; render(); navigate('catalog'); }
  function exportState() { return {recent: [...recent], compare: [...compare], activeShop, displayMode}; }
  function restoreState(raw = {}, options = {}) {
    const state = sanitizeState(raw);
    recent = state.recent; compare = state.compare; activeShop = state.activeShop; displayMode = state.displayMode;
    $('shopSelect').value = activeShop;
    if (options.persist !== false) persist(); else refresh();
  }
  $('brandProfiles').addEventListener('click', event => { const button = event.target.closest('[data-profile-brand]'); if (button) chooseBrand(button.dataset.profileBrand); });
  $('mineCart').onclick = () => $('cartBtn').click();
  $('mineFavorites').onclick = () => { $('reset').click(); setFav(true); navigate('catalog'); };
  $('storeListMode').onclick = () => { setDisplayMode('list'); navigate('catalog'); };
  $('clearRecent').onclick = () => { recent = []; persist(); };
  $('clearCompare').onclick = () => { compare = []; persist(); };
  $('comparison').addEventListener('click', event => { const button = event.target.closest('[data-remove-compare]'); if (button) toggleCompare(button.dataset.removeCompare); });
  $('page-mine').addEventListener('click', event => {
    const button = event.target.closest('[data-work-product]');
    if (!button) return;
    const [id, code] = button.dataset.workProduct.split('::'); showProduct(id, code);
  });
  document.querySelectorAll('[data-route]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); navigate(link.dataset.route); }));
  document.addEventListener('ipc:product', event => syncProduct(event.detail));
  document.addEventListener('ipc:state-changed', refresh);
  window.addEventListener('hashchange', readRoute);
  globalThis.IPC_WORKSPACE = {refresh, recordRecent, hasCompare, toggleCompare, navigate, productClosed, share, exportState, restoreState, sanitizeState, syncProduct};
  readRoute();
})();

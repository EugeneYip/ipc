
const $ = id => document.getElementById(id);
const yen = n => '¥' + n.toLocaleString('ja-JP');
const h = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const IPC_RELEASE = IPC_STATE.RELEASE;
let storageOK = true, storedSnapshot = null;
try { storedSnapshot = IPC_STATE.read(localStorage); } catch { storageOK = false; }
function load(key, fallback) {
  if (storedSnapshot && IPC_STATE.LEGACY_KEYS[key]) return storedSnapshot[IPC_STATE.LEGACY_KEYS[key]] ?? fallback;
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { storageOK = false; return fallback; }
}
const retail = typeof IPC_STORES === 'undefined' ? { stores: [], brandLinks: {}, tokyoListed: [] } : IPC_STORES;
const keyValid = IPC_CATALOG.keyValid;
const cleanObservations = raw => IPC_STATE.cleanObservations(raw, keyValid);
const cleanPrices = (raw, items) => IPC_STATE.cleanPrices(raw, items, keyValid);
const cleanState = raw => IPC_STATE.clean(raw, IPC_CATALOG, IPC_PLANNER, retail.stores);
const observationDate = row => IPC_STATE.observationDate(row);
let rawFavorites = load('jpbeauty-favorites-v1', []), rawCart = load('jpbeauty-cart-v1', {});
let rawPurchased = load('ipc-purchased', {}), rawBudget = load('ipc-budget', 0);
const initial = cleanState({
  schema: 2,
  favorites: Array.isArray(rawFavorites) ? rawFavorites : [],
  cart: rawCart && typeof rawCart === 'object' && !Array.isArray(rawCart) ? rawCart : {},
  purchased: rawPurchased && typeof rawPurchased === 'object' && !Array.isArray(rawPurchased) ? rawPurchased : {},
  budget: Number.isInteger(rawBudget) ? Math.max(0, Math.min(99999999, rawBudget)) : 0,
  observations: load('ipc-observations', {}), customPrices: load('ipc-custom-prices', {}),
  visitPlan: load('ipc-visit-plan-v2', {}), activeShop: load('ipc-active-shop', ''),
  displayMode: load('ipc-display-mode', 'grid'), workspace: storedSnapshot ? storedSnapshot.workspace || {} : {
    recent: load('ipc-recent-v2', []), compare: load('ipc-compare-v2', [])
  }
});
let favorites = new Set(initial.favorites), cart = initial.cart, purchased = initial.purchased;
let budget = initial.budget, observations = initial.observations, customPrices = initial.customPrices;
let visitPlan = initial.visitPlan, activeShop = initial.activeShop, displayMode = initial.displayMode;
globalThis.IPC_SAVED_WORKSPACE = initial.workspace;
let onlyFav = false, visible = [], current = null, shade = 0, photoIndex = 0, returnFocus = null, returnFocusState = null;
let stateBaseline = IPC_STATE.clone(initial), stateEpoch = storedSnapshot?.stateEpoch || '';
let stateRevision = Number.isSafeInteger(storedSnapshot?.revision) ? storedSnapshot.revision : 0;
let stateWasStored = !!storedSnapshot, savePending = null, saveRequested = false, localMutation = 0;
let importsPending = 0, syncMessage = '', recoverySequence = 0;
const recoveryDrafts = [];
const pendingImports = new Set();
let storageHandle, databaseAPI, databaseInitializationFailed = false;
try { storageHandle = localStorage; } catch { storageOK = false; }
try { databaseAPI = globalThis.indexedDB; } catch { databaseInitializationFailed = true; storageOK = false; }
const persistence = IPC_STATE.createPersistence(databaseAPI, storageHandle, () => {
  // Read every legacy field afresh and validate before establishing the database.
  // The provisional UI may contain fallbacks after a read failure; those must
  // never become a replacement for inaccessible or malformed saved data.
  const raw = IPC_STATE.readLegacy(storageHandle);
  return { ...cleanState(raw), stateEpoch: raw.stateEpoch || '',
    revision: Number.isSafeInteger(raw.revision) ? raw.revision : 0 };
});
let syncSequence = 0, startupPending = !!persistence;
let canonicalReady = !persistence && !databaseInitializationFailed;
const modulesReady = ['loading', 'interactive'].includes(document.readyState) ? new Promise(resolve =>
  document.addEventListener('DOMContentLoaded', resolve, { once: true })) : Promise.resolve();
const stateReady = persistence ? modulesReady.then(async () => {
  const raw = await persistence.read(), canonical = cleanState(raw), draft = cleanState(snapshotState());
  const rebased = localMutation && (raw.stateEpoch || '') !== stateEpoch ? { state: canonical, conflicts: ['import'] } :
    IPC_STATE.reconcile(stateBaseline, draft, canonical, cleanState);
  stateBaseline = IPC_STATE.clone(canonical); stateEpoch = raw.stateEpoch || ''; stateRevision = raw.revision || 0;
  stateWasStored = true; storageOK = true; canonicalReady = true;
  if (rebased.conflicts.length) {
    preserveRejectedState(draft, rebased.conflicts);
    showSyncConflict('已載入最新儲存資料。載入期間的操作與最新內容衝突，未自動套用；可下載未套用備份後核對。');
  }
  if (!IPC_STATE.equal(draft, rebased.state)) applyRuntimeState(rebased.state, { preserveActiveDraft: !rebased.conflicts.length });
  startupPending = false; updateStorageStatus();
  return true;
}).catch(() => { startupPending = false; storageOK = false; updateStorageStatus(); return false; }) : Promise.resolve(!databaseInitializationFailed);
let stateChannel = null;
try { if (persistence && typeof BroadcastChannel === 'function') stateChannel = new BroadcastChannel('ipc-state-changed'); } catch { /* storage/focus events still work */ }
if (stateChannel) stateChannel.onmessage = () => { syncExternalState(); };
function snapshotState() {
  return {
    schema: 2, favorites: [...favorites], cart, purchased, budget, observations, customPrices, visitPlan,
    activeShop, displayMode,
    workspace: { ...(globalThis.IPC_WORKSPACE?.exportState() || initial.workspace), activeShop, displayMode }
  };
}
function updateStorageStatus() {
  const pending = !!(savePending || saveRequested || importsPending || startupPending);
  for (const id of ['storageStatus', 'productStorageStatus', 'cartStorageStatus']) {
    const banner = $(id);
    if (!banner) continue;
    banner.hidden = storageOK && !pending;
    banner.setAttribute('role', storageOK ? 'status' : 'alert');
    banner.textContent = storageOK ? startupPending ? '正在載入已儲存資料，請稍候。' : importsPending ? '正在匯入備份，完成前請保留此頁。' : pending ? '正在儲存本次變更，完成前請保留此頁。' : '' :
      '本次變更目前只保留在這個頁面。請先匯出備份，避免關閉後遺失。';
  }
}
function emitStateChanged() {
  document.dispatchEvent?.(new CustomEvent('ipc:state-changed'));
}
function showSyncConflict(message) {
  syncMessage = message;
  const unexported = recoveryDrafts.filter(draft => !draft.exported).length;
  const recoveryMessage = unexported ? ' 本頁另保留 ' + unexported + ' 份未套用資料，可依序下載備份。' : '';
  for (const prefix of ['', 'product', 'cart']) {
    const banner = $(prefix ? prefix + 'SyncStatus' : 'syncStatus');
    const text = $(prefix ? prefix + 'SyncMessage' : 'syncMessage');
    const recover = $(prefix ? prefix + 'RecoverSync' : 'recoverSync');
    const dismiss = $(prefix ? prefix + 'DismissSync' : 'dismissSync');
    if (banner && text) { banner.hidden = !message && !recoveryDrafts.length; text.textContent = message + recoveryMessage; }
    if (recover) { recover.hidden = !recoveryDrafts.length; recover.textContent = unexported ? '下載未套用備份（剩 ' + unexported + ' 份）' : '再次下載未套用備份'; }
    if (dismiss) dismiss.textContent = unexported ? '捨棄未下載備份並關閉' : '已確認';
  }
}
function preserveRejectedState(draft, conflicts) {
  recoveryDrafts.push({ state: IPC_STATE.clone(draft), conflicts: [...conflicts], date: new Date().toISOString(),
    sequence: ++recoverySequence, exported: false });
}
function exportRejectedState() {
  const draft = recoveryDrafts.find(draft => !draft.exported) || recoveryDrafts.at(-1);
  if (!draft) return;
  const payload = { ...draft.state, appVersion: IPC_RELEASE.version, exportedAt: new Date().toISOString(),
    recovery: { savedAt: draft.date, conflicts: draft.conflicts, note: '此備份保留本分頁未套用的完整資料，未取代目前已儲存的內容。' } };
  downloadText(JSON.stringify(payload, null, 2), 'application/json',
    'ipc-unsaved-' + draft.date.replace(/[-:.]/g, '') + '-' + draft.sequence + '.json');
  draft.exported = true;
  showSyncConflict(syncMessage);
}
function applyRuntimeState(next, options = {}) {
  const focused = captureControl(document.body);
  const active = document.activeElement;
  const draft = options.preserveActiveDraft !== false && active && ['INPUT', 'TEXTAREA'].includes(active.tagName) && active.value !== active.defaultValue &&
    !['checkbox', 'radio', 'button', 'submit', 'file'].includes(active.type) ? active.value : null;
  if (options.preserveActiveDraft === false) globalThis.IPC_RETAIL_UI?.resetDrafts?.();
  favorites = new Set(next.favorites); cart = next.cart; purchased = next.purchased; budget = next.budget;
  observations = next.observations; customPrices = next.customPrices; visitPlan = next.visitPlan;
  activeShop = next.activeShop; displayMode = next.displayMode;
  globalThis.IPC_WORKSPACE?.restoreState(next.workspace, { persist: false });
  $('shopSelect').value = activeShop;
  drawShop(); render();
  if ($('cartDialog').open) drawCart();
  if (current && $('productDialog').open) drawProduct({ syncSelection: false, resetObservation: options.preserveActiveDraft === false });
  updateTotals();
  if (restoreControl(document.body, focused) && draft !== null) document.activeElement.value = draft;
  emitStateChanged();
}
function latestStoredState(raw) {
  return raw ? cleanState(raw) : stateWasStored ? cleanState({ schema: 2, favorites: [], cart: {}, purchased: {}, budget: 0 }) : IPC_STATE.clone(stateBaseline);
}
function persistLegacyStateNow() {
  saveRequested = false;
  try {
    const raw = IPC_STATE.read(localStorage), latest = latestStoredState(raw);
    const epoch = raw?.stateEpoch || '';
    const draft = cleanState(snapshotState());
    const result = epoch === stateEpoch ? IPC_STATE.reconcile(stateBaseline, draft, latest, cleanState) : { state: latest, conflicts: ['import'] };
    // Reject the whole conflicting edit so dependent fields (price, purchased
    // counts and store allocations) cannot be partially removed or replaced.
    const next = cleanState(result.conflicts.length ? latest : result.state);
    if (result.conflicts.length) preserveRejectedState(draft, result.conflicts);
    else IPC_STATE.write(localStorage, { ...next, stateEpoch: epoch, revision: (Number.isSafeInteger(raw?.revision) ? raw.revision : 0) + 1 });
    stateBaseline = IPC_STATE.clone(next); stateEpoch = epoch; stateWasStored = !!raw || !result.conflicts.length; storageOK = true;
    if (!IPC_STATE.equal(draft, next)) applyRuntimeState(next, { preserveActiveDraft: !result.conflicts.length });
    if (result.conflicts.length) showSyncConflict(result.conflicts.includes('import') ?
      '另一個 IPC 分頁已匯入備份。已載入該份資料，這個分頁尚未儲存的操作沒有覆蓋備份。請確認內容後再操作。' :
      '另一個 IPC 分頁已變更相同項目。本次尚未儲存的變更未套用，已載入最新內容；請確認相關項目後重新操作。');
  } catch { storageOK = false; }
  updateStorageStatus();
  return storageOK;
}
function nextRevision(raw) { return (Number.isSafeInteger(raw?.revision) ? raw.revision : 0) + 1; }
async function readPersistedState() {
  return persistence ? persistence.read() : IPC_STATE.read(localStorage);
}
function announceCommit() {
  try { stateChannel?.postMessage({ revision: stateRevision }); } catch { /* Focus refresh still reads the canonical database. */ }
}
function acceptCommitted(raw, captured, options = {}) {
  const next = cleanState(raw), currentDraft = cleanState(snapshotState());
  const laterEdits = localMutation !== captured.mutation;
  const rebased = laterEdits ? IPC_STATE.reconcile(captured.draft, currentDraft, next, cleanState) : { state: next, conflicts: [] };
  stateBaseline = IPC_STATE.clone(next); stateEpoch = raw.stateEpoch || ''; stateRevision = raw.revision || 0;
  stateWasStored = true; storageOK = true; canonicalReady = true;
  if (captured.conflicts?.length) preserveRejectedState(captured.draft, captured.conflicts);
  if (rebased.conflicts.length) preserveRejectedState(currentDraft, rebased.conflicts);
  // Only changes made after the transaction captured its draft remain pending.
  // The committed snapshot becomes the baseline, so additive edits are not
  // applied twice by the next transaction.
  saveRequested = laterEdits && !rebased.conflicts.length && !IPC_STATE.equal(rebased.state, next);
  if (!IPC_STATE.equal(currentDraft, rebased.state)) applyRuntimeState(rebased.state, {
    preserveActiveDraft: !options.imported && !captured.conflicts?.length && !rebased.conflicts.length
  });
  else if (options.imported) applyRuntimeState(rebased.state, { preserveActiveDraft: false });
  if (rebased.conflicts.length) showSyncConflict(options.imported ?
    '備份已匯入。完成期間的後續操作與備份內容衝突，未自動套用；已保留未套用備份，請核對後重新操作。' :
    '較早的操作已儲存。等待完成期間的後續操作與最新內容衝突，未自動套用；可下載未套用備份後核對。');
  else if (captured.conflicts?.length) showSyncConflict(captured.conflicts.includes('import') ?
    '另一個 IPC 分頁已匯入備份。已載入該份資料，這個分頁尚未儲存的操作沒有覆蓋備份。請確認內容後再操作。' :
    '另一個 IPC 分頁已變更相同項目。本次尚未儲存的變更未套用，已載入最新內容；請確認相關項目後重新操作。');
  announceCommit();
  updateStorageStatus();
}
async function persistDatabaseState() {
  await stateReady;
  if (!canonicalReady) { saveRequested = false; storageOK = false; updateStorageStatus(); return false; }
  let captured;
  try {
    const committed = await persistence.update(raw => {
      const latest = cleanState(raw), epoch = raw.stateEpoch || '';
      const draft = cleanState(snapshotState());
      const result = epoch === stateEpoch ? IPC_STATE.reconcile(stateBaseline, draft, latest, cleanState) : { state: latest, conflicts: ['import'] };
      captured = { draft: IPC_STATE.clone(draft), mutation: localMutation, conflicts: result.conflicts };
      saveRequested = false;
      return { state: result.conflicts.length ? raw : { ...result.state, stateEpoch: epoch, revision: nextRevision(raw) }, result: null };
    });
    acceptCommitted(committed.state, captured);
  } catch {
    // A failed canonical transaction leaves the entire local draft available
    // for export. Never fall back to a possibly stale localStorage mirror.
    saveRequested = false; storageOK = false; updateStorageStatus();
  }
  return storageOK;
}
function persistStateNow() {
  if (databaseInitializationFailed) { saveRequested = false; storageOK = false; updateStorageStatus(); return false; }
  return persistence ? persistDatabaseState() : persistLegacyStateNow();
}
function scheduleSave() {
  // A confirmed import owns this page's replacement boundary. Existing writes
  // may finish, but new edits wait until cancellation or commit/rebase settles
  // the epoch, including in browsers without Web Locks.
  if (importsPending) return;
  if (navigator.locks?.request || persistence) {
    if (!savePending) {
      const pending = navigator.locks?.request ? navigator.locks.request(IPC_STATE.STORAGE_KEY, persistStateNow) : Promise.resolve().then(persistStateNow);
      savePending = pending.catch(() => {
        saveRequested = false; storageOK = false; updateStorageStatus();
      }).finally(() => {
        savePending = null;
        updateStorageStatus();
        if (saveRequested) scheduleSave();
        else syncExternalState();
      });
    }
  } else persistStateNow();
}
function save() {
  localMutation++;
  for (const controller of pendingImports) controller.abort();
  visitPlan = IPC_PLANNER.clean(visitPlan, cart, purchased);
  saveRequested = true;
  scheduleSave();
  updateStorageStatus();
  emitStateChanged();
  return storageOK;
}
async function flushState() {
  await stateReady;
  while (savePending) await savePending;
  return canonicalReady && storageOK;
}
async function syncExternalState() {
  if (savePending || saveRequested || importsPending || !storageOK) return;
  const request = ++syncSequence, mutation = localMutation;
  try {
    await stateReady;
    if (!canonicalReady) return;
    const raw = await readPersistedState();
    if (request !== syncSequence || mutation !== localMutation || savePending || saveRequested || importsPending || !storageOK) return;
    const next = latestStoredState(raw), currentState = cleanState(snapshotState());
    if (!IPC_STATE.equal(stateBaseline, currentState) || (raw?.revision || 0) < stateRevision) return;
    stateBaseline = IPC_STATE.clone(next); stateEpoch = raw?.stateEpoch || ''; stateRevision = raw?.revision || 0; stateWasStored = !!raw;
    if (!IPC_STATE.equal(currentState, next)) applyRuntimeState(next);
  } catch { storageOK = false; updateStorageStatus(); }
}
globalThis.addEventListener?.('storage', event => { if (event.key === IPC_STATE.STORAGE_KEY || event.key === null) syncExternalState(); });
globalThis.addEventListener?.('focus', syncExternalState);
document.addEventListener?.('visibilitychange', () => { if (document.visibilityState === 'visible') syncExternalState(); });
globalThis.addEventListener?.('beforeunload', event => {
  if (!savePending && !saveRequested && !importsPending && !recoveryDrafts.some(draft => !draft.exported) && (storageOK || !localMutation)) return;
  event.preventDefault();
  event.returnValue = '';
});
function purchasedQty(key) { return IPC_STATE.boughtCount(purchased[key], cart[key] || 0); }
function setPurchasedQty(key, quantity) {
  if (!Object.prototype.hasOwnProperty.call(cart, key) || !Number.isInteger(quantity) || quantity < 0 || quantity > cart[key]) return false;
  if (quantity) purchased[key] = quantity;
  else delete purchased[key];
  visitPlan = IPC_PLANNER.clean(visitPlan, cart, purchased);
  return true;
}
function notify(message) {
  $('toast').textContent = message;
  $('toast').classList.add('on');
  clearTimeout(notify.t);
  notify.t = setTimeout(() => $('toast').classList.remove('on'), 2400);
}
const {normalizeJan,validJan,findJan,band:priceBand}=IPC_CATALOG;function unitPrice(product, selectedShade) {
  const volume = selectedShade?.volume || product.volume || '';
  const parsed = String(volume).match(/^([0-9]+(?:\.[0-9]+)?)\s*(mL|g)$/i);
  const quantity = selectedShade?.netQuantity ?? product.netQuantity ?? (parsed ? Number(parsed[1]) : 0);
  const rawUnit = selectedShade?.netUnit ?? product.netUnit ?? parsed?.[2];
  const unit = rawUnit?.toLowerCase() === 'ml' ? 'mL' : rawUnit;
  if (!Number.isFinite(quantity) || quantity <= 0 || !['mL', 'g'].includes(unit)) return '';
  return '約 ' + yen(Math.round(product.price / quantity * 100)) + ' / 100 ' + unit;
}
const priceLabel=p=>p.priceBasis==='historical-list-price'?'官網原定價（歷史參考）':p.priceSource?'官方來源含稅參考價':p.priceType==='official-store'?'官方商店含稅參考售價':p.priceType==='brand'?'品牌官網含稅參考價':'既有含稅參考價（類型未標明）';const packLabel=p=>p.package==='refill'?'補充包':p.package==='large'?'大容量':'';function imageMarkup(url, fallback = '', label = '', isSwatch = false, alt = '') {
  return '<div class="photo"><span class="fallbacktext"' + (url ? ' hidden' : '') + '>' + h(label || '色票') +
    '<br>' + (url ? '圖片無法顯示，請查看官網' : '圖片尚未收錄，請查看官網') + '</span>' +
    (url ? '<img src="' + h(url) + '" alt="' + h(alt) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + '</div>';
}
function activateImages(root) {
  root.querySelectorAll('img').forEach(img => {
    const fallback = img.closest('.photo')?.querySelector('.fallbacktext');
    const update = failed => { img.hidden = failed; if (fallback) fallback.hidden = !failed; };
    img.addEventListener('error', () => update(true), { once: true });
    img.addEventListener('load', () => update(false), { once: true });
    if (img.complete) update(!img.naturalWidth);
  });
}

const normalize=IPC_CATALOG.normalize;let awardsOnly=false;function awardFiltered(){return awardsOnly||!!$('awardYear').value||!!$('awardKind').value}function selectedAwards(){return IPC_AWARDS.select($('awardYear').value,$('awardKind').value)}function awardBadges(p){const rows=IPC_AWARDS.forProduct(p.id).filter(r=>(!$('awardYear').value||String(r.year)===$('awardYear').value)&&(!$('awardKind').value||r.kind===$('awardKind').value));if(!rows.length)return '';const r=rows.find(r=>r.kind==='hall')||rows[0];return `<span class="award-tag">@cosme ${h(IPC_AWARDS.label(r))}</span>`}function awardDetails(p){const rows=IPC_AWARDS.forProduct(p.id);if(!rows.length)return '';return `<section class="award-detail"><h3>官方美妝大賞紀錄</h3><p class="small">系列級獎項，非所選色號或容量的獨立獎項。評選結果及銷售實績不代表個人適用性或即時庫存。</p>${rows.map(r=>`<div class="award-entry"><div><strong>${h(IPC_AWARDS.label(r))}</strong><span>${h(IPC_AWARDS.kinds[r.kind])} · ${h(r.category)}</span></div><a href="${h(r.source)}" target="_blank" rel="noopener noreferrer">官方來源 ↗</a></div>`).join('')}<a class="small" href="${h(rows[0].productPage)}" target="_blank" rel="noopener noreferrer">@cosme 商品身分資料 ↗</a></section>`}function drawAwards(){const rows=selectedAwards(),groups=new Map();for(const r of rows){if(!groups.has(r.seriesId))groups.set(r.seriesId,[]);groups.get(r.seriesId).push(r)}$('awardCoverage').textContent=`${IPC_AWARDS.stats.records} 筆獎項 · ${IPC_AWARDS.stats.series} 個系列 · ${IPC_AWARDS.stats.products} 項型錄商品`; $('awardQuick').setAttribute('aria-pressed',awardFiltered());$('awardQuick').textContent=awardFiltered()?'清除獎項篩選':'只看獲獎商品';$('awardResults').innerHTML=groups.size?[...groups.values()].map(g=>{const p=IPC_CATALOG.get(g[0].productIds[0]);return `<article class="award-group"><div><strong>${h(p.brand)} · ${h(p.name)}</strong><span class="small">${h(g[0].sourceName)} · ${g[0].productIds.length} 項收錄規格</span>${g.map(r=>`<div class="award-entry"><div><strong>${h(IPC_AWARDS.label(r))}</strong><span>${h(IPC_AWARDS.kinds[r.kind])}</span></div><a href="${h(r.source)}" target="_blank" rel="noopener noreferrer">來源 ↗</a></div>`).join('')}</div><div class="award-products">${g[0].productIds.map(id=>{const item=IPC_CATALOG.get(id);return `<button class="outline" data-award-product="${h(id)}">查看${h(item.volume||'商品')} ›</button>`}).join('')}</div></article>`}).join(''):'<p class="small">此條件尚無已收錄的獎項。</p>'}const discoveryItems=typeof IPC_DISCOVERY==='undefined'?[]:IPC_DISCOVERY;function matchingDiscovery(){const q=normalize($('search').value).trim();return discoveryItems.filter(p=>!awardFiltered()&&!onlyFav&&!$('listedOnly').checked&&!$('subtype').value&&!$('package').value&&(!$('brand').value||p.brand===$('brand').value)&&IPC_CATALOG.categoryMatches(p,$('category').value)&&(!$('priceBand').value||priceBand(p)===$('priceBand').value)&&q.split(/\s+/).every(w=>normalize([p.name,p.jp,p.brand,p.category].join(' ')).includes(w)))}function drawDiscovery(){const items=matchingDiscovery();$('discoveryCount').textContent='（'+items.length+' 項）';$('discoveryPanel').hidden=!items.length;$('discoverySection').hidden=!items.length;if($('search').value.trim()&&items.length&&!visible.length)$('discoveryPanel').open=true;$('discoveryGrid').innerHTML=items.map(p=>`<div class="discovery-row"><div><strong>${h(p.name)}</strong><div class="small">${h(p.jp)} · ${h(p.brand)}${p.limited?' · 限定':''}</div><span class="small">色號、圖片待補</span></div><div class="discovery-price"><strong>${yen(p.price)}</strong><a href="${h(p.url)}" target="_blank" rel="noopener noreferrer">官網 ↗</a></div></div>`).join('')}function drawBrands(){const root=$('brandTiles');const brand=$('brand').value;root.innerHTML=IPC_CATALOG.brands.map(b=>`<button type="button" class="brand-tile" data-brand="${h(b.name)}" aria-pressed="${b.name===brand}"><strong>${h(b.name)}</strong><span>${b.items} 項 · ${h(globalThis.IPC_COVERAGE?.[b.name]?.label||'部分收錄')}</span></button>`).join('')}function setDisplayMode(mode){displayMode=mode==='list'?'list':'grid';save();render()}function familyIsFavorite(id) {
  return IPC_METADATA.family(id).productIds.some(productId => favorites.has(productId));
}
function toggleFamilyFavorite(id) {
  const focused = captureControl(document.body);
  const controls = [...$('grid').querySelectorAll('[data-family-fav]')];
  const index = controls.indexOf(document.activeElement);
  const ids = IPC_METADATA.family(id).productIds;
  if (ids.some(productId => favorites.has(productId))) ids.forEach(productId => favorites.delete(productId));
  else favorites.add(ids[0]);
  save(); render();
  if (current && $('productDialog').open) drawProduct();
  if (!restoreControl(document.body, focused) && index >= 0) {
    const remaining = [...$('grid').querySelectorAll('[data-family-fav]')];
    (remaining[Math.min(index, remaining.length - 1)] || $('search')).focus({ preventScroll: true });
  }
}
function catalogCard({ p, members, displayName }) {
  const favorite = familyIsFavorite(p.id), match = IPC_CATALOG.matchShade(p, $('search').value);
  const selected = match === undefined ? null : p.shades.find(item => item.code === match);
  const prices = members.map(item => item.price), low = Math.min(...prices), high = Math.max(...prices);
  return `<article class="tile">
    <button class="open" data-open="${p.id}" aria-label="查看 ${h(members.length > 1 ? displayName : p.name)}">
      ${displayMode === 'list' ? '' : imageMarkup(IPC_MEDIA.galleryImage(p, selected, 0), p.fallback, p.name)}
      <div class="info"><div class="name">${h(members.length > 1 ? displayName : p.name)}</div>
        ${displayMode === 'list' ? `<div class="small">${h(p.jp)}</div>` : ''}
        <div class="meta">${h(p.brand)} · ${h(p.subtype || p.category)} · ${members.length > 1 ? members.length + ' 種規格' : p.shades.length ? p.shades.length + (p.optionLabel === '香調' ? ' 種香調' : ' 色') : h(p.volume || '')}</div>
        <div class="price">${yen(low)}${high !== low ? '–' + yen(high) : ''} <small>${p.priceType === 'official-store' ? '官網售價' : '含稅'}</small></div>
        ${selected ? `<span class="product-tag matched-shade">符合${h(p.optionLabel || '色號')}：${h(selected.code)}${selected.name !== selected.code ? ' ' + h(selected.name) : ''}</span>` : ''}
        ${awardBadges(p)}
        ${activeShop === 'tokyo' && retail.tokyoListed.includes(p.id) ? '<span class="product-tag">TOKYO 系列已列示</span> ' : ''}
        ${p.limited ? '<span class="product-tag">數量限定</span> ' : ''}
        ${p.onlineOnly ? '<span class="product-tag">網路限定</span> ' : ''}
        ${packLabel(p) || p.availability === 'selected-stores' ? `<span class="product-tag">${h(packLabel(p) || '指定店舖')}</span>` : ''}
      </div>
    </button>
    <button class="star" data-family-fav="${p.id}" aria-label="${favorite ? '移除整個系列收藏' : '收藏系列'} ${h(displayName)}" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button>
  </article>`;
}
function render() {
  visible = IPC_CATALOG.select({ query: $('search').value, category: $('category').value, brand: $('brand').value,
    subtype: $('subtype').value, package: $('package').value, band: $('priceBand').value,
    awardIds: awardFiltered() ? IPC_AWARDS.productIds($('awardYear').value, $('awardKind').value) : null,
    favorites: onlyFav ? new Set(products.filter(product=>familyIsFavorite(product.id)).map(product=>product.id)) : null,
    listed: $('listedOnly').checked && activeShop === 'tokyo' ? new Set(retail.tokyoListed) : null, sort: $('sort').value });
  const cards = IPC_METADATA.cards(visible), sort = $('sort').value;
  if (sort === 'name' || sort === 'brand') cards.sort((a, b) =>
    (sort === 'brand' ? a.p.brand.localeCompare(b.p.brand) : 0) || a.displayName.localeCompare(b.displayName, 'zh-Hant-TW'));
  $('count').textContent = `${cards.length} 個系列 · ${visible.length} 項商品規格 · ${visible.reduce((n, p) => n + p.shades.length, 0)} 個色號／選項`;
  $('grid').classList.toggle('list-view', displayMode === 'list');
  $('gridView').setAttribute('aria-pressed', displayMode === 'grid');
  $('listView').setAttribute('aria-pressed', displayMode === 'list');
  $('viewHint').textContent = displayMode === 'list' ? '不載入商品圖片，適合店內快速搜尋。' : '';
  $('grid').innerHTML = cards.length ? cards.map(catalogCard).join('') : '<div class="empty">沒有符合條件的商品。請變更搜尋或篩選。</div>';
  activateImages($('grid'));
  drawChips(); drawBrands(); drawDiscovery(); drawAwards();
  globalThis.IPC_WORKSPACE?.refresh();
}
function drawChips(){const root=$('chips');if(!root)return;const brand=$('brand').value;const scope=products.filter(p=>(!brand||p.brand===brand)&&(!onlyFav||familyIsFavorite(p.id)));const names=IPC_CATALOG.categories.filter(c=>scope.some(p=>IPC_CATALOG.categoryMatches(p,c)));const selected=$('category').value;if(selected&&!names.includes(selected))names.push(selected);root.innerHTML=[['','全部',IPC_METADATA.cards(scope).length],...names.map(c=>[c,c,IPC_METADATA.cards(scope.filter(p=>IPC_CATALOG.categoryMatches(p,c))).length])].map(([v,n,q])=>`<button type="button" class="chip" data-category="${h(v)}" aria-pressed="${v===selected}">${h(n)} <span>${q}</span></button>`).join('')}
function toggleFav(id){toggleFamilyFavorite(id)}
function favoriteSeriesCount(){return new Set([...favorites].map(id=>IPC_METADATA.family(id).id)).size}
function showProduct(id,code){const hit=IPC_CATALOG.resolve(id,code);if(!hit)return false;current=hit.p;shade=hit.index;photoIndex=0;if(!$('productDialog').open){returnFocus=document.activeElement;returnFocusState=captureControl(document.body);}globalThis.IPC_WORKSPACE?.recordRecent(id,hit.p.shades[hit.index]?.code||'');drawProduct();if(!$('productDialog').open)$('productDialog').showModal();document.body.classList.add('lock');return true}
const selectedKey=()=>current.id+'::'+(current.shades[shade]?.code||'');const shopName=()=>retail.stores.find(s=>s.id===activeShop&&s.id!=='other')?.name||'';const staffText=(p,s)=>p.jp+(s?' ['+s.code+'] '+s.name:'')+'\nこの商品はありますか？ テスターはありますか？';function observationRows(key,p){return (observations[key]||[]).map((o,i)=>`<div class="observation-row"><div><strong>${h(o.store)}</strong> · ${h(observationDate(o))}<div>${o.price?yen(o.price)+'（參考價差 '+(o.price-p.price>0?'+':'')+yen(o.price-p.price)+'）':'未記錄價格'} · ${h(o.trial)}</div><div class="small">${h(o.note)}</div></div><button class="outline" data-ob-remove="${i}" aria-label="刪除紀錄">刪除</button></div>`).join('')}function retailPanel(p){const k=selectedKey(),brandLink=retail.brandLinks[p.brand],listed=retail.tokyoListed.includes(p.id);return `<section class="store-detail"><h3>門市查找與現場紀錄</h3><p class="small">${listed?'@cosme TOKYO 官方取扱清單已列示此系列（2026-12-06）；不代表指定色號或即時庫存。':'尚無 IPC 個別系列門市查核；不代表未販售。'}</p>${brandLink?`<a href="${h(brandLink)}" target="_blank" rel="noopener noreferrer">@cosme TOKYO 品牌商品清單 ↗</a>`:''}<button class="outline staff" data-action="askStaff">複製日文詢問店員</button><div class="small">この商品はありますか？ テスターはありますか？（有這款商品嗎？有試用品嗎？）</div><details class="obs-details"><summary>現場紀錄（${(observations[k]||[]).length} 筆）</summary><label>門市名稱<input id="obsStore" maxlength="80" value="${h(shopName())}" placeholder="例如：@cosme TOKYO"></label><label>現場含稅單價（日圓；0＝未記錄）<input id="obsPrice" type="number" inputmode="numeric" min="0" max="99999999" step="1" value="0"></label><label>試用狀態<select id="obsTrial"><option>未試用</option><option>已試用</option><option>待比較</option></select></label><label>備註<textarea id="obsNote" maxlength="300" rows="2" placeholder="色號、妝效、貨架、促銷條件…"></textarea></label><button class="primary" data-action="saveObservation" type="button">儲存現場紀錄</button><p id="obsSaveStatus" class="small" role="status"></p><p class="small">僅為您的現場紀錄，不是即時庫存或公開售價；不會自動更改預算。</p>${observationRows(k,p)}</details></section>`}function saveObservation(key,record){const clean=cleanObservations({[key]:[record]})[key];if(!clean?.length)return false;observations[key]=[...clean,...(observations[key]||[])].slice(0,20);save();globalThis.IPC_RETAIL_UI?.refresh(key);return true}function metadataPanel(product) {
  const metadata = IPC_METADATA.record(product.id), variant = IPC_METADATA.variant(selectedKey()), selected = product.shades[shade];
  const nameLabels = {
    'official-tw': '臺灣官方品名', 'official-tw-family': '臺灣官方系列名稱',
    'official-tw-family-with-jp-packaging': '臺灣官方系列名稱＋日本包裝規格',
    'official-tw-collection-with-jp-shades': '臺灣官方系列名稱＋日本色號',
    'official-tw-family-with-jp-size': '臺灣官方系列名稱＋日本容量',
    'official-tw-family-with-translated-jp-edition': '臺灣官方系列名稱＋日本版本譯名',
    'descriptive-translation': '依日文原名整理的辨識譯名', 'provisional-translation': '暫譯，尚未取得臺灣官方品名'
  };
  const lifeLabels = { 'limited-marked': '資料標示限定；即時販售狀態未確認', 'listed': '查核日官方頁面有列示',
    'listed-as-of': '查核日官方頁面有列示', 'official-listed': '查核日官方頁面有列示',
    'official-shop-unavailable': '查核時官方商店不可購買', 'discontinued': '官方標示停止販售', 'unknown': '未確認現時販售狀態' };
  const volumeSource = selected?.volumeSource || product.volumeSource;
  const volumeDate = selected?.volumeVerified || product.volumeVerified;
  return `<section class="catalog-metadata"><h3>商品識別與資料來源</h3><dl>
    <dt>商品識別碼</dt><dd>${h(product.id)}</dd>
    <dt>既有資料紀錄日期</dt><dd>${h(metadata.evidence.legacyRecordDate || '未記錄')}</dd>
    <dt>獨立價格查核日期</dt><dd>${h(metadata.price.checkedAt || '尚未建立獨立日期')}</dd>
    ${product.priceEvidence ? `<dt>價格查核說明</dt><dd>${h(product.priceEvidence)}</dd>` : ''}
    <dt>圖片查核紀錄日期</dt><dd>${h(metadata.evidence.imageRecordDate || '未記錄')}</dd>
    ${selected?.productPhotoVerified ? `<dt>所選規格實品圖查核日期</dt><dd>${h(selected.productPhotoVerified)}</dd>` : ''}
    ${metadata.evidence.nameSource ? `<dt>中文名稱依據</dt><dd><a href="${h(metadata.evidence.nameSource)}" target="_blank" rel="noopener noreferrer">名稱來源 ↗</a></dd>` : ''}
    ${product.nameTranslationStatus ? `<dt>中文名稱狀態</dt><dd>${h(nameLabels[product.nameTranslationStatus] || '辨識譯名；請參照日文原名及來源')}</dd>` : ''}
    ${volumeSource ? `<dt>所選規格容量依據</dt><dd><a href="${h(volumeSource)}" target="_blank" rel="noopener noreferrer">容量來源 ↗</a>${volumeDate ? '（' + h(volumeDate) + '）' : ''}</dd>` : ''}
    <dt>所選規格 JAN</dt><dd>${h(variant?.jan || '尚未收錄')}</dd>
    <dt>販售狀態</dt><dd>${h(lifeLabels[metadata.lifecycle.state] || '查核狀態請參閱商品來源')}${metadata.lifecycle.checkedAt ? '（' + h(metadata.lifecycle.checkedAt) + '）' : ''}</dd>
  </dl></section>`;
}
function routineProducts(p){if(!p.routineGroup||!p.routineText)return '';const steps=new Map();for(const q of products){if((q.routineGroup===p.routineGroup||q.additionalRoutineGroup===p.routineGroup)&&Number.isInteger(q.routineStep)){const key=IPC_METADATA.family(q.id).id;if(!steps.has(key))steps.set(key,q)}}return `<details class="variant-picker"><summary>品牌使用順序與同系列商品</summary><p class="small">${h(p.routineText)}</p><div class="variant-options">${[...steps.values()].sort((a,b)=>a.routineStep-b.routineStep).map(q=>`<button class="outline" data-related="${h(q.id)}">${h(q.routineLabel||q.name)}</button>`).join('')}</div><p class="small">依品牌說明整理，非必須購買全部商品。<a href="${h(p.routineSource)}" target="_blank" rel="noopener noreferrer">官方使用說明</a></p></details>`}function purchaseGuide(product) {
  const guide = IPC_PURCHASE_GUIDES[product.id];
  if (!guide) return '';
  const required = (guide.requiredIds || []).map(id => IPC_CATALOG.get(id));
  const alternatives = (guide.alternativeIds || []).map(id => IPC_CATALOG.get(id));
  const tools = (guide.toolChoiceIds || []).map(id => IPC_CATALOG.get(id));
  const choices = required.length ? required : alternatives;
  const base = required.reduce((total, item) => total + item.price, product.price);
  const buttons = items => items.map(item => `<button class="outline" data-related="${h(item.id)}">${h(item.name)}${item.volume ? ' · ' + h(item.volume) : ''}<strong>${yen(item.price)}</strong></button>`).join('');
  return `<section class="variant-picker purchase-guide"><h3>購買前確認</h3><p>${h(guide.note)}</p>
    ${choices.length ? `<div class="small">${required.length ? '需另外購買的專用配件' : '首次購買可選的完整商品'}</div><div class="variant-options">${buttons(choices)}</div>` : ''}
    ${required.length ? `<p class="purchase-total"><strong>${tools.length ? '商品與專用粉盒參考合計' : '首次購買參考合計'}：${yen(base)}</strong><br><span class="small">本商品與上列專用配件的官網含稅參考價合計。各項分別加入清單；已有配件時只需購買補充裝。</span></p>` : ''}
    ${tools.length ? `<div class="small">上妝工具擇一，已有適用工具時可省略</div><div class="variant-options">${buttons(tools)}</div><p class="small">${tools.map(tool => h(tool.name) + '搭配合計 ' + yen(base + tool.price)).join('；')}。以上各為一種選擇，不會將兩件工具合併計入。</p>` : ''}
    <div class="small">${guide.sources.map((url, index) => `<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${index === 0 ? '商品包裝' : '配件／組合'}官網依據${guide.sources.length > 2 ? ' ' + (index + 1) : ''} ↗</a>`).join(' · ')}</div>
  </section>`;
}
function compatibleProducts(p){const ids=new Set(p.compatibleWith||[]);for(const q of products)if(q.compatibleWith?.includes(p.id))ids.add(q.id);for(const id of [...IPC_PURCHASE_GUIDES[p.id]?.requiredIds||[],...IPC_PURCHASE_GUIDES[p.id]?.toolChoiceIds||[]])ids.delete(id);if(!ids.size)return '';return `<section class="variant-picker"><h3>適用商品／另購配件</h3><div class="variant-options">${[...ids].map(id=>IPC_CATALOG.get(id)).filter(Boolean).map(q=>`<button class="outline" data-related="${h(q.id)}">${h(q.name)}<strong>${yen(q.price)}</strong></button>`).join('')}</div></section>`}function captureDetailState() {
  const root = $('productContent'), active = document.activeElement;
  return { key: root.dataset?.key, wasOpen: $('productDialog').open, focus: root.contains?.(active) ? {
    id: active.id, tag: active.tagName, data: { ...active.dataset }
  } : null, open: [...root.querySelectorAll('details')].map(item => item.open),
  fields: ['obsStore', 'obsPrice', 'obsTrial', 'obsNote'].map(id => [id, $(id)?.value]),
  scroll: $('productDialog').scrollTop || 0 };
}
function restoreDetailState(state, options = {}) {
  const root = $('productContent');
  if (root.dataset) root.dataset.key = selectedKey();
  const previousId = state.key?.split('::')[0];
  const sameFamily = previousId && IPC_CATALOG.get(previousId) && IPC_METADATA.family(previousId).id === IPC_METADATA.family(current.id).id;
  if (state.wasOpen && sameFamily) [...root.querySelectorAll('details')].forEach((item, index) => { if (state.open[index]) item.open = true; });
  if (state.key === selectedKey() && !options.resetObservation) for (const [id, value] of state.fields) {
    if ($(id) && value !== undefined) $(id).value = value;
  }
  if (!state.focus) return;
  const { id, data, tag } = state.focus;
  let target = id ? $(id) : null;
  if (!target || !root.contains?.(target)) target = [...root.querySelectorAll('button, input, select, textarea, summary, a')]
    .find(item => item.tagName === tag && Object.keys(data).length && Object.entries(data).every(([key, value]) => item.dataset[key] === value));
  if (!target || target.disabled) target = root.querySelector('[data-shade][aria-pressed="true"]') || root.querySelector('[data-action="close"]');
  target?.focus({ preventScroll: true });
  $('productDialog').scrollTop = state.scroll;
}
function emitSelectedProduct() {
  if (!current) return;
  document.dispatchEvent?.(new CustomEvent('ipc:product', { detail: { id: current.id, code: current.shades[shade]?.code || '' } }));
}
function drawProduct(options={}){const detailState=captureDetailState();const p=current,s=p.shades[shade],cards=IPC_METADATA.cards(visible),family=IPC_METADATA.family(p.id),idx=cards.findIndex(x=>x.id===family.id),members=family.productIds.map(id=>IPC_CATALOG.get(id));$('productContent').innerHTML=`<div class="dialog-head"><div><h2 id="productTitle">${h(p.name)}</h2><div class="small">${h(p.jp)}</div></div><button class="close" data-action="close">關閉</button></div><div class="detail"><div class="gallery">${imageMarkup(IPC_MEDIA.galleryImage(p,s,photoIndex),photoIndex===0?p.fallback:'',p.name,false,p.name+(s?' '+s.code+' '+s.name:'')+' 商品照片')}${p.images.length>1?`<button class="arrow left" data-action="photoPrev" aria-label="上一張照片" ${photoIndex===0?'disabled':''}>‹</button><button class="arrow right" data-action="photoNext" aria-label="下一張照片" ${photoIndex===p.images.length-1?'disabled':''}>›</button>`:''}</div><div class="caption">${photoIndex===0&&s?.productPhotoSourceType==='brand-linked-retailer'?'品牌指定商店商品照':photoIndex===0&&(s?.productPhoto||s?.imageType==='package')?('官方'+h(p.optionLabel||'色號')+'商品照'):p.imageRole==='official-retailer-product'?'品牌指定商店商品照':p.imageRole==='official-single-unit-reference'?'官方單瓶參考照（實際販售為多瓶組）':p.imageRole==='official-packaging-reference'?'官方包裝參考圖（現行包裝未確認）':p.imageRole==='official-assembly-reference'?'官方組裝／套組參考圖（實際內容請見說明）':p.shades.length?'共用商品照／系列代表照'+(p.representativeShade?'（'+h(p.representativeShade)+'）':''):'官方商品照'} ${photoIndex+1} / ${p.images.length}</div>${photoIndex===0&&s?.productPhotoNote?`<p class="small">${h(s.productPhotoNote)}</p>`:!(photoIndex===0&&s?.productPhoto)&&p.imageNote?`<p class="small">${h(p.imageNote)}</p>`:''}${s?.productPhotoSource?`<a class="small" href="${h(s.productPhotoSource)}" target="_blank" rel="noopener noreferrer">所選規格實品圖來源 ↗</a>`:''}${members.length>1?`<section class="variant-picker"><h3>選擇規格</h3><div class="variant-options">${members.map(q=>`<button class="outline" data-related="${h(q.id)}" aria-pressed="${q.id===p.id}">${h(q.variantLabel?[q.variantLabel,q.volume].filter(Boolean).join(' · '):q.volume||q.name)}${q.package==='refill'&&!q.variantLabel?' · 補充蕊／包':''}${q.limited?' · 限量':''}<strong>${yen(q.price)}</strong></button>`).join('')}</div><p class="small">同系列規格分組；各規格獨立購買。${family.basis==='existing-catalog-name-and-packaging'?'關聯尚待品牌複核。':''}</p></section>`:''}${s?`<div class="selected">${h('['+s.code+']'+(s.name===s.code?'':' '+s.name))}</div>`:''}<div class="swatches">${p.shades.map((x,i)=>`<button class="swatch" data-shade="${i}" aria-pressed="${i===shade}">${imageMarkup(x.image,x.fallback,x.name,true)}<strong>${h(x.code)}</strong><span>${h(x.name===x.code?'':x.name)}${x.limited?' · 限定':''}</span></button>`).join('')}</div>${s?`<div class="shade-preview"><div class="small">目前${h(p.optionLabel||'色號')}的${p.optionLabel==='香調'?'官方香調圖片':s.imageType==='package'?'官方外盒（非試色）':s.imageType==='product'?'官方商品局部／實品圖（非肌膚試色）':s.imageType==='refill'?'官方補充蕊照片（非肌膚試色）':'官網色票／妝效圖'}</div>${imageMarkup(s.image,'',s.name,true,(p.optionLabel||'色號')+' '+s.code+' '+s.name+' 官網圖片')}</div>`:''}${s?.url?`<a class="small shade-source" href="${h(s.url)}" target="_blank" rel="noopener noreferrer">所選${h(p.optionLabel||'色號')}官網 ↗</a>`:''}${p.shadeChart?`<details class="shade-chart"><summary>官方色號總覽（放大）</summary><a href="${h(p.shadeChart)}" target="_blank" rel="noopener noreferrer"><img src="${h(p.shadeChart)}" alt="官方色號總覽" loading="lazy"><span class="chart-fallback">圖片暫時無法顯示，請開啟官方原圖。</span></a><a href="${h(p.shadeChart)}" target="_blank" rel="noopener noreferrer">開啟原圖 ↗</a>${p.shadeChartExtra?`<p><a href="${h(p.shadeChartExtra)}" target="_blank" rel="noopener noreferrer">官方唇部妝效總覽 ↗</a></p>`:""}</details>`:''}${p.shades.length&&p.optionLabel!=='香調'?'<div class="small">螢幕顯色可能與實品不同。</div>':''}${s?.volume||p.volume||p.spf||p.regulatoryClass?`<div class="spec">${h([s?.volume||p.volume,s?.spf||p.spf,p.regulatoryClass==='JP-quasi-drug'?'日本醫藥部外品':null].filter(Boolean).join(' · '))}</div>`:''}<div class="price">${yen(p.price)} <small>${h(priceLabel(p))}</small></div>${p.salePrice?`<div class="note">官網特賣快照：${yen(p.salePrice)}（${h(p.saleVerified)} 查閱；非即時價格）。購物清單仍以原定價為預算，可自行調整實際價格。</div>`:''}${p.priceSource?`<a class="small" href="${h(p.priceSource)}" target="_blank" rel="noopener noreferrer">參考價來源 ↗</a>`:''}${unitPrice(p,s)?`<div class="small unit-price">${h(unitPrice(p,s))}（依參考價換算）</div>`:''}${s?.jan||p.jan?`<div class="jan-detail"><strong>JAN：${h(s?.jan||p.jan)}</strong><button class="outline" data-action="copyJan">複製條碼</button>${(s?.janSource||p.janSource)?`<a href="${h(s?.janSource||p.janSource)}" target="_blank" rel="noopener noreferrer">JAN 查核來源 ↗</a>`:''}</div>`:''}${p.officialShopStatus==='unavailable'?'<div class="note">日本官網查核時顯示目前不可購買；實體門市未確認。</div>':''}${p.brand==='FANCL'&&['3727-31','3728-31'].includes(p.sourceId)?'<div class="small">2026-12-06 官網註明增量活動期間一般瓶可能以 140 mL 出貨；實際門市規格未確認。</div>':''}${p.note?`<div class="note">${h(p.note)}</div>`:''}${p.onlineOnly?'<div class="note">日本官網通販限定；實體門市未確認。</div>':''}${routineProducts(p)}${purchaseGuide(p)}${compatibleProducts(p)}<div class="detail-actions"><button class="primary" data-action="add">加入購物清單</button><button class="outline" data-action="copyName">複製日文與色號</button><button class="outline" data-action="favorite" aria-pressed="${familyIsFavorite(p.id)}">${familyIsFavorite(p.id)?'♥ 系列已收藏':'♡ 收藏系列'}</button><button class="outline" data-action="compare" aria-pressed="${globalThis.IPC_WORKSPACE?.hasCompare(p.id,s?.code||'')||false}">${globalThis.IPC_WORKSPACE?.hasCompare(p.id,s?.code||'')?"移除比較":"加入比較"}</button><button class="outline" data-action="share">複製商品連結</button><a class="linkbtn" href="${p.url}" target="_blank" rel="noopener noreferrer">官網 ↗</a></div>${awardDetails(p)?`<details class="product-extra"><summary>美妝大賞紀錄</summary>${awardDetails(p)}</details>`:''}<details class="product-extra"><summary>資料來源及商品識別</summary>${metadataPanel(p)}</details><details class="product-extra"><summary>門市工具及現場紀錄</summary>${retailPanel(p)}</details></div><div class="pager"><button class="close" data-action="prev" ${idx<=0?'disabled':''}>上一款</button><strong>${idx>=0?idx+1:'–'} / ${cards.length}</strong><button class="close" data-action="next" ${idx<0||idx>=cards.length-1?'disabled':''}>下一款</button></div>`;activateImages($('productContent'));restoreDetailState(detailState,options);if(options.syncSelection!==false)emitSelectedProduct()}
const effectivePrice=x=>customPrices[x.key]??x.p.price;function setCustomPrice(k,value){if(!Object.prototype.hasOwnProperty.call(cart,k)||!keyValid(k))return false;if(String(value).trim()===''){delete customPrices[k];save();return true}const n=Number(value);if(!Number.isInteger(n)||n<0||n>99999999)return false;customPrices[k]=n;save();return true}function assignVisit(key,id){const next=IPC_PLANNER.assign(visitPlan,key,id,cart,purchased);if(!next)return false;visitPlan=next;save();return true}function visitOptions(key){const split=Object.keys(visitPlan.allocations?.[key]||{}).length&&!visitPlan.assignments[key];return (split?'<option value="split" selected disabled>已分配部分數量／多間店</option>':'')+'<option value="">尚未分配門市</option>'+visitPlan.stops.map(s=>`<option value="${h(s.id)}" ${visitPlan.assignments[key]===s.id?'selected':''}>${h(s.name)}</option>`).join('')}function entries(){return Object.entries(cart).map(([key,qty])=>{const [id,code]=key.split('::'),p=products.find(x=>x.id===id);if(!p||!Number.isInteger(qty)||qty<1||qty>999)return null;const s=p.shades.find(x=>x.code===code);if(code&&!s)return null;return{key,p,s,qty}}).filter(Boolean)}function updateTotals(){const e=entries();$('items').textContent=`購物清單・${e.reduce((n,x)=>n+x.qty,0)} 件`;$('total').textContent=yen(e.reduce((n,x)=>n+x.qty*effectivePrice(x),0));globalThis.IPC_WORKSPACE?.refresh();globalThis.IPC_RETAIL_UI?.refresh()}function add(){const key=current.id+'::'+(current.shades[shade]?.code||'');cart[key]=Math.min(999,(cart[key]||0)+1);save();updateTotals();const btn=$('productContent').querySelector('[data-action=add]');if(btn){btn.textContent='已加入購物清單 ✓';clearTimeout(add.t);add.t=setTimeout(()=>{if(btn.isConnected)btn.textContent='加入購物清單'},1000)}notify('已加入購物清單')}
function captureControl(root) {
  const active = document.activeElement;
  if (!root.contains?.(active)) return null;
  const group = active.closest?.('[data-visit-group]');
  return {
    id: active.id, tag: active.tagName, data: { ...active.dataset },
    scopeId: active.parentElement?.closest?.('[id]')?.id || null,
    visitGroup: group ? group.dataset.visitGroup : null
  };
}
function restoreControl(root, state) {
  if (!state) return;
  const scope = state.scopeId ? $(state.scopeId) : null;
  const matches = item => root.contains?.(item) && !item.closest?.('[hidden]') &&
    (!scope || scope.contains(item)) &&
    (state.visitGroup === null || state.visitGroup === undefined || item.closest?.('[data-visit-group]')?.dataset.visitGroup === state.visitGroup);
  let target = state.id ? $(state.id) : null;
  if (!target || !matches(target)) target = [...(scope && root.contains?.(scope) ? scope : root).querySelectorAll('button, input, select, textarea')].find(item =>
    matches(item) && item.tagName === state.tag && Object.keys(state.data).length && Object.entries(state.data).every(([key, value]) => item.dataset[key] === value));
  if (target && !target.disabled) { target.focus({ preventScroll: true }); return true; }
  return false;
}
function drawCart() {
  const focused = captureControl($('cartContent'));
  const items = entries(), total = items.reduce((sum, item) => sum + item.qty * effectivePrice(item), 0);
  const bought = items.reduce((sum, item) => sum + purchasedQty(item.key) * effectivePrice(item), 0);
  $('cartContent').innerHTML = (items.length ? items.map(item => {
    const done = purchasedQty(item.key);
    return `<div class="listrow"><div>
      <label class="check"><input type="checkbox" data-purchased="${h(item.key)}" ${done === item.qty ? 'checked' : ''}> 全部已購買</label>
      <strong>${h(item.p.name)}</strong>
      <div class="small">${h(item.p.jp)} ${item.s ? h('[' + item.s.code + '] ' + item.s.name) : ''}</div>
      <label class="custom-price">已購買數量<input data-purchased-qty="${h(item.key)}" type="number" inputmode="numeric" min="0" max="${item.qty}" step="1" value="${done}"></label>
      <p class="small purchase-progress">已買 ${done} / ${item.qty} 件 · 尚需 ${item.qty - done} 件</p>
      <label class="custom-price">計畫購買門市（安排未購買數量）<select data-visit-assign="${h(item.key)}">${visitOptions(item.key)}</select></label>
      <div class="cart-reference">官網參考單價 ${yen(item.p.price)}</div>
      <label class="custom-price">自訂含稅單價（JPY）<input data-custom-price="${h(item.key)}" type="number" inputmode="numeric" min="0" max="99999999" step="1" placeholder="${item.p.price}" value="${customPrices[item.key] ?? ''}"></label>
      <div class="cart-line-total">小計 ${yen(effectivePrice(item) * item.qty)}${customPrices[item.key] !== undefined ? ' · 自訂價格' : ' · 參考價格'}</div>
      ${observations[item.key]?.length ? `<div class="small">現場紀錄 ${observations[item.key].length} 筆；最新 ${h(observations[item.key][0].store)} ${observations[item.key][0].price ? yen(observations[item.key][0].price) : ''}</div>` : ''}
      <button class="outline cart-detail" data-cart-open="${h(item.key)}">商品／門市紀錄</button>
    </div><div class="qty">
      <button data-qty="-1" data-key="${h(item.key)}" aria-label="減少數量">−</button><span>${item.qty}</span>
      <button data-qty="1" data-key="${h(item.key)}" aria-label="增加數量">＋</button>
    </div></div>`;
  }).join('') : '<div class="empty">清單目前沒有商品。</div>') + `
    <div class="price">預估合計 ${yen(total)}</div><p>尚未購買：${yen(total - bought)}</p><p>已標記購買：${yen(bought)}</p>
    <label for="budget">本次日圓預算（0 表示不設定）</label>
    <input id="budget" inputmode="numeric" type="number" min="0" max="99999999" step="1" value="${budget}">
    <p id="budgetSummary" aria-live="polite">${budget ? total > budget ? '超出預算 ' + yen(total - budget) : '預算剩餘 ' + yen(budget - total) : '尚未設定預算'}</p>
    <p class="small">自訂單價優先計算，留白則採官網參考價。已購買金額仍為清單估算，非收據。分店分配與各店已購數量可在「逛店」頁調整。${storageOK ? '' : '本機儲存不可用，請先匯出備份。'}</p>
    <div class="detail-actions"><button class="primary" id="export" ${items.length ? '' : 'disabled'}>匯出購物清單（TXT）</button>
      <button class="outline" id="backupExport">備份全部資料（JSON）</button><button class="outline" id="backupImport">匯入備份</button>
      <button class="outline" id="copyCart" ${items.length ? '' : 'disabled'}>複製未購買清單</button></div>`;
  $('cartContent').querySelectorAll('[data-purchased]').forEach(input => {
    const quantity = purchasedQty(input.dataset.purchased);
    input.indeterminate = quantity > 0 && quantity < cart[input.dataset.purchased];
  });
  restoreControl($('cartContent'), focused);
}
function downloadText(t,type,name){const url=URL.createObjectURL(new Blob([t],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
async function exportBackup() {
  await flushState();
  await syncExternalState();
  const payload = { ...snapshotState(), appVersion: IPC_RELEASE.version, exportedAt: new Date().toISOString() };
  downloadText(JSON.stringify(payload, null, 2), 'application/json', 'ipc-backup.json');
}
async function importBackup(file) {
  if (!file) return false;
  if (file.size > IPC_STATE.backupLimit(IPC_METADATA.stats.variants)) {
    notify('備份檔超過目前型錄可容納的資料上限。'); return false;
  }
  let next;
  try { next = cleanState(JSON.parse(await file.text())); }
  catch { notify('無法匯入：備份格式錯誤。'); return false; }
  if (!window.confirm('匯入將取代目前收藏、購物清單、購買進度、預算、現場紀錄、自訂單價、門市規劃、比較清單、最近瀏覽與顯示設定。舊版備份未包含的項目將重設。' +
      (next.dropped ? '另有 ' + next.dropped + ' 筆無法對應的資料將略過。' : '') + ' 確定繼續？')) return false;
  const confirmedMutation = localMutation, controller = new AbortController();
  pendingImports.add(controller);
  importsPending++;
  updateStorageStatus();
  const canceled = () => controller.signal.aborted || localMutation !== confirmedMutation;
  const replace = async () => {
    if (canceled()) throw new Error('import-canceled-by-later-edit');
    if (databaseInitializationFailed) throw new Error('本機資料庫無法使用');
    const epoch = globalThis.crypto?.randomUUID?.() || Date.now() + ':' + Math.random();
    let captured;
    if (persistence) {
      const committed = await persistence.update(raw => {
        if (canceled()) throw new Error('import-canceled-by-later-edit');
        captured = { draft: IPC_STATE.clone(cleanState(snapshotState())), mutation: localMutation, conflicts: [] };
        return { state: { ...next, stateEpoch: epoch, revision: nextRevision(raw) }, result: null };
      }, { signal: controller.signal, replaceMissing: true });
      acceptCommitted(committed.state, captured, { imported: true });
    } else {
      let raw;
      try { raw = IPC_STATE.read(localStorage); } catch { raw = null; }
      IPC_STATE.write(localStorage, { ...next, stateEpoch: epoch, revision: nextRevision(raw) });
      stateEpoch = epoch; stateRevision = nextRevision(raw); stateBaseline = IPC_STATE.clone(next); stateWasStored = true; storageOK = true;
      applyRuntimeState(next, { preserveActiveDraft: false }); updateStorageStatus();
    }
  };
  try {
    await flushState();
    if (navigator.locks?.request) await navigator.locks.request(IPC_STATE.STORAGE_KEY, { signal: controller.signal }, replace);
    else await replace();
  } catch (error) {
    notify(error.message === 'import-canceled-by-later-edit' || canceled() ?
      '未匯入：等待期間有新的操作，已取消本次匯入並保留後來的變更。' :
      '未匯入：裝置儲存空間不足或不可用，原有資料未變更。請保留備份。');
    return false;
  } finally {
    pendingImports.delete(controller);
    importsPending--;
    updateStorageStatus();
    if (saveRequested && !savePending) scheduleSave();
  }
  notify('已完整匯入備份。'); return true;
}

function copyCart(){const e=entries().filter(x=>purchasedQty(x.key)<x.qty);const t=e.map(x=>`${x.p.brand} ${x.p.jp}${x.s?' ['+x.s.code+'] '+x.s.name:''} × ${x.qty-purchasedQty(x.key)}`).join('\n');if(!t){notify('沒有尚未購買的商品');return}if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>notify('已複製未購買清單')).catch(()=>window.prompt('請手動複製',t));else window.prompt('請手動複製',t)}
async function exportCart() {
  await flushState();
  await syncExternalState();
  const items = entries(), total = items.reduce((sum, item) => sum + item.qty * effectivePrice(item), 0);
  const text = ['日本彩妝購物清單', `IPC v${IPC_RELEASE.version}｜匯出 ${IPC_STATE.localDate()}｜日圓含稅參考價`, '',
    ...items.flatMap(item => [
      `${item.p.brand}｜${item.p.name}｜${item.p.jp}${item.s ? '｜[' + item.s.code + '] ' + item.s.name : ''}`,
      `數量 ${item.qty} × ${yen(effectivePrice(item))} = ${yen(item.qty * effectivePrice(item))}（${customPrices[item.key] !== undefined ? '自訂含稅單價' : priceLabel(item.p)}；參考價 ${yen(item.p.price)}）`,
      `已購買 ${purchasedQty(item.key)} 件｜尚需 ${item.qty - purchasedQty(item.key)} 件`,
      '價格查核日期：' + (item.p.priceVerified || '尚未建立獨立日期'),
      '門市分配：' + IPC_PLANNER.groups(visitPlan, [item], purchased, effectivePrice).filter(group => group.quantity)
        .map(group => `${group.name} ${group.quantity} 件`).join('、'),
      item.s?.url || item.p.url, ''
    ]), `預估總計 ${yen(total)}`].join('\n');
  downloadText(text, 'text/plain;charset=utf-8', 'japan-beauty-shopping-list.txt');
}
$('grid').addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.open)showProduct(b.dataset.open,IPC_CATALOG.matchShade(IPC_CATALOG.get(b.dataset.open),$('search').value));if(b.dataset.familyFav)toggleFamilyFavorite(b.dataset.familyFav);else if(b.dataset.fav)toggleFav(b.dataset.fav)});['brand','sort','subtype','package','priceBand'].forEach(id=>$(id).addEventListener('change',render));$('category').addEventListener('change',()=>{$('subtype').value='';render()});$('search').addEventListener('input',render);function setFav(v){onlyFav=v;$('all').setAttribute('aria-pressed',!v);$('fav').setAttribute('aria-pressed',v);render()}$('all').onclick=()=>setFav(false);$('fav').onclick=()=>setFav(true);$('reset').onclick=()=>{$('brand').value='';$('category').value='';$('sort').value='';$('subtype').value='';$('package').value='';$('listedOnly').checked=false;$('priceBand').value='';$('awardYear').value='';$('awardKind').value='';awardsOnly=false;$('janSearch').value='';$('janResult').textContent='輸入包裝上的 JAN 條碼。';$('search').value='';setFav(false)};
$('productContent').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.related){const target=IPC_CATALOG.get(b.dataset.related),code=current.shades[shade]?.code;const same=target&&IPC_METADATA.family(target.id)?.id===IPC_METADATA.family(current.id)?.id&&target.shades.some(x=>x.code===code);showProduct(b.dataset.related,same?code:undefined);return}if(b.dataset.obRemove!==undefined){const k=selectedKey(),i=Number(b.dataset.obRemove);if(observations[k]&&Number.isInteger(i)&&i>=0&&i<observations[k].length){observations[k].splice(i,1);if(!observations[k].length)delete observations[k];save();globalThis.IPC_RETAIL_UI?.refresh();drawProduct();$('productContent').querySelector('.store-detail').closest('details.product-extra').open=true;$('productContent').querySelector('.obs-details').open=true}return}if(b.dataset.shade!==undefined){shade=Number(b.dataset.shade);photoIndex=0;drawProduct();return}const a=b.dataset.action;switch(a){case'close':$('productDialog').close();break;case'add':add();break;case'copyName':{const s=current.shades[shade];const t=current.jp+(s?' ['+s.code+'] '+s.name:'');if(navigator.clipboard){navigator.clipboard.writeText(t).then(()=>notify('已複製日文商品名稱')).catch(()=>window.prompt('請手動複製',t))}else window.prompt('請手動複製',t);break}case'compare':globalThis.IPC_WORKSPACE?.toggleCompare(current.id,current.shades[shade]?.code||'');drawProduct();break;case'share':globalThis.IPC_WORKSPACE?.share(current, current.shades[shade]);break;case'copyJan':{const t=current.shades[shade]?.jan||current.jan;if(!t)break;if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>notify('已複製 JAN 條碼')).catch(()=>window.prompt('請手動複製',t));else window.prompt('請手動複製',t);break}case'askStaff':{const t=staffText(current,current.shades[shade]);if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>notify('已複製詢問店員文字')).catch(()=>window.prompt('請手動複製',t));else window.prompt('請手動複製',t);break}case'saveObservation':{const price=Number($('obsPrice').value),record={store:$('obsStore').value.trim(),price,trial:$('obsTrial').value,note:$('obsNote').value,date:new Date().toISOString(),localDate:IPC_STATE.localDate(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone};const key=selectedKey();if(!saveObservation(key,record)){const msg=$('obsSaveStatus');if(msg)msg.textContent='請輸入門市名稱及有效整數價格';notify('請輸入門市名稱及有效整數價格');break}drawProduct({resetObservation:true});$('productContent').querySelector('.store-detail').closest('details.product-extra').open=true;$('productContent').querySelector('.obs-details').open=true;$('obsSaveStatus').textContent=storageOK?'已儲存現場紀錄':'紀錄已加入，但本機儲存失敗；請備份';notify('已儲存現場紀錄');break}case'favorite':toggleFav(current.id);break;case'photoPrev':photoIndex=Math.max(0,photoIndex-1);drawProduct();break;case'photoNext':photoIndex=Math.min(current.images.length-1,photoIndex+1);drawProduct();break;case'prev':case'next':let cards=IPC_METADATA.cards(visible),idx=cards.findIndex(x=>x.id===IPC_METADATA.family(current.id).id)+(a==='prev'?-1:1);if(cards[idx]){current=cards[idx].p;shade=0;photoIndex=0;globalThis.IPC_WORKSPACE?.recordRecent(current.id,current.shades[shade]?.code||'');drawProduct();$('productDialog').scrollTop=0}break}});$('cartBtn').onclick=()=>{drawCart();$('cartDialog').showModal();document.body.classList.add('lock')};$('closeCart').onclick=()=>$('cartDialog').close();$('cartContent').addEventListener('change',e=>{const t=e.target;if(t.dataset.visitAssign!==undefined){if(!assignVisit(t.dataset.visitAssign,t.value))notify('無法分配門市');drawCart();updateTotals()}else if(t.dataset.customPrice!==undefined){if(!setCustomPrice(t.dataset.customPrice,t.value)){notify('請輸入有效的非負整數價格，或留白恢復參考價。')}drawCart();updateTotals()}else if(t.dataset.purchased!==undefined){setPurchasedQty(t.dataset.purchased,t.checked?cart[t.dataset.purchased]:0);save();drawCart();updateTotals()}else if(t.dataset.purchasedQty!==undefined){if(!setPurchasedQty(t.dataset.purchasedQty,Number(t.value)))notify('已購買數量必須介於 0 與清單數量之間。');save();drawCart();updateTotals()}else if(t.id==='budget'){budget=Math.max(0,Math.min(99999999,Math.floor(Number(t.value)||0)));save();drawCart();updateTotals()}});$('cartContent').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.cartOpen){const [id,code]=b.dataset.cartOpen.split('::');$('cartDialog').close();showProduct(id,code);return}if(b.id==='export')exportCart();else if(b.id==='backupExport')exportBackup();else if(b.id==='backupImport')$('backupFile').click();else if(b.id==='copyCart')copyCart();else if(b.dataset.qty){const k=b.dataset.key;cart[k]=Math.min(999,Math.max(0,(cart[k]||0)+Number(b.dataset.qty)));if(cart[k]===0){delete cart[k];delete purchased[k];delete customPrices[k];delete visitPlan.assignments[k];if(visitPlan.allocations)delete visitPlan.allocations[k];if(visitPlan.purchases)delete visitPlan.purchases[k]}else{setPurchasedQty(k,Math.min(purchasedQty(k),cart[k]))}save();drawCart();updateTotals()}};for(const id of ['productDialog','cartDialog']){const d=$(id);d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>{if(d.open)return;if(!$('productDialog').open&&!$('cartDialog').open)document.body.classList.remove('lock');if(id==='productDialog'){current=null;globalThis.IPC_WORKSPACE?.productClosed();if(!restoreControl(document.body,returnFocusState)){const target=returnFocus?.isConnected&&!returnFocus.closest?.('[hidden]')?returnFocus:document.querySelector?.('[data-page]:not([hidden]) h2')||$('search');target?.focus({preventScroll:true})}}else{$('cartBtn').focus({preventScroll:true})}})}$('brand').innerHTML='<option value="">全部品牌</option>'+[...new Set(products.map(p=>p.brand))].map(x=>`<option>${h(x)}</option>`).join('');$('category').innerHTML='<option value="">全部分類</option>'+IPC_CATALOG.categories.map(x=>`<option>${h(x)}</option>`).join('');$('subtype').innerHTML='<option value="">全部細分類</option>'+[...new Set(products.map(p=>p.subtype).filter(Boolean))].sort().map(x=>`<option>${h(x)}</option>`).join('');$('catalogDataSummary').textContent=`${IPC_METADATA.stats.series} 個系列與獨立商品 · ${IPC_METADATA.stats.variants} 個可選購物規格 · ${IPC_METADATA.stats.jan} 組 JAN · ${IPC_METADATA.stats.imageDates} 項有圖片查核紀錄日期 · ${IPC_METADATA.stats.priceDates} 項有獨立價格查核日期`;$('overview').textContent=`${products.length} 項正式商品${discoveryItems.length?' · '+discoveryItems.length+' 項探索':''} · ${new Set(products.map(p=>p.brand)).size} 個品牌`; $('brandTiles').addEventListener('click',e=>{const b=e.target.closest('button[data-brand]');if(!b)return;$('brand').value=$('brand').value===b.dataset.brand?'':b.dataset.brand;$('category').value='';$('subtype').value='';render();globalThis.IPC_WORKSPACE?.navigate('catalog')}); $('coverage').textContent=`${products.length} 項商品、${products.reduce((n,p)=>n+p.shades.length,0)} 個色號與其他選項`;$('chips').addEventListener('click',e=>{const b=e.target.closest('button[data-category]');if(b){$('category').value=b.dataset.category;$('subtype').value='';render();const active=$('chips').querySelector('[aria-pressed="true"]');active?.focus()}});$('backupFile').addEventListener('change',e=>{const file=e.target.files?.[0];e.target.value='';importBackup(file)});function drawShop(){const s=retail.stores.find(x=>x.id===activeShop);$('shopLinks').innerHTML=s?`<div class="shop-links"><a href="${h(s.link)}" target="_blank" rel="noopener noreferrer">${h(s.name)} 官方資訊 ↗</a>${s.brands?`<a href="${h(s.brands)}" target="_blank" rel="noopener noreferrer">取扱品牌 ↗</a>`:''}${s.map?`<a href="${h(s.map)}" target="_blank" rel="noopener noreferrer">官方店內地圖 ↗</a>`:''}</div>`:'';$('listedOnly').disabled=activeShop!=='tokyo';if(activeShop!=='tokyo')$('listedOnly').checked=false}$('shopSelect').innerHTML='<option value="">尚未選擇</option>'+retail.stores.map(s=>`<option value="${h(s.id)}">${h(s.name)}</option>`).join('');$('shopSelect').value=activeShop;$('shopSelect').addEventListener('change',()=>{activeShop=$('shopSelect').value;save();drawShop();render()});$('listedOnly').addEventListener('change',render);$('shopToggle').onclick=()=>{const c=$('shopControls');c.hidden=!c.hidden;$('shopToggle').setAttribute('aria-expanded',!c.hidden)};function lookupBarcode(){const q=$('janSearch').value;if(!validJan(q)){$('janResult').textContent='條碼長度或檢查碼不正確，請重新核對包裝。';return}const match=findJan(q);if(!match){$('janResult').innerHTML='目前 IPC 尚未收錄此條碼，不代表商品不存在。 <a href="https://www.google.com/search?q='+encodeURIComponent(normalizeJan(q)+' JAN 商品')+'" target="_blank" rel="noopener noreferrer">自行查找 ↗</a>';return}$('janResult').textContent='已找到 '+match.p.name;showProduct(match.p.id,match.p.shades[match.index]?.code||'')}$('awardYear').innerHTML='<option value="">全部年份</option>'+IPC_AWARDS.years.map(y=>`<option value="${y}">${y}</option>`).join('');$('awardKind').innerHTML='<option value="">全部類型</option>'+Object.entries(IPC_AWARDS.kinds).map(([k,v])=>`<option value="${h(k)}">${h(v)}</option>`).join('');$('awardQuick').onclick=()=>{if(awardFiltered()){awardsOnly=false;$('awardYear').value='';$('awardKind').value=''}else{awardsOnly=true;$('awardDirectory').open=true}render()};['awardYear','awardKind'].forEach(id=>$(id).addEventListener('change',render));$('awardResults').addEventListener('click',e=>{const b=e.target.closest('[data-award-product]');if(b)showProduct(b.dataset.awardProduct)});$('gridView').onclick=()=>setDisplayMode('grid');$('listView').onclick=()=>setDisplayMode('list');$('janFind').onclick=lookupBarcode;$('janSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();lookupBarcode()}});drawShop();render();updateTotals();

updateStorageStatus();
for (const id of ['dismissSync', 'productDismissSync', 'cartDismissSync']) $(id).onclick = () => {
  recoveryDrafts.length = 0;
  showSyncConflict('');
};
for (const id of ['recoverSync', 'productRecoverSync', 'cartRecoverSync']) $(id).onclick = exportRejectedState;
if ('serviceWorker' in navigator && (globalThis.isSecureContext || location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    const status = $('offlineStatus');
    const describe = () => {
      if (registration.waiting) status.textContent = '新版已準備完成。關閉所有 IPC 頁面後重新開啟，即可使用新版。';
      else if (registration.active) status.textContent = '網站基本頁面已支援離線開啟；官網圖片仍需連網。';
      else status.textContent = '正在準備離線頁面。';
    };
    describe();
    registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', describe));
    navigator.serviceWorker.ready.then(describe);
  }).catch(() => { $('offlineStatus').textContent = '離線頁面尚未準備完成，請連網後重新開啟。'; });
}

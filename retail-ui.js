/* IPC v2.10: local store plans, split quantities, and price observations. */
(() => {
  'use strict';
  const retailer = id => IPC_RETAILERS.find(row => row.id === id);
  const productLabel = (product, selectedShade) => product.brand + ' · ' + product.name + (selectedShade ? ' [' + selectedShade.code + '] ' + selectedShade.name : '');
  const groupRows = () => IPC_PLANNER.groups(visitPlan, entries(), purchased, effectivePrice);
  const localDate = row => typeof observationDate === 'function' ? observationDate(row) : new Intl.DateTimeFormat('sv-SE').format(new Date(row.date));

  function drawPrices(preferred) {
    const keys = Object.keys(observations).filter(key => IPC_PLANNER.latestPrices(observations[key]).length && keyValid(key));
    const old = typeof preferred === 'string' ? preferred : $('observedProduct').value;
    $('observedProduct').innerHTML = keys.length ? keys.map(key => {
      const [id, code] = key.split('::'), hit = IPC_CATALOG.resolve(id, code);
      return `<option value="${h(key)}">${h(productLabel(hit.p, hit.p.shades[hit.index]))}</option>`;
    }).join('') : '<option value="">尚無價格紀錄</option>';
    $('observedProduct').value = keys.includes(old) ? old : keys[0] || '';
    const key = $('observedProduct').value, rows = IPC_PLANNER.latestPrices(observations[key]);
    $('observedPrices').innerHTML = rows.length ? rows.map((row, index) => `<article class="observed-price"><div><strong>${h(row.store)}</strong><span class="small">${h(localDate(row))} · ${h(row.trial)}</span><p class="small">${h(row.note)}</p></div><div><b>${yen(row.price)}</b>${Object.prototype.hasOwnProperty.call(cart, key) ? `<button class="outline" data-apply-observed="${index}">套用至清單</button>` : ''}</div></article>`).join('') : '<p class="small">於商品詳細頁記錄現場價格後，即可比較同一規格。</p>';
  }

  function allocationEditor(item, group) {
    const pending = cart[item.key] - purchasedQty(item.key);
    if (!pending || !visitPlan.stops.length) return '';
    return `<details class="visit-allocation"><summary>分配待購數量</summary><form data-plan-allocation="${h(item.key)}"><label>門市<select name="store">${visitPlan.stops.map(stop => `<option value="${h(stop.id)}" ${stop.id === group.id ? 'selected' : ''}>${h(stop.name)}</option>`).join('')}</select></label><label>安排件數<input name="quantity" type="number" min="0" max="${pending}" step="1" value="${group.id ? item.remainingQty : 0}" inputmode="numeric" required></label><button class="outline" type="submit">設定數量</button><p class="small">這個規格尚有 ${pending} 件未購買。設為 0 可取消該店安排；其他門市的安排保留。</p></form></details>`;
  }

  function attributionEditor(item, group) {
    if (group.id || !item.boughtQty || !visitPlan.stops.length) return '';
    return `<details class="visit-allocation"><summary>補記已購買門市</summary><form data-purchase-attribution="${h(item.key)}"><label>購買門市<select name="store">${visitPlan.stops.map(stop => `<option value="${h(stop.id)}">${h(stop.name)}</option>`).join('')}</select></label><label>補記件數<input name="quantity" type="number" min="1" max="${item.boughtQty}" step="1" value="1" inputmode="numeric" required></label><button class="outline" type="submit">補記門市</button><p class="small">將已買但未記錄門市的 ${item.boughtQty} 件補上購買地點，已購買總數不變。</p></form></details>`;
  }

  function refresh(preferred) {
    const active = document.activeElement;
    const focusedPurchase = active?.dataset?.planPurchased ? {key: active.dataset.planPurchased, store: active.dataset.planStore || ''} : null;
    const groups = groupRows();
    $('visitGroups').innerHTML = groups.map(group => `<article class="visit-group" data-visit-group="${h(group.id)}"><div class="section-head"><div><strong>${h(group.name)}</strong><div class="small">${group.id ? h(retailer(group.retailer)?.name) : '待購安排與已購買門市尚待補充'} · ${group.quantity} 件</div></div>${group.id ? `<button class="outline" data-remove-visit="${h(group.id)}">移除</button>` : ''}</div><div class="visit-metrics"><span>預估合計 <b>${yen(group.total)}</b></span><span>尚未購買 <b>${yen(group.remaining)}</b></span></div>${group.items.length ? group.items.map(item => `<div class="visit-item"><button class="workspace-product" data-visit-product="${h(item.key)}"><span><strong>${h(productLabel(item.p, item.s))}</strong><small>已買 ${item.boughtQty} 件 · 待購 ${item.remainingQty} 件 · ${yen(effectivePrice(item))}／件</small></span><b>${yen(item.qty * effectivePrice(item))} ›</b></button><label class="small">${group.id ? '本店已買件數' : '未記錄門市的已買件數'}<input type="number" min="0" max="${cart[item.key]}" step="1" inputmode="numeric" value="${item.boughtQty}" data-plan-purchased="${h(item.key)}" data-plan-store="${h(group.id)}"></label>${cart[item.key] > purchasedQty(item.key) ? `<label class="small">全部待購件數安排至<select data-plan-assign="${h(item.key)}">${visitOptions(item.key)}</select></label>` : ''}${allocationEditor(item, group)}${attributionEditor(item, group)}</div>`).join('') : '<p class="small">尚無分配商品。可從其他門市或未分配商品的「分配待購數量」安排。</p>'}${retailer(group.retailer)?.url ? `<a class="small" href="${h(retailer(group.retailer).url)}" target="_blank" rel="noopener noreferrer">官方通路入口 ↗</a>` : ''}</article>`).join('');
    $('mineVisitSummary').innerHTML = groups.map(group => `<div class="visit-summary-row"><span>${h(group.name)} · ${group.quantity} 件</span><b>${yen(group.remaining)} 尚未購買</b></div>`).join('');
    $('visitExport').disabled = !entries().length && !visitPlan.stops.length;
    drawPrices(preferred);
    if (focusedPurchase) {
      const next = [...$('visitGroups').querySelectorAll('[data-plan-purchased]')].find(field => field.dataset.planPurchased === focusedPurchase.key && field.dataset.planStore === focusedPurchase.store);
      next?.focus();
    }
  }

  $('visitRetailer').innerHTML = IPC_RETAILERS.map(row => `<option value="${h(row.id)}">${h(row.name)}</option>`).join('');
  $('visitForm').addEventListener('submit', event => {
    event.preventDefault();
    const next = IPC_PLANNER.addStop(visitPlan, $('visitName').value, $('visitRetailer').value);
    if (!next) { $('visitStatus').textContent = '請輸入不重複的有效分店名稱（最多 30 間）。'; return; }
    visitPlan = next; save(); $('visitName').value = '';
    $('visitStatus').textContent = '已新增門市。可依商品分配待購數量，並分別記錄已買件數。';
    refresh();
  });
  $('visitCart').onclick = () => $('cartBtn').click();
  $('visitGroups').addEventListener('submit', event => {
    const attribution = event.target.closest('[data-purchase-attribution]');
    if (attribution) {
      event.preventDefault();
      const key = attribution.dataset.purchaseAttribution, id = attribution.elements.store.value;
      const quantity = Number(attribution.elements.quantity.value);
      const unknown = groupRows().at(-1).items.find(item => item.key === key)?.boughtQty || 0;
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > unknown) { notify('補記件數不能超過未記錄門市的已買數量'); return; }
      const existing = visitPlan.purchases[key]?.[id] || 0;
      const next = IPC_PLANNER.setStorePurchased(visitPlan, key, id, existing + quantity, cart, purchased);
      if (!next) { notify('無法補記購買門市，請重新確認數量'); return; }
      visitPlan = next.plan; save(); updateTotals(); refresh(); notify('已補記購買門市，已買總數不變');
      return;
    }
    const form = event.target.closest('[data-plan-allocation]');
    if (!form) return;
    event.preventDefault();
    const key = form.dataset.planAllocation, id = form.elements.store.value, raw = form.elements.quantity.value;
    const quantity = raw.trim() === '' ? NaN : Number(raw);
    const next = IPC_PLANNER.allocate(visitPlan, key, id, quantity, cart, purchased);
    if (!next) { notify('分配總數不能超過未購買件數，請先調整其他門市的安排'); return; }
    visitPlan = next; save(); updateTotals(); refresh(); notify('已更新待購數量');
  });
  $('visitGroups').addEventListener('change', event => {
    const field = event.target;
    if (field.dataset.planAssign !== undefined) {
      const next = IPC_PLANNER.assign(visitPlan, field.dataset.planAssign, field.value, cart, purchased);
      if (next) { visitPlan = next; save(); updateTotals(); refresh(); }
      return;
    }
    if (field.dataset.planPurchased === undefined) return;
    const key = field.dataset.planPurchased, id = field.dataset.planStore || '';
    const quantity = field.value.trim() === '' ? NaN : Number(field.value);
    const next = IPC_PLANNER.setStorePurchased(visitPlan, key, id, quantity, cart, purchased);
    if (!next) { notify('已買件數須為整數，且不能超過清單總件數'); refresh(); return; }
    visitPlan = next.plan;
    if (next.purchasedQty) purchased[key] = next.purchasedQty; else delete purchased[key];
    save(); updateTotals(); refresh();
    notify(id ? '已更新門市已買件數；未記門市的已買數量會優先歸入此店' : '已更新未記錄門市的已買件數');
  });
  $('visitGroups').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.removeVisit) {
      const id = button.dataset.removeVisit;
      if (!window.confirm('移除此門市？待購商品將返回未分配，已買件數會保留並改為未記錄門市。')) return;
      visitPlan = IPC_PLANNER.removeStop(visitPlan, id, cart, purchased); save(); refresh();
    } else if (button.dataset.visitProduct) {
      const [id, code] = button.dataset.visitProduct.split('::'); showProduct(id, code);
    }
  });
  $('observedProduct').addEventListener('change', drawPrices);
  $('observedPrices').addEventListener('click', event => {
    const button = event.target.closest('[data-apply-observed]');
    if (!button) return;
    const key = $('observedProduct').value, row = IPC_PLANNER.latestPrices(observations[key])[Number(button.dataset.applyObserved)];
    if (!row) return;
    if (!window.confirm('將此價格 ' + yen(row.price) + ' 套用至購物清單？不會自動分配門市或標記已購買。')) return;
    if (setCustomPrice(key, String(row.price))) { updateTotals(); notify('已更新清單單價'); }
  });
  $('visitExport').onclick = () => {
    const lines = ['IPC 多門市採購規劃', '個人計畫，非即時庫存或收據。', '', ...groupRows().flatMap(group => [
      group.name + '｜預估 ' + yen(group.total) + '｜尚未購買 ' + yen(group.remaining),
      ...group.items.map(item => productLabel(item.p, item.s) + '｜' + item.qty + ' 件｜' + yen(effectivePrice(item)) + '／件｜已買 ' + item.boughtQty + ' 件｜待購 ' + item.remainingQty + ' 件'), ''
    ])];
    downloadText(lines.join('\n'), 'text/plain;charset=utf-8', 'ipc-store-plan.txt');
  };
  document.addEventListener('ipc:state-changed', () => refresh());
  globalThis.IPC_RETAIL_UI = {refresh};
  refresh();
})();

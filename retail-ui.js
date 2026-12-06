/* v2.2 DOM controller, no external requests or personal data sharing. */
(()=>{'use strict';
 const retailer=id=>IPC_RETAILERS.find(r=>r.id===id);
 const productLabel=(p,s)=>p.brand+' · '+p.name+(s?' ['+s.code+'] '+s.name:'');
 function groupRows(){return IPC_PLANNER.groups(visitPlan,entries(),purchased,effectivePrice)}
 function drawPrices(preferred){
   const keys=Object.keys(observations).filter(k=>IPC_PLANNER.latestPrices(observations[k]).length&&keyValid(k));
   const old=typeof preferred==='string'?preferred:$('observedProduct').value;
   $('observedProduct').innerHTML=keys.length?keys.map(k=>{const [id,code]=k.split('::'),hit=IPC_CATALOG.resolve(id,code);return `<option value="${h(k)}">${h(productLabel(hit.p,hit.p.shades[hit.index]))}</option>`}).join(''):'<option value="">尚無價格紀錄</option>';
   $('observedProduct').value=keys.includes(old)?old:keys[0]||'';
   const key=$('observedProduct').value;
   const rows=IPC_PLANNER.latestPrices(observations[key]);
   $('observedPrices').innerHTML=rows.length?rows.map((r,i)=>`<article class="observed-price"><div><strong>${h(r.store)}</strong><span class="small">${h(r.date.slice(0,10))} · ${h(r.trial)}</span><p class="small">${h(r.note)}</p></div><div><b>${yen(r.price)}</b>${Object.prototype.hasOwnProperty.call(cart,key)?`<button class="outline" data-apply-observed="${i}">套用至清單</button>`:''}</div></article>`).join(''):'<p class="small">於商品詳細頁記錄現場價格後，即可比較同一規格。</p>';
 }
 function refresh(preferred){
   const groups=groupRows();
   $('visitGroups').innerHTML=groups.map(g=>`<article class="visit-group" data-visit-group="${h(g.id)}"><div class="section-head"><div><strong>${h(g.name)}</strong><div class="small">${g.id?h(retailer(g.retailer)?.name):'尚待規劃'} · ${g.quantity} 件</div></div>${g.id?`<button class="outline" data-remove-visit="${h(g.id)}">移除</button>`:''}</div><div class="visit-metrics"><span>預估合計 <b>${yen(g.total)}</b></span><span>尚未購買 <b>${yen(g.remaining)}</b></span></div>${g.items.length?g.items.map(x=>`<div class="visit-item"><button class="workspace-product" data-visit-product="${h(x.key)}"><span><strong>${h(productLabel(x.p,x.s))}</strong><small>${purchased[x.key]?'已標記購買':'尚未購買'} · ${x.qty} 件 × ${yen(effectivePrice(x))}</small></span><b>${yen(x.qty*effectivePrice(x))} ›</b></button><label class="small">分配門市<select data-plan-assign="${h(x.key)}">${visitOptions(x.key)}</select></label></div>`).join(''):'<p class="small">尚無分配商品。</p>'}${retailer(g.retailer)?.url?`<a class="small" href="${h(retailer(g.retailer).url)}" target="_blank" rel="noopener noreferrer">官方通路入口 ↗</a>`:''}</article>`).join('');
   $('mineVisitSummary').innerHTML=groups.map(g=>`<div class="visit-summary-row"><span>${h(g.name)} · ${g.quantity} 件</span><b>${yen(g.remaining)} 尚未購買</b></div>`).join('');
   $('visitExport').disabled=!entries().length&&!visitPlan.stops.length;
   drawPrices(preferred);
 }
 $('visitRetailer').innerHTML=IPC_RETAILERS.map(r=>`<option value="${h(r.id)}">${h(r.name)}</option>`).join('');
 $('visitForm').addEventListener('submit',e=>{e.preventDefault();const next=IPC_PLANNER.addStop(visitPlan,$('visitName').value,$('visitRetailer').value);if(!next){$('visitStatus').textContent='請輸入不重複的有效分店名稱（最多 30 間）。';return}visitPlan=next;save();$('visitName').value='';$('visitStatus').textContent='已新增門市。';refresh()});
 $('visitCart').onclick=()=>$('cartBtn').click();
 $('visitGroups').addEventListener('change',e=>{const t=e.target;if(t.dataset.planAssign!==undefined){assignVisit(t.dataset.planAssign,t.value);refresh()}});
 $('visitGroups').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.removeVisit){const id=b.dataset.removeVisit;if(!window.confirm('移除此門市？已分配商品將返回尚未分配，購物清單不會刪除。'))return;visitPlan=IPC_PLANNER.removeStop(visitPlan,id,cart);save();refresh()}else if(b.dataset.visitProduct){const [id,code]=b.dataset.visitProduct.split('::');showProduct(id,code)}});
 $('observedProduct').addEventListener('change',drawPrices);
 $('observedPrices').addEventListener('click',e=>{const b=e.target.closest('[data-apply-observed]');if(!b)return;const k=$('observedProduct').value,r=IPC_PLANNER.latestPrices(observations[k])[Number(b.dataset.applyObserved)];if(!r)return;if(!window.confirm('將此價格 '+yen(r.price)+' 套用至購物清單？不會自動分配門市或標記已購買。'))return;if(setCustomPrice(k,String(r.price))){updateTotals();notify('已更新清單單價')}});
 $('visitExport').onclick=()=>{const lines=['IPC 多門市採購規劃','個人計畫，非即時庫存或收據。','',...groupRows().flatMap(g=>[g.name+'｜預估 '+yen(g.total)+'｜尚未購買 '+yen(g.remaining),...g.items.map(x=>productLabel(x.p,x.s)+'｜'+x.qty+' 件｜'+yen(effectivePrice(x))+'／件｜'+(purchased[x.key]?'已標記購買':'尚未購買')),''])];downloadText(lines.join('\n'),'text/plain;charset=utf-8','ipc-store-plan.txt')};
 globalThis.IPC_RETAIL_UI={refresh};refresh();
})();

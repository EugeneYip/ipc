/* IPC v2.2 — personal visit planning, not inventory. */
const IPC_RETAILERS=[
{id:'cosme',name:'@cosme STORE',url:'https://www.cosme.net/store/shop/'},
{id:'loft',name:'LOFT',url:'https://www.loft.co.jp/shop_list/'},
{id:'plaza',name:'PLAZA',url:'https://www.plazastyle.com/contents/store/brand/plaza'},
{id:'matsukiyo',name:'松本清／Cocokara Fine',url:'https://www.matsukiyococokara-online.com/map/'},
{id:'sundrug',name:'SUNDRUG',url:'https://www.sundrug.co.jp/'},
{id:'other',name:'其他通路',url:''}];
function createRetailPlanner(catalog,retail){
 const nameKey=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const validName=s=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=80;
 const retailerIds=new Set(IPC_RETAILERS.map(r=>r.id));
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const cartKey=(k,cart)=>catalog.keyValid(k)&&own(cart,k)&&Number.isInteger(cart[k])&&cart[k]>0&&cart[k]<=999;
 function clean(raw,cart={}){
  const stops=[],assignments=Object.create(null),ids=new Set(),names=new Set();
  if(raw&&typeof raw==='object'&&Array.isArray(raw.stops))for(const s of raw.stops){
   if(stops.length>=30)break;
   if(!s||typeof s.id!=='string'||!/^visit-[1-9][0-9]{0,8}$/.test(s.id)||ids.has(s.id)||!validName(s.name)||names.has(nameKey(s.name))||!retailerIds.has(s.retailer))continue;
   ids.add(s.id);names.add(nameKey(s.name));stops.push({id:s.id,name:s.name.trim(),retailer:s.retailer});
  }
  if(raw?.assignments&&typeof raw.assignments==='object'&&!Array.isArray(raw.assignments))for(const [k,id] of Object.entries(raw.assignments))if(cartKey(k,cart)&&ids.has(id))assignments[k]=id;
  return{stops,assignments};
 }
 function addStop(plan,name,retailer='other'){
  if(plan.stops.length>=30||!validName(name)||!retailerIds.has(retailer)||plan.stops.some(s=>nameKey(s.name)===nameKey(name)))return null;
  let n=1;while(plan.stops.some(s=>s.id==='visit-'+n))n++;
  return{...plan,stops:[...plan.stops,{id:'visit-'+n,name:name.trim(),retailer}]};
 }
 function removeStop(plan,id,cart){return clean({...plan,stops:plan.stops.filter(s=>s.id!==id)},cart)}
 function assign(plan,key,id,cart){if(!cartKey(key,cart)||id&&!plan.stops.some(s=>s.id===id))return null;const out=clean(plan,cart);if(id)out.assignments[key]=id;else delete out.assignments[key];return out}
 function groups(plan,items,purchased,price){
  const by=new Map(plan.stops.map(s=>[s.id,{...s,items:[],quantity:0,total:0,remaining:0,purchased:0}]));
  by.set('',{id:'',name:'尚未分配門市',retailer:'other',items:[],quantity:0,total:0,remaining:0,purchased:0});
  for(const x of items){const g=by.get(plan.assignments[x.key])||by.get('');const amount=x.qty*price(x);g.items.push(x);g.quantity+=x.qty;g.total+=amount;if(purchased[x.key])g.purchased+=amount;else g.remaining+=amount}
  return [...by.values()];
 }
 function latestPrices(rows){
  const by=new Map();
  for(const r of Array.isArray(rows)?rows:[]){
   if(!r||!validName(r.store)||!Number.isInteger(r.price)||r.price<=0||r.price>99999999||typeof r.date!=='string'||!Number.isFinite(Date.parse(r.date)))continue;
   const k=nameKey(r.store),prev=by.get(k);if(!prev||Date.parse(r.date)>Date.parse(prev.date))by.set(k,r);
  }
  return [...by.values()].sort((a,b)=>a.price-b.price||a.store.localeCompare(b.store));
 }
 function evidence(id,storeId){return storeId==='tokyo'&&retail.tokyoListed.includes(id)?{status:'series-listed',date:retail.verified,source:retail.brandLinks[catalog.get(id)?.brand]}:{status:'unknown'}}
 return {clean,addStop,removeStop,assign,groups,latestPrices,evidence,nameKey};
}
const IPC_PLANNER=createRetailPlanner(IPC_CATALOG,IPC_STORES);

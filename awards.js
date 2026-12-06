/* Award index; each record identifies a product series, not a winning shade or package. */
function createAwardIndex(records, catalog) {
  const kinds={hall:'殿堂入選',grand:'年度綜合大賞',category:'品類獎項',store:'實體門市銷售獎',shopping:'網路商店銷售獎'};
  const categories={'ベストアイライナー':'最佳眼線','ベストリップスティック':'最佳唇膏','ベスト美容液':'最佳精華液','ベストクレンジング':'最佳卸妝','ベスト化粧水':'最佳化妝水','殿堂入り':'殿堂入選','総合大賞':'綜合大賞','@cosme STORE ベストヒット賞 総合':'STORE 銷售獎・綜合','@cosme SHOPPING ベストヒット賞 総合':'SHOPPING 銷售獎・綜合'};
  const ids=new Set(),index=new Map();
  for(const r of records){
    if(ids.has(r.id)||!Object.hasOwn(kinds,r.kind)||!Number.isInteger(r.year)||r.year<2000||r.scope!=='series'||!r.seriesId||!r.sourceName||r.publisher!=='@cosme'||!/^https:\/\/www\.cosme\.net\/bestcosme\/archive\//.test(r.source)||!/^https:\/\/www\.cosme\.net\/products\/\d+\/$/.test(r.productPage)||!Array.isArray(r.productIds)||!r.productIds.length||new Set(r.productIds).size!==r.productIds.length||(r.kind==='hall'?r.rank!==null:!Number.isInteger(r.rank)||r.rank<1))throw Error('Invalid award '+r.id);
    ids.add(r.id);
    for(const id of r.productIds){const p=catalog.get(id);if(!p||p.brand!==r.brand)throw Error('Invalid award product '+id);if(!index.has(id))index.set(id,[]);index.get(id).push(r)}
  }
  const sort=rows=>[...rows].sort((a,b)=>b.year-a.year||a.kind.localeCompare(b.kind)||a.id.localeCompare(b.id));
  function select(year='',kind=''){return sort(records.filter(r=>(!year||String(r.year)===String(year))&&(!kind||kind===r.kind)))}
  function productIds(year='',kind=''){return new Set(select(year,kind).flatMap(r=>r.productIds))}
  function forProduct(id){return sort(index.get(id)||[])}
  function label(r){return r.year+' '+(categories[r.category]||r.category)+(r.kind==='hall'||r.kind==='grand'?'':' 第'+r.rank+'名')}
  const years=[...new Set(records.map(r=>r.year))].sort((a,b)=>b-a);
  return {select,productIds,forProduct,label,kinds,years,stats:{records:records.length,series:new Set(records.map(r=>r.seriesId)).size,products:index.size}};
}
const IPC_AWARDS=createAwardIndex(IPC_AWARD_RECORDS,IPC_CATALOG);

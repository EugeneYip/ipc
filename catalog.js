/* IPC 2.0 — pure catalog indexes and queries, independent of DOM/storage. */
function createCatalog(products, discovery) {
  const normalize = s => String(s ?? '').normalize('NFKC').toLocaleLowerCase();
  const normalizeJan = s => String(s ?? '').normalize('NFKC').replace(/[\s-]/g, '');
  function validJan(value) {
    const n = normalizeJan(value);
    return /^(?:\d{8}|\d{13})$/.test(n) && [...n].reverse().reduce((sum,d,i)=>sum+Number(d)*(i%2?3:1),0)%10===0;
  }
  const band = p => p.price<1000?'low':p.price<3000?'mid':p.price<6000?'upper':'high';
  const byId = new Map(), byJan = new Map(), searchIndex = new Map(), brandIndex = new Map();
  for (const p of products) {
    if (byId.has(p.id)) throw new Error('Duplicate product ID: '+p.id);
    byId.set(p.id,p);
    if (!brandIndex.has(p.brand)) brandIndex.set(p.brand,[]);
    brandIndex.get(p.brand).push(p);
    searchIndex.set(p.id,normalize([p.name,p.jp,p.id.replaceAll('-',' '),p.brand,p.category,p.subtype,p.note,p.volume,p.spf,p.sourceId,p.jan,...(p.aliases||[]),...p.shades.flatMap(s=>[s.code,s.name,s.jan])].join(' ')));
    const register=(jan,index)=>{if(!jan)return;if(!validJan(jan)||byJan.has(jan))throw new Error('Invalid/duplicate JAN: '+jan);byJan.set(jan,{p,index})};
    if(!p.shades.length)register(p.jan,0);
    p.shades.forEach((s,i)=>register(s.jan,i));
  }
  const brands=[...brandIndex].map(([name,items])=>({name,items:items.length,shades:items.reduce((n,p)=>n+p.shades.length,0),categories:[...new Set(items.map(p=>p.category))],min:Math.min(...items.map(p=>p.price)),max:Math.max(...items.map(p=>p.price))}));
  const isLipstick=p=>p.category==='唇彩'&&(p.subtype==='唇膏'||p.id==='muchi-puru-tint');
  const categoryMatches=(p,c)=>!c||p.category===c||(c==='粉底'&&['粉底液','粉餅','氣墊粉餅','粉霜','粉底霜','乳霜粉餅','蜜粉底'].includes(p.subtype))||(c==='面膜'&&p.subtype==='面膜')||(c==='口紅'&&isLipstick(p));
  const categories=[...new Set([...products.map(p=>p.category),...['粉底','面膜','口紅'].filter(c=>products.some(p=>categoryMatches(p,c)))])];
  function select(f={}) {
    const words=normalize(f.query).trim().split(/\s+/).filter(Boolean);
    const out=(f.brand?brandIndex.get(f.brand)||[]:products).filter(p=>
      categoryMatches(p,f.category)&&(!f.subtype||p.subtype===f.subtype)&&(!f.package||(p.package||'standard')===f.package)&&
      (!f.awardIds||f.awardIds.has(p.id))&&(!f.band||band(p)===f.band)&&(!f.favorites||f.favorites.has(p.id))&&(!f.listed||f.listed.has(p.id))&&words.every(w=>searchIndex.get(p.id).includes(w)));
    if(f.sort==='name')out.sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant-TW'));
    else if(f.sort==='brand')out.sort((a,b)=>a.brand.localeCompare(b.brand)||a.name.localeCompare(b.name,'zh-Hant-TW'));
    else if(f.sort==='asc'||f.sort==='desc')out.sort((a,b)=>(f.sort==='asc'?1:-1)*(a.price-b.price));
    return out;
  }
  function keyValid(k){if(typeof k!=='string'||k.split('::').length!==2)return false;const [id,code]=k.split('::'),p=byId.get(id);return !!p&&(p.shades.length?p.shades.some(s=>s.code===code):code==='')}
  function findJan(value){return validJan(value)?byJan.get(normalizeJan(value))||null:null}
  function matchShade(product, query) {
    if (!product?.shades.length) return undefined;
    const text = normalize(query).trim(), words = text.split(/\s+/);
    if (!text) return undefined;
    const ranked = product.shades.map(shade => {
      const code = normalize(shade.code), name = normalize(shade.name);
      const exact = text === code || text === name || shade.jan && normalizeJan(query) === shade.jan;
      const nameMatch = name.length > 1 && text.includes(name);
      return { code: shade.code, score: exact ? 1000 : nameMatch ? name.length + 100 : words.includes(code) ? code.length + 10 : 0 };
    }).sort((a, b) => b.score - a.score);
    return ranked[0].score && (!ranked[1] || ranked[0].score > ranked[1].score) ? ranked[0].code : undefined;
  }
  function resolve(id,code){const p=byId.get(id);if(!p)return null;if(code==null||code==='')return {p,index:0};const index=p.shades.findIndex(s=>s.code===code);return index<0?null:{p,index}}
  const stats={products:products.length,shades:products.reduce((n,p)=>n+p.shades.length,0),brands:brands.length,jan:byJan.size,discovery:discovery.length,categories:categories.length};
  return {normalize,normalizeJan,validJan,band,categoryMatches,select,keyValid,findJan,matchShade,resolve,get:id=>byId.get(id),brands,categories,stats};
}
const IPC_CATALOG = createCatalog(products, typeof IPC_DISCOVERY==='undefined'?[]:IPC_DISCOVERY);

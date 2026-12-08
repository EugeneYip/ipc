/* IPC v2.10: remaining purchase plans and explicitly attributed purchases. */
const IPC_RETAILERS = [
  {id: 'cosme', name: '@cosme STORE', url: 'https://www.cosme.net/store/shop/'},
  {id: 'loft', name: 'LOFT', url: 'https://www.loft.co.jp/shop_list/'},
  {id: 'plaza', name: 'PLAZA', url: 'https://www.plazastyle.com/contents/store/brand/plaza'},
  {id: 'matsukiyo', name: '松本清／Cocokara Fine', url: 'https://www.matsukiyococokara-online.com/map/'},
  {id: 'sundrug', name: 'SUNDRUG', url: 'https://www.sundrug.co.jp/'},
  {id: 'other', name: '其他通路', url: ''}
];

function createRetailPlanner(catalog, retail) {
  const nameKey = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  const validName = value => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 80;
  const retailerIds = new Set(IPC_RETAILERS.map(retailer => retailer.id));
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const cartKey = (key, cart) => catalog.keyValid(key) && own(cart, key) && Number.isInteger(cart[key]) && cart[key] > 0 && cart[key] <= 999;
  const bought = (key, cart, purchased = {}) => purchased[key] === true ? cart[key] : Math.max(0, Math.min(cart[key], Number.isInteger(purchased[key]) ? purchased[key] : 0));
  const sum = values => Object.values(values || {}).reduce((total, quantity) => total + quantity, 0);

  function clean(raw, cart = {}, purchased = {}) {
    const stops = [], assignments = Object.create(null), allocations = Object.create(null), purchases = Object.create(null);
    const ids = new Set(), names = new Set();
    if (object(raw) && Array.isArray(raw.stops)) for (const stop of raw.stops) {
      if (stops.length >= 30) break;
      if (!stop || typeof stop.id !== 'string' || !/^visit-[1-9][0-9]{0,8}$/.test(stop.id) || ids.has(stop.id) || !validName(stop.name) || names.has(nameKey(stop.name)) || !retailerIds.has(stop.retailer)) continue;
      ids.add(stop.id); names.add(nameKey(stop.name));
      stops.push({id: stop.id, name: stop.name.trim(), retailer: stop.retailer});
    }
    for (const key of Object.keys(cart)) {
      if (!cartKey(key, cart)) continue;
      const count = bought(key, cart, purchased), remaining = cart[key] - count;
      const legacy = raw?.version !== 2 && ids.has(raw?.assignments?.[key]) ? raw.assignments[key] : '';
      const requestedPurchases = object(raw?.purchases?.[key]) ? raw.purchases[key] : legacy && count ? {[legacy]: count} : {};
      let boughtRoom = count;
      const boughtAt = Object.create(null);
      for (const stop of stops) {
        const quantity = requestedPurchases[stop.id];
        if (!Number.isInteger(quantity) || quantity < 1 || !boughtRoom) continue;
        boughtAt[stop.id] = Math.min(quantity, boughtRoom);
        boughtRoom -= boughtAt[stop.id];
      }
      if (Object.keys(boughtAt).length) purchases[key] = boughtAt;
      const requested = object(raw?.allocations?.[key]) ? raw.allocations[key] : ids.has(raw?.assignments?.[key]) ? {[raw.assignments[key]]: remaining} : {};
      let room = remaining;
      const planned = Object.create(null);
      for (const stop of stops) {
        const quantity = requested[stop.id];
        if (!Number.isInteger(quantity) || quantity < 1 || !room) continue;
        planned[stop.id] = Math.min(quantity, room);
        room -= planned[stop.id];
      }
      if (Object.keys(planned).length) allocations[key] = planned;
      if (Object.keys(planned).length === 1 && sum(planned) === remaining) assignments[key] = Object.keys(planned)[0];
    }
    return {version: 2, stops, assignments, allocations, purchases};
  }
  function addStop(plan, name, retailer = 'other') {
    if (plan.stops.length >= 30 || !validName(name) || !retailerIds.has(retailer) || plan.stops.some(stop => nameKey(stop.name) === nameKey(name))) return null;
    let number = 1;
    while (plan.stops.some(stop => stop.id === 'visit-' + number)) number++;
    return {...plan, stops: [...plan.stops, {id: 'visit-' + number, name: name.trim(), retailer}]};
  }
  function removeStop(plan, id, cart, purchased = {}) {
    // Removing a stop keeps the global bought quantity. Its attribution becomes
    // unknown; its remaining purchase plan becomes unassigned.
    return clean({...plan, stops: plan.stops.filter(stop => stop.id !== id)}, cart, purchased);
  }
  function assign(plan, key, id, cart, purchased = {}) {
    if (!cartKey(key, cart) || id && !plan.stops.some(stop => stop.id === id)) return null;
    const out = clean(plan, cart, purchased), remaining = cart[key] - bought(key, cart, purchased);
    out.allocations[key] = id && remaining ? {[id]: remaining} : {};
    delete out.assignments[key];
    return clean(out, cart, purchased);
  }
  function allocate(plan, key, id, quantity, cart, purchased = {}) {
    if (!cartKey(key, cart) || !plan.stops.some(stop => stop.id === id) || !Number.isInteger(quantity) || quantity < 0) return null;
    const out = clean(plan, cart, purchased), row = {...out.allocations[key]};
    if (quantity) row[id] = quantity; else delete row[id];
    if (sum(row) > cart[key] - bought(key, cart, purchased)) return null;
    out.allocations[key] = row;
    delete out.assignments[key];
    return clean(out, cart, purchased);
  }
  function setStorePurchased(plan, key, id, quantity, cart, purchased = {}) {
    if (!cartKey(key, cart) || id && !plan.stops.some(stop => stop.id === id) || !Number.isInteger(quantity) || quantity < 0) return null;
    const out = clean(plan, cart, purchased), row = {...out.purchases[key]};
    const totalBought = bought(key, cart, purchased), unattributed = totalBought - sum(row);
    const previous = id ? row[id] || 0 : unattributed;
    const increase = quantity - previous;
    // A store entry first attributes purchases whose store was not recorded.
    const newlyBought = id && increase > 0 ? Math.max(0, increase - unattributed) : increase;
    const nextBought = totalBought + newlyBought;
    if (nextBought < 0 || nextBought > cart[key]) return null;
    if (id) { if (quantity) row[id] = quantity; else delete row[id]; }
    out.purchases[key] = row;
    if (id && newlyBought > 0 && out.allocations[key]?.[id]) {
      out.allocations[key][id] = Math.max(0, out.allocations[key][id] - newlyBought);
    }
    delete out.assignments[key];
    return {plan: clean(out, cart, {...purchased, [key]: nextBought}), purchasedQty: nextBought};
  }
  function groups(plan, items, purchased, price) {
    const cart = Object.fromEntries(items.map(item => [item.key, item.qty]));
    const normalized = clean(plan, cart, purchased);
    const by = new Map(normalized.stops.map(stop => [stop.id, {...stop, items: [], quantity: 0, total: 0, remaining: 0, purchased: 0}]));
    by.set('', {id: '', name: '尚未分配／未記錄門市', retailer: 'other', items: [], quantity: 0, total: 0, remaining: 0, purchased: 0});
    for (const item of items) {
      const planned = normalized.allocations[item.key] || {}, completed = normalized.purchases[item.key] || {};
      const count = bought(item.key, cart, purchased), pending = item.qty - count;
      for (const group of by.values()) {
        const boughtQty = group.id ? completed[group.id] || 0 : count - sum(completed);
        const remainingQty = group.id ? planned[group.id] || 0 : pending - sum(planned);
        const quantity = boughtQty + remainingQty;
        if (!quantity) continue;
        const row = {...item, qty: quantity, totalQty: item.qty, boughtQty, remainingQty};
        group.items.push(row); group.quantity += quantity;
        group.total += quantity * price(item);
        group.purchased += boughtQty * price(item);
        group.remaining += remainingQty * price(item);
      }
    }
    return [...by.values()];
  }
  function latestPrices(rows) {
    const by = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || !validName(row.store) || !Number.isInteger(row.price) || row.price <= 0 || row.price > 99999999 || typeof row.date !== 'string' || !Number.isFinite(Date.parse(row.date))) continue;
      const key = nameKey(row.store), previous = by.get(key);
      if (!previous || Date.parse(row.date) > Date.parse(previous.date)) by.set(key, row);
    }
    return [...by.values()].sort((a, b) => a.price - b.price || a.store.localeCompare(b.store));
  }
  function evidence(id, storeId) {
    return storeId === 'tokyo' && retail.tokyoListed.includes(id) ? {status: 'series-listed', date: retail.verified, source: retail.brandLinks[catalog.get(id)?.brand]} : {status: 'unknown'};
  }
  return {clean, addStop, removeStop, assign, allocate, setStorePurchased, groups, latestPrices, evidence, nameKey};
}
const IPC_PLANNER = createRetailPlanner(IPC_CATALOG, IPC_STORES);

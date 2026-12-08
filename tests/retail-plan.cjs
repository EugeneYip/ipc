const fs = require('node:fs');
const assert = require('node:assert/strict');
const {planner: m, catalog: c} = new Function(
  ['products.js', 'discovery.js', 'stores.js', 'catalog.js', 'retail-plan.js'].map(path => fs.readFileSync(path, 'utf8')).join('\n') + '\nreturn {planner:IPC_PLANNER,catalog:IPC_CATALOG}'
)();
const key = 'cream-cheek::16', secondKey = 'curel-face-cream-40::';
const cart = {[key]: 4, [secondKey]: 1};
const rows = [{key, qty: 4, p: c.get('cream-cheek')}, {key: secondKey, qty: 1, p: c.get('curel-face-cream-40')}];
const price = row => row.key === key ? 600 : row.p.price;
let plan = m.clean(null, cart);
assert.equal(plan.version, 2);
assert.equal(plan.stops.length, 0);
plan = m.addStop(plan, '@cosme TOKYO', 'cosme');
plan = m.addStop(plan, 'LOFT 渋谷', 'loft');
assert.equal(plan.stops.length, 2);
assert.equal(m.addStop(plan, ' @COSME TOKYO ', 'cosme'), null);
assert.equal(m.addStop(plan, '', 'loft'), null);
assert.equal(m.addStop(plan, 'fake', 'invalid'), null);
assert.equal(m.assign(plan, 'unknown', 'visit-1', cart), null);
assert.equal(m.assign(plan, key, 'unknown', cart), null);

plan = m.allocate(plan, key, 'visit-1', 2, cart, {});
plan = m.allocate(plan, key, 'visit-2', 1, cart, {});
assert.equal(m.allocate(plan, key, 'visit-2', 3, cart, {}), null, 'Over-allocation must be rejected, not silently truncated');
assert.equal(m.allocate(plan, key, 'visit-2', 1.5, cart, {}), null);
assert.equal(plan.assignments[key], undefined);
let groups = m.groups(plan, rows, {}, price);
assert.equal(groups[0].quantity, 2);
assert.equal(groups[1].quantity, 1);
assert.equal(groups[2].quantity, 2);
assert.equal(groups.reduce((sum, group) => sum + group.total, 0), 5370);

let result = m.setStorePurchased(plan, key, 'visit-1', 1, cart, {});
assert.equal(result.purchasedQty, 1);
plan = result.plan;
const purchased = {[key]: 1};
groups = m.groups(plan, rows, purchased, price);
assert.equal(groups[0].purchased, 600);
assert.equal(groups[0].remaining, 600);
assert.equal(groups[1].remaining, 600);
assert.equal(groups[2].remaining, 3570);
assert.equal(groups.reduce((sum, group) => sum + group.quantity, 0), 5);
assert.equal(groups.reduce((sum, group) => sum + group.remaining + group.purchased, 0), 5370);
assert.equal(m.setStorePurchased(plan, key, 'visit-1', 5, cart, purchased), null);

// Changing the global bought count does not invent a purchase location.
groups = m.groups(plan, rows, {[key]: 2}, price);
assert.equal(groups[0].purchased, 600);
assert.equal(groups[2].purchased, 600);
result = m.setStorePurchased(plan, key, 'visit-2', 1, cart, {[key]: 2});
assert.equal(result.purchasedQty, 2, 'Recording an unknown purchase location should not double count it');
groups = m.groups(result.plan, rows, {[key]: 2}, price);
assert.equal(groups[1].purchased, 600);
assert.equal(groups[2].purchased, 0);

// Removing a stop preserves both cart quantities and all bought quantities.
const removed = m.removeStop(result.plan, 'visit-1', cart, {[key]: 2});
groups = m.groups(removed, rows, {[key]: 2}, price);
assert.equal(groups.at(-1).purchased, 600);
assert.equal(groups.reduce((sum, group) => sum + group.quantity, 0), 5);
assert.equal(groups.reduce((sum, group) => sum + group.purchased, 0), 1200);
assert.equal(m.clean(plan, {[secondKey]: 1}, {}).allocations[key], undefined);
assert.equal(m.clean(plan, {[secondKey]: 1}, {}).purchases[key], undefined);

// Existing pre-v2 plans retain the location already displayed by the old UI.
const legacy = {stops: plan.stops, assignments: {[key]: 'visit-1'}};
const migrated = m.clean(legacy, cart, {[key]: true});
assert.equal(migrated.purchases[key]['visit-1'], 4);
assert.equal(migrated.allocations[key], undefined);
assert.equal(m.groups(migrated, rows, {[key]: 4}, price)[0].purchased, 2400);
const largerCart = {...cart, [key]: 5};
const preserved = m.clean(migrated, largerCart, {[key]: 4});
assert.equal(preserved.purchases[key]['visit-1'], 4);
const newRows = rows.map(row => row.key === key ? {...row, qty: 5} : row);
assert.equal(m.groups(preserved, newRows, {[key]: 4}, price).at(-1).remaining, 3570);

const assigned = m.assign(plan, key, 'visit-2', cart, purchased);
assert.equal(assigned.assignments[key], 'visit-2');
assert.equal(assigned.allocations[key]['visit-2'], 3);
assert.equal(assigned.purchases[key]['visit-1'], 1);
const cleared = m.assign(assigned, key, '', cart, purchased);
assert.equal(cleared.allocations[key], undefined);
assert.equal(cleared.purchases[key]['visit-1'], 1);

const old = {store: 'LOFT 渋谷', price: 400, date: '2026-12-01'};
const latest = {store: 'loft 渋谷', price: 650, date: '2026-12-06'};
const other = {store: '@cosme TOKYO', price: 600, date: '2026-12-05'};
const prices = m.latestPrices([old, latest, other, {store: 'bad', price: 0, date: '2026-12-06'}]);
assert.equal(prices.length, 2);
assert.equal(prices[0].price, 600);
assert.equal(prices[1].price, 650);
assert.equal(m.evidence('cream-cheek', 'tokyo').status, 'series-listed');
assert.equal(m.evidence('cream-cheek', 'osaka').status, 'unknown');
assert.equal(m.evidence('kate-lip-monster', 'tokyo').status, 'unknown');
console.log('Retail plan migration, split quantities, purchase attribution, and conservation checks passed');

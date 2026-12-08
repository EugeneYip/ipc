'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const state = require('../app-state.js');
const { products, catalog, planner, stores } = new Function(
  ['products.js', 'stores.js', 'catalog.js', 'retail-plan.js'].map(file => fs.readFileSync(file, 'utf8')).join('\n') +
  '\nreturn {products,catalog:IPC_CATALOG,planner:IPC_PLANNER,stores:IPC_STORES.stores};'
)();
const clean = value => state.clean(value, catalog, planner, stores);
const key = 'cpb-lip-glorifier-n::ニュートラルピンク';
const raw = { schema: 1, favorites: ['cpb-lip-glorifier-n'], cart: { [key]: 3 }, purchased: { [key]: true }, budget: 10000 };
const migrated = clean(raw);
assert.equal(migrated.schema, 2);
assert.equal(migrated.purchased[key], 3);
assert.equal(clean({ ...raw, schema: 2, purchased: { [key]: 1 } }).purchased[key], 1);
assert.equal(clean({ ...raw, schema: 2, purchased: { [key]: 999 } }).purchased[key], 3);
assert.throws(() => clean({ ...raw, schema: 99 }));
assert.throws(() => clean({ ...raw, cart: [] }));
assert.throws(() => clean({ ...raw, budget: NaN }));

const selections = products.flatMap(product => (product.shades.length ? product.shades : [{ code: '' }])
  .map(shade => product.id + '::' + shade.code)).slice(0, 60);
const observations = Object.fromEntries(selections.map(selection => [selection, Array.from({ length: 20 }, (_, index) => ({
  store: '@cosme TOKYO', price: 600 + index, trial: '已試用', note: '備'.repeat(300),
  date: '2026-12-07T23:30:00.000Z', localDate: '2026-12-08', timeZone: 'Asia/Tokyo'
}))]));
const large = clean({ ...raw, observations, activeShop: 'tokyo', displayMode: 'list', workspace: {
  recent: [key, 'cpb-lip-glorifier-n::1'], compare: [key, 'cpb-lip-glorifier-n::1']
}});
const text = JSON.stringify(large, null, 2);
assert.ok(Buffer.byteLength(text) > 1048576, 'Fixture must actually exceed the old import limit');
assert.ok(Buffer.byteLength(text) < state.backupLimit(selections.length));
assert.deepEqual(clean(JSON.parse(text)), large, 'Every valid field must survive JSON round-trip');
assert.equal(Object.values(large.observations).reduce((sum, rows) => sum + rows.length, 0), 1200);
assert.deepEqual(large.workspace.compare, [key, 'cpb-lip-glorifier-n::1']);
assert.equal(large.activeShop, 'tokyo');
assert.equal(large.displayMode, 'list');

const values = new Map([['jpbeauty-cart-v1', JSON.stringify(raw.cart)]]);
let writes = 0, full = false;
const storage = {
  getItem: key => values.get(key) ?? null,
  setItem(key, value) { writes++; if (full) throw new Error('QuotaExceededError'); values.set(key, value); },
  removeItem: key => values.delete(key)
};
full = true;
assert.throws(() => state.write(storage, large), /Quota/);
assert.ok(values.has('jpbeauty-cart-v1'), 'A failed migration must leave legacy data intact');
assert.equal(state.read(storage), null);
full = false;
state.write(storage, large);
assert.equal(writes, 2, 'A complete state requires one setItem call, including failed attempts');
assert.ok(!values.has('jpbeauty-cart-v1'));
assert.deepEqual(clean(state.read(storage)), large);
const before = values.get(state.STORAGE_KEY);
full = true;
assert.throws(() => state.write(storage, { ...large, cart: {} }), /Quota/);
assert.equal(values.get(state.STORAGE_KEY), before, 'Failed replacement must preserve the complete previous state');

assert.equal(state.localDate('2026-12-07T23:30:00.000Z', 'Asia/Tokyo'), '2026-12-08');
assert.equal(state.localDate('2026-12-07T23:30:00.000Z', 'America/New_York'), '2026-12-07');
assert.equal(state.observationDate(large.observations[selections[0]][0]), '2026-12-08');
assert.equal(state.observationDate({ date: '2026-12-07T23:30:00.000Z', timeZone: 'Asia/Tokyo' }), '2026-12-08');
assert.equal(state.validDate('2026-02-30'), false);
const record = observations[selections[0]][0];
assert.equal(Object.keys(state.cleanObservations({ [key]: [{ ...record, date: '2026-02-30T00:00:00Z' }] }, catalog.keyValid)).length, 0);
assert.equal(Object.keys(state.cleanObservations({ [key]: [{ ...record, note: '備'.repeat(301) }] }, catalog.keyValid)).length, 0);
assert.equal(state.cleanObservations({ [key]: Array(21).fill(record) }, catalog.keyValid)[key].length, 20);
assert.equal(state.cleanWorkspace({ compare: ['cpb-lip-glorifier-n'] }, catalog, stores).compare[0], 'cpb-lip-glorifier-n::1');

console.log('State migration, >1 MiB backup round-trip, atomic quota failure, complete preferences, and recording-local dates passed (' + Buffer.byteLength(text) + ' bytes).');

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const state = require('../app-state.js');
const base = { favorites: [], cart: {}, purchased: {}, budget: 0, observations: {}, customPrices: {},
  visitPlan: { stops: [], allocations: {}, purchases: {} }, workspace: { recent: [], compare: [] } };
const copy = () => state.clone(base);
let local = copy(), remote = copy();
local.favorites.push('cream-cheek'); remote.cart['cream-cheek::16'] = 1;
let merged = state.merge(base, local, remote);
assert.deepEqual(merged.state.favorites, ['cream-cheek']);
assert.equal(merged.state.cart['cream-cheek::16'], 1, 'A stale favorite edit must retain another tab\'s shopping list');
assert.deepEqual(merged.conflicts, []);

local = copy(); remote = copy();
local.cart['cream-cheek::16'] = 1; remote.cart['cream-cheek::16'] = 1;
assert.equal(state.merge(base, local, remote).state.cart['cream-cheek::16'], 2, 'Two add actions for the same SKU must both count');
const before = copy(); before.cart['cream-cheek::16'] = 3;
local = state.clone(before); remote = state.clone(before);
local.cart['cream-cheek::16']--; remote.cart['cream-cheek::16']++;
assert.equal(state.merge(before, local, remote).state.cart['cream-cheek::16'], 3);
delete remote.cart['cream-cheek::16'];
merged = state.merge(before, local, remote);
assert.equal(merged.state.cart['cream-cheek::16'], undefined);
assert.deepEqual(merged.conflicts, ['cart.cream-cheek::16'], 'Deletion versus a conflicting quantity edit must not resurrect a removed item');

local = copy(); remote = copy(); local.budget = 1000; remote.budget = 2000;
merged = state.merge(base, local, remote);
assert.equal(merged.state.budget, 2000);
assert.deepEqual(merged.conflicts, ['budget']);

local = copy(); remote = copy();
local.favorites = ['a']; remote.favorites = ['b'];
local.workspace.compare = ['a::1']; remote.workspace.compare = ['b::1'];
local.workspace.recent = ['a::1']; remote.workspace.recent = ['b::1'];
local.observations['a::1'] = [{ store: 'A', note: 'first' }];
remote.observations['a::1'] = [{ store: 'B', note: 'second' }];
merged = state.merge(base, local, remote);
assert.deepEqual(merged.state.favorites, ['b', 'a']);
assert.deepEqual(merged.state.workspace.compare, ['b::1', 'a::1']);
assert.deepEqual(merged.state.workspace.recent, ['a::1', 'b::1']);
assert.deepEqual(merged.state.observations['a::1'].map(row => row.store), ['A', 'B']);
assert.deepEqual(base, copy(), 'Merging must not mutate the saved baseline');
console.log('Concurrent snapshot preservation, additive cart actions, explicit conflicts, and independent list/note merges passed.');

// Exercise the production planner's normalization, using one fixed catalog item
// so this concurrency test does not depend on the changing catalog totals.
const itemKey = 'cream-cheek::16';
const catalog = {
  keyValid: key => key === itemKey,
  get: id => id === 'cream-cheek' ? {id, shades: [{code: '16'}]} : undefined
};
const planner = new Function('IPC_CATALOG', 'IPC_STORES',
  fs.readFileSync(path.join(__dirname, '../retail-plan.js'), 'utf8') + '\nreturn IPC_PLANNER;')(catalog, {tokyoListed: []});
const clean = snapshot => state.clean(snapshot, catalog, planner);
function shoppingState(quantity = 6) {
  const cart = {[itemKey]: quantity};
  let plan = planner.clean({}, cart, {});
  plan = planner.addStop(plan, 'First store', 'other');
  plan = planner.addStop(plan, 'Second store', 'other');
  return clean({schema: 2, favorites: [], cart, purchased: {}, budget: 0, visitPlan: plan});
}
function expectRejected(baseline, local, remote, conflict) {
  const untouched = [baseline, local, remote].map(state.clone);
  const result = state.reconcile(baseline, local, remote, clean);
  assert.ok(result.conflicts.includes(conflict), JSON.stringify(result.conflicts));
  assert.ok(state.equal(result.state, clean(remote)), 'A semantic conflict must preserve the complete saved transaction');
  for (const [index, value] of [baseline, local, remote].entries()) assert.ok(state.equal(value, untouched[index]), 'Reconciliation must not mutate its inputs');
  return result;
}

// A cart deletion and a purchase mark touch different fields but concern the
// same item. Silently cleaning away the purchase mark would report false success.
let baseline = shoppingState(1);
local = state.clone(baseline); remote = clean({...baseline, cart: {}});
local.purchased[itemKey] = 1;
expectRejected(baseline, local, remote, 'purchased');
local = state.clone(baseline); local.customPrices[itemKey] = 500;
expectRejected(baseline, local, remote, 'customPrices');

// Two individually valid 4-unit allocations must not silently become 4 + 2.
baseline = shoppingState(); local = state.clone(baseline); remote = state.clone(baseline);
local.visitPlan = planner.allocate(local.visitPlan, itemKey, 'visit-2', 4, local.cart, local.purchased);
remote.visitPlan = planner.allocate(remote.visitPlan, itemKey, 'visit-1', 4, remote.cart, remote.purchased);
expectRejected(baseline, local, remote, 'visitPlan.allocations');

// Two store-specific purchases must not retain both attributions while leaving
// a global count too small for them, nor silently discard the second store.
baseline = shoppingState(); local = state.clone(baseline); remote = state.clone(baseline);
const boughtLocal = planner.setStorePurchased(local.visitPlan, itemKey, 'visit-2', 2, local.cart, local.purchased);
const boughtRemote = planner.setStorePurchased(remote.visitPlan, itemKey, 'visit-1', 2, remote.cart, remote.purchased);
local.visitPlan = boughtLocal.plan; local.purchased[itemKey] = boughtLocal.purchasedQty;
remote.visitPlan = boughtRemote.plan; remote.purchased[itemKey] = boughtRemote.purchasedQty;
expectRejected(baseline, local, remote, 'visitPlan.purchases');

// A removed store cannot consume an allocation that was made in another tab.
baseline = shoppingState(); local = state.clone(baseline); remote = state.clone(baseline);
local.visitPlan = planner.allocate(local.visitPlan, itemKey, 'visit-2', 3, local.cart, local.purchased);
remote.visitPlan = planner.removeStop(remote.visitPlan, 'visit-2', remote.cart, remote.purchased);
expectRejected(baseline, local, remote, 'visitPlan.allocations');

// Purchased quantities must not be silently truncated after a remote decrease.
baseline = shoppingState(); local = state.clone(baseline); remote = clean({...baseline, cart: {[itemKey]: 4}});
local.purchased[itemKey] = 6;
expectRejected(baseline, local, remote, 'purchased');

// Independent assignments that fit are still merged normally.
baseline = shoppingState(); local = state.clone(baseline); remote = state.clone(baseline);
local.visitPlan = planner.allocate(local.visitPlan, itemKey, 'visit-2', 2, local.cart, local.purchased);
remote.visitPlan = planner.allocate(remote.visitPlan, itemKey, 'visit-1', 3, remote.cart, remote.purchased);
let reconciled = state.reconcile(baseline, local, remote, clean);
assert.deepEqual(reconciled.conflicts, []);
assert.deepEqual({...reconciled.state.visitPlan.allocations[itemKey]}, {'visit-1': 3, 'visit-2': 2});

// A new unassigned unit removes the derived all-units-at-one-store shortcut,
// while preserving the actual six-unit allocation and the added seventh unit.
baseline = shoppingState(); local = state.clone(baseline); remote = clean({...baseline, cart: {[itemKey]: 7}});
local.visitPlan = planner.assign(local.visitPlan, itemKey, 'visit-1', local.cart, local.purchased);
assert.equal(local.visitPlan.assignments[itemKey], 'visit-1');
reconciled = state.reconcile(baseline, local, remote, clean);
assert.deepEqual(reconciled.conflicts, []);
assert.equal(reconciled.state.cart[itemKey], 7);
assert.deepEqual({...reconciled.state.visitPlan.allocations[itemKey]}, {'visit-1': 6});
assert.equal(reconciled.state.visitPlan.assignments[itemKey], undefined);
console.log('Semantic concurrency checks passed: deleted references, allocation/purchase limits, complete conflict rollback and valid split-plan merges.');

// Two separately valid additions at the upper bound must not silently discard
// a unit. The losing transaction is available to the UI as an explicit conflict.
baseline = shoppingState(998); local = state.clone(baseline); remote = state.clone(baseline);
local.cart[itemKey] = 999; remote.cart[itemKey] = 999;
expectRejected(baseline, local, remote, 'cart.' + itemKey);

// Store IDs are stable within a plan but can be reused after deletion. A saved
// purchase/allocation for the old store must never migrate to the new store.
for (const field of ['allocations', 'purchases']) {
  baseline = shoppingState(); local = state.clone(baseline); remote = state.clone(baseline);
  if (field === 'allocations') local.visitPlan = planner.allocate(local.visitPlan, itemKey, 'visit-2', 2, local.cart, local.purchased);
  else {
    const result = planner.setStorePurchased(local.visitPlan, itemKey, 'visit-2', 2, local.cart, local.purchased);
    local.visitPlan = result.plan; local.purchased[itemKey] = result.purchasedQty;
  }
  remote.visitPlan = planner.removeStop(remote.visitPlan, 'visit-2', remote.cart, remote.purchased);
  remote.visitPlan = planner.addStop(remote.visitPlan, 'Replacement store', 'other');
  assert.equal(remote.visitPlan.stops[1].id, 'visit-2');
  expectRejected(baseline, local, remote, 'visitPlan.' + field);
  expectRejected(baseline, remote, local, 'visitPlan.' + field);
}
console.log('Concurrent quantity upper bounds and deleted/recreated store identity protection passed.');

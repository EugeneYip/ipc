'use strict';
const assert = require('node:assert/strict');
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

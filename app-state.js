/* Persistent shopping data. IndexedDB transactions keep updates and imports atomic. */
(function (root) {
  'use strict';
  const RELEASE = Object.freeze({ version: '2.11.0', date: '2026-12-08' });
  const STORAGE_KEY = 'ipc-state-v2';
  const LEGACY_KEYS = {
    'jpbeauty-favorites-v1': 'favorites',
    'jpbeauty-cart-v1': 'cart',
    'ipc-budget': 'budget',
    'ipc-purchased': 'purchased',
    'ipc-observations': 'observations',
    'ipc-active-shop': 'activeShop',
    'ipc-custom-prices': 'customPrices',
    'ipc-visit-plan-v2': 'visitPlan',
    'ipc-display-mode': 'displayMode'
  };
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function localDate(value = new Date(), timeZone) {
    const date = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric', month: '2-digit', day: '2-digit', ...(timeZone ? { timeZone } : {})
      }).formatToParts(date);
      const part = type => parts.find(p => p.type === type).value;
      return [part('year'), part('month'), part('day')].join('-');
    } catch { return localDate(date); }
  }
  function timeZoneValid(value) {
    if (typeof value !== 'string' || value.length > 80) return false;
    try { new Intl.DateTimeFormat('en', { timeZone: value }).format(); return true; }
    catch { return false; }
  }
  function observationDate(row) {
    return validDate(row.localDate) ? row.localDate : localDate(row.date, row.timeZone);
  }
  function cleanObservations(raw, keyValid) {
    const out = Object.create(null);
    if (!object(raw)) return out;
    for (const [key, rows] of Object.entries(raw)) {
      if (!keyValid(key) || !Array.isArray(rows)) continue;
      const valid = [];
      for (const row of rows) {
        if (valid.length === 20) break;
        if (!object(row) || typeof row.store !== 'string' || !row.store.trim() || row.store.length > 80 ||
            !Number.isInteger(row.price) || row.price < 0 || row.price > 99999999 ||
            !['未試用', '已試用', '待比較'].includes(row.trial) || typeof row.note !== 'string' || row.note.length > 300 ||
            typeof row.date !== 'string' || row.date.length > 40 || !validDate(row.date.slice(0, 10)) ||
            !Number.isFinite(Date.parse(row.date))) continue;
        const clean = { store: row.store.trim(), price: row.price, trial: row.trial, note: row.note, date: row.date };
        if (validDate(row.localDate)) clean.localDate = row.localDate;
        if (timeZoneValid(row.timeZone)) clean.timeZone = row.timeZone;
        valid.push(clean);
      }
      if (valid.length) out[key] = valid;
    }
    return out;
  }
  function boughtCount(value, quantity) {
    if (value === true) return quantity;
    return Number.isInteger(value) ? Math.max(0, Math.min(quantity, value)) : 0;
  }
  function cleanPrices(raw, cart, keyValid) {
    const out = Object.create(null);
    if (object(raw)) for (const [key, value] of Object.entries(raw)) {
      if (own(cart, key) && keyValid(key) && Number.isInteger(value) && value >= 0 && value <= 99999999) out[key] = value;
    }
    return out;
  }
  function cleanWorkspace(raw, catalog, stores) {
    raw = object(raw) ? raw : {};
    const keys = (value, limit) => {
      const out = [];
      for (const item of Array.isArray(value) ? value : []) {
        if (typeof item !== 'string') continue;
        let key = item;
        if (!item.includes('::')) {
          const product = catalog.get(item);
          if (!product) continue;
          key = item + '::' + (product.shades[0]?.code || '');
        }
        if (catalog.keyValid(key) && !out.includes(key)) out.push(key);
        if (out.length === limit) break;
      }
      return out;
    };
    return {
      recent: keys(raw.recent, 12), compare: keys(raw.compare, 3),
      activeShop: stores.some(store => store.id === raw.activeShop) ? raw.activeShop : '',
      displayMode: raw.displayMode === 'list' ? 'list' : 'grid'
    };
  }
  function clean(raw, catalog, planner, stores = []) {
    if (!object(raw) || ![1, 2].includes(raw.schema) || !Array.isArray(raw.favorites) || !object(raw.cart) ||
        !object(raw.purchased) || !Number.isInteger(raw.budget) || raw.budget < 0 || raw.budget > 99999999) {
      throw new Error('備份格式不正確');
    }
    let dropped = 0;
    const favorites = [...new Set(raw.favorites.filter(id => {
      const valid = typeof id === 'string' && !!catalog.get(id);
      if (!valid) dropped++;
      return valid;
    }))];
    const cart = Object.create(null), purchased = Object.create(null);
    for (const [key, quantity] of Object.entries(raw.cart)) {
      if (!catalog.keyValid(key) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) { dropped++; continue; }
      cart[key] = quantity;
      const count = boughtCount(raw.purchased[key], quantity);
      if (count) purchased[key] = count;
    }
    const workspace = cleanWorkspace({ ...raw.workspace,
      activeShop: raw.activeShop ?? raw.workspace?.activeShop,
      displayMode: raw.displayMode ?? raw.workspace?.displayMode
    }, catalog, stores);
    return {
      schema: 2, favorites, cart, purchased, budget: raw.budget, dropped,
      observations: cleanObservations(raw.observations, catalog.keyValid),
      customPrices: cleanPrices(raw.customPrices, cart, catalog.keyValid),
      visitPlan: planner.clean(raw.visitPlan, cart, purchased),
      activeShop: workspace.activeShop, displayMode: workspace.displayMode, workspace
    };
  }
  function read(storage) {
    const text = storage.getItem(STORAGE_KEY);
    if (text === null) return null;
    const value = JSON.parse(text);
    if (!object(value) || value.schema !== 2) throw new Error('儲存資料格式不正確');
    return value;
  }
  function readLegacy(storage) {
    const snapshot = read(storage);
    if (snapshot) return snapshot;
    const raw = { schema: 2, favorites: [], cart: {}, purchased: {}, budget: 0,
      observations: {}, customPrices: {}, visitPlan: {}, activeShop: '', displayMode: 'grid',
      workspace: { recent: [], compare: [] } };
    const take = (key, fallback) => {
      const text = storage.getItem(key);
      if (text === null) return fallback;
      const value = JSON.parse(text);
      const valid = Array.isArray(fallback) ? Array.isArray(value) : object(fallback) ? object(value) :
        typeof value === typeof fallback;
      if (!valid) throw new Error('舊版儲存資料格式不正確');
      return value;
    };
    for (const [key, field] of Object.entries(LEGACY_KEYS)) raw[field] = take(key, raw[field]);
    raw.workspace.recent = take('ipc-recent-v2', []);
    raw.workspace.compare = take('ipc-compare-v2', []);
    return raw;
  }
  function write(storage, state) {
    // setItem is atomic: a quota error leaves the previous complete snapshot intact.
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...state, schema: 2 }));
    // Remove superseded copies only after the complete replacement was saved.
    if (typeof storage.removeItem === 'function') for (const key of Object.keys(LEGACY_KEYS)) {
      try { storage.removeItem(key); } catch { /* The authoritative snapshot is already safe. */ }
    }
  }
  function createPersistence(indexedDB, storage, migrate) {
    if (!indexedDB || typeof indexedDB.open !== 'function') return null;
    let connection;
    function open() {
      if (!connection) {
        let failed = false;
        const pending = new Promise((resolve, reject) => {
          const request = indexedDB.open('ipc-state', 1);
          request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains('snapshots')) request.result.createObjectStore('snapshots');
          };
          request.onsuccess = () => {
            const db = request.result;
            if (failed) { db.close(); return; }
            db.onversionchange = () => { db.close(); if (connection === pending) connection = null; };
            resolve(db);
          };
          request.onerror = () => { failed = true; reject(request.error || new Error('無法開啟本機資料庫')); };
          request.onblocked = () => { failed = true; reject(new Error('本機資料庫更新正被另一個分頁占用')); };
        });
        connection = pending;
        pending.catch(() => { if (connection === pending) connection = null; });
      }
      return connection;
    }
    async function transact(updater, options = {}) {
      const db = await open();
      return new Promise((resolve, reject) => {
        let transaction, outcome, failure, wrote = false;
        const canceled = () => new DOMException('已取消資料寫入', 'AbortError');
        if (options.signal?.aborted) { reject(canceled()); return; }
        try { transaction = db.transaction('snapshots', 'readwrite'); }
        catch (error) { reject(error); return; }
        const abort = () => {
          // Once the browser has committed, abort may be too late. The caller
          // must then rebase any later edits against the committed snapshot.
          try { transaction.abort(); failure = canceled(); } catch { /* oncomplete settles the committed result */ }
        };
        options.signal?.addEventListener('abort', abort, { once: true });
        const cleanup = () => options.signal?.removeEventListener('abort', abort);
        transaction.onabort = () => { cleanup(); reject(failure || transaction.error || new Error('本機資料寫入未完成')); };
        transaction.onerror = () => { failure ||= transaction.error; };
        transaction.oncomplete = () => {
          cleanup();
          let mirrorOK = true;
          // IndexedDB is authoritative. A failed compatibility mirror cannot
          // undo or misreport a transaction that is already durably committed.
          if (wrote) try { write(storage, outcome.state); } catch { mirrorOK = false; }
          resolve({ ...outcome, mirrorOK });
        };
        const store = transaction.objectStore('snapshots');
        const request = store.get('current');
        request.onsuccess = () => {
          try {
            const missing = request.result === undefined;
            let raw = request.result;
            // Migration happens once, within this same serialized transaction.
            // An established database never falls back to a stale mirror.
            // An unreadable legacy source is not an empty source. Abort first
            // migration instead of making an empty database hide those data.
            // Only a confirmed complete import may replace an absent record
            // without reading legacy data; its updater supplies the full state.
            if (missing && !(updater && options.replaceMissing)) raw = migrate();
            outcome = updater ? updater(clone(raw)) : { state: clone(raw), result: null };
            if (!object(outcome) || !object(outcome.state) || outcome.state.schema !== 2) throw new Error('儲存資料格式不正確');
            outcome = { state: clone(outcome.state), result: outcome.result };
            if (updater || missing) { store.put(outcome.state, 'current'); wrote = true; }
          } catch (error) {
            failure = error;
            transaction.abort();
          }
        };
      });
    }
    return {
      read: async () => (await transact(null)).state,
      update: (updater, options) => transact(updater, options)
    };
  }
  function backupLimit(variantCount) {
    // Covers every allowed note, 20 observations per variant, escaped JSON and planning data.
    // The bound grows with the catalog instead of rejecting an app-generated valid backup.
    return Math.max(16 * 1024 * 1024, variantCount * 128 * 1024);
  }
  function equal(left, right) {
    if (left === right) return true;
    if (Array.isArray(left) || Array.isArray(right)) return Array.isArray(left) && Array.isArray(right) &&
      left.length === right.length && left.every((value, index) => equal(value, right[index]));
    if (!object(left) || !object(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every(key => own(right, key) && equal(left[key], right[key]));
  }
  function clone(value) { return value === undefined ? undefined : JSON.parse(JSON.stringify(value)); }
  function merge(base, local, remote) {
    // Three-way merge: an untouched local field must never replace a newer tab's value.
    // Conflicting edits keep the already saved value and are reported to the caller.
    const conflicts = [];
    function combine(before, draft, latest, path) {
      if (equal(before, draft)) return clone(latest);
      if (equal(before, latest)) return clone(draft);
      // The shopping list exposes +/- actions, so concurrent quantity changes are additive.
      // A removal versus a new addition is ambiguous and follows the conflict path below.
      if (path.startsWith('cart.') && Number.isInteger(draft) && Number.isInteger(latest) &&
          (before === undefined || Number.isInteger(before))) {
        const quantity = latest + draft - (before || 0);
        if (quantity > 999) { conflicts.push(path); return clone(latest); }
        return Math.max(0, quantity) || undefined;
      }
      if ((Array.isArray(before) || before === undefined) && Array.isArray(draft) && Array.isArray(latest) &&
          (path === 'favorites' || path === 'workspace.compare' || path === 'workspace.recent' || path.startsWith('observations.'))) {
        const removed = (before || []).filter(item => !draft.some(value => equal(item, value)));
        const added = draft.filter(item => !(before || []).some(value => equal(item, value)));
        const retained = latest.filter(item => !removed.some(value => equal(item, value)));
        const candidates = path === 'workspace.recent' || path.startsWith('observations.') ? [...added, ...retained] : [...retained, ...added];
        const values = candidates.filter((item, index) => candidates.findIndex(value => equal(item, value)) === index);
        if (path === 'workspace.compare' && values.length > 3) conflicts.push(path);
        return clone(values.slice(0, path === 'workspace.compare' ? 3 : path === 'workspace.recent' ? 12 : path.startsWith('observations.') ? 20 : Infinity));
      }
      if (object(draft) && object(latest) && (object(before) || before === undefined)) {
        const out = {};
        for (const key of new Set([...Object.keys(before || {}), ...Object.keys(draft), ...Object.keys(latest)])) {
          const value = combine(before?.[key], draft[key], latest[key], path ? path + '.' + key : key);
          if (value !== undefined) Object.defineProperty(out, key, { value, enumerable: true, writable: true, configurable: true });
        }
        return out;
      }
      if (equal(draft, latest)) return clone(draft);
      conflicts.push(path);
      return clone(latest);
    }
    return { state: combine(base, local, remote, ''), conflicts };
  }
  function reconcile(base, local, remote, cleanFn) {
    const merged = merge(base, local, remote);
    const conflicts = [...merged.conflicts];
    // A deleted store's numeric ID can be reused by a newly created stop. An
    // allocation written against the old store must not silently move to the
    // new one just because both have the same visit-N key.
    const mergedStops = new Map((merged.state.visitPlan?.stops || []).map(stop => [stop.id, stop]));
    for (const side of [local, remote]) {
      const stops = new Map((side.visitPlan?.stops || []).map(stop => [stop.id, stop]));
      for (const field of ['allocations', 'purchases']) for (const [key, row] of Object.entries(side.visitPlan?.[field] || {})) {
        for (const [id, quantity] of Object.entries(row)) {
          if (quantity > 0 && !equal(quantity, base.visitPlan?.[field]?.[key]?.[id]) &&
              !equal(stops.get(id), mergedStops.get(id))) conflicts.push('visitPlan.' + field);
        }
      }
    }
    if (conflicts.length) return {state: cleanFn(clone(remote)), conflicts};
    // Independently valid edits can violate a shared constraint after merging:
    // a removed cart line/store, too many planned units, or too many attributed
    // purchases. Normalization is useful for imports but must not silently
    // discard a concurrent edit that the user just made.
    const normalized = cleanFn(clone(merged.state));
    const dependentFields = [
      ['purchased', state => state.purchased],
      ['customPrices', state => state.customPrices],
      ['visitPlan.allocations', state => state.visitPlan?.allocations],
      ['visitPlan.purchases', state => state.visitPlan?.purchases]
    ];
    for (const [path, field] of dependentFields) {
      if (!equal(field(merged.state) ?? {}, field(normalized) ?? {})) conflicts.push(path);
    }
    // assignments is a derived shortcut for one store holding every remaining
    // unit. Its removal after a concurrent quantity increase is not data loss;
    // the allocations above remain the authoritative quantities.
    return {state: conflicts.length ? cleanFn(clone(remote)) : normalized, conflicts};
  }
  const api = { RELEASE, STORAGE_KEY, LEGACY_KEYS, clean, cleanWorkspace, cleanPrices, cleanObservations,
    boughtCount, localDate, observationDate, read, readLegacy, write, createPersistence, backupLimit, validDate, equal, clone, merge, reconcile };
  root.IPC_STATE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);

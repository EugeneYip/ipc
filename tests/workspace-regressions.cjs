const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function harness(preferences = null, legacy = {}) {
  const elements = new Map(), documentEvents = new Map(), windowEvents = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      id, innerHTML: '', value: '', open: false, hidden: false, dataset: {}, listeners: new Map(),
      addEventListener(type, fn) { this.listeners.set(type, fn); },
      setAttribute() {}, removeAttribute() {}, click() {}, querySelectorAll() { return []; },
      close() { this.open = false; this.closeCalls = (this.closeCalls || 0) + 1; }
    });
    return elements.get(id);
  };
  const context = {
    console, Event, IPC_SAVED_WORKSPACE: preferences, current: null, shade: 0,
    activeShop: '', displayMode: 'grid', favorites: new Set(), cart: {}, purchased: {}, budget: 0, observations: {},
    retail: {stores: [{id: 'tokyo'}]}, storageOK: true,
    location: {hash: '#catalog', href: 'https://example.test/#catalog'},
    history: {replaceState(state, title, hash) { context.location.hash = hash; }},
    navigator: {}, window: {addEventListener(type, fn) { windowEvents.set(type, fn); }, scrollTo() {}, prompt() {}},
    document: {title: '', getElementById: get, querySelectorAll() { return []; },
      addEventListener(type, fn) { documentEvents.set(type, fn); },
      dispatchEvent(event) { documentEvents.get(event.type)?.(event); }
    },
    $: get, h: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
    yen: value => '¥' + value.toLocaleString('ja-JP'),
    load: (key, fallback) => legacy[key] ?? fallback,
    save() { context.saveCount = (context.saveCount || 0) + 1; context.snapshot = context.IPC_WORKSPACE.exportState(); context.document.dispatchEvent(new Event('ipc:state-changed')); return true; },
    notify(value) { context.lastNotice = value; },
    unitPrice() { return ''; }, entries() { return context.rows || []; }, effectivePrice: item => item.p.price,
    purchasedQty(key) { return context.purchased[key] || 0; },
    render() {}, setFav() {}, setDisplayMode() {},
    showProduct(id, code) {
      const hit = context.catalog.resolve(id, code);
      if (!hit) return false;
      context.current = hit.p; context.shade = hit.index; get('productDialog').open = true;
      context.IPC_WORKSPACE.recordRecent(id, hit.p.shades[hit.index]?.code);
      documentEvents.get('ipc:product')?.({detail: {id, code: hit.p.shades[hit.index]?.code}});
      return true;
    }
  };
  vm.createContext(context);
  vm.runInContext(['products.js', 'discovery.js', 'catalog.js'].map(path => fs.readFileSync(path, 'utf8')).join('\n') + '\nglobalThis.catalog=IPC_CATALOG;', context);
  vm.runInContext(fs.readFileSync('workspace.js', 'utf8'), context);
  return {context, get, documentEvents, windowEvents};
}

const {context: app, get, documentEvents, windowEvents} = harness(null, {
  'ipc-compare-v2': ['cream-cheek', 'invalid', 'cream-cheek'],
  'ipc-recent-v2': ['creamy-touch-liner']
});
assert.equal(app.IPC_WORKSPACE.exportState().compare.length, 1);
assert.ok(app.IPC_WORKSPACE.exportState().compare[0].startsWith('cream-cheek::'));
assert.ok(app.IPC_WORKSPACE.exportState().recent[0].startsWith('creamy-touch-liner::'));
app.IPC_WORKSPACE.restoreState({compare: [], recent: [], activeShop: 'tokyo', displayMode: 'list'}, {persist: false});
assert.equal(app.saveCount || 0, 0, 'Atomic import must not write partial restored state');
assert.equal(app.activeShop, 'tokyo');
assert.equal(app.displayMode, 'list');
app.showProduct('cpb-lip-glorifier-n', 'ニュートラルピンク');
app.IPC_WORKSPACE.toggleCompare('cpb-lip-glorifier-n', 'ニュートラルピンク');
app.showProduct('cpb-lip-glorifier-n', '1');
app.IPC_WORKSPACE.toggleCompare('cpb-lip-glorifier-n', '1');
assert.equal(app.IPC_WORKSPACE.exportState().compare.length, 2);
assert.ok(get('comparison').innerHTML.includes('[ニュートラルピンク]'));
assert.ok(get('comparison').innerHTML.includes('[1]'));
assert.ok(get('comparison').innerHTML.includes('共 4 色'));
assert.ok(app.IPC_WORKSPACE.hasCompare('cpb-lip-glorifier-n', 'ニュートラルピンク'));
assert.ok(!app.IPC_WORKSPACE.hasCompare('cpb-lip-glorifier-n', '2'));
assert.equal(app.snapshot.compare.length, 2, 'Comparison must join canonical atomic save');
assert.equal(app.IPC_WORKSPACE.exportState().recent[0], 'cpb-lip-glorifier-n::1');

// Search or variant changes update the URL; reload resolves the same selection.
assert.equal(app.location.hash, '#product/cpb-lip-glorifier-n/1');
app.showProduct('cpb-translucent-loose-powder-n-m', '2');
app.showProduct('cpb-translucent-loose-powder-n-m-refill', '2');
assert.equal(app.location.hash, '#product/cpb-translucent-loose-powder-n-m-refill/2');
windowEvents.get('hashchange')();
assert.equal(app.current.id, 'cpb-translucent-loose-powder-n-m-refill');
assert.equal(app.current.shades[app.shade].code, '2');

// Invalid links cannot leave the previous product dialog visible.
app.location.hash = '#product/no-such-product/1';
windowEvents.get('hashchange')();
assert.equal(get('productDialog').open, false);
assert.equal(app.location.hash, '#catalog');
assert.ok(app.lastNotice.includes('無效'));
app.IPC_WORKSPACE.productClosed();

// Global state updates refresh Mine immediately, including partial purchases.
app.location.hash = '#mine'; windowEvents.get('hashchange')();
app.observations = {'cream-cheek::16': [{price: 500}]};
app.rows = [{key: 'cream-cheek::16', qty: 3, p: app.catalog.get('cream-cheek')}];
app.purchased = {'cream-cheek::16': 2};
documentEvents.get('ipc:state-changed')();
assert.ok(get('mineSummary').innerHTML.includes('1 筆'));
assert.ok(get('mineSummary').innerHTML.includes('¥638'));
app.showProduct('cream-cheek', '16');
get('productDialog').open = false; app.IPC_WORKSPACE.productClosed();
assert.equal(app.location.hash, '#mine', 'Closing a product returns to its underlying workspace');

// An empty canonical snapshot must not resurrect old localStorage preferences.
const empty = harness({}, {'ipc-compare-v2': ['cream-cheek'], 'ipc-recent-v2': ['cream-cheek']}).context;
assert.equal(empty.IPC_WORKSPACE.exportState().compare.length, 0);
assert.equal(empty.IPC_WORKSPACE.exportState().recent.length, 0);
const roundtrip = harness(app.IPC_WORKSPACE.exportState()).context;
assert.equal(roundtrip.IPC_WORKSPACE.exportState().compare.join('|'), app.IPC_WORKSPACE.exportState().compare.join('|'));
const race = harness();
race.context.showProduct('cream-cheek', '16');
race.context.location.hash = '#store'; race.windowEvents.get('hashchange')();
race.context.showProduct('cpb-lip-glorifier-n', '1');
race.context.IPC_WORKSPACE.productClosed(); // queued close from the old dialog
assert.equal(race.get('productDialog').open, true);
race.get('productDialog').open = false; race.context.IPC_WORKSPACE.productClosed();
assert.equal(race.context.location.hash, '#store', 'A queued old close must not consume the new dialog close');
console.log('Workspace selection, comparison migration, atomic state, live summaries, and route checks passed');

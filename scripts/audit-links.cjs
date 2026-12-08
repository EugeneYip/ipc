/* Manual, low-rate, read-only source audit. Never edits product data. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const media = require('../catalog-media.js');
const root = path.resolve(__dirname, '..');
const warning = 'HTTP reachability only; does not verify product identity, price, rights, or browser hotlink behavior.';
function targetsFor(products) {
  const targets = new Map();
  function add(url, type, id, role) {
    if (typeof url !== 'string' || !url) return;
    const key = type + ' ' + url;
    if (!targets.has(key)) targets.set(key, { url, type, ids: [], roles: [] });
    const item = targets.get(key);
    if (!item.ids.includes(id)) item.ids.push(id);
    if (role && !item.roles.includes(role)) item.roles.push(role);
  }
  for (const product of products) {
    add(product.url, 'page', product.id, 'product');
    for (const image of media.productImages(product)) add(image.url, 'image', image.key, image.role);
    for (const shade of product.shades || []) add(shade.url, 'page', product.id + '::' + shade.code, 'shade');
  }
  return [...targets.values()];
}
async function inspect(target) {
  try {
    const response = await fetch(target.url, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'IPC-source-audit/2.0 (manual catalog maintenance)' } });
    const mime = response.headers.get('content-type') || '';
    await response.body?.cancel().catch(() => {});
    const state = response.status === 404 || response.status === 410 ? 'not-found'
      : response.status === 403 || response.status === 429 ? 'blocked-or-rate-limited'
        : !response.ok ? 'http-error' : target.type === 'image' && !mime.startsWith('image/') ? 'unexpected-content' : 'reachable';
    return { ...target, checkedAt: new Date().toISOString(), state, status: response.status, mime, finalUrl: response.url };
  } catch (error) {
    return { ...target, checkedAt: new Date().toISOString(), state: 'network-unverified', error: String(error.message) };
  }
}
function reportFor(targets, rows, startedAt) {
  const counts = rows.reduce((counts, row) => (counts[row.state] = (counts[row.state] || 0) + 1, counts), {});
  return { startedAt, updatedAt: new Date().toISOString(), complete: rows.length === targets.length, totalTargets: targets.length, checkedTargets: rows.length, counts, rows, warning };
}
function writeReport(target, report) {
  fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
  const temporary = target + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n');
  fs.renameSync(temporary, target);
}
async function main(args = process.argv.slice(2)) {
  let output = 'source-audit.json', resume = false, brand = '', limit = Infinity, listOnly = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--resume') resume = true;
    else if (args[i] === '--list') listOnly = true;
    else if (args[i] === '--brand') brand = args[++i] || '';
    else if (args[i] === '--limit') {
      limit = Number(args[++i]);
      if (!Number.isInteger(limit) || limit < 1) throw Error('--limit requires a positive integer');
    } else if (!args[i].startsWith('--')) output = args[i];
    else throw Error('Unknown argument: ' + args[i]);
  }
  const products = vm.runInNewContext(fs.readFileSync(path.join(root, 'products.js'), 'utf8') + '\nproducts');
  const targets = targetsFor(products.filter(product => !brand || product.brand === brand));
  if (!targets.length) throw Error('No targets match this brand');
  if (listOnly) { process.stdout.write(JSON.stringify({ totalTargets: targets.length, targets, warning }, null, 2) + '\n'); return; }
  let startedAt = new Date().toISOString(), old = [];
  if (resume && fs.existsSync(output)) {
    const previous = JSON.parse(fs.readFileSync(output, 'utf8'));
    old = Array.isArray(previous.rows) ? previous.rows : [];
    startedAt = previous.startedAt || startedAt;
  }
  const previous = new Map(old.filter(row => row.checkedAt && row.state).map(row => [row.type + ' ' + row.url, row]));
  const rows = targets.filter(target => previous.has(target.type + ' ' + target.url)).map(target => ({ ...previous.get(target.type + ' ' + target.url), ...target }));
  const done = new Set(rows.map(row => row.type + ' ' + row.url));
  let checked = 0;
  for (const target of targets) {
    if (done.has(target.type + ' ' + target.url)) continue;
    if (checked >= limit) break;
    rows.push(await inspect(target));
    checked++;
    writeReport(output, reportFor(targets, rows, startedAt));
    if (rows.length < targets.length && checked < limit) await new Promise(resolve => setTimeout(resolve, 350));
  }
  const report = reportFor(targets, rows, startedAt);
  writeReport(output, report);
  console.log(JSON.stringify({ complete: report.complete, checkedTargets: report.checkedTargets, totalTargets: report.totalTargets, counts: report.counts, output }));
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { targetsFor, inspect, reportFor, main };

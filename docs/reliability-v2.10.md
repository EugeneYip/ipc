# v2.10 reliability changes

## Release integrity and offline behavior

The service worker now treats a complete release as the unit of storage. `scripts/build-offline.cjs` discovers the local scripts, stylesheet, manifest, and icons used by `index.html`; it writes their byte counts and SHA-256 digests into `offline-manifest.js`. CI rejects a stale manifest. Run the generator **after the final edit to any runtime asset**, then commit the generated file with that release.

Installation fetches and checks every file before populating the new release cache. A missing file, HTTP error, mismatched digest, or storage failure fails installation and leaves the active release available. The cache name includes both the display version and the content digest, so rebuilding the same display version cannot silently reuse a different snapshot.

Cached scripts, styles, catalog data, and icons are served from the active release. Navigation attempts the network with a four-second bound that includes response-body completion. An offline request, HTTP failure such as 503, timeout, or HTML belonging to a newer release falls back to the active cached index. A missing script is accepted from the network only if its digest matches the active release. This prevents a partially deployed or newer script from being injected into an older cached page.

Updates do not call `skipWaiting`. Existing open IPC pages keep their active release; closing all old IPC tabs permits normal activation of the complete new release. Activation removes only other IPC app-shell caches and does not modify local storage, shopping lists, observations, or unrelated caches. Product images remain external and are not promised offline.

A `MessageChannel` request `{type: 'IPC_CACHE_STATUS'}` returns `{version, cache, files}` from the active worker. The user-facing registration status belongs to `app.js`.

### Checks

- `node tests/sw.cjs`: deterministic install, failed partial release, HTTP 503 fallback, offline fallback, bounded network timeout, release mismatch, scope isolation, quota cleanup, and preservation of unrelated caches.
- `node tests/offline-browser.cjs`: actual Chromium Service Worker acceptance on a trustworthy loopback origin, using two immutable snapshots of the current application. Covers first install, HTTP 503, hung headers and body, offline reload and a literal Japanese shade link, failed partial update, old-client isolation while a new worker waits, activation after closing the old client, retained local data, and offline reload after upgrade.
- Existing `tests/browser.cjs` retains Chromium and WebKit interaction checks independently of the Service Worker test. The new Service Worker acceptance is a Chromium test, not a claim of physical iPhone or Android camera testing.
- CI retains catalog reports and offline test results; a failed offline run adds a screenshot, trace, and error text under `test-results/offline/`.

The deterministic tests passed locally. [CI run 48110070090](https://github.com/EugeneYip/ipc/actions/runs/48110070090) for implementation commit `be53c9f177d74cf05dd71db9429de791af5fc552` completed successfully on 2026-12-08. It ran both Chromium and WebKit mobile interaction suites and the real Chromium Service Worker suite. Local browser executables were absent, so these actual-browser results come from the pinned official Playwright container in CI. External requests are blocked in the general browser suite; image availability has separate source checks.

## Image source coverage

`catalog-media.js` supplies the gallery image selection and the complete product image inventory used by `scripts/audit-links.cjs`. This covers the main product images, shade images, shade-specific product photographs, primary charts, and extra charts. The previous auditor omitted 166 distinct shade-product images and six chart URLs in the v2.9.0 catalog. These were unchecked targets, not 172 proven broken links.

`node tests/media.cjs` verifies every image the gallery can select and every chart URL appears in the audit targets, along with synthetic checks for all media types and duplicate handling. Its resume test uses mock HTTP and does not assert that external websites are currently reachable.

The audit now writes a checkpoint after every URL with a per-row check time, total target count, completion state, and outcome counts. A resumed run retains already checked rows while adding any newly discovered target URLs. Use separate output files for different brand scopes.

Examples:

```sh
node scripts/audit-links.cjs --list --brand CANMAKE
node scripts/audit-links.cjs source-audit-canmake.json --brand CANMAKE --limit 30
node scripts/audit-links.cjs source-audit-canmake.json --brand CANMAKE --resume --limit 30
```

A fresh run without `--resume` rechecks all selected URLs. HTTP reachability remains separate from identity, price, rights, and actual image delivery in a user's browser. Blocked or rate-limited responses remain explicitly unverified.

## CI continuity

The quality workflow now runs for `main`, every `development/**` branch, pull requests to `main`, and manual dispatch. It keeps the matching Playwright 1.56.1 package and official container, adds the offline and media gates, verifies the generated offline manifest, and uploads diagnostic artifacts. Publishing should still wait for the current commit's complete quality result.

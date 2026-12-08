# ipc
Interactive product catalog

# IPC｜日本彩妝與保養
Independent, mobile-first Japanese beauty shopping catalog. Traditional Chinese interface, Japanese product names and yen prices.

**Website:** https://ipc.bellafoxy.com

## v2.11.0 | 2026-12-08

- Expanded to **739 product records, 525 series/independent cards, 774 shade/fragrance/color options, 1,317 shopping variants, 26 brands, and 135 source-supported JANs**. Every record retains separate image and price verification dates; dates describe their actual source checks.
- Completed the reviewed **FANCL Japanese cosmetics catalog and observed category/outlet scope**: 203 primary-directory pages, five explicitly male-specific exclusions, nine supplementary beauty pages, and 207 eligible pages mapping all 392 ordinary order codes. Retained all 135 prior FANCL records and added 191 records, 93 options, 33 verified package families, and 29 purchase guides. This includes Beauty Bouquet and BRANCHIC within FANCL's cosmetics navigation, but not supplements, men's products, all historical packages, or every promotional trial landing-page bundle. [Audit](docs/fancl-audit-v2.11.md).
- Distinguished source swatches, refill photos, product close-ups, shared representative photos, and two explicitly labeled set-reference photos. Corrected package labels, case compatibility, kit contents, quantity promotions, ordinary versus subscription/outlet prices, and foundation filters. No new FANCL JANs were inferred from order codes or image filenames.
- Added **39 exact shade quantities and seven explicit manufacturer JANs** to existing products. Eight of the former 17 entirely unknown product quantities now have partial or complete evidence; nine remain, plus 24 newly cataloged FANCL cosmetics with no reliable capacity, for 33 entirely unknown cosmetic capacities overall. [Source review](docs/source-gaps-review-v2.11.md).
- Added transactional multi-tab state reconciliation in IndexedDB. Read, merge, and write share one transaction; Web Locks only coordinate scheduling. Existing shopping data migrates on first use, and a stale localStorage compatibility snapshot cannot replace established database state. Independent edits merge; conflicting changes preserve accepted state and expose downloadable recovery snapshots. Import generations prevent pre-import queued changes from repopulating replaced data. Recovery snapshots stay in page memory until downloaded or explicitly discarded. [Behavior and limits](docs/state-v2.11.md).
- Preserved draft quantities and keyboard focus through store-plan redraws, rejected removed/reused store destinations, improved focus after favorite/comparison removal, and corrected empty/image-failure accessibility states. Dedicated new source, concurrency, keyboard, and FANCL browser checks run alongside existing Chromium/WebKit and real Service Worker release gates. [Release scope](docs/release-v2.11.md) · [Quality workflow](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml).

## v2.10.0 | 2026-12-08

- Expanded and corrected the catalog to **548 product records, 370 series cards, 681 shade/fragrance options, 1,060 selectable shopping variants, 26 brands, and 128 source-supported JANs**. All 548 records now carry separate price-verification and image-verification dates; those dates describe their individual source checks, not a claim that every field was rechecked on the release date.
- Completed the **CANMAKE Japanese primary catalog: 87 distinct product pages**, reconciled against 21 category directories, plus four independently documented refill packages. Added 52 records, retained all 39 prior CANMAKE IDs and 111 shade codes, and promoted all ten discovery-only entries. Added four series groups and refill purchase guidance. This scope does not include every retailer-exclusive package or historical SKU. [Inventory](docs/canmake-inventory.json) · [Data audit](docs/data-quality-v2.10.md).
- Checked 215 exact CANMAKE SKU quantities, 40 Taiwan official family-name matches, and 594 image URLs. Variable or incompletely verified quantities remain shade-specific; details, comparison, and unit prices use the selected shade. Ten products still lack confirmed quantities, and provisional translations remain labeled. The 11 refill photos from the brand-linked retailer have distinct source labels.
- Rechecked 61 early records across 11 other brands, adding missing source dates and quantity evidence without manufacturing price changes. Added 16 JANs from explicit official fields, corrected the **IPSA Time R Aqua e 200 mL** page/photo association, and verified eight existing package groups. Separately filled 21 previously unresolved ESPRIQUE shade-photo mappings while preserving their swatches and identities. [Legacy review](docs/legacy-data-review-v2.10.json) · [ESPRIQUE photo review](docs/esprique-photo-review-v2.10.json).
- Made favorites stable at series level and comparison/recent history exact to the selected product and shade. Corrected selection links, comparison photos, quantity evidence, form drafts, local observation dates, and keyboard focus restoration across product dialogs, cart edits, and store plans.
- Added purchased quantities and split-store planning: buying part of a line no longer marks later additions as already purchased. Planned remaining quantities and recorded purchase locations are tracked separately. Schema 2 backup includes comparison, recent history, active store, display mode, and the existing shopping data; schema 1 remains importable. Large valid backups can round-trip, and failed storage replacement preserves the prior saved state.
- Rebuilt offline storage around an integrity-checked complete release. A failed or incomplete update preserves the active cached version; HTTP errors, offline navigation, and bounded network/body timeouts use its cached page. Old tabs remain on their existing version until closed. External product images are not promised offline. Image auditing now includes shade-product photos and charts, with resumable per-URL checkpoints. [Reliability notes](docs/reliability-v2.10.md).
- Added data, state, interaction, media, and real Service Worker regression gates. **The complete quality run for implementation commit `be53c9f` passed**, including Chromium/WebKit mobile interaction regressions and real Chromium Service Worker installation, failure, upgrade, and data-retention checks. [Verified CI run](https://github.com/EugeneYip/ipc/actions/runs/48110070090). Browser automation blocks external requests and does not certify physical-device camera behavior. Regenerate `offline-manifest.js` after the final runtime edit. [Release procedure and limits](docs/release-v2.10.md) · [Quality workflow](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml).

## v2.9.0 | 2026-12-07

- Completed the current CPB Japan catalog in one release: **143 additional product records and 153 additional official shade identities**. The site now contains **496 records, 325 series cards, 531 shades, 905 selectable shopping variants, 26 brands, and 112 corroborated JANs**.
- Reconciled **all 43 official directories**, following their actual pagination and cross-listings. The complete union contains **56 skincare and 78 makeup listing identities**. CPB now has **168 records, 117 series cards, 217 shades, and 346 shopping variants**. The F473 master listing and its directly listed child reuse the same two shopping records, preventing duplicate products.
- Added the remaining skincare, face powders, highlighters, blush, lips, eyes, and accessories. Separate sizes, refills, minis, and limited packaging retain independent shopping identities within 34 additional series groups. All previous 353 product records remain unchanged.
- Individually checked the Japanese product headings, official tax-inclusive prices, actual variant selectors, product photographs, swatches, and Taiwan name sources. The 150 new makeup shades have both an official swatch and a matching product photo; the three tinted-UV shades deliberately retain the shared tube image. Explicit translation notes identify products or packaging without a matched Taiwan official name.
- Added **13 source-linked purchase guides**. Required cases and holders show the combined reference cost; existing-container refills link to complete-product alternatives. Included applicators, holiday packaging, and optional replacements are distinguished, without automatically adding accessories to the shopping list.
- Preserved the literal Japanese shade identity `ニュートラルピンク`. Tests cover its shared link and reload, skincare and powder package switching, shade-specific photography, independent custom prices, the liquid-liner refill/body relationship, and included holiday cases. No JANs were inferred from URLs, source IDs, or image filenames.
- Browser checks now use the official Playwright **1.56.1** container with the matching package and a dependency-free Node static server. Release gates retain the full data checks and both Chromium and WebKit before advancing main, followed by Pages and public-file verification.
- [Release checks](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml) · [Complete official-source inventory](docs/cpb-inventory.json) · [CPB audit](docs/brand-audit-cpb.md) · [Coverage definitions](docs/coverage.md).

## v2.8.1 | 2026-12-07

- Added Concealer n and its optional Concealer Brush n: **353 records, 232 series cards, 378 official shade labels, 638 selectable variants, 26 brands, and 112 corroborated JANs**.
- CPB Japan concealer directory reconciled **2/2 on one page**: the existing Radiant Corrector for Eyes and the new Concealer n. Checked the reported total, product links, and absence of a product load-more control. This completes the concealer category only.
- All five new shades (LO, DO, PO, NO, LP) have individually checked official swatches and variation links. Five explicit retailer JAN fields match the current product name, shade, and 5 g size; no codes were inferred from image filenames or product URLs. Taiwan official names were verified separately.
- The brush is a separate, optional purchase recommended on the official concealer page. It includes a carrying case; its JAN remains unverified. The two concealers retain separate shopping identities even when they share a shade code.
- Data and shopping-list checks passed locally, including exact shade JAN lookup, source links, custom prices, and reload persistence. Chromium and WebKit checks are required before advancing main. All previous 351 records and the custom-domain CNAME are preserved.
- [Release checks](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml) · [Official-source inventory](docs/cpb-concealer-inventory.json) · [CPB audit](docs/brand-audit-cpb.md).

## v2.8.0 | 2026-12-07

- Added The Foundation n, Radiant Fluid Foundation Matte, and Radiant Corrector for Eyes: **351 records, 230 series cards, 373 official shade labels, 632 selectable variants, 26 brands, and 107 corroborated JANs**.
- CPB Japan foundation directory reconciled **9/9 across two batches**: eight foundation families and one cross-listed eye concealer. Followed the official load-more URL to confirm Matte as the ninth entry. This is category-level coverage, not full-brand coverage.
- All 19 new shades have individually checked official swatch images and variant links. Taiwan official names verified separately; Japanese shade identities retained. No JAN inferred from URLs or image filenames. All previous 348 records preserved.
- Selected-shade official links are now visible even when a JAN is unavailable, and update when the shade changes. The eye concealer remains in the concealer category.
- Data and logic checks passed locally. Chromium and WebKit smoke tests are required on the development branch before advancing main. [Release checks](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml). [Official-source inventory](docs/cpb-foundation-inventory.json).

## v2.7.9 — 2026-12-07

- CPB powder refills and five accessories: 348 records, 227 cards, 354 shades, 613 variants. Correct refill-image labeling, compatibility, and synchronized deep-link browser checks. Branch and main quality checks passed; Pages deployment succeeded.

## v2.7.8 — 2026-12-07

- CPB two cushion refills, twelve shade swatches, two dedicated cases, shared replacement puff. 341 records, 220 cards, 342 shades, 596 variants. Compatible accessories and first-purchase cost documented. Full foundation inventory pending; CI pending.

## v2.7.7 — 2026-12-07

- CPB foundation batch A: two families, 16 Japan official shades, two pack photos and 16 swatch photos. 336 records, 215 cards, 330 shades, 107 JANs. Full category pending; see docs/cpb-foundation-inventory.json. v2.7.6 branch CI and main Pages passed; this build pending verification.

## v2.7.6 — 2026-12-07

- CPB Japan primer directory 6/6, five cards, six corroborated JANs. 334 records, 213 cards, 26 brands. Dedicated men's products excluded; prior MEN branch not merged. See docs/cpb-primer-inventory.json. v2.7.5 CI/Pages and v2.7.6 branch CI/main Pages passed.

## v2.7.5 — 2026-12-07
- FANCL FDR sensitive 10/10 and TOIRO 4/4 category identities, 26 order options across 14 cards. 328 records, 208 cards, 314 shades, 101 JANs. TOIRO 60g milk refill accuracy, FDR multi-bottle packaging and routine alternatives, footer coverage corrected. v2.7.4 and v2.7.5 CI/Pages passed. See docs/fancl-sensitive-toiro-inventory.json.

## v2.7.4 — 2026-12-06
- FANCL Acne Care 5/5 and BC 5/5 official listing identities, 17 new order options across ten cards. 302 records, 194 cards, 314 shades, 101 JANs. Official routine navigation and online-only kit labeling. v2.7.3 CI/Pages passed; new CI/deployment pending. See docs/fancl-acne-bc-inventory.json.

## v2.7.3 — 2026-12-06
- FANCL Enrich Plus 4/4 and Brightening 7/7 official directory identities, 28 additional order options across seven cards. 285 records, 184 cards, 314 shades, 101 JANs. Japanese quasi-drug label and single-unit reference image labeling. v2.7.2 CI/Pages passed; new CI/deployment pending. See docs/fancl-enrich-brightening-inventory.json.

## v2.7.2 — 2026-12-06
- FANCL Moist Refine 4/4 official listings (12 options), wash tools 3/3. Two texture-aware skincare families and three individual tool cards. 257 records, 177 cards, 314 shades, 101 JANs. v2.7.1 CI/Pages passed; new CI/deployment pending. See docs/fancl-moist-refine-inventory.json.

## v2.7.1 — 2026-12-06
- FANCL dedicated face-wash category 9/9 families, 27 options; separate Deep Clear Z special-sale family, 2 options. 17 new records, 2 source-linked JANs; 242 records, 172 cards, 314 shades, 101 JANs. Sale snapshot distinct from historical reference price. Machine-readable audit docs/fancl-face-wash-inventory.json. v2.7.0 CI/Pages passed; new CI/deployment pending.

## v2.7.0 — 2026-12-06
- FANCL cleansing category and four face-wash families: 27 additional official order options, 7 family cards total, 32 FANCL records. 225 records, 166 cards, 314 shades, 99 JANs. Multipack unit prices use verified total quantities. Fixed cross-realm ESPRIQUE manifest equality failure in v2.6.6 CI; new CI/deployment pending. See docs/brand-audit-fancl.md.

## v2.6.6 — 2026-12-06
- ESPRIQUE official unfiltered list reconciliation: 45/45 distinct current listing identities across two pages, nine new records, 11 coded shades, 34 brand cards. 198 records, 161 cards, 314 shades, 99 JANs. Separate kits, compatible face-color case, unavailable online label; no stock claim. Machine-readable audit docs/esprique-inventory.json. v2.6.5 CI and Pages passed; new CI and deployment pending.

## v2.6.5 — 2026-12-06
- ESPRIQUE lip category complete: five listings, 40 coded variants, 23 shade-specific product photos, two official Vinyl Glow charts. 189 records, 152 series, 303 shades, 99 JANs. Solid lipstick filter excludes liquid lips; representative shade code explicitly labeled. v2.6.4 CI and Pages passed. CNAME preserved; new CI/deployment pending. See docs/brand-audit-esprique.md.

## v2.6.4 — 2026-12-06
- ESPRIQUE eye makeup audit: one eye shadow, four eyeliner and two mascara listings; 17 coded variants, four cards. 184 records, 147 series, 263 shades, 99 JANs. Official packaging reference distinctly labeled for liquid liner refill. v2.6.3 CI and Pages passed. CNAME preserved; new CI/deployment pending. See docs/brand-audit-esprique.md.

## v2.6.3 — 2026-12-06
- ESPRIQUE eyebrow category reconciled: all seven listings, 19 shades, two series cards; 177 records, 143 series cards, 246 shades, 99 JANs. Same shade retained across compatible family options where exact code matches. Original records and custom-domain CNAME preserved. v2.6.2 CI and Pages passed; new CI/deployment pending. See docs/brand-audit-esprique.md.

## v2.6.2 — 2026-12-06
- ESPRIQUE primer, face powder and concealer category audit; added two cosmetics and five independent accessories, nine corroborated JANs, separate compatible accessory navigation. Official brand snapshots both report 45 entries; brand-wide reconciliation pending. 170 records, 141 series cards, 227 shades, 99 JANs. v2.6.1 CI and Pages passed; new CI and deployment pending. See docs/brand-audit-esprique.md.

## v2.6.1 — 2026-12-06
- ESPRIQUE foundation audit: five additional product records, 17 coded shades, seven non-discontinued official listings represented, one discontinued listing excluded. Two finish families; 163 records, 134 series cards, 224 shades, 90 JANs. Shade-specific product photos and graceful shade-chart fallback. v2.6.0 browser CI failed on blocked external chart; regression now checks both blocked and mocked successful loads. New CI and deployment pending. See docs/brand-audit-esprique.md.

## v2.6.0 — 2026-12-06
- Series-first catalog cards; independent SKU/variant identity retained. Sticky mobile category chips, cross-brand 粉底/面膜/口紅 filters, compact product detail, shade charts and package switching. 158 records, 131 series, 207 shades, 25 brands, 90 JANs. ESPRIQUE official list audit (45 vs 46 across snapshots); two full foundation ranges and one mini primer. See docs/v2.6.md and docs/brand-audit-esprique.md.
- v2.5.5 CI and Pages succeeded; new CI and deployment pending.

## v2.5.5 — 2026-12-06
- Batch F: FANCL 2026 renewal, five independent cleansing-oil SKUs, five @cosme SHOPPING-corroborated JANs, two provisional package families. Totals 155 items, 129 series, 25 brands, 192 shades, 90 JANs. All previous 150 records unchanged. See docs/expansion-v2.5-f.md.
- v2.5.4 push quality checks succeeded; Pages deployment not independently confirmed. Updated source wording and cache version; new CI and live deployment pending.

## v2.5.4 — 2026-12-06
- Batch E: six entries, Visee/FASIO/ESPRIQUE, eight shades, eleven retailer-corroborated JANs. Totals 150 items, 192 shades, 24 brands, 85 JANs. See docs/expansion-v2.5-e.md.
- Previous 144 entries unchanged; v2.5.3 browser CI and deployment passed.

## v2.5.3 — 2026-12-06
- Batch D: five makeup entries, two brands, 15 shade options and 17 retailer-corroborated JANs. Totals 144 items, 184 shades, 21 brands, 74 JANs. Separate shade JAN sources; new base-makeup category. See docs/expansion-v2.5-d.md.
- Previous 139 entries unchanged; v2.5.2 browser CI and deployment passed.

## v2.5.2 — 2026-12-06
- Expansion batch C: 16 ELIXIR items and JANs, 7 matched package groups. Totals 139 entries, 169 shades, 19 brands, 57 JANs. July 30, 2026 official revised prices. See docs/expansion-v2.5-c.md.
- Previous 123 entries retained; v2.5.1 browser CI and deployment succeeded.

## v2.5.1 — 2026-12-06
- Expansion batch B: 8 entries, MINON and CareCera, 8 explicit JANs. Totals 123 entries, 169 shades, 18 brands, 41 JANs. Distinct price and JAN sources recorded; three additional provisional size/package groups. See docs/expansion-v2.5-b.md.
- Prior v2.5.0 deployment and browser CI succeeded. 300/25/150 targets remain unmet.

## v2.5.0 — 2026-12-06
- Expansion batch A: 15 new official-source entries, four brands, 15 explicit JANs; totals 115 entries, 169 shades, 16 brands, 33 JANs. All 100 previous records unchanged. Three provisional package/size groups. See docs/expansion-v2.5.md.
- Guard stale dialog close event, extend browser regression checks. 300/25/150 targets remain unmet.

## v2.4.0 — 2026-12-06
- Local EAN-8/13 scanline fallback, still-photo input, native detector when available, camera cleanup and manual lookup. No external library or upload. Synthetic tests only for decoding; physical iPhone not verified.
- WebKit close-route test waits for asynchronous navigation. Existing catalog and JAN coverage unchanged.

## v2.3.0 — 2026-12-06
- Derived catalog metadata: 91 provisional/ungrouped series, 222 selectable cart keys, 18 JANs. Existing 100 entries and all product/shade IDs unchanged.
- Explicit provenance, data gaps, related package variants, guarded dry-run price patch and non-overwriting candidate export. No inferred JANs or new source verification.
- v2.2 price observation regression addressed and browser tests extended. See docs/catalog-v2.3.md.

## v2.2.0 — 2026-12-06
- Personal multi-store plan, per-cart-line assignment, unassigned bucket, per-store totals, store-plan TXT and explicit application of same-SKU personal observed prices.
- Official matsukiyo/cocokara and SUNDRUG directory entrypoints; no new inventory claims. Existing catalog and awards preserved.
- Local visit plan included in optional schema 1 JSON backup. Old backups clear plan after warning. See docs/retail-v2.2.md.

## v2.1.0 — 2026-12-06
- Verified @cosme award index: 16 award records, 5 series, 6 linked catalog entries. Year and award-kind filters, product-level evidence links, award directory, distinct sales awards, no live ranks or scores. Original IPSA and current e version not conflated.
- Existing 100 products, 169 shades, 12 brands, 18 JANs, 10 listing-only entries and shopping data unchanged.
- See docs/awards-v2.1.md; new awards tests and expanded browser smoke.

## v2.0.0 — 2026-12-06
- Four navigable workspaces: Discover, Brands, In-store, My collection. Redesigned mobile navigation, brand profiles, personal summaries, recent history, three-item comparison, shareable product/shade links, official retailer/award resource links.
- New pure catalog indexes and query layer; new workspace controller. Existing 100 products, 169 shades, 12 brands, 18 JANs, 10 discovery records and personal data formats preserved. No account/backend/runtime dependency. Recent and comparison are independent local UI preferences, not part of v1 backup.
- Domain and functional tests plus expanded real-browser acceptance. See docs/architecture-v2.md.

## v1.9.0 — 2026-12-06
- 100 detailed entries, 169 shades, 12 brands, 18 JANs, 10 discovery entries. Three CANMAKE promotions and six Curél SKUs; prior 91 entries unchanged. 100-item milestone reached (includes independent packaging variants).
- Compact text-only list view, Japanese names, persistent view preference. Product detail photos remain available. Curél price source link added to details; price and stock caveats retained.
- See docs/v1.9.md for source evidence and limitations.

## v1.8.0 — 2026-12-06
- 91 detailed items, 162 shades, 12 brands, 13 listing-only discovery items; 6 promoted without duplicate entries. All 6 representative and 11 shade images opened from official sources. Prior 85 records unchanged.
- Optional custom tax-inclusive JPY unit price per cart line; reference remains intact. Totals, TXT export and JSON backup incorporate custom prices; blank resets, zero supported. Marked purchased subtotal is estimated. Existing data format retained.
- v1.7 browser CI succeeded on Chromium and WebKit. Updated browser smoke and DOM tests for v1.8 custom price and persistence. See docs/v1.8.md.

## v1.7.0 — 2026-12-06
- 85 detailed items, 151 shades, 12 brands; 19 separate listing-only discovery items (104 discoverable entries total). Prior 78 detailed records preserved. 100 detailed item target remains unmet.
- Brand directory and search-integrated discovery; listing-only entries never enter cart. All seven new product photos and 20 new shade links opened from source.
- Real-browser smoke test: `npm install --no-save --package-lock=false playwright@1.56.1`, `npx playwright install chromium webkit`, start `python3 -m http.server 8000`, then `node tests/browser.cjs`. It blocks external requests; does not test actual image delivery or camera. See docs/v1.7.md. CI result is separately tracked.

## v1.6.0 — 2026-12-06
- 78 items, 131 shades, 12 brands, 12 verified JAN codes. Added Heroine Make (4), OPERA (1 series / 9 current shades), IPSA (1). Prior 72 records preserved.
- Compact mobile tools with collapsible barcode and advanced filters. Native camera scanning on browsers supporting BarcodeDetector EAN formats; manual entry on unsupported browsers (including many Safari configurations). Explicit camera start; stops on close, background, scan or timeout; no frames uploaded. Not tested on a real camera.
- Manual link audit: `node scripts/audit-links.cjs` (Node 20+, network). Produces source-audit.json. HTTP status and MIME are not proof of data correctness, permission or live hotlink display. Audit not executed against all URLs in this session.
- Source evidence: docs/v1.6.md.

## v1.5.0 — 2026-12-06
- 72 items, 116 shades, 9 brands; added Curél (3), DECORTÉ (4), KATE Lip Monster (one series, four verified shades). Earlier 64 product records unchanged.
- Exact JAN lookup for seven manufacturer-confirmed codes; checksum, fullwidth normalization, shade selection; no camera scanning or inferred JANs.
- Price bands and reference price per 100 g/mL, explicitly unit-specific. No live shop prices or inventory. KATE package photos not swatches; selected shades only.
- See docs/identification.md for official sources and deferred coverage.

## v1.4.0 — 2026-12-06
- 64 items, 112 shades, 6 brands, 10 categories. Added ANESSA (3) and excel (3, including 10 shade variants). Prior 58 records unchanged.
- Store companion: official store links (Tokyo, Osaka, Nagoya), Tokyo floor map and brand listings, ten exact catalog series verified on Tokyo retailer lists (not real-time stock); optional filter. No unverified store availability claims.
- Per-product/shade personal shop observations with tax-inclusive price, date, tester state, notes and difference from reference price; store locally, include in JSON backup, no automatic budget change. Japanese staff question and cart detail navigation.
- Store sources are in stores.js and docs/retail.md. External image display and physical browser testing remain pending.

## v1.3.0 — 2026-12-06
- 58 catalog entries, 102 shades, 4 brands, 9 categories. Added 29 entries: CEZANNE skincare (+11, complete official skincare listing), Hada Labo (+12), Melano CC (+6), including separately sold refill and large packaging SKUs.
- Subtype and packaging filters, capacity on cards, explicit brand list price versus official store price. No price or stock guarantee.
- All new representative image links opened successfully at source; no third-party image bytes committed. Existing 29 records unchanged.
- Expanded schema validation and regression tests. Public Pages browser verification still pending.

## v1.2.0 — 2026-12-06
- 29 entries, 102 shades, 2 brands, 8 categories. Added 3 CANMAKE concealers and 3 CEZANNE eye/face products, with source-linked official image URLs.
- Category chips, enlarged selected-shade preview, aliases, additional sort, JSON backup/import with replacement confirmation and strict validation, copy unpurchased list; adding quantity resets purchased status for that line.
- Prior 23 products preserved with stable IDs and shade codes. All external images remain remote; no image license implied.
- Live Pages v1.1 deployment confirmed via Actions; direct public HTTP/mobile verification remains outstanding. Current release must be confirmed separately.

## v1.1.0 — 2026-12-06
- 23 catalog entries, 79 shades, 2 brands, 5 categories. Selective coverage only.
- Source data: official Japanese CANMAKE and CEZANNE product pages; each record contains source URL and verification date.
- Search, brand/category filters, price/name sorting, product gallery, official shade photos, favorites, shade-level shopping list, purchased status, manual JPY budget, TXT export, copy Japanese product name.
- Local storage only; no backend or analytics. App shell caches on HTTPS, remote official photos are not cached.
- Source product images are external references, not copied into the repository. Names/translations are descriptive; trademarks and photos remain their owners' property. Not affiliated with brands; no stock or price guarantees. Confirm external display permissions before commercial use.

## Deploy
In repository Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/ (root)**, Save. The repository contains .nojekyll and index.html. The existing custom domain is `ipc.bellafoxy.com`; preserve `CNAME`. No secret, dependency, or build is required for the static site. GitHub App connection does not expose a Pages settings write endpoint. Verify Pages deployment and visit the published URL after activation.

## Develop
Run `python3 -m http.server 8000` from repository root. Open http://localhost:8000. Run `node tests/validate.cjs` for schema validation, `node --check app.js` for syntax. Browser manual checks: 390px mobile and desktop; filters; product detail; shade, favorites; cart quantities; purchased status; budget; reload; TXT export; offline shell; remote image failure. Actual iOS/Safari and live external image delivery still require verification.

## Maintenance
Edit products.js as the canonical dataset. Keep IDs and shade codes stable; verify official pages and image URLs, date each entry, avoid fabricated stock, prices or shade pictures. Increment service-worker cache version for each release. Use official sources [CANMAKE](https://www.canmake.com/item/) and [CEZANNE](https://www.cezanne.co.jp/lineup/). New categories/brands appear automatically. Do not bulk scrape or redistribute images without checking applicable terms.

## v1.2 validation
Run `node tests/validate.cjs` and `node tests/functional.cjs`. The functional test uses a minimal DOM stub, not a real browser. See `docs/coverage.md` for verified additions and pending coverage. Backups contain local personal shopping preferences, not credentials; import replaces local data only after confirmation.

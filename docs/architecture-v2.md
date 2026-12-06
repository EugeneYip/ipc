# IPC v2.0 architecture — 2026-12-06

## Product decision
Move from a single long catalog page to four distinct mobile-first workspaces: Discover, Brands, In-store, My collection. Existing cart remains a dialog accessible from navigation. Retain static GitHub Pages, no account, no backend, no analytics, no new dependency at runtime.

## Modules
- products.js / discovery.js / stores.js: unchanged source records.
- catalog.js: reusable pure product, search, brand, JAN and stable-ID indexes; deterministic filtering and sorting.
- app.js: existing catalog rendering, product dialog, cart, observations, validation, v1 backup and storage.
- workspace.js: hash navigation, shareable product/shade links, recent product history, persistent three-item comparison, personal summary and brand profiles.
- scanner.js: native scan, stops on route exit; unsupported-browser manual fallback.
- sw.js: versioned app shell, no external image caching.
- tests/catalog.cjs, functional.cjs, browser.cjs: domain, DOM-stub and actual browser smoke tests.

## User data compatibility
Existing localStorage keys, backup schema 1, all existing product IDs and shade codes preserved. New recent and comparison local keys are independent UI preferences, not included in legacy backup. User may clear them in My collection. No images or personal records uploaded. Share URLs contain only public product ID and optional shade code, not cart or budget. A shared product link opens the catalog and selected shade. No server rewrite rules required.

## External resources
- @cosme annual grand award 2026: https://www.cosme.net/bestcosme/archive/2026/grand/
- LOFT official store directory: https://www.loft.co.jp/shop_list/
- LOFT BEST COSME 2026: https://www.loft.co.jp/store/01bestcosme/r/rcb01?lofttr=cb_fair_bc_top_top210604
- PLAZA official directory: https://www.plazastyle.com/contents/store/brand/plaza
- Existing @cosme store listing and floor-map evidence remains unchanged.
These are links to official resources, not replicated rankings, item-level award badges, prices or inventory. Comparison is reference-price/specification only, not recommendations or efficacy. No new products, JANs, or shade counts claimed.

## Acceptance
v1.9 browser CI completed successfully (47619371068). v2.0 expanded browser test covers navigation, brand profiles, comparison, recent, shared shade links and cart preservation. External requests blocked during smoke tests, physical phone/camera, live image delivery, and complete image rights verification remain outstanding. The new browser CI and deployment must be checked separately.

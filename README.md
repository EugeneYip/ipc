# ipc
Interactive product catalog

# IPC｜日本彩妝與保養
Independent, mobile-first Japanese beauty shopping catalog. Traditional Chinese interface, Japanese product names and yen prices.

**Website:** https://eugeneyip.github.io/ipc/ (requires GitHub Pages activation)

## v1.1.0 — 2026-12-06
- 23 catalog entries, 79 shades, 2 brands, 5 categories. Selective coverage only.
- Source data: official Japanese CANMAKE and CEZANNE product pages; each record contains source URL and verification date.
- Search, brand/category filters, price/name sorting, product gallery, official shade photos, favorites, shade-level shopping list, purchased status, manual JPY budget, TXT export, copy Japanese product name.
- Local storage only; no backend or analytics. App shell caches on HTTPS, remote official photos are not cached.
- Source product images are external references, not copied into the repository. Names/translations are descriptive; trademarks and photos remain their owners' property. Not affiliated with brands; no stock or price guarantees. Confirm external display permissions before commercial use.

## Deploy
In repository Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/ (root)**, Save. The repository contains .nojekyll and index.html. No custom domain, secret, dependency, or build required. GitHub App connection does not expose a Pages settings write endpoint. Verify Pages deployment and visit the published URL after activation.

## Develop
Run `python3 -m http.server 8000` from repository root. Open http://localhost:8000. Run `node tests/validate.cjs` for schema validation, `node --check app.js` for syntax. Browser manual checks: 390px mobile and desktop; filters; product detail; shade, favorites; cart quantities; purchased status; budget; reload; TXT export; offline shell; remote image failure. Actual iOS/Safari and live external image delivery still require verification.

## Maintenance
Edit products.js as the canonical dataset. Keep IDs and shade codes stable; verify official pages and image URLs, date each entry, avoid fabricated stock, prices or shade pictures. Increment service-worker cache version for each release. Use official sources [CANMAKE](https://www.canmake.com/item/) and [CEZANNE](https://www.cezanne.co.jp/lineup/). New categories/brands appear automatically. Do not bulk scrape or redistribute images without checking applicable terms.

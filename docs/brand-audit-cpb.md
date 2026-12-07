# Clé de Peau Beauté Japan audit — 2026-12-07

## v2.7.6 — 2026-12-07 — CPB primers

334 records, 213 cards, 314 shades, 565 selectable variants, 26 brands, 107 JANs. Clé de Peau Beauté Japan primers 6/6 identities, including 2026 limited packaging grouped with regular Correcting Cream Veil n, all six official product photos opened, all six JANs corroborated by @cosme SHOPPING or AEON. Taiwan official names and CPB/肌膚之鑰/隔離 search aliases. MEN branch retained as history only; dedicated men's products excluded per owner. No full CPB coverage claim or store inventory claim. CNAME unchanged. CI/Pages pending.

Sources: [Japan category](https://www.cledepeau-beaute.com/jp/products/makeup/face/primers/), [Taiwan official names](https://www.cledepeau-beaute.com.tw/products-makeup-face-primers), [inventory](cpb-primer-inventory.json). Holiday is a separate JAN and packaging variant, not a color. Official reference prices, not guaranteed transaction prices. Image links are external; use permission not established. Retailer-only gift sets and historic JANs not included.

## v2.7.7 — 2026-12-07 — CPB foundation batch A

336 records, 215 cards, 330 official shades, 581 selectable variants, 26 brands, 107 JANs. Two foundation families with all 16 Japanese official shade labels and individually opened swatch photos, plus two official packaging photos. Short codes are catalog abbreviations; Japanese names retained. No inferred JAN. Japan foundation category reports 9, first batch shows 8 including an eye concealer; ninth candidate requires confirmation of category membership. Remaining entries tracked in docs/cpb-foundation-inventory.json. No full category claim. MEN excluded. CNAME unchanged. CI pending.

## v2.7.8 — 2026-12-07 — CPB cushion pairings

341 records, 220 cards, 342 official shade labels, 596 selectable variants, 26 brands, 107 corroborated JANs. Two cushion refills, six shades each, two distinct cases and one replacement puff. 12 individual official swatches and 5 official item photos opened. Refill with puff ¥8,030, dedicated case ¥3,520, first purchase reference ¥11,550; optional replacement puff ¥880. Separate cases with explicit reverse links; not interchangeable. CPB Japan foundation listing 4/9 cataloged, ninth membership still unresolved. No inferred JAN. Previous 336 records preserved. MEN excluded. CI pending; no deployment before passing branch validation.

## v2.7.9 — 2026-12-07 — CPB powder foundations

348 records, 227 cards, 354 shade labels, 613 selectable variants, 26 brands, 107 corroborated JANs. Two powder refills (6 shades each), two dedicated cases, two sponges and one shared brush. First-purchase cost with case/sponge ¥14,850 or ¥14,300. Brush usable on both; confirmed storage only in II case. 12 shade images opened; older Blanc images show actual refill pans, labeled as such. Main photo II is refill only, not assembled compact. 6/9 foundation listing entries cataloged. Japanese official sources and accessory links in docs/cpb-foundation-inventory.json. Prior 341 unchanged. WebKit test synchronization added after previous run timeout; revalidation pending. No inferred JAN or image permission claim.

## 2026-12-07 — remaining foundation evidence checkpoint

Verified three official detail pages, 19 shade labels, three representative images, prices and volumes. Individual shade images remain pending; no new catalog records. Official foundation map confirms Matte as a foundation family but not direct ninth listing membership. Eye concealer is cross-listed. v2.7.9 branch CI passed and main advanced.

## v2.8.0 | 2026-12-07 | CPB foundation directory reconciled

The two-batch Japanese foundation directory is now fully reconciled: **9/9 listing identities, eight foundation families and one cross-listed eye concealer**. The first response contains eight entries. Its actual `#view-more` `data-grid-url` points to [the next batch](https://www.cledepeau-beaute.com/jp/products/makeup/face/foundations/?start=8&sz=8&format=page-element), which contains only F04301 and no further pagination URL. Both responses report nine results. The inventory records both batches and their source IDs. This does not claim full CPB brand coverage or complete concealer-category coverage.

Added three records with all 19 Japanese official shades:

| Product | Source ID | Category | Shades | Japan tax-inclusive reference price | Volume |
| --- | --- | --- | --- | --- | --- |
| 精質光采粉底乳霜 / ル・フォンドゥタンｎ | H07901 | Foundation cream | 7 | ¥35,200 | 30 g |
| 恆霧光潤粉凝露 / タンフリュイドエクラ マット | F04301 | Liquid foundation | 8 | ¥14,850 | 35 mL |
| 光采飾妍筆 / コレクチュールエクラプールレジュー | H70201 | Liquid eye concealer | 4 | ¥6,600 | 2.5 g |

The three Chinese names were verified on the Taiwan official site; their name-source URLs are retained in the inventory. Japanese shade identities remain independent of Taiwan shade names. H07901 has no O40; Matte does. The eye concealer retains the official LO/NO/PO/M codes and is excluded from IPC's foundation filter.

All 19 official swatch images and their individual variant pages were opened. Images are product swatches, not on-skin application photos. H07901 uses the third gallery image for each shade; its second gallery image is an open jar. The representative H07901 jar image was verified against the O00 variant page, not inferred from the product page's preselected color. H07901's 2024 packaging change is a note, not an invented additional SKU. No new JANs were added, and image filenames are not used as barcode evidence. No SPF was inferred for H70201.

Total catalog: **351 product records, 230 cards, 373 shade labels, 632 selectable variants, 26 brands, and 107 source-linked JANs**. CPB: **23 records, 22 cards, 59 shades, and 8 accessories**. All prior 348 product records remain unchanged; dedicated men's products remain excluded; `CNAME` is unchanged.

The product detail now displays a selected-shade official link independently of JAN availability. Switching shades updates this link without duplicating it in the JAN section. Regression checks cover all three new deep links, shade selection, correct classification, separate cart identities, persisted old custom prices, and source-link updates. Data, catalog, metadata, functional, awards, retail planning, and EAN logic checks passed locally. The local runtime lacks browser binaries, so browser execution is delegated to the existing GitHub Actions Chromium/WebKit release gate. These smoke tests intentionally block external images; official image-source verification is recorded separately above.

v2.7.9 [main quality checks](https://github.com/EugeneYip/ipc/actions/runs/47863143457) and [Pages deployment](https://github.com/EugeneYip/ipc/actions/runs/47863140663) succeeded. v2.8.0 follows the same gate: successful development-branch quality checks before a non-forced main update, then verification of main checks and Pages deployment. Current run status: [quality workflow](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml).

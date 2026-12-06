# IPC v2.1 award evidence — 2026-12-06

Scope: selected official @cosme Best Cosmetics Awards, 16 unique award records, 5 series, 6 catalog entries. No new product, shade, barcode or retailer stock records. Series-level awards are shared across linked size variants only when the source product page confirms those variants. No individual shade award, review text, score, logo or live rank imported. Different award kinds are not combined into a composite score. Historical award rows cite the official later Hall of Fame archive where the award is explicitly listed as prior history.

## Evidence register
### CANMAKE クリーミータッチライナー
- Identity: https://www.cosme.net/products/10147158/
- IPC IDs: creamy-touch-liner
- 2022 | hall | 殿堂入り | no numeric rank | https://www.cosme.net/bestcosme/archive/2022/hall/
- 2021 | category | ベストアイライナー | 1 | https://www.cosme.net/bestcosme/archive/2022/hall/
- 2020 | category | ベストアイライナー | 1 | https://www.cosme.net/bestcosme/archive/2022/hall/

### KATE リップモンスター
- Identity: https://www.cosme.net/products/10206485/
- IPC IDs: kate-lip-monster
- 2023 | hall | 殿堂入り | no numeric rank | https://www.cosme.net/bestcosme/archive/2023/hall/
- 2022 | grand | 総合大賞 | 1 | https://www.cosme.net/bestcosme/archive/2023/hall/
- 2022 | category | ベストリップスティック | 1 | https://www.cosme.net/bestcosme/archive/2023/hall/
- 2021 | category | ベストリップスティック | 1 | https://www.cosme.net/bestcosme/archive/2023/hall/

### DECORTÉ リポソーム アドバンスト リペアセラム
- Identity: https://www.cosme.net/products/10209809/
- IPC IDs: decorte-liposome-serum-30, decorte-liposome-serum-50
- 2026 | store | @cosme STORE ベストヒット賞 総合 | 3 | https://www.cosme.net/bestcosme/archive/2026/store/
- 2026 | shopping | @cosme SHOPPING ベストヒット賞 総合 | 3 | https://www.cosme.net/bestcosme/archive/2026/shopping/
- 2024 | hall | 殿堂入り | no numeric rank | https://www.cosme.net/bestcosme/archive/2024/hall/
- 2023 | category | ベスト美容液 | 1 | https://www.cosme.net/bestcosme/archive/2024/hall/
- 2022 | category | ベスト美容液 | 1 | https://www.cosme.net/bestcosme/archive/2024/hall/

### Heroine Make スピーディーマスカラリムーバー
- Identity: https://www.cosme.net/products/10124096/
- IPC IDs: heroine-speedy-remover
- 2025 | hall | 殿堂入り | no numeric rank | https://www.cosme.net/bestcosme/archive/2025/hall/
- 2023 | category | ベストクレンジング | 1 | https://www.cosme.net/bestcosme/archive/2025/hall/
- 2022 | category | ベストクレンジング | 1 | https://www.cosme.net/bestcosme/archive/2025/hall/

### IPSA ザ・タイムR アクア e
- Identity: https://www.cosme.net/products/10292366/
- IPC IDs: ipsa-time-r-aqua-e-200
- 2026 | category | ベスト化粧水 | 2 | https://www.cosme.net/bestcosme/archive/2026/category/lotion/

## Exclusions and distinctions
- Original IPSA ザ・タイムR アクア received Hall of Fame 2022 (https://www.cosme.net/bestcosme/archive/2022/hall/). Do not transfer to 2026 ザ・タイムR アクア e. New e version's 2026 Best Lotion #2 is a separate award, identity page confirms 200mL and launch 2026-04-23.
- DECORTÉ 30mL/50mL both appear on the same source product page. One series-level award record, not two winners. 2026 STORE and SHOPPING Best Hit #3 are distinct sales-based awards, not general or serum category ranks. Do not transfer to Liposome cream or lip serum.
- CANMAKE Creamy Touch Liner Sheer is different from the original, not assigned the original's awards.
- Source data are partial. Absence of an award is unknown, not evidence that a product never won.
- Official archive includes dynamic store/review content; no such content ingested. Current availability, price and individual skin suitability not established.
- No award logos or source images copied; future commercial use of third-party award references and external product images requires rights review.

## Implementation
awards-data.js immutable source records; awards.js validated series/SKU index and year/kind queries; catalog.js supports optional award ID intersection; app.js renders directory, filters and series-level detail. No personal storage change. Source check date 2026-12-06. Updated cache version and CI. Prior v2.0 test passed; current CI separately tracked.
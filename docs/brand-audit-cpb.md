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

## v2.8.1 | 2026-12-07 | CPB 日本遮瑕目錄完成核對

[日本官方遮瑕目錄](https://www.cledepeau-beaute.com/jp/products/makeup/face/concealer/)已完成 **2/2 商品、單頁**核對。實際 HTML 的 `window.searchResultCount = 2` 與兩個商品名稱連結相符，沒有 `data-grid-url` 或 `#view-more` 商品分頁；頁尾「もっと見る」只用於展開導覽。來源、HTML 雜湊、色號及條碼證據保存在 [cpb-concealer-inventory.json](cpb-concealer-inventory.json)。本輪完成的是日本遮瑕分類，未宣稱 CPB 全品牌涵蓋或實體門市庫存。

[光采飾妍筆 H70201](https://www.cledepeau-beaute.com/jp/products/makeup/face/concealer/H70201.html)沿用 v2.8.0 的 `cpb-radiant-corrector-for-eyes`，保留 LO／NO／PO／M 四色及遮瑕液分類；粉底與遮瑕目錄的交叉刊載不另建商品。[奢潤光采無瑕膏 G12301](https://www.cledepeau-beaute.com/jp/products/makeup/face/concealer/G12301.html)新增為獨立遮瑕棒，5 g、日本含稅參考價 ¥6,600、SPF25 PA+++。中文名稱依[臺灣官方遮瑕目錄](https://www.cledepeau-beaute.com.tw/products-makeup-face-concealer)核對；日本色號獨立保留，同代碼不代表兩款商品或兩地販售色號相同。

五個日本正式色號、各色官方頁面與色票已逐一核對，代表商品照確認為 NO。以下五筆 JAN 均由 @cosme SHOPPING 同一商品頁明列的「カラー」「サイズ 5g」「JANコード」交叉核對，查核日期為 2026-12-07；未由圖片檔名、網址或來源識別碼推算。

| 日本正式色號 | JAN | 明列色號、規格與 JAN 的來源 |
| --- | --- | --- |
| LO - ライトオークル | 4514254105399 | [@cosme SHOPPING 257502](https://www.cosme.com/products/detail.php?product_id=257502) |
| DO - ダークオークル | 4514254105832 | [@cosme SHOPPING 257500](https://www.cosme.com/products/detail.php?product_id=257500) |
| PO - ピンクオークル | 4514254105887 | [@cosme SHOPPING 257498](https://www.cosme.com/products/detail.php?product_id=257498) |
| NO - ナチュラルオークル | 4514254105894 | [@cosme SHOPPING 257496](https://www.cosme.com/products/detail.php?product_id=257496) |
| LP - ライトピンク | 4514254105917 | [@cosme SHOPPING 257494](https://www.cosme.com/products/detail.php?product_id=257494) |

另新增 G12301 官方頁面推薦的[訂製遮瑕刷／パンソー（コレクチュール）ｎ](https://www.cledepeau-beaute.com/jp/products/makeup/accessories/brushespuffs/4514254971932.html)，日本含稅參考價 ¥3,850，附柔軟收納套。這是可自行選購的推薦配件，並非必購組件；所記錄的推薦關係不代表只能搭配 G12301。刷具 JAN 尚未核對，網址中的數字未作為條碼證據。

目前共 **353 筆商品、232 張商品卡、378 個色號、638 個可選規格、26 個品牌、112 筆有來源佐證的 JAN**；CPB 共 **25 筆商品、24 張商品卡、64 個色號、9 件彩妝工具**，其中遮瑕商品為兩筆。原有 351 筆商品經 JSON 比對完全一致，`CNAME` 未變更。

Node 資料與邏輯測試已通過。發布流程要求開發分支先通過 Chromium／WebKit 瀏覽器 CI，再以非強制更新方式併入 main，最後確認 main 檢查、Pages 部署與公開網站檔案。實際執行結果見 [quality workflow](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml) 與 Pages 部署紀錄。瀏覽器測試阻擋外部圖片請求，圖片來源另行核對；測試未涵蓋實體手機相機。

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

## v2.9.0 | 2026-12-07 | CPB 日本現行完整商品導覽完成核對

### 涵蓋範圍與計數

本輪依[日本官方商品導覽](https://www.cledepeau-beaute.com/jp/products/)逐一核對 **43 個分類／系列目錄及其實際後續分頁**，完成保養、彩妝、工具、新品與限定包裝的現行刊載聯集。合計 **134 個官方刊載身分：保養 56 個、彩妝 78 個**，均已對應到購買記錄。每個目錄的回報總數、實際分頁網址、刊載識別碼與終止分頁狀態保存在 [cpb-inventory.json](cpb-inventory.json)。商品總入口當時只顯示 11 個 SYNACTIF 相關項目，因此完整品牌範圍以實際導覽的分類聯集核對。

| 統計項目 | 全站 | CPB |
| --- | ---: | ---: |
| 商品／購買記錄 | 496 | 168 |
| 系列商品卡 | 325 | 117 |
| 正式色號 | 531 | 217 |
| 可選購規格 | 905 | 346 |

全站共有 **99 組已合併的商品家族、26 個品牌、112 筆有來源佐證的 JAN**。本輪新增 **143 筆商品、153 個色號、267 個可選購規格**，沒有新增 JAN。原有 353 筆商品與新增前的 `products.js` 經 JSON 比對完全一致，`CNAME` 未變更；其中既有 25 筆 CPB 商品沿用原有識別碼及來源證據。

| 本輪新增範圍 | 商品記錄 | 色號 | 可選購規格 | 證據分片 |
| --- | ---: | ---: | ---: | --- |
| 保養、防曬、香氛及保養用具 | 90 | 3 | 92 | [cpb-skincare-inventory.json](cpb-skincare-inventory.json) |
| 蜜粉、修容打亮、頰彩與唇彩 | 22 | 115 | 118 | [cpb-face-lips-inventory.json](cpb-face-lips-inventory.json) |
| 眼妝及彩妝工具 | 31 | 35 | 57 | [cpb-eyes-tools-inventory.json](cpb-eyes-tools-inventory.json) |
| 合計 | 143 | 153 | 267 | [完整刊載對照](cpb-inventory.json) |

刊載身分、購買記錄與系列商品卡採不同計數。各分類的交叉刊載不重複建立商品；`F473` 與直接刊載的 `4514254976685` 共同對應相同的 20 mL 本體及補充裝兩筆記錄。官方尺寸選項中可分別購買的本體、補充裝、迷你、大容量與限定包裝保留獨立購買識別碼；確認同系列關係後合併呈現商品卡，不合併價格或購物車項目。既有妝前、粉底與遮瑕的細部證據分別沿用 [cpb-primer-inventory.json](cpb-primer-inventory.json)、[cpb-foundation-inventory.json](cpb-foundation-inventory.json) 與 [cpb-concealer-inventory.json](cpb-concealer-inventory.json)。

此處的完整涵蓋指 2026-12-07 日本官方現行商品導覽及其可選購規格；歷史停產項目、零售商自組贈品套組及實體門市庫存不在這個統計定義內。日本價格採所選規格頁面的含稅參考價。

### 原文名稱、臺灣官方名稱與包裝規格

日文名稱保留實際商品頁標題，色號保留日本官方代碼與完整標籤，並以實際選取的容量／包裝選項核對價格。保養 90 筆已獨立逐一比對選取變體頁面的 `h1`；26 筆補充裝的來源標題均明載 `（レフィル）`，未自行補上日文後綴。固定單一內容物的三款蜜粉餅保留各自商品記錄及圖資，沒有為增加色號數而另造色碼。

中文優先採可核對的臺灣官方商品或系列名稱，另保留名稱來源與翻譯狀態。日本專有容量、補充裝、迷你與限定版本的修飾語，依日本包裝事實補充，與臺灣官方系列名分開記錄。按摩乳霜 s、手部酒精清潔凝膠及 SYNACTIF 身體乳霜明示為暫譯；蜜粉餅「優雅薄型版」是日本 Elegant Slim 包裝版名的明示翻譯。這些描述不代表臺灣官方存在相同名稱或相同 SKU；兩地同名或同碼的色號也未被推定為相同顏色。

### 商品照片、色票與逐色照片

新增 153 個色號均有實際官方選取頁、色碼／標籤及色票圖資。每個使用的圖檔網址均從實際官方頁面或其內嵌商品資料取得，下載後核對圖片內容；沒有依網址、檔名或色碼規則猜測圖片位址。色票與包裝照片分開保存，未將色票稱為真人上妝照。

其中 **150 色另有已核對的 `shade.productPhoto`：臉部與唇彩 115 色、眼妝 35 色**，供切換色號時顯示對應商品照片。保養中的三色有色防曬使用官方共用包裝照及各自色票，沒有把共用管身照片標成逐色專屬照片。只有主圖與該色已驗證的 `productPhoto` 完全一致時，才記錄 `representativeShade`。

補充蕊優先採實際蕊芯／補充盤照片。例如頰彩 `691301` 與唇線筆 `F69801` 的首張官方圖顯示另購外殼組裝後的樣貌，商品照改採官方圖庫中的實際補充蕊；一般四色與單色眼影也以補充盤呈現。獨立交叉審查已看完保養全部 93 張圖資、眼妝 35 色商品照及工具圖表，並核對所選照片與實際規格頁的對應。

### 內附組件、補充替換與需另購配件

配件關係依官方說明建立，分別記錄完整商品的內附組件、既有外殼的替換件，以及首次購買補充蕊時需要的專用盒／筆管。選購刷具不因列於推薦區就變成必要費用；不同筆管、粉盒及粉撲不因外觀接近而互相通用。

| 商品／來源 | 已核對的購買結構 |
| --- | --- |
| 一般四色眼影 `G73401`、單色眼影 `H23201` | 補充盤分別搭配專用盒；四色眼影盒 `4514254141977` 已內附眼影棒及眼影刷，不重複強制購買這兩件工具。 |
| 限定四色眼影 `J09101` | 含限定盒與工具的完整商品，可使用一般四色眼影補充盤；首次購買不再加計空盒。 |
| 眉筆 `625601`、眼線筆 `625501`、唇線筆 `F69801` | 各自需要相符的專用筆管；眉筆管內附眉刷、眼線筆管內附眼線暈染頭、唇線筆管內附唇刷。 |
| 雙頭液態眼線筆補充件 `H70401`／`H70501` | 用於既有 `H70301` 本體；未刊載獨立空筆管，也未誤連至鉛筆型眼線筆管。 |
| 雙色頰彩補充盤 `691301` | 專用盒 `4514254679074` 已內附刷具；`4514254679081` 是可另購的替換刷。 |
| 精質光耀唇膏蕊 `H23101` | 重複使用 `H23001` 系列本體筆管；未建立官方未刊載的獨立空管商品。 |
| 蜜粉 `H62202`／迷你蜜粉 `H91901` | 依來源記錄共用補充裝 `H62201`；補充裝不含粉撲及網片。迷你粉撲 `4514254225011` 僅連至迷你版本，未將一般尺寸粉撲視為可互換。 |

相容關係、必要購買結構及例示首次購買費用保存在各證據分片；跨分片商品 ID 已核對存在。

### 三項官方來源矛盾的處置

| 來源 | 觀察到的差異 | 資料採用方式 |
| --- | --- | --- |
| 眼線筆 `625501` 色號 `203` | 此色圖庫首張是色票，與其他色的圖序不同。 | 逐圖目視選取首張色票及第二張筆蕊照片，未套用其他色的固定圖序。 |
| [限定四色眼影 `J09101`](https://www.cledepeau-beaute.com/jp/products/makeup/eyes/eyeshadow/J09101.html) | CPB 頁面保留一般補充盤需另購盒的通用使用文字。 | 依[官方 Shiseido 商品頁](https://www.shiseido.co.jp/sw/onlinestore/products/J09101.html?event_modal=01&sweb_shohin_cd=4514254251997)及限定包裝實照確認內附盒與工具，未額外加計空盒。 |
| 霜狀粉餅海綿 `4514254089330` | 日文標題及短說明指向霜狀粉餅，長說明卻提及舊氣墊粉撲。 | 保留一致的官方標題、照片與價格；未建立推測的 `compatibleWith`，相應粉底也未出現在本次現行粉底目錄。 |

### 驗證紀錄

原有 353 筆商品的保留比對及 `CNAME` 差異檢查已完成。另有獨立只讀審查覆核保養 90 筆與眼妝／工具 31 筆的日文名稱、所選容量、價格、照片、中文命名狀態、主子商品映射及配件結構，未發現需要修正的實質錯誤。未由數字來源識別碼、圖片檔名或網址推算 JAN，全站 112 筆具明列欄位佐證的 JAN 維持不變。

CI 已固定使用官方 `mcr.microsoft.com/playwright:v1.56.1-noble` 容器及相同版本的 Playwright 套件；基準預檢的 Chromium、WebKit 兩引擎均已通過，該次工作約 63 秒完成。這項紀錄確認執行環境與基準測試；正式版本的分支檢查、main 檢查與 Pages 部署各自保留對應提交的執行結果，見 [quality workflow](https://github.com/EugeneYip/ipc/actions/workflows/quality.yml)。瀏覽器回歸測試阻擋外部圖片請求，官方圖片的實際下載與目視核對另由上述圖資證據記錄。

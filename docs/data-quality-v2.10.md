# v2.10 CANMAKE 資料核對與補齊報告

核對日期：2026-12-08。起點為 v2.9.0，提交 `a62af0193d2da8e2da2f9cfe66c9588a8de84d36`。

本輪完成 CANMAKE 日本品牌官網**主商品目錄的 87 個獨立商品頁**，另外補入有獨立價格、包裝與色號證據的 4 項補充蕊，形成 91 筆商品資料。完整性限定於這個明確範圍；所有零售通路限定包裝、歷史商品、臺灣販售範圍與即時庫存仍是不同的核對工作。

可機讀的逐項來源、原始頁面 SHA-256、目錄對帳、容量證據、圖片檢查與舊資料身分保留紀錄，集中於 [canmake-inventory.json](canmake-inventory.json)。[日本品牌主目錄](https://www.canmake.com/item/) 是這次完整性檢查的起點。

## 數量與完成範圍

| 項目 | 原版本 | 本輪完成後 | 變化 |
| --- | ---: | ---: | ---: |
| 全站商品紀錄 | 496 | 548 | +52 |
| 全站色號／香調選項 | 531 | 681 | +150 |
| 全站可選購買規格，含無色號商品 | 905 | 1,060 | +155 |
| 品牌數 | 26 | 26 | 0 |
| 有明確來源的 JAN（含本輪早期資料複核） | 112 | 128 | +16 |
| CANMAKE 商品紀錄 | 39 | 91 | +52 |
| CANMAKE 色號／香調選項 | 111 | 261 | +150 |
| CANMAKE 可選購買規格 | 114 | 269 | +155 |
| 尚待升格的探索紀錄 | 10 | 0 | 10 項全部升格 |

新增的 52 筆由 **48 個主目錄商品與 4 項補充蕊規格**組成。原有 39 個商品 ID、111 個色號代碼全部保留；其中原有 `quick-lash-curler::CLEAR` 亦保留，不因官方透明款沒有數字色號而改寫既有收藏身分。其他品牌資料未在這次 CANMAKE 資料更新中改動。

### 目錄完整性如何核對

主目錄共有 94 條商品連結，去除跨分類重複後為 87 個獨立商品頁。再獨立檢查 21 個分類目錄，合計取得 172 條商品連結；其商品聯集也恰為相同的 87 頁。所有目錄皆未發現分頁控制或「載入更多」入口。網站沒有公布全站商品總數，因此 87 明確標為**實際觀察後去重的數量**，沒有寫成品牌公布的總數。[主目錄](https://www.canmake.com/item/)

| 分類目錄 | 連結數 | 獨立商品頁 |
| --- | ---: | ---: |
| 底妝總目錄 | 26 | 25 |
| 遮瑕／粉底／蜜粉／打亮／修容／妝前／工具子分類 | 4／1／10／3／2／4／2 | 4／1／10／3／2／4／2 |
| 腮紅 | 7 | 7 |
| 眼妝總目錄 | 43 | 38 |
| 眼影／睫毛膏／眼部保養／眉妝／眼線子分類 | 12／10／4／9／8 | 12／10／4／9／8 |
| 唇妝總目錄 | 9 | 8 |
| 唇蜜／唇膏／護唇子分類 | 3／3／3 | 3／3／3 |
| 指彩 | 5 | 5 |
| Make me Happy 香氛 | 4 | 4 |

分類目錄存在合理的跨列，例如 Plumpuku Shade Eyes 同時列於眼影與眉妝。資料保留日本官方分類 ID，主要顯示分類採臥蠶眼影；沒有把跨列當作兩個商品。[眼影目錄](https://www.canmake.com/item/category/cat03_01/)、[眉妝目錄](https://www.canmake.com/item/category/cat03_04/)

## 已修正及補齊的內容

### 1. 價格、日期、商品性質及圖片

91 筆 CANMAKE 資料都有 2026-12-08 的品牌價格核對日期、價格來源與含稅價格性質。原有 39 筆價格重新核對後數值皆相同，這次更新的是來源與核對日期，沒有憑空製造調價紀錄。4 項補充蕊的價格直接取自對應日本品牌商品頁。

主目錄商品的色號、官方日文名稱、色卡與各色號商品圖均按實際頁面的色號群組配對。594 個實際使用的唯一圖片 URL 全部通過 HTTP 200 與 `image/*` 回應檢查，其中 583 個來自日本品牌官網，11 個補充蕊實物圖來自品牌直接連結的指定商城。HTTP 檢查證明當次網址可讀，不保證未來網址永久有效，也不把螢幕顯色當作實際上妝色彩。

補充蕊圖有獨立的 `imageRole: official-retailer-product` 與 `imageSourceType: brand-linked-retailer`；每個色號另存 `productPhotoSource` 和 `productPhotoSourceType`。使用者應看到「品牌指定商店商品照」的來源身分，不應誤認為圖片託管於品牌官網。每張圖片的證據鏈包含品牌商品頁、品牌直接連結的商城入口、精確商品／色號／補充蕊 SKU 頁與頁內圖片 URL。

### 2. 補充蕊成為可獨立選購的規格

| 系列 | 正裝價格 | 補充蕊價格 | 補充蕊色號 | 核對容量 |
| --- | ---: | ---: | --- | --- |
| 新棉花糖蜜粉餅 | ¥1,034 | ¥770 | MO、MB、ML、MI | 10 g |
| 花漾棉花糖蜜粉餅 Abloom | ¥1,034 | ¥770 | 01、02、03 | 4 g |
| 光透亮澤蜜粉餅 Abloom | ¥1,034 | ¥770 | 01、02 | 6.5 g |
| 水光服貼氣墊粉餅 | ¥1,650 | ¥1,430 | 02、03 | 10 g |

價格分別依 [Marshmallow Finish Powder](https://www.canmake.com/item/detail/marshmallow-finish-powder/)、[Marshmallow Finish Powder Abloom](https://www.canmake.com/item/detail/marshmallow-finish-powder-abloom/)、[Illuminating Finish Powder Abloom](https://www.canmake.com/item/detail/illuminating-finish-powder-abloom/)、[Fit Glow Cushion](https://www.canmake.com/item/detail/fit-glow-cushion/) 日本品牌頁。容量逐項來源見 manifest；10 g 棉花糖蜜粉亦由品牌本頁明列。

Fit Glow Cushion 正裝目前列 02、03、04，但品牌的補充蕊價目列 01、02、03，指定商城則將 [01 補充蕊](https://www.make-up-solution.com/ec/pro/disp/1/4901008318554) 標為「廃番」。因此新建立的可選補充蕊只有 02、03；未從正裝 04 推定補充蕊 04，也未把已標廢番的 01 新增為現行選項。

四個系列提供明確的分組證據。前三個系列可將正裝、mini 與補充蕊放在同一系列下，Fit Glow Cushion 則合併正裝與補充蕊；各自保留原產品 ID。系列關係不等於容器通用性：購買指引只將同系列正裝列為首次購買的完整商品替代選項，未宣稱標準補充蕊適用於 mini 容器。

### 3. 容量按確切色號核對，避免錯算單位價格

這次檢查日本品牌直接連結的 MAKE UP SOLUTION ONLINE，共核對 268 個 SKU 頁，採納 215 個具有明確「サイズ/容量」數值、可與商品、包裝及色號完全對應的容量來源。`商品コード`、圖片檔名與網址中的數字沒有當成 JAN。

60 筆 CANMAKE 商品可以確定共同容量或件數，20 筆須以「依色號」或「依香調」表示，另外 10 項彩妝／保養品尚未取得可靠容量，1 項粉刷不適用淨含量。共同容量只有兩種成立條件：品牌本頁直接明列，或全部現行色號都已逐一核實相同容量。只確認單一色號時，不會套用到整個系列。

| 商品 | 已核實的差異 | 正確資料處理 |
| --- | --- | --- |
| Cream Cheek | 21：2.4 g；16、23、24、25：2.2 g；05 未核實 | 系列標「依色號」，每個已核實色號各存容量 |
| Glow Fleur Cheeks | 18、19：5 g；20：4.8 g；其他尚未核實 | 未核實色號不可借用 5 g |
| Glow Fleur Cheeks Blend | B01、B02：5.43 g；B03：5.4 g | 保留來源精度，不合併為同一數值 |
| Creamy Touch Liner | 07、15：0.1 g；09、11、16、17：0.08 g | 單位價格依選中色號計算 |
| Plumpuku Coordinate Eyes | 01、02：1.4 g；03：1.3 g | 不從同系列其他色號推估 |
| Dress Couture Perfume | WHITE：10 mL；其他香調未核實 | 系列標「依香調」 |

完整精確 SKU URL 與原始容量文字存於 manifest 的 `quantityEvidence`。產品頁例：[Cream Cheek](https://www.canmake.com/item/detail/cream-cheek/)、[Creamy Touch Liner](https://www.canmake.com/item/detail/creamy-touch-liner/)。

有一筆來源衝突保留在 `quantityConflicts`：[Mermaid Skin Gel UV](https://www.canmake.com/item/detail/mermaid-skin-gel-uv/) 品牌本頁明列 40 g，而指定商城的 02 色號顯示 41 g。共同容量採品牌的 40 g，未寫入衝突的 41 g 色號值；不能把來源矛盾藏成一致數字。

### 4. 中文名稱使用可追溯的臺灣來源

[CANMAKE 臺灣官網](https://www.canmake.com.tw/index.html) 直接連結總代理美滿堂商城。核對其 4 頁商品目錄與 37 個商品頁後，37 筆資料使用已匹配的臺灣官方系列名稱，另有 3 筆使用官方系列名稱加上日本已證實的「迷你款」或配件描述，共 40 筆。原有名稱保留在搜尋別名中。

例如新棉花糖蜜粉餅、光透亮澤蜜粉餅、臥蠶系列、染唇膏、腮紅與部分眼妝，可以由系列外觀、色號及說明核對。臺灣容量、價格與上市色號沒有套用至日本規格；若臺灣同系列標示的重量與日本 SKU 不同，仍分別保留來源邊界。

其餘 51 筆名稱明列「識別譯名」，不冒稱已核實的臺灣官方品名。日本 Make me Happy 的淡香水、淡香精、指緣油及護手霜選項使用官方原文香調，並設 `optionLabel: 香調`；`WHITE`、`WHITE SAVON` 等不同香調保持獨立身分。

### 5. 分類及商品型態修正

棉花糖蜜粉餅替換粉撲原列在蜜粉分類，已改為「彩妝工具／粉撲」，補入 2 入、¥330、網路限定與明確相容的標準粉餅 ID。[官方粉撲頁](https://www.canmake.com/item/detail/marshmallow-finish-powder-puff/)

Fit Styler Eyebrow 原探索名稱誤寫為眉筆。官方明列三色眉粉，因此升格後修正為「服貼造型眉粉盤／眉粉」。Concealer Brow Mascara 使用「染眉膏」型態，Star Lumiere Highlighter 使用「打亮液」，避免只依較大的分類目錄套成錯誤型態。[Fit Styler Eyebrow](https://www.canmake.com/item/detail/fit-styler-eyebrow/)、[Concealer Brow Mascara](https://www.canmake.com/item/detail/concealer-brow-mascara/)、[Star Lumiere Highlighter](https://www.canmake.com/item/detail/star-lumiere-highlighter/)

## 尚未補成已知值的內容

以下是明確保留的來源缺口，並非以估值補齊：

1. **CANMAKE JAN：**本次品牌與指定商城來源沒有可用的明確 JAN 欄位，未從 13 位商品代碼推定。CANMAKE 沒有新增推定條碼；同期早期資料複核新增肌研 11 筆及 CEZANNE 5 筆有官方明文依據的 JAN，全站合計 128 筆。
2. **10 項商品容量：**Cream Cheek Clear、Marshmallow Finish Powder mini、Muchi Puru Tint、Lasting Multi Brow Coat、Quick Lash Curler ER、Eyeshadow Base、Plumpuku Shade Eyes、3in1 Eyebrow、Mellow Dew Lip Essence、Gel Volume Top Coat。另有部分系列只有部分色號完成容量核對，清單逐一列於 manifest。
3. **既有品牌購物連結失效：**Muchi Puru Tint 品牌頁直接連結的指定商城 SKU 當次回應 404。主品牌頁、價格、色號與圖片仍可核對，容量不以其他規格補上。
4. **通路及現貨：**有些商品僅在部分門市、特定網路商店或先行活動販售。`lifecycleStatus: listed` 表示被官方主目錄收錄，並不表示當下有庫存。頁面的限定或上市說明保留在商品註記與色號官方說明。
5. **全站其他品牌：**本次不能把 CANMAKE 主目錄完成狀態擴張為所有 26 個品牌都已完整盤點。既有其他品牌的個別核對範圍仍以其自己的來源紀錄為準。

## 驗證

新增 `node tests/data-quality.cjs`，檢查以下具體風險：主目錄與 21 分類聯集不一致、重複漏列、補充蕊與正裝色號混用、既有 ID 或色號遺失、某一色號容量誤套整個系列、指定商城圖片誤標成品牌原圖、商品代碼被誤充 JAN，以及臺灣名稱來源遺失。

測試已通過：87 個主目錄身分、4 項補充蕊、261 個色號／香調、215 個精確 SKU 容量來源、40 筆臺灣系列名稱、594 個可讀圖片網址，以及所有原有 CANMAKE 身分均與核對紀錄一致。圖片 HTTP 驗證是本輪線上執行結果；這份離線回歸測試檢查資料與該來源快照一致，不會每次測試重新連線宣稱來源仍未改變。

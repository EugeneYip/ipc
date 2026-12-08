# v2.11 容量與條碼來源缺口核對

核對日期：2026-12-08。起點：`086b813`，548 筆商品。本報告記錄 v2.11 已整合的來源增量。逐色號 patch、原始來源網址、欄位證據及 HTML SHA-256 見 [source-gaps-review-v2.11.json](source-gaps-review-v2.11.json)。

## 本輪可直接採用的增量

| 項目 | 結果 |
| --- | ---: |
| 有新資料可採用的產品 | 15 筆 |
| 補到容量證據的原缺容量產品 | 8／17 項 |
| 新增精確色號容量 | 39 筆 |
| 全部現行色號容量核實的原缺容量產品 | 7 項 |
| 部分色號容量核實的原缺容量產品 | 1 項 |
| 仍完全缺容量 | 9 項 |
| 新增原廠明列 JAN | 7 筆 |
| 新增臺灣官方名稱 | 0 筆 |

「17 項降為 9 項」只表示完全沒有容量的產品數下降。CEZANNE 水感染色唇釉仍有 06、07 兩色未取得本輪可採納的容量來源，不能把它說成全部補齊。既有 CANMAKE 局部色號缺口也沒有被推估填滿。

## 容量：逐色號核對的結果

所有新增容量來源均為日本品牌商品頁直接連結的 MAKE UP SOLUTION ONLINE。來源身分是**品牌指定商城**；沒有冒稱容量由日本品牌本頁直接列出。

| 產品 ID | 本輪核實色號與容量 | 共用容量處理 |
| --- | --- | --- |
| [marshmallow-finish-powder-mini](https://www.canmake.com/item/detail/marshmallow-finish-powder-mini/) | MO：5 g；MB：5 g；ML：5 g；MI：5 g | 5 g |
| [muchi-puru-tint](https://www.canmake.com/item/detail/muchi-puru-tint/) | 02：2.5 g；05：2.7 g；06：2.5 g；07：2.5 g；40thx：2.5 g；08：2.5 g | 依色號 |
| [mellow-dew-lip-essence](https://www.canmake.com/item/detail/mellow-dew-lip-essence/) | 01：7 g；02：7 g | 7 g |
| [cezanne-pearl-glow-highlight-n](https://www.cezanne.co.jp/lineup/4939553530817/) | 03：2.5 g；05：2.5 g | 2.5 g |
| [cezanne-cheek-blush](https://www.cezanne.co.jp/lineup/4939553042877/) | 01：2.2 g；02：2.2 g；03：2.2 g；04：2.2 g；05：2.2 g；06：2 g | 依色號 |
| [cezanne-watery-tint-lip](https://www.cezanne.co.jp/lineup/4939553042013/) | 01：4 g；02：4 g；05：4 g；09：4 g；10：4 g；11：4 g；P1：4 g | 依色號；06、07 未核實 |
| [cezanne-super-slim-eyebrow](https://www.cezanne.co.jp/lineup/4939553040903/) | 01：0.02 g；02：0.02 g；03：0.02 g；04：0.02 g；05：0.02 g；06：0.02 g；07：0.02 g；08：0.02 g | 0.02 g |
| [cezanne-beige-tone-eye-shadow](https://www.cezanne.co.jp/lineup/4939553042334/) | 01：4.3 g；02：4.3 g；04：4.3 g；06：4.3 g | 4.3 g |

來源核對範例：mini [MO](https://www.make-up-solution.com/ec/pro/disp/1/4901008317861)／[MI](https://www.make-up-solution.com/ec/pro/disp/1/4901008318660)、唇膏 [05](https://www.make-up-solution.com/ec/pro/disp/1/4901008317977)／[06](https://www.make-up-solution.com/ec/pro/disp/1/4901008317984)、腮紅 [05](https://www.make-up-solution.com/ec/pro/disp/1/4939553043072)／[06](https://www.make-up-solution.com/ec/pro/disp/1/4939553530794)、眉筆 [02](https://www.make-up-solution.com/ec/pro/disp/1/4939553040903)、打亮餅 N [03](https://www.make-up-solution.com/ec/pro/disp/1/4939553530817)。其餘逐色號 URL 全部保存在 JSON。

### 不能抹平的數值差異

- Muchi Puru Tint 的 05 是商城明列 **2.7 g**，其餘五個現行色號是 **2.5 g**。保留這個來源差異；沒有以多數色號覆寫 05。
- CEZANNE Cheek Blush 的 06 是 **2.0 g**，01–05 是 **2.2 g**。產品層採「依色號」。
- Watery Tint Lip 已核實七色都是 4 g，但 [06](https://www.make-up-solution.com/ec/pro/disp/1/4939553042235) 與 [07](https://www.make-up-solution.com/ec/pro/disp/1/4939553042242) 的精確商城頁沒有容量欄位，因此仍採「依色號」且不向兩個缺值色號套用 4 g。
- Pearl Glow Highlight **N** 的 03／05 為 2.5 g，沒有套用舊版非 N 的 2.4 g。Quick Lash Curler 的 20 週年包裝、Remover，以及 Glow Fleur Blend，也沒有混入普通系列。

### 本輪為何找到上輪未讀到的容量

MAKE UP SOLUTION 部分商品頁的規格 HTML 將 `th` 直接放在 `table` 下，沒有包在 `tr` 裡。只讀取 `tr` 的解析方式會漏掉網頁實際顯示的容量。本輪改讀 `th` 與其相鄰的 `td`，再核對日文系列名稱、包裝及 `カラー` 欄位，沒有僅靠網址可讀就認定規格完成。Muchi Puru Tint 另從商城現行色號連結找到精確 SKU，不再受品牌舊購物連結 404 阻擋。

## JAN：原廠明列的七個精確規格

| 產品 ID | 規格 | JAN | 原廠來源 |
| --- | --- | --- | --- |
| hadalabo-173884 | 20g | 4987241173884 | [ROHTO 商品頁](https://jp.rohto.com/hadalabo/gokujun-premium-eyecream/) |
| melanocc-173242 | 130g | 4987241173242 | [ROHTO 商品頁](https://jp.rohto.com/melanocc/deep-clear/) |
| melanocc-191048 | 50g | 4987241191048 | [ROHTO 商品頁](https://jp.rohto.com/melanocc/deep-uv-milk/) |
| melanocc-168583 | 20mL | 4987241168583 | [ROHTO 商品頁](https://jp.rohto.com/melanocc/premium-essence/) |
| melanocc-169658 | 20mL | 4987241169658 | [ROHTO 商品頁](https://jp.rohto.com/melanocc/essence/) |
| melanocc-188833 | ボトル 120mL | 4987241188833 | [ROHTO 商品頁](https://jp.rohto.com/melanocc/milk/) |
| melanocc-169702 | 100g | 4987241169702 | [ROHTO 商品頁](https://jp.rohto.com/melanocc/gel/) |

每筆都對照原廠 `JANコード` 表格、完整日文品名與容量。乳液只採 120 mL 瓶裝的 `4987241188833`；同頁補充包的 `4987241188840` 沒有套到瓶裝。所有數值另通過檢查碼檢查，但檢查碼僅是防抄錄錯誤的附加措施，無法替代明列 JAN 的身分證據。

## 仍待核實的容量

### 原本 17 項中仍完全缺容量的九項

| 產品 ID | 現況 |
| --- | --- |
| [cream-cheek-clear-type](https://www.canmake.com/item/detail/cream-cheek-clear-type/) | 品牌及可核對指定商城未提供可採納精確容量。 |
| [excel-skinny-rich-shadow-n](https://noevirgroup.jp/excel/g/g78335/) | 保留新版 N 身分；不借用舊版 SR 系列容量。 |
| [opera-lip-tint-n](https://www.opera-net.jp/item/liptint/?guid=ON) | 品牌資料未取得可採納容量；不以非精確規格的常見容量填入。 |
| [lasting-multi-brow-coat](https://www.canmake.com/item/detail/lasting-multi-brow-coat/) | 品牌及可核對指定商城未提供可採納精確容量。 |
| [quick-lash-curler-er](https://www.canmake.com/item/detail/quick-lash-curler-er/) | 品牌及可核對指定商城未提供可採納精確容量。 |
| [eyeshadow-base](https://www.canmake.com/item/detail/eyeshadow-base/) | 品牌及可核對指定商城未提供可採納精確容量。 |
| [plumpuku-shade-eyes](https://www.canmake.com/item/detail/plumpuku-shade-eyes/) | K01、K02 尚未找到符合採用門檻的精確容量來源。 |
| [3in1-eyebrow](https://www.canmake.com/item/detail/3in1-eyebrow/) | 品牌及可核對指定商城未提供可採納精確容量。 |
| [gel-volume-top-coat](https://www.canmake.com/item/detail/gel-volume-top-coat/) | 一般零售頁分別明列 8 mL 與 10 mL，衝突保留，沒有任選一值。 |

此外，Watery Tint Lip 的 06、07 是本輪新增局部缺口紀錄：已成功讀取指定商城，身分與色號匹配，但沒有容量欄位。

### 原有局部容量缺口保留

| 系列 ID | 仍缺容量色號／香調 |
| --- | --- |
| cream-cheek | 05 |
| gradation-cheeks | 03 |
| glow-fleur-cheeks | 01、02、17 |
| secret-beauty-powder | 01 |
| color-mixing-concealer | 01、02 |
| quick-lash-curler | CLEAR、BK |
| creamy-touch-liner | 01、02、03、04、06 |
| lasting-liquid-liner | 01、02 |
| shading-powder | 01 |
| perfect-multi-eyes | 03、05、08 |
| lasting-multi-eyebase-wp | 01 |
| jewelry-shadow-veil | 01 |
| metalook-mascara | 04 |
| gokubuto-mascara | 01 |
| creamy-touch-liner-sheer | 40th |
| foundation-colors | 01 |
| dress-couture-perfume | WHITE SAVON、berry bloom |

本輪查看六張指定商城商品／效果圖，涵蓋 Quick Lash Curler BK、Creamy Touch Liner 01、Cream Cheek CL01；未見能辨識容量或 JAN 的包裝背面標示，因此沒有新增圖片推定值。

## 已找到但未混入採用資料的零售線索

一般零售來源可以提供後續交叉核對方向，但本輪的容量採用門檻限定品牌官方、官方商店與品牌指定商城。以下線索保留為候選，未加入 patch：

- [@cosme 的 Lasting Multi Brow Coat 01](https://www.cosme.com/products/detail.php?product_id=85457) 明列 7 mL。尚未在本輪證明其與品牌官網的指定商城連結關係。
- [Yodobashi 的 3in1 Eyebrow 01](https://www.yodobashi.com/product/100000001007151677/) 明列 0.61 g，亦不能推及 02。
- [Sundrug 的 Watery Tint Lip 06](https://item.rakuten.co.jp/sundrug/4939553042235/) 可見 4.0 g，未當作品牌指定商城證據。
- Gel Volume Top Coat 的 [健康 Express](https://www.kenkoex.com/item/1240-4901008304298/) 明列 8 mL，[Sundrug](https://item.rakuten.co.jp/sundrug/4901008304298/) 明列 10 mL。這是已看到的公開來源衝突，不應悄悄填成一致數字。

既有 Mermaid Skin Gel UV 的品牌 40 g／指定商城 41 g 衝突沒有新證據可消除，維持 v2.10 的處理。51 筆 CANMAKE 識別譯名也沒有新的臺灣官方對照可採用，原有標記保留。

## 整合方式與驗證邊界

JSON 每筆提供 `id`、`patch`、`removeFields`、`shadePatches` 與 `evidence`。套用時先依產品 ID 和色號 code 定位，刪除指定欄位後淺合併 patch；不要以整份陣列覆寫原有色號與圖片。三個使用「依色號」的產品明確移除共同淨含量欄位，避免未核實色號套用其他色號的容量。

本報告生成時檢查：15 個產品 ID 全部存在；39 個色號全部與目前資料吻合且原先沒有容量；每個新容量都能在對應 SKU 的 `サイズ/容量` 欄位找到；日文名稱及色號名稱相符；共同容量只在全部色號逐一核實相同值時成立；七筆新 JAN 均在原廠明列欄位中，且不覆寫既有 JAN。這些是本輪來源與 patch 的驗證，正式資料模型及應用程式測試由整合階段執行。

## 整合前獨立複核

本次整合再次核對 39 個精確色號容量頁、7 個原廠 JAN 頁與8個品牌至指定商城的連結，共54項。53項重新讀取HTML並比對欄位，CEZANNE 超細芯眉筆04的直接請求持續503，改由網頁檢索核對相同來源頁明列的0.02 g與色號。結果與待整合資料一致，沒有將HTTP失敗當成查核成功。詳見 [複核紀錄](source-gaps-recheck-v2.11.json)。

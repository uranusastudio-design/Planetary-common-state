# PCS §12.3B · 18 個動態可達模組的納管計畫

> 本輪只建立來源證據與計畫。**沒有納入部署閉包、沒有重鑄任何 token、沒有碰 Deep Space。**

## 1 · 為什麼它們現在看不見

`research-workspace-runtime.js`(凍結資產,由 `index.html` 與 `generic-model-space.html` 載入)用**動態 import** 進入四個入口,而部署閉包只追靜態 import:

```js
import("./pcs-production-unification.js?v=binding-17-switcher-v2")
import("./pcs-corpus-runtime.js?v=corpus-wiring-v1")
import("./pcs-formula-wiring.js?v=corpus-wiring-v1")
import("./pcs-figure-pipeline.js")          ← 連 ?v= 都沒有
```

從這四個入口遞移可達 50 個模組,其中 **18 個**既不在閉包、也不在 81 條凍結基準裡。

## 2 · 本輪已做:來源證據

`frozen-assets.json` 新增 `dynamicAssets` 區塊,逐檔記錄:

| 欄位 | 內容 |
|---|---|
| `sha256` | 基準(`?v=` 正規化後) |
| `referencedUnder` | 它被哪些 token 引用 |
| `reachedBy` | 哪個檔案、用哪一種 import 邊到達它 |
| `lastCommit` | 最後改動它的 commit |

**與既有 81 條完全分開**,測試斷言:81 條數量不變、沒有檔案同時出現在兩份紀錄裡(兩份基準會漂移)。

## 3 · 18 個模組與它們的 token 現況

| 類別 | 模組 |
|---|---|
| 語料鏈(下一階段要改的) | `pcs-corpus-runtime.js` · `pcs-formula-corpus.js` · `pcs-formula-alignment.js` · `pcs-formula-wiring.js` |
| 圖產製鏈 | `pcs-figure-pipeline.js` · `pcs-representation-binding.js` · `pcs-mathematical-sketch.js` · `pcs-geometry-svg.js` · `pcs-geometry-primitives.js` · `pcs-source-classification.js` |
| 工作區整合 | `pcs-production-unification.js` · `pcs-integrated-visual-model.js` · `pcs-phenomenon-signature.js` · `pcs-find-in-pcs.js` · `pcs-observation-matching.js` · `pcs-structural-scientific-figures.js` · `pcs-source-numeric-data.js` · `pcs-point-cloud-binding.js` |

token 現況三類:手寫凍結(`corpus-wiring-v1`、`binding-17-switcher-v2`、`source-section-offset-v1`)、部署 token(`lean-roundtrip-v46-f14fd6d3`)、**完全沒有**(`pcs-figure-pipeline.js`)。

## 4 · 納管計畫(需另行授權)

**階段 1 —— 零風險,可立即執行**
讓 `deployedGraph()` 改用 `dependency-closure.mjs`,**但僅用於偵測與報告**,不改變任何 `?v=`。效果:新增未納管資產會在加入的那個 commit 失敗。不動 digest。

**階段 2 —— 補上缺 token 的那一個**
`pcs-figure-pipeline.js` 目前沒有任何 `?v=`,改了只能等 CDN 自然過期。給它一個 token 只動 `research-workspace-runtime.js` 一行 —— **但那是凍結資產**,必須走受控重新納管並留證據。

**階段 3 —— 併入閉包(需與 Deep Space 協調)**
把 18 個納入閉包會改變 digest,等於全站 token 重鑄。**本輪明確不做。** 協調項目:重鑄時機、回訪快取驗收、以及 Deep Space 那兩支失敗測試先修好。

**階段 4 —— 收斂到內容雜湊**
`content-hash-assets.mjs --write`,338 個引用,其中 68 個在 `index.html`(Deep Space 共用主頁)。最後做。

## 5 · 風險

- 階段 3 會讓所有回訪者重新下載全站資產一次。
- 階段 2 動到凍結資產,必須有證據紀錄,否則守衛會(正確地)擋下來。
- `import(variable)` 永遠無法靜態保證;全樹 10 處都在 `scripts/` 建置腳本,已列出並被測試斷言其存在,**不宣稱已覆蓋**。

## 6 · 不得做

- 不得未經協調重鑄全站部署 token。
- 不得修改 Deep Space 凍結資產。
- 不得把 `dynamicAssets` 併進 81 條、也不得建立例外清單。

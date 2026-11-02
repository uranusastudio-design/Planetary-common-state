# UKR · 交付物 1 · 原始架構盤點與資料流圖

> MASTER DIRECTIVE §12.1。本階段 **AUDIT ONLY** —— 沒有改任何程式、沒有部署。
> 數字全部是 2026-10-25 當場讀出來的,不是從上一次的報告抄的。

## 0 · 這份盤點推翻了我自己前一次的回報

我上一次說「PCS 的資料庫是三個互不相通的東西」,並且說生產語料 `pcs-formula-corpus.js` 是空的。

**兩句都不準確。**

- 不是三個,是**四個**。我漏掉了 Observatory 自己 ship 的 `data/canonical-formulas/` bundle。
- `FORMULA_CORPUS` 的 `entries: []` 是**靜態預設值**,不是執行時的狀態。`pcs-corpus-runtime.js` 會在瀏覽器裡抓 bundle 並建出語料物件。我讀了模組的匯出值就下結論,**沒有追到誰在執行時餵它**。

這跟本週稍早那三次「拿工作目錄看到的當版控事實」是同一個形狀:**讀到一個靜態值,就當成系統的狀態。**

## 1 · 實際存在的四個儲存點

| # | 位置 | 內容 | 身分 | 驗證詞彙 |
|---|---|---|---|---|
| A | `~/公式/physics-mathematics-corpus`(私有 repo,464 MB) | 44 公式 · 11 模型 · 14 數學結構 · 16 來源 · 知識圖譜 · 維度審查 | `PHY-F-*`(canonical v2)、`CF-*`(batch 1),並有 `00_INDEX/ID_MAPPING.json` 做 canonical ↔ legacy | `CANONICAL_VERIFIED` / `SINGLE_SOURCE` / `NEEDS_VERIFICATION` / … |
| B | `dist/production-corpus/` → R2 `pcs-corpus` → Worker `/api/corpus/*` | **線上實際回 9 條公式 · 4 模型**(commit 27ba3e1d 的舊發布) | 同 A | 同 A |
| C | `PCS_OBSERVATORY/data/canonical-formulas/`(repo 內 bundle,2026-09-25 產生) | **44 公式**(canonical_v2 19 + cf_family 25)· 17 條關係 | 同 A | `SINGLE_SOURCE 33 · NEEDS_VERIFICATION 8 · CANONICAL_VERIFIED 3` |
| D | `pcs-reference-corpus.js`(線上,我 10/21 做的) | **52 公式 · 22 領域** | 自有 id(`NEWTON_SECOND_LAW` 之類),**沒有 canonical ID** | `verifiedByHuman: false` ×52,三個審查欄位全 52 待辦 |

**可授權產圖的公式數:3。**(bundle 的 `authorization_eligible`,即 `CANONICAL_VERIFIED` 那三條:勞侖茲力、熱力學第一定律、可逆熵微分。)

## 2 · 既有資料流(已經存在,而且在跑)

```
A  ~/公式/physics-mathematics-corpus   ← 權威來源,人在這裡收錄
   │
   ├─ tools/export_production_corpus.py      允許清單匯出(欄位逐一列名,不是複製)
   │     └→ dist/production-corpus/ ──┐
   │                                   │ tools/publish_production_corpus.sh
   │                                   │ 先寫 versions/<commit>、讀回比對雜湊、才移動 latest/
   │                                   ↓
   │                              R2  pcs-corpus
   │                                   ↓
   │                     Worker  /api/corpus/{entity}   ← 線上 200,9 條公式
   │
   └─ (另一條,日期較新) ──→ PCS_OBSERVATORY/data/canonical-formulas/  44 條
                                   ↓  fetch
                        pcs-corpus-runtime.js  ──→ pcs-formula-corpus.js(契約與授權閘門)
                                   ↓
                        pcs-formula-wiring.js  ──→ research-workspace-runtime.js
                                   ↓                        ↑ 被 index.html / generic-model-space.html 載入
                        pcs-c5r-alignment.js(比對)

D  pcs-reference-corpus.js  52 條 ──→ pcs-formula-card.js ──→ Formula Explorer 卡片
   (完全獨立的一條,跟上面那張圖沒有任何連接)
```

**兩條線都在線上跑,互不相識。** Explorer 卡片用 D;研究工作區的比對用 C。同一條公式在兩邊有兩個身分、兩套驗證詞彙,沒有任何欄位把它們連起來。

## 3 · Directive §2 要的 Unified Knowledge Registry,**大部分已經存在**

這是本次盤點最重要的結論,因為它直接關係到 §0「不建立第四套互不相通的資料庫」。

| Directive 要求 | 既有狀態 |
|---|---|
| 穩定統一識別碼 `PCS-F-*` | **已有** `PHY-F-*` / `PHY-F-A*`(AI 時代)/ `CF-*` |
| Alias / Identity Mapping | **已有** `00_INDEX/ID_MAPPING.json`(canonical ↔ legacy ↔ migration_status) |
| 受控載入 Production Corpus | **已有** 允許清單匯出 + 版本化發布 + 讀回驗證 + `authorization_eligible` 閘門 |
| 保留多套驗證語意 | **已有** 六種 verification + 來源品質 A–D + 維度審查 |
| 知識圖譜 / 依賴關係 | **已有** `15_KNOWLEDGE_GRAPH/`(relations、dependency_edges),bundle 帶 17 條關係 |

**所以不該新建 registry。** 要做的是把 D 的 52 條接進既有 registry,並補上目前真的沒有的三件:**寫入路徑、外部搜尋、知識更新報告**。

## 4 · 真正缺的東西

1. **D 的 52 條沒有 canonical ID,也沒有進 ID_MAPPING。** 名稱可對上的有 13 條(牛頓第二兩式、歐拉–拉格朗日、高斯電/磁、法拉第、虎克、萬有引力、波動、FTC…)。**但名稱相同不等於同一條**,Directive §2 也明講了 —— 必須逐條比對數學式、適用條件與推導關係,分開記錄等價 / 特例 / 推導。
2. **沒有任何寫入路徑。** A 是人工收錄,B/C 是單向唯讀發布。論文分析發現新公式時,**目前無處可寫**。
3. **沒有外部學界搜尋。**
4. **線上發布落後本機。** R2 上是 9 條,repo 裡是 44 條,本機 bundle 也是 44 條。
5. **`pcs-formula-corpus.js` 的 `MODEL_ASSERTED` 分支已設計好但沒有生產者** —— 它正是 §6「新收錄內容預設為候選知識」要落腳的地方。

## 5 · 盤點過程中發現的第三類守衛缺口(新)

`research-workspace-runtime.js`(**凍結資產**,被 index.html 與 generic-model-space.html 載入)用**動態 import** 載入語料執行時:

```js
import("./pcs-corpus-runtime.js?v=corpus-wiring-v1")
import("./pcs-formula-wiring.js?v=corpus-wiring-v1")
```

- 那個 `?v=corpus-wiring-v1` 是**手寫凍結的 token**;
- 我的閉包走訪只追靜態 `from "./x.js"`,**追不到動態 import**;
- 所以 `pcs-corpus-runtime.js`、`pcs-formula-wiring.js`、`pcs-formula-corpus.js` 這三個檔**既不在部署閉包裡,也不在 81 個凍結基準裡** —— 兩道新守衛都看不到它們。

跟 `owid-data-source.js` 是同一個失敗形狀,**再深一層**。改這三個檔會上線、但回訪者會拿到舊的,而且沒有任何測試會說話。

## 6 · 待確認(不猜)

- R2 `pcs-corpus` 的實際內容與配額、D1 `PCS_DB` 現有 schema —— Cloudflare MCP 目前未授權,**這部分我讀不到**,Directive §10 的持久化評估需要它。
- `99_NEEDS_REVIEW/` 的內容與數量。
- bundle 的 `provenance` 欄位在 44 筆裡全是 `None` —— 需要確認是匯出允許清單沒帶,還是來源本來就沒填。

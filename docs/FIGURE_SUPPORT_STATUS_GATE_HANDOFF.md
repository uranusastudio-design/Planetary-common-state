# 產圖的 SUPPORT_STATUS 閘門 — findings handoff

```text
DATE:         2026-09-16
FOR:          Codex
SUBSYSTEM:    PCS_OBSERVATORY 論文結構擷取 / 產圖(不是 Laniakea cartography)
SIBLING DOC:  LANIAKEA_CARTOGRAPHY_HANDOFF.md — 不同子系統,另外五項
STATUS:       1 finding,已驗證
CODE CHANGED: 無(PCS_OBSERVATORY 未動,因部署進行中)
```

---

## FINDING — schema 宣告的產圖限制,整個 codebase 沒有執行

`PCS_OBSERVATORY/pcs-math-structure-schema.js:43`:

```js
/** How strongly the source backs a claim. Figures may only use EXPLICIT/DERIVED. */
export const SUPPORT_STATUS = Object.freeze({
  EXPLICIT, DERIVED, INFERRED, UNSUPPORTED
});
```

**驗證結果(2026-09-16):這條規則沒有任何地方執行。**

```bash
grep -rnE "support_status\s*(===|!==|==)|SUPPORT_STATUS\.(EXPLICIT|DERIVED)\s*(===|!==|\|\|)" \
  --include="*.js" --include="*.mjs" . | grep -v test-results | grep -v "\.test\."
# 無輸出
```

`pcs-structural-scientific-figures.js` 出現 `support_status` 的兩處
(line 150、line 175)都是**寫進 figure payload**,不是過濾:

```js
support_status: record.provenance?.support_status || null,
```

`buildStructuralScientificFiguresV1` 對 `matrixStructures` 逐筆產圖,
不看 `support_status`。`pcs-math-structure-bridge.js` 也沒有按它過濾
(只按 `entries?.cells` 分 reconstructed / incomplete)。

### 對比:同一支檔案裡另一條規則是有執行的

`pcs-structural-scientific-figures.js:236`,data figure 那條路徑:

```js
if (!type || dataset.source_status !== "SOURCE_DEFINED" || ...) return null;
```

所以 gate 的寫法在這支檔案裡已經有先例。structural figure 那條路徑缺的就是
同一個形狀。

### 為什麼這不是理論問題

`INFERRED` 與 `UNSUPPORTED` 的結構記錄目前會與 `EXPLICIT` 的一起被畫成圖,
圖上只多一個欄位標記。讀者看到的是同樣的圖。

而 `pcs-matrix-layout-reconstruction.test.mjs:89` 自己就斷言過:

```js
assert.equal(record.provenance.support_status, SUPPORT_STATUS.INFERRED,
  "an unverified reconstruction must never be labelled EXPLICIT");
```

標記是對的。**標記之後沒有人依標記行動。**

---

## 完整管線追蹤(2026-09-16 補)

上傳論文到產圖的實際路徑:

```text
index.html:251
  <input id="research-paper-file" accept=".pdf,.txt,.md,text/plain,text/markdown,application/pdf">
      ↓
research-workspace.js                     artifact 建立 + hash
      ↓
pcs-math-relation-extraction.js
pcs-math-structure-bridge.js              結構擷取,產生 record.provenance.support_status
      ↓
pcs-production-unification.js:316-317     ← 整合點在這裡
    graph.structuralScientificFigures = buildStructuralScientificFiguresV1(graph);
    graph.dataScientificFigures      = buildDataScientificFiguresV1(graph);
      ↓
pcs-structural-scientific-figures.js      產圖
```

`support_status` 在 bridge 就已經被正確設定(`pcs-matrix-layout-reconstruction.test.mjs:89`
斷言未驗證的重建必須是 `INFERRED`),然後一路傳到 figure payload,**沒有任何一站依它決定要不要畫。**

閘門放哪裡有兩個選擇:

```text
(a) pcs-structural-scientific-figures.js 的 matrixStructures 迴圈內
    → 貼近產圖,與 line 236 的既有寫法一致

(b) pcs-production-unification.js:316 之前先過濾 graph.mathStructures
    → 上游攔掉,但會讓「被擋下」這件事在產圖層看不見
```

建議 **(a)**,理由同下節:refusal 應該可見,不該是靜默消失。

---

## 建議修法

在 `buildStructuralScientificFiguresV1` 的 matrix 迴圈加一道閘,形狀比照
line 236:

```js
const FIGURE_ELIGIBLE = new Set([SUPPORT_STATUS.EXPLICIT, SUPPORT_STATUS.DERIVED]);

for (const record of matrixStructures) {
  const support = record.provenance?.support_status;
  if (!FIGURE_ELIGIBLE.has(support)) continue;   // 或產生一筆明確的 refusal 記錄
  ...
}
```

兩個設計選擇需要你決定:

```text
(a) 直接 skip                 圖少一張,使用者不知道為什麼
(b) 產生 REFUSED 圖卡          明說「此結構為 INFERRED,不足以產圖」
```

建議 **(b)**。與現有的 `failure_trace` / `EXTRACTION_FAILED` 處理一致 ——
那支檔案的整體風格就是「不把缺席偽裝成沒有資料」,refusal 也該可見。

必須同時補一條測試。現有 `pcs-structural-scientific-figures.test.js` 的
第五條是:

```js
test("unsupported geometry does not create structural figures", ...)
```

名字已經在那裡了,但它測的是 geometry 缺失,不是 `support_status`。
需要新增一條針對 `support_status` 的,否則閘門加了之後仍然沒有守衛。

---

## 已在 PCS_CONTINUITY 側完成的部分

規則本身的可執行版本與測試已經落地,可以直接當參考實作:

```text
PCS_CONTINUITY/03_DATA_PROVENANCE/alignment-gate.js        閘門邏輯
PCS_CONTINUITY/03_DATA_PROVENANCE/alignment-gate.test.js   10 條測試,全過
PCS_CONTINUITY/03_DATA_PROVENANCE/millennium-v3-alignment-levels.json
```

該閘門的等級語意不寫死在程式裡,而是讀資料自己的 `level_definitions` ——
所以「把規則改鬆」是一次可見的資料變更,而且會被測試抓到。已用變異測試驗證:

```text
把 Level D 改成 figure_eligible  → 10 條裡 6 條失敗
把 support_status 改成 EXPLICIT  → 1 條失敗
刪掉 author_stated_limitations   → 1 條失敗
```

未加閘門的行為與加了閘門之後的差別,那份資料給了具體數字:
20 條對應裡只有 10 條可以承載推論,6 條完全不能。而那 6 條
(Poincaré → 閉迴路系統、Yang–Mills → 電漿推進、ζ 零點 → 通訊頻譜、
`rank E(Q)`/`Sha(E)` → 軌道穩定性)**正是最好看、自動產圖器最想畫的那幾條。**

---

## provenance

```text
ORIGIN:         AI_GENERATED
MODEL:          claude-opus-5
CREATED_AT:     2026-09-16
IS_DERIVED:     TRUE
EVIDENCE_STATE: OBSERVATION — grep 與逐行閱讀已驗證,非推測
```

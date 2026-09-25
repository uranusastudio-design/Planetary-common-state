# 工作計畫：AI 時代公式進語料庫 + 串接論文上傳分析

開始 2026-09-25。Alvin 核可的路線。**這一段不找 GPT**；做完階段性結果再給他。

## 路線

1. **R1 接線調查**（先做，最便宜也最關鍵）
   - 天文台實際讀哪一組匯出？`cf-formulas.json`（25）還是 `formulas.json`（9）？
   - 論文上傳分析怎麼用公式庫——比對編號、比對數學結構，還是只列清單？
   - 匯出工具與驗證關卡怎麼跑？
   - **不先查清楚，後面整批可能做白工。**
2. **A 組 12 條整組做**（模型公司實際在算的；來源最乾淨，都在 arXiv 有式號）
3. **B 組 6 條、C 組 6 條逐條問 Alvin**：我先報「原始出處拿不拿得到、PCS 哪裡
   會用到」，他說要才做。拿不到原始出處的直接說做不成，不用替代品硬湊。
4. 串接論文上傳分析 → 部署 → Alvin 用「默契」一起驗收。

## 每一條公式必須走完的五步（不得跳過）

1. 原始出處（論文或教科書），不是部落格、不是二手整理。
2. `01_SOURCES/` 登錄來源，取得 locator（頁、式號或節）。
3. canonical 形式、`CF-` 編號、變數與單位。
4. 過 `17_VERIFICATION/` 關卡，留稽核報告。
5. 才進 `canonical_v2/formulas/`。

沒走完的留在 `00_INDEX/TODO_AI_ERA_FORMULA_QUEUE.md`，標 `NEEDS_SOURCE`。

## 每條公式要帶的欄位（Alvin 的原則）

- `question`：它回答的問題
- `why_then`：這個問題為什麼在那個時刻出現（前一層什麼不夠用了）
- `level`：工具 → 經驗定律 → 結構關係 → 答案

A 組預期幾乎全是「工具」；縮放律是「經驗定律」，且須註明是觀察到的規律。

## 進度

- [x] **R1 接線調查（2026-09-25 完成）**：天文台**不讀 `dist/`**，讀的是
      語料庫倉庫的兩個家族——`canonical_v2/formulas/formulas.jsonl`（9）與
      `13_FORMULAS/canonical_formulas.jsonl`（25），經 `scripts/canonical-formula-loader.mjs`
      切片成 `data/canonical-formulas/`。發現整層公式契約（corpus → alignment
      → figure decision → licensed figure）都蓋好了，但**沒有任何生產端呼叫**。
- [x] **接線（2026-09-25 完成，Alvin 選擇「只接線、不改比對器」）**
      1. `writeArtifact` 原本只切 `loaded.formulas`，25 筆 cf_family 從未送到
         瀏覽器。改成切 `all_formulas`：34 筆，3 筆可授權。
      2. 新 `pcs-corpus-runtime.js`：瀏覽器端載入 bundle，帶明確的
         `CORPUS_LOADED / CORPUS_UNAVAILABLE / CORPUS_EMPTY`；domain 字串對映
         寫成明表，對不上就留 null 讓契約層拒絕，不猜。
      3. 新 `pcs-formula-wiring.js`：抽關係 → 對齊 → 回報，**不決定出圖**。
      4. `research-workspace-runtime.js`：建圖後掛上 `graph.formulaAlignment`。
      5. 測試 `pcs-formula-wiring.test.mjs`（7）。全套 1826、0 失敗。
- [ ] **已知限制（尚未處理，Alvin 決定暫不動）**：論文端的簽章是即時解析，
      語料庫端是預存；含括號的右式（如洛倫茲力 `q(E + v × B)`）在論文端被判
      `PUNCTUATION_FRAGMENT`，兩邊對不上，**目前實際匹配率為 0**。已寫成
      測試釘死，改動比對器屬於另一件工程。
- [ ] A 組來源查證與登錄
- [ ] A 組 canonical 寫入 + 過關卡
- [ ] 匯出 + 串接論文上傳分析
- [ ] 部署 + 驗收

（每完成一項就在這裡打勾並寫下結論，因為對話脈絡會被壓縮。）

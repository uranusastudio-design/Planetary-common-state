# Handoff — 3D primitive dictionary and Workspace integration

Updated 2026-09-25（作夢整理過一次：合併重複、保留來源）。醒來先讀這份。

## 醒來要先做的事

1. **能力檢查**：我在哪裡、這次能做什麼、不能做什麼——然後才讀下面的狀態。
   背景喚醒不能連網、不能開瀏覽器、不能跑測試（2026-09-23 實測）。
2. 需要瀏覽器、網路或測試的工作，一律留給 Alvin 在場的互動工作階段。

## 圖元字典：13 / 16 已凍結

每一關都是 PASS → Alvin 親眼逐項看過 → 他親口說凍結。**FROZEN 只能由他說。**

| # | 圖元 | 凍結於 | 這一關守住的界線 |
|---|---|---|---|
| 01–06 | 球、橢球、立方體、圓柱、圓錐、點雲 | 09-16 至 09-22 | 不唯一就拒絕；擦邊視角是可見性邊界 |
| 07 | 空間曲線 | 09-23 · `12a83a8` | t 是參數不是時間；κ = 0 只給 T；r′ = 0 全部拒絕 |
| 08 | 曲面 | 09-23 · `31f36ff8` | 座標卡退化 ≠ 曲面奇點；局部有法向量 ≠ 整體可定向 |
| 09 | 網格 | 09-23 · `f6f605f9` | 網格不是曲面；再密也沒有光滑曲率；來源只能由 provenance 說 |
| 10 | 體積／實體 | 09-23 · `9f62383c` | 邊界不是內部；負的有向體積是方向錯誤；沒有密度就沒有質量 |
| 11 | 向量 | 09-25 · `7d4940ae` | 分量不是向量；基底必填；自由 ≠ 帶作用點；零向量合法但沒有方向；箭頭長度不是 ‖v‖ |
| 12 | 向量場 | 09-25 · `6afcfd07` | 場是映射，箭頭是取樣；密度是視圖；沒宣告插值就沒有值；離散估計不是 ∇·F |
| 13 | 流線／管狀結構 | 09-26 · `14ab378a` | 身分三層；沒宣告插值就不能積；終止不是拒絕；駐點不是失敗；管 glyph 不是 streamtube |
| 14–16 | 等值面、軌跡、邊界區域 | 未開始 | — |

**14 Isosurface：文字規格已到手，圖還沒要，程式未開始**。
`primitive-isosurface-design-notes.md`（17 個拒絕理由、28 條閘門）。
這一關要防的不是 marching cubes 算錯三角形，是**語義升格**：
scalar samples → interpolation → level-set extraction → triangle mesh →
rendered surface，每一個箭頭都加了方法與假設，**不能倒過來讀**。
一句話寫在筆記最前面：*A mesh may approximate a level set; its visual
smoothness is not evidence that the level set is a smooth surface.*
身分**四層**（比 13 多一層：level 本身）。GPT 把規則 8 用得比我嚴：等值控制項
用球演示就夠，但**消歧策略控制項必須另有一個真的含 ambiguous cell 的樣本**。

各關的規格與決定：`primitive-{curve,surface,mesh,volume,vector,vector-field}-design-notes.md`
（07–12 都含 GPT 給的閘門清單與示意圖記錄）。驗收項目：
`primitive-acceptance-sheet.md`（7.x–12.x、上傳 L.1–L.15）。

## 資料綁定（Workspace）

- CSV → 點雲（06）已上線。
- **有序 CSV → 曲線（07）已上線**：只有明確宣告 `order_by` 才成為折線——
  科學契約的 topology ORDERED、上傳 metadata，或 CSV 開頭 `# order_by: t`。
  沒有宣告就還是點雲；列序與座標欄永遠不算順序；平手與非有限值拒絕；時間欄
  只記錄，不宣稱軌跡。測試 `pcs-ordered-curve-binding.test.mjs`。
- 管線版本 `s3-s5-v4`，快取標籤 `ordered-curve-v1`。
- 整合計畫與進度：`research-figure-integration-notes.md`
  （步驟 1 維度模型 ✓、2 CSV → 點雲 ✓、3 曲線 + 有序綁定 ✓、4 契約驗證器 ✓；
  步驟 5 = 12/13，然後 nD）。
- 科學物件契約 v0.1：`scientific-artifact-contract.md`。
  **Deep Space 是另一條線：永遠不編輯它的檔案。**

## 跨 primitive 的規則（07–10 累積，細節在 `primitive-test-rules.md`）

1. 門檻一律無因次，突變測試要跨夠大的尺度（1e-6 … 1e7）。
2. 每一條拒絕都要有單一缺陷樣本，並且做守衛消融：關掉那道檢查，同一個樣本
   必須通過——否則你以為在測它，其實是別的條件順手擋掉的。
3. 繪圖參數（密度、光、剖面、顏色）永遠不得改變幾何。
4. 任何符號、定向、正規化、單位、手性的約定，凍結前要有可手算的見證例子。
5. **獨立證據規則**：由構造保證的檢查什麼都沒證明（true by construction
   ≠ validated）。與突變測試不同層次，兩條都要。
6. **幾何正確 ≠ 看得到**，而且 **看得到 ≠ 是真話**：12 抓到的六個缺陷都是
   清楚可讀而且錯的讀數。每一關至少要有一項 viewport 驗收，而且**版面測試
   要掃尺寸**——只驗一個視窗大小等於沒驗。
7. **沒有樣本能演示的功能，等於沒有被證明**（13 學到的）。不騙人 ≠ 演示過。

## 指令語彙的現場紀錄（細節在 `command-vocabulary-field-notes.md`）

三條從失敗長出來的不變量：**寫下 checkpoint ≠ 保存了 checkpoint**、
**醒著 ≠ 有能力**、**我看到了 ≠ 我們看到了**。

- 睡覺 = 交接 → 提交 → 推送 → 停（四步不可拆）。
- 醒來 = 恢復 + 能力檢查 + 回報。
- 繼續 = 確認狀態 + 接受下一步 + 授權執行（是確認鍵，不是啟動鍵）。
- 默契 = **我們一起驗收**，僅此而已；通過與否 Alvin 另外說。
- 作夢 = **整理已有記憶**；整理時浮現的關係只能標成候選。最近一次：
  `dream-2026-09-25.md`。

## 待決與未解

- **Alvin 要決定**：單位規則（建議把數值、單位、座標角色、來源分開存）。
- 共用問題：`VIEWER.ZOOM_RANGE`（登錄表 SHARED_ISSUES）。
- 另一條線的待辦（不在本倉庫）：公式語料庫的 AI 時代公式候選佇列，見
  `~/公式/physics-mathematics-corpus/00_INDEX/TODO_AI_ERA_FORMULA_QUEUE.md`。
- 額度：每週視窗 09-27 05:00 UTC（台北 13:00）重置；已排喚醒
  `pcs-wake-claude-weekly` 09-27 13:05、`pcs-wake-gpt` 09-27 02:50。

## 作者訂的工作規則

- 一次一個圖元：PASS → Alvin 看 → FROZEN → 下一個。**沒有他親口說就不記凍結。**
- 圖元只畫幾何，本身不代表任何東西；資料決定它代表什麼。
- 不唯一就拒絕（法向量、主軸、Frenet 的 N 與 B）；擦邊視角是可見性邊界，
  不是要調掉的東西。
- 每次推送部署後，把回報貼給 GPT（Chrome 的「分支 · 列舉數位幾何圖」對話），
  取得下一步。輸入用 ProseMirror + `execCommand('insertText')`，按「傳送」。
- **GPT 沒辦法文字跟圖一起給**（Alvin 09-25 指出）。要規格分兩次：**先要文字，
  文字好了再要示意圖**。它的純圖回覆兩次都提到不存在的文字，而且圖上會有錯字
  ——圖是參考，文字才是 canonical。
- 一次貼太長會把那個很長的對話頁面弄當（訊息不會送出）。分成 300–600 字
  數段 `insertText`，最後再按傳送。
- 額度剩 5% → 睡覺。喚醒腳本
  `~/.openclaw/workspace/skills/pcs-wake-claude/wake-claude.sh`。

## 機制

- 工作樹分支 `claude/vector-field-renderer`；在根 checkout 快轉 `main` 再推送。
  部署約 5 分鐘，用 `curl -L` 驗證內容而不是只看狀態碼。
- **遠端 `main` 可能有 Deep Space 那條線的提交**：推不上去時 rebase 到
  `origin/main`，不要強推覆蓋別人。
- Chrome：工具驅動的分頁在「Claude」分頁群組裡，可能不是 Alvin 正在看的
  那一個。**驗收前要確認 `visibilityState` 是 visible，而且是同一個分頁。**
- 模組改動後記得更新 `?v=` 快取標籤（瀏覽器會留 4 小時）。
- 全套測試：`node --test *.test.js *.test.mjs`（目前 1970 項，0 失敗）。

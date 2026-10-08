# Autodesk Research Connections 演講規劃

2026-10-08 起草。依據：
- `RESEARCH_PRESENTATION_COLLISION_DRAFT.md`（2026-10-06，6 個主張）
- `ENTRY_21_WALK_2026-10-06.md`（第 21 項已凍結：46 DRAWN · 40 NOT BUILDABLE）
- `DEMO_FLOW_V2.1.0.md`（Observatory 錄影路線）
- `PCS_CONTINUITY/00_PROTOCOL/EVIDENCE_STATES.md`
- `PCS_CONTINUITY/11_REFUTATIONS/millennium-v3-grading-corrections.md`（REF-0001）

狀態：邀請**尚未確認**。Alvin 與 GPT 原本的大綱不在 repo 中；拿到之後要再對照一次。
**目前階段：方向對齊，不寄信。**

## 0. 分工與約束（2026-10-08 Alvin 定案）

| 角色 | 負責 |
|---|---|
| **Alvin** | 核心觀點、內容取捨、最終驗收 |
| **GPT** | 演講敘事架構、學術論述、英文講稿、Autodesk 回信、問答準備 |
| **Claude** | PCS Observatory 技術內容、動畫渲染、影片剪輯、現場 Demo 與備援影片 |

約束：
- **不修改已凍結的第 21 項**，也不為了演講去動 PCS 正式版本。
- 演講素材獨立製作，放在 `media/autodesk-talk/`（動畫、備援影片、Demo 腳本），只**讀取**正式版本，不寫回。
- 演講中引用的數字一律取自正式頁面上的凍結版本。

本文件第 1、2 節（回信事項、題目與摘要）與第 3 節的敘事順序，是 Claude 的**技術面建議**，最終版本由 GPT 撰寫、Alvin 決定。第 4 節（素材）與第 6 節的技術風險由 Claude 負責。

---

## 1. 回信前要問清楚的事（給 GPT 回信用）

| 項目 | 要問的內容 | 為什麼重要 |
|---|---|---|
| 日期與時區 | 確切日期、時間 | 決定倒推的製作時程 |
| 形式 | 現場或線上？平台？ | 線上的話，現場示範要考慮延遲與畫面分享 |
| 長度 | 30～45 分鐘演講 + 10～15 分鐘問答，確認實際分配 | 本規劃以 **35 分鐘 + 15 分鐘問答** 設計 |
| 錄影 | 是否錄影？是否公開？能否放上作者自己的 YouTube？ | 錄影可以變成一支長片 |
| 聽眾 | 研究人員為主？什麼領域？ | 決定數學與工程細節的深度 |
| 語言 | 英文？ | 預設英文演講、投影片英文 |
| 技術 | 現場網路是否可靠？可否使用自己的電腦？ | 現場示範需要網路，要有備援 |

## 2. 題目與摘要（英文，可以直接放進回信）

**主標題（建議）**
> A Visualization System That Says No: Provenance, Refusal, and the Planetary Common State

**備選**
> Drawing Only What the Source States — Lessons from Building PCS Observatory

**摘要（約 130 字）**
> Most visualization systems are judged by what they can draw. PCS (Planetary
> Common State) is an open research platform built around the opposite
> question: what should a system refuse to draw, and whose silence caused the
> refusal? PCS integrates public NASA and NOAA observations into a reproducible
> Earth-system state without prediction, interpolation or fabrication, and its
> Observatory carries the same rule from Earth to the Local Group. Analysing a
> single paper end to end, the system currently draws 46 statements and declines
> 40, each refusal attributed to a class such as SOURCE_INCOMPLETE,
> SOURCE_CONTRADICTION or DICTIONARY_LIMIT. This talk demonstrates the running
> system live, shows where it refuses and why, and argues that a formal account
> of what a system will not draw is a research contribution in its own right.

**講者介紹**：林俊宏（Alvin Lin），獨立研究者、跨領域創作者；研究領域為行星狀態估計（PCS）。

> ⚠️ 摘要裡的 46 / 40 是 2026-10-06 第 21 項凍結時的數字。之後每加一項都可能改變，**演講前兩天要在正式頁面上重新確認**。

## 3. 演講結構（35 分鐘）

原則（來自反駁文件）：**認知邊界從第 0 分鐘開始，貫穿全場**；**系統已經做得到的就現場示範或實機錄影，只有還沒有實體的東西才做動畫**。

| 時間 | 段落 | 形式 | 內容與重點 |
|---|---|---|---|
| 0:00–0:30 | **冷開場：一個拒絕** | 動畫（黑畫面） | 一句真實論文原文 → `NOT BUILDABLE · SOURCE_INCOMPLETE`（the source declared four and wrote three）。第一句話：*This is a system whose first move is to say no.* |
| 0:30–4:00 | PCS 是什麼 | 投影片 + 60 秒影片 | 開放研究平台；不預測、不插值、不捏造。可以剪 PCS 4 分鐘專題影片的開場段落。 |
| 4:00–10:00 | 地球：資料進來的方式 | **現場示範** | Observatory 地球 → 選台灣 → 切換圖層 → 重設視角；四層引擎；熱投影與化學投影；`coverage_count = 2/4`，缺的就保持缺少。 |
| 10:00–17:00 | 尺度鏈：從地球到本星系群 | **現場示範** | 依 Demo Flow 路線：地球 → 行星 → 衛星 → 深空（先展示尺度，再切科學尺度）→ 鄰近恆星 → 銀河系 → 本星系群。重點台詞：*Exhibition Scale is not physically proportional.* **避開 Titania**（已知問題）。 |
| 17:00–24:00 | **拒絕引擎** | **現場示範** | 一篇論文完整解析：46 DRAWN · 40 NOT BUILDABLE，以及 5 種歸因類別。第 21 項的卡片：#42 已驗證、#44 被反駁（仍標示 *stated by the source*）、#43 無法驗證（虛線＋問號）、#45 名稱不等於慣例、#46 沒有幾何可畫。強調：這是**拒絕引擎**，不是「4D 幾何字典」。 |
| 24:00–28:00 | U(T)：光的延遲 | 動畫 | 三個天體各發出一道脈衝 → 抵達時間不同 → 先秀出錯誤的合成畫面並標上 **NOT NOW** → 各自倒回自己的延遲 → 共同時刻 → U(T)。旁邊同時放上 *Synchronization is not prediction*。 |
| 28:00–31:00 | **邊界：系統抓到自己的錯** | 投影片 + 系統畫面 | 不在這裡談千禧年難題本身。改用 **REF-0001**：評級機制抓出作者早期草稿裡的三處假對應（例如 Yang–Mills → 電漿工程，共用的是「規範場」這個詞，不是結構）。再接 PCS 的 `DICTIONARY_LIMIT` 拒絕畫面。重點：*ENCOUNTERED ≠ SOLVED*，用系統行為證明，而不是用一行免責說明。 |
| 31:00–34:00 | 證據狀態與路線圖 | 投影片 | 12 種證據狀態；`SUPPORTED ≠ VALIDATED`；路線圖：預測模組只在驗證之後才會出現。 |
| 34:00–35:00 | **最後一格** | 系統數字 | `40 NOT BUILDABLE` / `12 of them are not the author's fault.` → 黑畫面。 |

**問答（15 分鐘）**：準備 3 個可以當場重跑的示範——
1. 現場貼一句新句子，看系統畫或拒絕
2. 打開任一張拒絕卡片，追到原文出處
3. 匯出帶浮水印的 PDF 紀錄

## 4. 要製作的素材

**動畫（用 Remotion 製作，沿用 `media/pcs-intro-video` 的框架與 `.claude/skills/remotion-video` 技能）**
1. 冷開場：一個拒絕（約 20 秒）
2. U(T) 光的延遲，包含 NOT NOW 那一格（約 90 秒）
3. 1900 → 2000 → PCS 時間軸（約 30 秒）
4. 結尾循環圖（只出現一次，約 15 秒）

**實機錄影（現場示範的備援，網路出問題時改播錄影）**
1. Observatory 尺度鏈路線（照 Demo Flow 的 90 秒／2 分鐘版本）
2. 一篇論文完整解析與拒絕卡片
3. PDF 匯出

**投影片**：約 12～15 張，英文，深色底，與影片同一套配色。

## 5. 時程（從演講日往回推）

| 時間點 | 工作 |
|---|---|
| 確認日期後 | 回信確認；鎖定題目與摘要 |
| 演講前 3 週 | 凍結演講要用的 Observatory 版本（之後只修錯不加功能） |
| 演講前 2 週 | 4 段動畫完成；投影片初稿 |
| 演講前 10 天 | 錄好所有備援影片 |
| 演講前 1 週 | 完整彩排 2 次並計時；問答模擬（找 GPT 和 Claude 輪流提出最刁鑽的問題） |
| 演講前 2 天 | 在正式頁面重新確認所有數字（46／40／12 等），更新投影片 |
| 演講當天 | 提早測網路、畫面分享、聲音；備援影片放在本機 |

## 6. 風險清單

1. **被誤讀成「宣稱解開千禧年難題」**：第 28～31 分鐘的段落是整場風險最高的地方，用 REF-0001 和系統拒絕畫面處理。不要在投影片上放任何「解決」、「統一」的字眼。
2. **數字過期**：所有數字都要在演講前兩天重新確認。
3. **被看成玩具**：第 21 項的卡片不要說成「我們做了 4D 幾何字典」，要說是「拒絕引擎」。
4. **現場示範失敗**：每段示範都要有錄影備援。
5. **已知問題**：避開 Titania；不要說展示尺度符合物理比例。
6. **原大綱與本規劃的差異**：本規劃把「認知邊界」從最後 3 分鐘移到開頭並貫穿全場，把「希爾伯特／千禧年」段落改成系統自己抓錯。這兩點要先和原大綱對齊。

## 7. 與 YouTube 的連動

- 4 段動畫各自可以剪成 Shorts（例如「一個會說不的系統」、「為什麼『現在』不存在」）。
- 如果主辦方同意，演講錄影可以當作一支 35～50 分鐘的長片，對累積觀看時數很有幫助。
- 演講前後各發一支相關長片：之前做「拒絕引擎」介紹，之後放演講精華。

---

## 8. 技術可行性評估 v1（Claude，對照 GPT 敘事大綱 v1.0，2026-10-08）

標記：**LIVE** 凍結版本現場示範｜**RECORDED** 預錄備援｜**ANIMATION** 獨立渲染｜**STATIC** 投影片／靜態畫面｜**HOLD** 證據或功能不足

### 雙層敘事
同意。技術上的做法：第 0 分鐘播放 20 秒冷開場動畫（一張真實的拒絕卡片）；到了 §6，在現場畫面中**打開同一張卡片**，讓開場的畫面在系統裡被重現。兩次必須是同一張卡片、同一組數字。

### 逐章評估

| 章 | 標記 | 依據（repo 內的凍結證據） | 技術備註 |
|---|---|---|---|
| 冷開場 | ANIMATION | 第 21 項凍結頁面上的拒絕卡片 | 20 秒；卡片內容要逐字取自正式頁面 |
| §1 研究起點 | ANIMATION + STATIC | `CHANGELOG.md`、`PCS_OBSERVATORY/CHANGELOG.md`、各凍結驗收文件的日期 | 時間軸上每個節點都要有可查的日期與文件；沒有文件的節點不放 |
| §2 讓不可見變可見 | LIVE + RECORDED | `DEMO_FLOW_V2.1.0.md`（地球 → 台灣 → 圖層 → 重設） | 「Visualization is not validation」可直接對應 v2.1.0 的「展示尺度 ≠ 科學尺度」提示 |
| §3 幾何與尺度 | LIVE + RECORDED；**拉尼亞凱亞 HOLD** | v2.1.0 凍結路線止於本星系群；`LANIAKEA_LOCAL_WEB_ACCEPTANCE.md` 狀態為 **NOT FROZEN，待人工驗收** | 演講前若未通過驗收，尺度鏈停在本星系群。避開 Titania（已知問題）。「哪些可建構、哪些只是假設」可用銀河系的「觀測重建，不是照片」提示現場說明 |
| §4 AI 輔助研究 | STATIC | `PCS_CONTINUITY/14_CONFLICT_MATRIX`：「三個 AI 同意 → 所以為真：**禁止**」；CM-0001（ChatGPT PASS、Gemini PASS、Claude FAIL，找到 4 個嚴重問題）；`00_PROTOCOL/TWO_TIMELINE_RULE.md`；`11_REFUTATIONS/REF-0001` | 建議以這些紀錄為主體。大綱中「整合跨世紀文獻」「檢查模型矛盾」若沒有對應紀錄則 **HOLD**。`07_AI_HANDOFF` 目前是空的，不要引用 |
| §5 統一狀態與觀測時間 | **LIVE** + ANIMATION + STATIC | `deep-space-temporal-state.js` 與 `DEEP_SPACE_4D_PHASE1_TEMPORAL_CONTRACT.md`（**2026-10-05 人工驗收通過、已凍結**）：`OBSERVED`（過去光錐的抵達狀態）與 `SYNCHRONIZED`（共同參考時刻的幾何狀態），太陽系使用 JPL Horizons DE441；不支援的未來時刻會**拒絕** | 這是大綱中最強的一段：「同一畫面是否同一時間」已經是**正式版本的功能**，依原則應現場示範，而非只做動畫。動畫只用來做 60 秒的直覺導入（光脈衝、NOT NOW 那一格）。**「U(T)」這個符號在程式與文件中都不存在**；投影片上的 U(T) 要標為構想（HYPOTHESIS），已實作的是太陽系範圍的 SYNCHRONIZED 狀態，兩者不能混為一談 |
| §6 希爾伯特／千禧年與拒絕權 | LIVE + STATIC | 第 21 項凍結頁面（46 DRAWN · 40 NOT BUILDABLE）；REF-0001 | 拒絕引擎現場示範；REF-0001 用靜態頁面。數字演講前兩天重新核對 |
| §7 下一步 | STATIC + LIVE | 同上的拒絕統計 | 結尾數字直接從現場頁面讀出，不寫死在投影片上 |

### 給 Alvin 決定的一個內容風險
§1 在第 1 分鐘就點名希爾伯特 23 題與千禧年七題，§6 再回到它們。依 2026-10-06 的反駁文件，這正是聽眾最容易產生「他宣稱解決了千禧年難題」推論的位置。技術上兩種都做得到；建議 §1 只談「不同領域的語言與證明標準不同」這個困難本身，把具體的題目名稱留到 §6 與 REF-0001 一起出現。這是內容取捨，由 Alvin 決定。

### 素材清單（依上表）
- **動畫（3 段，可重複使用的 Remotion 程式）**：冷開場（20 秒）、§1 時間軸（30 秒）、§5 光的延遲導入（60 秒）
- **備援錄影（4 段）**：§2 地球、§3 尺度鏈、§5 OBSERVED／SYNCHRONIZED 切換、§6 拒絕引擎與卡片
- **靜態頁**：§4 衝突矩陣與 CM-0001、REF-0001、證據狀態表、U(T) 構想頁（標示 HYPOTHESIS）

尚未開始製作，等 GPT 整合與 Alvin 確認。

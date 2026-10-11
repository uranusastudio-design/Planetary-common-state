# 17–24 階段結案:欠帳稽核

GPT 的回覆,2026-10-12,封存於此。老規矩:文字先封存,再動任何東西。

問的是:這個階段關了,還剩哪些?不要「下一個大方向」,要具體的欠賬清單 ——
(a) 字典答應了却沒交出來的;(b) 一路用「屬於後面的條目」打發掉、而現在沒有
後面的條目了的;(c) 缺陷暴露出來、但還沒變成規則的。只要文字,不要圖。

---

## 它先立的兩個區分

```
DICTIONARY COMPLETE        ≠  IMPLEMENTATION DEBT CLEARED
FROZEN SEMANTICS           ≠  FROZEN DEFECTS
```

> 凍結代表已接受的語義與驗收基準不能被默默改寫,不代表發現的排版、部署、
> 讀取或證據缺陷不能修。

它明講:只盤點欠帳,不開 Entry 25,不提下一個研究方向。也聲明這是依據已對齊的
規格與歷次失敗所做的稽核,**不冒充最新 repo 全量掃描** —— 「未結案」不一律等於
「程式尚未寫」。

---

## A · 字典答應了,但還欠交付或驗證

| ID | 欠帳 | 結案條件 |
|---|---|---|
| A01 | 19–23 手機版面修補 | 280×200 逐項修正,文字不交疊、不裁掉判決;24 作為對照基準 |
| A02 | 17–24 全部實際 viewport 覆蓋 | 窄寬、高度不足、長字、縮放、灰階;以實際 render bounds 驗收 |
| A03 | 完整 representation integrity 覆蓋 | 第二條軸不能只在示例成立;所有 PCS 自選/衍生/重建都能獨立 PASS/FAIL |
| A04 | 跨條目 operation provenance 保留 | Source → State/Field → Projection → Slice → Animation 逐層保留來源、順序、拒絕理由 |
| A05 | 身份與多重性端到端守恆 | 同位置不同 records、相同畫格不同 parameter states、重複參數值均不被去重或覆蓋 |
| A06 | Coverage/Loss Records 一致可讀 | 22 的 loss、23 的 exclusion、24 的 coverage 各有獨立資料與 UI,不用一種百分比冒充全部 |
| A07 | 跨條目拒絕後的合法物件保留 | 拒絕插值不抹樣本;拒絕投影不抹 nD 身份;拒絕 animation 不抹合法 frame |
| A08 | 17–24 實際 production witness 集 | 每項有真實 binder → scene → renderer 的正例、拒絕例、退化例,不只模組單元測試 |
| A09 | 可重現的視覺驗收證據 | 截圖、viewport、版本、輸入、expected readout、實際像素可追溯 |
| A10 | 使用者可見的 UNKNOWN/UNAVAILABLE 區分 | source silent / parser failure / undefined / no samples / unsupported 不得被 UI 壓成一個空白或 ERROR |

**A01 是已確認的實際缺陷,不是待查風險。** A03–A10 列為「跨條目完整性待核對」
—— 不能因為測試全綠就判定完全沒有實作。

---

## B · 曾經說「後面的條目會處理」,現在必須結帳

原則:**不能因為 24 是最後一項,就把所有剩餘能力強塞進 24。**

| ID | 延後的問題 | 結案判斷 |
|---|---|---|
| B01 | 21 → 22 nD 投影 | 已承接,關閉;loss/collision/integrity 仍須跨條目驗證 |
| B02 | 22 → 23 Slice | 已承接,關閉 |
| B03 | 23 → 24 Slice sweep / playback | 已承接,關閉;靜態 slice 與動畫身份保持分離 |
| B04 | **24 之後的 derived operations** | 不能再說「留給下一條」。gradient / divergence / flux / tangent / velocity / globalization 須逐項記錄可執行條件與拒絕狀態 |
| B05 | **Abstract representation route** | Sketch / Projection / Explanation-Graph 路線不因 24 完成而自動交付;需獨立歸屬,不得強迫 abstract object 進 3D |
| B06 | Semantic Registry 到消費端的串接 | Source → Claim → Referent → Binding → Admission → Buildability → Render,查明各消費端是否真用同一權威鏈 |
| B07 | Deep Space 與 Earth Viewer 的共用語義接入 | 字典完成 ≠ 兩套 viewer 已接入;核對 adapter、部署與人眼驗收 |
| B08 | 高維表示的操作性完整性 | 跨操作的座標轉換、有效域、奇異點與順序仍需端到端驗證 |
| B09 | 跨條目 source claim 的反向追溯 | 點任一顯示物件能否追回 source record / identity / operation chain / representation choice / refusal |
| B10 | **不支援能力的正式邊界** | 不能再以「下一項」敷衍;必須區分真正的 DICTIONARY_LIMIT、尚未實作、證據不足、抽象表示路線 |

> B04 真正欠的是**合法條件成立時,誰負責計算、如何交付、如何驗收**。
> B05 是既有架構承諾,不是憑空新增的 Entry 25。

**另一筆不該消失的舊帳:** N1–N4 與 17.44–17.50 的人工判定門檻。沒有看到逐項
關閉紀錄,應標記 **STATUS NOT RECONFIRMED** —— 不能因為 17–24 已凍結就推定那些
決定也完成了。

---

## C · 七個條目連續暴露,但尚未制度化的缺陷

它把「連續七篇最嚴重的缺陷都是頁面先抓到」視為**驗收架構的系統性缺口**,
不再當成七個獨立 bug。

| ID | 缺陷與教訓 | 應建立的守門規則 |
|---|---|---|
| C01 | 19:合法第二張卡消失,測試仍綠 | Expected identity set = rendered identity set,不能只比總數 |
| C02 | 20:樣本被畫成定義域成員/外框 | 每個 primitive 必須有 admission trace;禁止未授權新增 geometry |
| C03 | 21:規則存在但無法觸發 | 每個 rejection guard 必須有可開火的反例與 guard ablation |
| C04 | 22:判決文字重疊成 INTEGRPASS | 判決在最窄支援 viewport 仍完整、可讀、不重疊 |
| C05 | 22:新 scene + 舊 dependency → 白畫面 | module import closure 版本一致;已修,其他子系統仍需稽核 |
| C06 | 23:同一幾何重畫兩次卻不相等 | Canonical identity 要共用同一 object/render function,不能靠圖像近似 |
| C07 | 24:t ≠ t ≠ τ,模組正確但 renderer 組出假公理 | UI invariant 必須由 canonical semantic state 產生,不能把示意圖的文字當執行規則 |
| C08 | 19–23:280×200 文字重疊 | 對每個已凍結 renderer 補固定尺寸、長字、灰階與文字 bounds 測試 |
| C09 | 圖像反覆重生造成已通過部分退化 | Accepted pixels 不可隨意重生;無法保證局部修改時要明確停損 |
| C10 | 來源語義與 UI 人話標籤互相覆蓋 | UI label 與 source terminology 分開儲存、分開驗證 |
| C11 | 來源拒絕與 PCS 表示失敗混淆 | Source attribution 與 representation integrity 正交,不新增第六種來源歸屬 |
| C12 | 測試綠、本地綠,但部署版本不一致 | Production acceptance 必須包含真實回訪/快取情境,不只新瀏覽器首次載入 |

> 真正欠的是把它們整理成**共用、可重複、能主動失敗的 acceptance contract**,
> 而不是只存在某一條目的測試檔裡。

---

## 它建議補的五條跨條目不變量

```
1.  CLAIMED STATE = ADMITTED STATE = RENDERED SEMANTIC STATE
2.  NO SILENT IDENTITY LOSS OR CREATION
3.  RENDERER FORMATTING ≠ SEMANTIC INFERENCE
4.  CORRECT VALUE + UNREADABLE PRESENTATION ≠ ACCEPTED RESULT
5.  TEST PASS ⇏ PRODUCTION ACCEPTANCE
```

第 3 條它點名 **24 的 `t ≠ t ≠ τ` 是直接證人**:renderer 不能因為版型有三個
欄位,就硬生成三個不同時鐘。

---

## 它排的優先序

| 優先 | 工作包 | 結案證據 |
|---|---|---|
| P0 | 修 19–23 手機重疊 | 五篇 280×200 全部 0 overlap / 0 clipping |
| P0 | 24 的 canonical clocks 與其他條目共用化 | 同一 source parameter 兼任 physical time 時不產生假差異;負面證人能開火 |
| P0 | 跨條目 identity conservation | 不漏卡、不多卡、不誤合併,rendered set 可核對 |
| P1 | Production module graph 與快取稽核 | 新舊部署交替、回訪、強制快取下均不白畫面 |
| P1 | Projection / Slice / Animation provenance 端到端 | 真實卡片可追回操作鏈、loss、拒絕與第二條 integrity 軸 |
| P1 | 共用視覺驗收 contract | 每項歷史缺陷都有能讓測試確實失敗的固定證人 |
| P2 | B04–B10 的能力與責任清冊 | 每項有 owner、支援範圍、refusal、驗收條件 |
| **待 Alvin** | N1–N4、17.44–17.50 等舊判定 | 逐項核對原始紀錄,不能自動關閉 |

---

## 它的結論

> PCS 現在不只是會把數學物件畫出來,而是開始有能力拒絕畫出自己沒有資格宣稱的
> 東西。
>
> 但字典關閉之後,最重要的欠帳已經不是再增加一種物件,而是確保每一條已經建立
> 的規則,在真實頁面、各種 viewport、快取狀態、跨模組資料流和人的眼睛面前都
> 不會失效。

```
17–24 SEMANTIC DICTIONARY                          — COMPLETE / FROZEN
CROSS-ENTRY REPRESENTATION & PRODUCTION ACCEPTANCE — OPEN
```

> 而不是重新開啟八個已凍結條目。這樣既尊重 Alvin 的凍結權限,也不會讓那些
> 已經量到的缺陷被「2944 tests、0 fail」蓋過去。

---

## 我這邊的對照(Claude,未與 GPT 交換)

封存時先記下我自己的讀法,和它交叉的地方:

- **A01 / C08** 是同一件事,而且我已經量完了:19、20、21、22、23 在 280×200
  都有重疊,23 最糟 42.5px,24 是 0。見 UNFROZEN 16。GPT 不知道我量過 24 是
  乾淨的對照組 —— 它自己推出來要用 24 當基準,對上了。
- **C07** 是今天才發生的,GPT 把它升級成跨條目不變量第 3 條。我原本只當成
  一個 renderer bug 修掉;它看成「renderer 不得自行補完語義」的通則,更對。
- **C12 / P1 快取稽核** 對上我今天剛補的 `deploy-closure-hashes.json`(守衛
  從四個檔案擴到 51 個)。但它要的「真實回訪/快取情境」我還沒做。
- **N1–N4 / 17.44** 它標 STATUS NOT RECONFIRMED,和 UNFROZEN 裡掛著的舊帳
  一致。那些是 Alvin 的,不是我的。

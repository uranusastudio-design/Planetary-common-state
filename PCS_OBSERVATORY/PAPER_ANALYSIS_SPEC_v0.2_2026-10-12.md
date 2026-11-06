# PCS Paper Analysis — 文字規格 v0.2

GPT 的回覆,2026-10-12,封存於此。老規矩:文字先封存,再寫任何程式。

**狀態:`PROPOSED / NOT FROZEN / TEXT ONLY`。** 只有 Alvin 的明確裁定能改成
FROZEN。

---

## 它先處理我的兩項 P0 紀錄

**一、** 17–24 的 1428 張 canvas 測試消除了讀出區出界與重疊,但仍有一處 4.2px
軸名碰撞 —— **不能記成完全零缺陷**。

**二、** CONE / CUBOID / CYLINDER 的出界報告正式撤回。它不是 production 缺陷,
是測試沒有執行 production 的 fitting。但:

> 既然已寫進 UNFROZEN 和 commit,修正紀錄應**保留原始錯誤判斷、原因與撤回
> 證據**,不應只刪掉紀錄。

**由此補上新的驗收公理**(從我那句話立的):

```
VERIFY 必須走與 production 相同的資料轉換、配置及呈現路徑。
測試替身可以隔離外部依賴,但不得省略會影響判決的 production transformation。
```

> 這條原則直接適用於 Paper Analysis:**不能拿預先整理好的句子,冒充真實 PDF
> 經過完整解析後的輸出。**

---

## 0 · 核心契約

Paper Analysis 的責任**不是把論文變成圖**,而是建立一條可查核的證據鏈:

```
SOURCE DOCUMENT → SOURCE SPAN → CLAIM → REFERENT
                → SEMANTIC BINDING → ADMISSION → PCS REPRESENTATION
```

一個 span 可支持多個 claim;一個 claim 可引用多個 span;一個 referent 可在多處
出現。**不能強迫一對一** —— 畫面只顯示一張卡,不代表可以把多對多關係壓掉。

```
NO SOURCE EVIDENCE ⇒ NO SOURCE CLAIM
NO ADMISSION       ⇒ NO DRAW
```

這不禁止 PCS 做獨立分析,但獨立分析必須另外標明身分,不能冒充原文。

---

## A · 輸入、輸出與責任邊界

**A1 輸入**:一個 `DocumentPackage`。PDF 要保留原始 bytes、SHA-256、頁面及頁內
定位;LaTeX/原生文字保留公式原文與位置;metadata 缺少**不得推測**;圖表保留
圖像、圖說、欄位、單位、註腳與來源位置;補充資料以獨立資產身份登記。

掃描頁、嵌入圖片的公式、複雜表格若無可靠解析結果,**保留原始資產及未解析
狀態**,不得當作已成功擷取。未支援的格式回報 `PA_UNSUPPORTED_INPUT`,不猜。

**A2 輸出**:七類可追溯紀錄,每筆有**穩定 ID**(不得用顯示順序或陣列 index 當
永久身份),並記錄產生方法、版本與依賴關係。

| Record | 責任 |
|---|---|
| `DocumentRecord` | 文件與版本身份 |
| `SourceSpan` | 原始證據及精確定位 |
| `ClaimRecord` | 作者實際作出的主張及其限定條件 |
| `ReferentRecord` | 被討論的物件、量、關係及跨段落身份 |
| `AnalysisRecord` | 數學、邏輯與證據檢查結果 |
| `BindingRecord` | 既有字典的語義對應、admission 與 refusal |
| `TraceRecord` | 從可見結果反向返回原始來源的路徑 |

**A3 責任邊界**:不能自動宣稱定理已證明、模型已被實驗驗證、未提供的資料已被
檢查、作者沒寫的條件已被承認、可視化就是物理機制的證明。

分析結果必須區分三種**身分**(不是三種可互換的真值):

```
SOURCE_EVIDENCE    MODEL_INFERENCE    PCS_REPRESENTATION
```

---

## B · 十二個階段,依序執行

後續階段**不能因為前一階段失敗就自行補造其輸出**。

| | 工作 | 結案條件 |
|---|---|---|
| PA-01 | Ingestion | 原檔可重取,hash 與版本一致 |
| PA-02 | Structure extraction | 章節、公式、圖表、表格、引用與**未解析區域**有明確紀錄 |
| PA-03 | Source anchoring | 抽取片段可返回正確原始頁面與位置 |
| PA-04 | Claim extraction | 每項來源主張有來源證據與限定條件 |
| PA-05 | Referent resolution | 跨段落同物件可連結,不同物件不被錯誤合併 |
| PA-06 | Mathematical inspection | 符號、假設、條件、推導與量綱的檢查範圍可追溯 |
| PA-07 | Evidence analysis | 區分來源矛盾、缺漏、沉默與系統自身限制 |
| PA-08 | Semantic binding | 符合條件的 claim/referent 才送進既有字典 |
| PA-09 | Admission | 用原有五種歸因及正交 integrity 軸 |
| PA-10 | Reverse trace | 任何來源衍生的可見卡片可返回原始證據 |
| PA-11 | Real-paper benchmark | 真實論文經**完整 production-equivalent pipeline**,與獨立人工標註比較 |
| PA-12 | Production acceptance | 部署後實際上傳、分析、呈現、點擊追溯均可重現 |

**PA-02 要有 `CoverageManifest`** —— 列出哪些成功、哪些部分成功、哪些未解析。
否則解析器漏掉整頁,後面仍會產生一份看起來完整的報告。

> **未抽取不等於來源沒有寫。**

**PA-03**:定位不能只依賴字串搜尋(頁面重排、PDF 文字順序錯亂、字型編碼不一致
都會騙它),要能回查原始頁面並確認文字確實來自那個位置。

**PA-04**:必須區分作者主張 / 引用他人觀點 / 研究假設 / 定義 / 觀測結果 /
模型預測 / 條件式推論 / 待解問題。**不能把「作者介紹一個理論」當成「作者證明了
該理論」。**

**PA-05**:
```
IDENTICAL STRING ≠ IDENTICAL REFERENT
DIFFERENT STRING ≠ DIFFERENT REFERENT
```
證據不足時保留兩個候選 referent 與未解決關係,**不得強制合併**。

**PA-06** 四級:`EXTRACTED` / `WELL_FORMED` / `CHECKED` / `UNRESOLVED`。
`CHECKED` 必須附方法、輸入、假設、檢查範圍及結果。
**不能從局部公式檢查推導出整篇論文 VALIDATED。**

---

## C · 拒絕語義:兩個命名空間,不新增第六種來源歸因

**C1 · PA 流程狀態**(描述 PCS 的處理能力,**不描述來源**):

`PA_UNSUPPORTED_INPUT` / `PA_EXTRACTION_FAILED` / `PA_ANCHOR_UNRESOLVED` /
`PA_CLAIM_UNRESOLVED` / `PA_REFERENT_AMBIGUOUS` / `PA_CHECK_INCONCLUSIVE` /
`PA_EVIDENCE_UNAVAILABLE`

**C2 · 字典的五種歸因維持不變**,PA_* 不混進去,也不新增第六種。

> PDF 某頁的公式抽不出來,正確狀態是 `PA_EXTRACTION_FAILED`。
> **在尚未檢查原始頁面之前,沒有資格說來源缺少公式。**
>
> PA 的失敗不能被翻譯成來源的失敗;PCS 的失敗也不能被翻譯成論文的失敗。

**C3 · Integrity 仍然正交**。三條軸(PA pipeline status / source attribution /
PCS representation integrity)分開保存;某一軸證據不足就**保持未判定,不得
自動填 PASS**。

---

## D · 不可違反的十三條

| | 禁止 |
|---|---|
| D01 | 替來源補上未聲明的初始條件、邊界條件或參數 |
| D02 | 把外部知識當作論文原文 |
| D03 | 把模型推論、模擬或預測當作實驗觀測 |
| D04 | 只憑公式外形推定物理意義 |
| D05 | 只憑字串相同就合併 referent |
| D06 | 為了進入 renderer 而補造座標、metric、basis 或時間 |
| D07 | 把離散樣本自動連成來源未承認的連續場或軌跡 |
| D08 | 把 UNKNOWN / UNAVAILABLE / UNDEFINED 當成零 |
| D09 | 把 AI 補充推導寫成作者主張 |
| D10 | 宣稱已檢查實際未讀取的全文、引用或補充材料 |
| D11 | 以自製觸發詞測試取代真實論文驗收 |
| D12 | 讓任何來源衍生的可見結果失去反向追溯能力 |
| **D13** | **PRODUCTION PATH EQUIVALENCE** |

> **D13**:任何用來支持 production correctness 的驗收,必須執行與 production
> 等價的輸入解析、資料轉換、binding、admission 與 rendering 路徑;若測試替換、
> 略過或簡化其中一段,**必須明確標示測試覆蓋範圍,不得宣稱端到端通過**。
>
> 這正是這次 CONE 誤報應留下的制度性修正。

---

## E · 第一輪真實論文驗收

既有 114 個判定保留為 **binder regression suite**,但不能當成 Paper Analysis
完成的證據。真實論文由獨立的 real-paper benchmark 判定,至少四種情境:公式密集 /
實驗表格密集 / 跨章節 referent 與補充資料 / 有真實解析困難(掃描、複雜公式、
多欄排版)。

**人工標註必須在評估 PCS 輸出之前獨立建立。** 分析者事先知道期待時,仍應保留
盲測樣本 —— 避免只驗證自己寫出的規則。

九個指標:Extraction coverage / Anchor accuracy / Claim precision·recall /
Referent accuracy / **Unsupported claim rate**(有多少「來源說」其實來源沒說) /
Binding accuracy / Refusal accuracy / Trace completeness / Visual integrity。

**第一輪先量出實際基線,不預先聲稱通過率。** 但任何來源衍生的可見卡片若沒有
可追溯證據,應阻擋它以「已驗證來源結果」的身分發布。

---

## F · 既有 binder 的位置

不必丟棄,但降為 **legacy rule-based adapter**。它可以繼續處理已結構化、語義已
確認的候選內容,但**不能單獨承擔**全文結構理解、作者主張辨識、跨段落物件身份、
原始證據定位、數學證明或科學驗證。

```
Paper Parser → Source Anchors → Claims → Referents
             → Semantic Admission → Existing Binder/Dictionary → Renderer
```

新 PA 的輸出接入既有字典,**不另建一套平行的幾何語義**。

---

## G · 封存判準

> 真實論文輸入後,PCS 能夠說清楚自己讀到了什麼、沒讀到什麼、作者實際說了什麼、
> 哪些是 AI 的分析、哪些可以進入字典,以及畫面上的每一項結果來自哪一頁、
> 哪個證據。

三個不可合併的判決:

```
DOCUMENT PARSED        ≠  CLAIM UNDERSTOOD
CLAIM UNDERSTOOD       ≠  CLAIM VERIFIED
CLAIM VERIFIED IN SCOPE ≠  PAPER VALIDATED
```

以及 v0.1 立的第一條驗收公理:

```
PAPER READABLE ≠ PAPER UNDERSTOOD ≠ PAPER VERIFIED
```

> 這次最重要的交付,不是再增加測試數量,而是**第一次讓 PCS 面對一份它沒有替
> 自己寫好答案的真實論文**,並且能夠準確承認它在哪裡成功、在哪裡失敗。

---

## 我這邊的對照(Claude,封存時寫,未與 GPT 交換)

- **D13 是我的錯換來的,而且它的形式比我提的好。** 我提的是「VERIFY 必須跟
  production 走同一條路徑」;它寫成「測試替身可以隔離外部依賴,但不得省略會
  影響判決的 production transformation」,並且要求**標示測試覆蓋範圍**。前半
  允許合理的測試替身,後半堵住我這次的漏洞 —— 我不是用了替身,是**漏掉了一段
  會改變結論的轉換**。
- **它要求保留錯誤紀錄而不是刪掉**,這跟我已經做的一致(UNFROZEN 裡那段是
  「撤回」不是刪除)。
- **C1/C2 的兩個命名空間直接回答了我問的「會不會是第六種」:不會。** 而且它
  點名了最危險的那個誤譯:`PA_EXTRACTION_FAILED` → `SOURCE_SILENT`。那正是
  現在的 binder 最容易犯的 —— 它讀不到就當來源沒說。
- **F 把現有 binder 降級**,這一點要先跟 Alvin 確認再動,因為那是 17–24 一路
  用到現在的東西,雖然 GPT 說不必丟棄。

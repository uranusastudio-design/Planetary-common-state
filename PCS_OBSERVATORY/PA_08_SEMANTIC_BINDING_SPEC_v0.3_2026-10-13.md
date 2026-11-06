# PA-08 · SEMANTIC BINDING — 文字規格 v0.3

**狀態:PROPOSED / NOT FROZEN**
**來源:GPT,2026-10-13,回應 CR-01..04 + X-01 + W06 關閉後的請求**
**封存者:Claude。只有 Alvin 的明確裁定能把它改為 FROZEN。**

> 本文是 GPT 給出的文字規格,逐字封存於實作之前。老規矩:先文字、封存、
> 只用文字獨立實作、再交叉核對。本檔不得在實作過程中被回頭改寫以配合程式碼。

適用範圍:PA-07 → PA-08 → PA-09。

本規格不修改已凍結的 01–24 字典,不增加第六種來源歸因,不授權新幾何,
也不將 legacy trigger-word binder 升格為語義判定器。

> 依 Claude 回報,CR-01 至 CR-04、X-01、W06 已修正,3,059 項測試零失敗。
> 這是實作者提供的結果,尚非我獨立執行的驗收。

**先釐清:** PA-08 的任務是建立可追溯的語義對應,不是決定整篇論文是否正確,
也不是直接決定要畫什麼。PA-08 可以提出符合條件的字典候選;PA-09 才執行正式
admission。**兩者不可合併。**

---

## 0. 核心契約

PA-07 → Eligibility Gate → Referent/Claim Mapping → Dictionary Resolution
→ Capability Assessment → BindingRecord → PA-09

五條不變量:

- **SB-01** TERM_MATCH ≠ SEMANTIC_IDENTITY
- **SB-02** SEMANTIC_IDENTITY ≠ GEOMETRIC_PRIMITIVE
- **SB-03** DICTIONARY_MATCH ≠ BUILDABILITY
- **SB-04** BINDING_CANDIDATE ≠ ADMISSION
- **SB-05** ADMISSION ≠ SCIENTIFIC_VALIDATION

對於一個物件,PA-08 可以回報「符合 Vector Field 的語義」,但不能因此補出
定義域、座標、向量值、連續性或繪圖資料。

---

## 1. 上游消費資格

### 1.1 必須滿足的前置條件

| ID | 前置條件 | 未滿足時 |
|---|---|---|
| G01 | DocumentRecord 具有可追溯版本身份 | PA_BIND_DOCUMENT_UNRESOLVED |
| G02 | 涉及的 SourceSpan 可定位、未失效,且符合該操作要求的 anchor 品質 | PA_BIND_ANCHOR_UNRESOLVED |
| G03 | ClaimRecord 有合法來源身份及證據鏈 | PA_BIND_CLAIM_INELIGIBLE |
| G04 | ReferentRecord 具有可判定的身份或明確的未解決關係 | PA_BIND_REFERENT_UNRESOLVED |
| G05 | 上游依賴版本一致,沒有 stale evidence/check 被當成有效依據 | PA_BIND_STALE_DEPENDENCY |
| G06 | 所需的結構區域已解析,相關 coverage 可判定 | PA_BIND_COVERAGE_INSUFFICIENT |
| G07 | 沒有阻擋本次對應的 PA 狀態 | PA_BIND_UPSTREAM_BLOCKED |

**eligibility 是針對特定 claim、referent 與操作,不是要求整篇論文所有 PA 階段
都已完整完成。** 例如一篇論文的附錄 OCR 失敗,不必阻擋正文中已完整定位、
身份明確的向量定義;但也不能允許系統聲稱該向量已完成全文交叉確認。

### 1.2 上游狀態的處理

| 上游情況 | PA-08 行為 |
|---|---|
| PA_UNSUPPORTED_INPUT,相關內容無法取得 | BLOCK |
| PA_EXTRACTION_FAILED,影響目標證據 | BLOCK |
| PA_ANCHOR_UNRESOLVED,未達本次所需品質 | BLOCK |
| PA_CLAIM_UNRESOLVED,影響主張身份 | BLOCK |
| PA_REFERENT_AMBIGUOUS,影響物件身份 | BLOCK 合併或唯一綁定;允許保存候選 |
| PA_CHECK_INCONCLUSIVE | 不自動 BLOCK;只阻擋需要該檢查結論的操作 |
| PA_EVIDENCE_UNAVAILABLE | 阻擋依賴該證據的對應 |
| NOT_SETTLED | 不得視為已獲准或已被證實 |
| SOURCE_SILENT | 不能以缺失內容建立正面來源綁定 |
| DICTIONARY_LIMIT | 不得改選較方便的圖元繞過限制 |
| PCS integrity FAIL | 不得將失敗表示作為成功 binding 的證據 |

**NOT_SETTLED 不必抹除已確立的來源物件。** 如果來源明確定義一個向量,但某個
衍生操作尚未 settled,向量本身仍可保留候選;不允許的是把未決的衍生操作視為通過。

**scoped silence 只對其 question + scope 生效**,不得污染整份論文或所有 referent。

---

## 2. Claim / Referent 對應規則

### 2.1 兩種身份分開

ClaimRecord 回答:「來源主張什麼?」ReferentRecord 回答:「來源談的是哪個物件?」
兩者都必須保留,**不得將 claim 的文字直接當成物件身份**。

來源:「Let *u* be a velocity field on *D*.」可以建立:一個來源定義 claim;
一個 referent *u*;一個 domain referent *D*;一個關係 *u* defined on *D*。
只有在語義證據足夠時,才能提出 Vector Field 字典候選。
**這句話不授權生成任意向量箭頭、插值網格或流線。**

### 2.2 字典對應的必要檢查

| ID | 檢查 | 必須確認 |
|---|---|---|
| M01 | Term | 來源詞彙與候選字典條目的關係 |
| M02 | Semantic sense | 該詞在本段落中的實際數學／物理意義 |
| M03 | Referent identity | 指向的物件及其身份證據 |
| M04 | Structural requirements | 字典條目必要的語義結構是否成立 |
| M05 | Data presence | 所需資料是存在、缺少、未讀取還是不可用 |
| M06 | Completeness | 對應所需資訊是否足夠 |
| M07 | Representation requirements | 是否需要座標、基底、度量、投影、切片或時間參數 |
| M08 | Derived operation | 是否另需插值、梯度、積分、動畫或其他操作的授權 |

M01 不能代替 M02。M02 成功不能代替 M04。M04 成功不能代替 M05–M08。

### 2.3 不得跨越既有字典的五道門

IDENTITY → DATA_PRESENCE → COMPLETENESS → REPRESENTATION → DERIVED_OPERATION

PA-08 只負責**收集與對應**這五道門所需的證據,不自行替 PA-09 宣告全部通過。
**父物件已獲合法對應,不代表子操作獲准。** Vector Field 的身份成立、domain
samples 已知、interpolation 未獲授權 → 必須保留 Vector Field referent,
**不得因 interpolation 被拒絕而刪掉上游身份**。

---

## 3. 對應結果與 PA 命名空間

| 狀態 | 定義 |
|---|---|
| PA_BIND_CANDIDATE | 有可追溯的字典候選,尚未 admission |
| PA_BIND_MATCHED | 語義對應條件已滿足,但不代表可繪製 |
| PA_BIND_AMBIGUOUS | 多個候選無法可靠區分 |
| PA_BIND_NO_MATCH | 在指定字典版本與已檢查範圍內沒有合格語義對應 |
| PA_BIND_INSUFFICIENT_EVIDENCE | 證據不足,不能判斷是否對應 |
| PA_BIND_UPSTREAM_BLOCKED | 上游必要狀態不合格 |
| PA_BIND_STALE_DEPENDENCY | 對應依據已失效 |
| PA_BIND_TARGET_UNAVAILABLE | 字典條目或目標版本不可取得 |

這些是 PA 的處理結果,**不是新的來源拒絕歸因**。

**PA_BIND_NO_MATCH 不能自動轉成 DICTIONARY_LIMIT。** 「系統沒有找到對應」
可能是檢索失敗、候選生成不足或語義辨識不足,不代表字典真的沒有能力。

---

## 4. DICTIONARY_LIMIT 的正確證據方向

DICTIONARY_LIMIT 表示**已確立的來源需求,超出指定版本字典或表示系統的能力**。
它不是來源缺陷。因此至少需要兩端證據:

- **來源端:** 有合法 claim/referent,確定來源要求的是什麼。
- **目標端:** 有具體字典版本、目標條目或能力規格,能證明該需求不受支援。

用來支持 DICTIONARY_LIMIT 判決的限制證據**屬於目標端,不是來源缺陷證據**。

`TargetCapabilityEvidence` 應包含:`dictionaryVersion`、`targetEntryId` 或
`capabilityId`、`requiredCapability`、`supportedCapability`、`limitationReason`、
`targetEvidenceRef`、`assessmentVersion`。

- 若來源身份尚未確定,不能先宣稱 DICTIONARY_LIMIT。
- 若字典版本不可取得,也不能假裝已檢查後判定不支援。
- 若只是 binder 沒找到候選,應是 PA_BIND_NO_MATCH 或 PA_BIND_INSUFFICIENT_EVIDENCE。

**DICTIONARY_LIMIT 必須由實際的 target capability mismatch 支持,
而不是由 matcher failure 推出。**

---

## 5. BindingRecord 必備欄位

`bindingId` · `documentId` / `documentVersion` · `claimIds[]` · `referentIds[]` ·
`sourceSpanIds[]` · `sourceOrigin` · `semanticSense` · `candidateEntryIds[]` ·
`selectedEntryId`(未確立為 null) · `dictionaryVersion` · `mappingEvidence[]` ·
`requiredStructures[]` · `availableStructures[]` · `missingOrUnresolved[]` ·
`requestedOperations[]` · `bindingStatus`(PA_BIND_*) · `upstreamDependencies[]` ·
`targetCapabilityEvidence[]` · `createdBy` / `processorVersion` ·
`admissionStatus`(PA-09 前為 NOT_EVALUATED) ·
`representationIntegrity`(未呈現時為 NOT_EVALUATED)

`sourceOrigin` 必須對應各 claim 的實際身分;若來源與模型推論同時參與分析,
**不得用單一值抹除差異**,應保存逐項 provenance。

### BindingRecord 不得蘊含

來源主張為真 · 數學推導已驗證 · 實驗結果已重現 · 字典對應代表可繪製 ·
缺少的結構可以補造 · 所有衍生操作自動獲准 · 來源與 PCS 表示具有完全相同的身份 ·
已完成 production 驗收。

---

## 6. 收斂條件

- **BINDING_ACCOUNTED**:所有進入 PA-08 的候選都有明確結果,包括成功、歧義、
  證據不足、上游阻擋或無匹配。
- **BINDING_MATCHED**:個別候選達到語義對應條件。
- **ADMISSION_COMPLETE**:屬於 PA-09,**不得在 PA-08 宣告**。

階段結案要求:所有已提交候選均有可追溯的 BindingRecord 或明確阻擋紀錄 ·
每筆紀錄均能回到 claim、referent、source span 及其版本 ·
沒有從字串匹配直接升格為 semantic identity ·
沒有從 semantic match 直接升格為 geometry buildability ·
所有未決、缺失、失效及拒絕狀態均保留 ·
沒有任何 PA-08 結果直接產生 production geometry ·
114 項既有 binder 判定仍通過 regression ·
新增的負面證人必須能在 production 使用的 PA-07 → PA-08 路徑觸發。

**PA-08 結案不要求整篇論文完全可綁定。但必須明確列出哪些內容沒有進入候選集合,
不能只統計成功綁定的項目。**

---

## 7. 正負證人(第一輪必備 witness contract)

| ID | 正面證人 | 負面證人 |
|---|---|---|
| T01 | 有版本及有效錨點的 claim 可進候選 | 無來源錨點的 source claim 被阻擋 |
| T02 | 已確立 referent 身份可對應 | 同名但不同作用域的物件不得合併 |
| T03 | vector field 有足夠語義證據時可匹配 | 單靠字串 field 不得匹配 |
| T04 | 來源合法向量可建立語義對應 | 沒有 metric 不得推導 norm |
| T05 | 合法 samples 可保留 | samples 不得自動形成連續場 |
| T06 | 合法 4D state 可對應 | 四個座標不得自動被解釋成 spacetime |
| T07 | 明確 source time 可保留 | UI playback time 不得冒充 source time |
| T08 | 已定義 projection 可作候選 | 不得自行取前三維當來源 projection |
| T09 | 父物件合法綁定可保留 | 衍生操作被拒絕不得刪除父物件 |
| T10 | scoped silence 可限制特定問題 | 不能用 scoped silence 拒絕整份論文所有物件 |
| T11 | 真實 target capability mismatch 可支持 DICTIONARY_LIMIT | matcher 找不到字典條目不得宣稱 DICTIONARY_LIMIT |
| T12 | NOT_SETTLED 可保留未決候選 | 不得升格為 MATCHED、ADMITTED 或 PASS |
| T13 | PA-06 有效檢查可供指定操作引用 | stale check 不得授權操作 |
| T14 | 有完整來源鏈的 BindingRecord 可建立 | 缺少 provenance 不得生成已確認 binding |
| T15 | PA-08 完整記錄所有候選結果可結案 | 只記錄成功結果、漏掉失敗候選不得結案 |
| T16 | production 使用同一 binding pipeline 可通過 | 繞過 PA-07、直接以測試句子餵 legacy binder 不得宣稱端到端通過 |

每個 witness 都應記錄:觸發的實際函式及入口 · 預期結果 · 實際結果 ·
被阻擋或允許的確切操作 · 使用的文件／字典／處理器版本 · 是否為
production-equivalent path。

**負面證人必須真的能觸發守門規則,不能只測試一個從未被 production 呼叫的 helper。**

---

## 8. 對 legacy binder 的正式限制

Alvin 已裁定 legacy rule-based adapter 的定位。

**允許:** 依已解析文字產生候選字典條目 · 依既有規則進行初步分類 ·
提供可追溯的候選生成理由。

**禁止:** 以 trigger word 直接宣告 PA_BIND_MATCHED · 自動把沒有 span 的句子
升格為來源主張 · 自行合併 referent · 自行補出 geometry 所需資料 ·
跳過 PA-09 直接交給 renderer。

若現有 production 仍允許 legacy binder 直接生成圖,必須明確保留為**尚未遷移的
舊路徑**,不得將它算入新 Paper Analysis 的端到端驗收。

---

## 9. PA-08 對 PA-09 的唯一交付

可追溯、帶版本、保留未決與限制的 BindingRecord 集合。

PA-09 接收後才可依既有字典執行 IDENTITY → DATA_PRESENCE → COMPLETENESS →
REPRESENTATION → DERIVED_OPERATION。PA-09 **不得重新猜測 PA-08 沒有確認的語義**,
也不得用 renderer 的能力倒推來源身份。

---

## 10. 封存前必須回答的三個問題

1. PA-08 的實際入口是否由 Observatory 上傳論文後呼叫?若只是獨立測試檔案能跑,
   尚未符合 D13。
2. legacy binder 是否還存在直接通往 renderer 的路徑?若有,必須盤點並阻擋
   未經 admission 的新 Paper Analysis 內容。
3. BindingRecord 的 `selectedEntryId` 是否可能由 trigger word 單獨寫入?
   若可以,則整個 Semantic Binding Gate 形同虛設。

**這三項需要在真正的 production call graph 中驗證,而不是只靠模組單元測試。**

---

## 最終規格判決

**PA-08:PROPOSED / READY FOR INDEPENDENT IMPLEMENTATION / NOT FROZEN**

> 這一階段的成功不是「找到最多圖元」,而是**不把沒有證據的物件送進字典,
> 也不因為無法繪製而丟掉合法的來源身份**。

> DICTIONARY_LIMIT 是 PCS 目標能力的限制判決,不是來源犯錯;但這個判決必須
> 同時知道來源要求什麼,以及 PCS 的哪項能力確實不支援。

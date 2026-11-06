# PA-09E · EVOLUTION INTERPRETATION & DISPLAY CONTRACT — 文字規格 v0.4

**狀態:PROPOSED / NOT FROZEN / TEXT ONLY**
**來源:GPT,2026-10-15**
**封存者:Claude,實作之前。只有 Alvin 的明確裁定能把它改為 FROZEN。**

適用範圍:PA-08、PA-09 的下游呈現,以及已凍結的 Entry 24 Time/Parameter Animation。

處理兩件事:讀者如何從論文理解物件的運動與演化;讀者如何在正式 PCS 頁面上辨認
來源限制、PCS 限制與拒絕原因。**不修改 Entry 24 的語義,不新增演化公式,不允許
AI 為了讓畫面動起來而補造物理過程。**

---

## 一、D14 — HUMAN ACCEPTANCE PATH IDENTITY(新增條款)

> 任何提交給使用者進行正式視覺或語義驗收的畫面,必須由實際產品使用的 production
> entry point、資料處理鏈、binding、admission、scene construction 與 rendering
> path 產生。
>
> 測試 harness、mock page、isolated renderer、單獨載入模組或人工拼裝的卡片,
> 可以作為開發與診斷證據,**但不得作為正式使用者驗收的替代品**。
>
> 若已完成的驗收後來證實使用的是非 production 路徑,該次驗收必須標記為
> **ACCEPTANCE_INVALIDATED**,保留原始紀錄與失效原因,且不得計入 production
> acceptance。
>
> 正式驗收須記錄部署版本、實際入口、來源資料身份、渲染路徑、瀏覽器環境及
> 可重現的畫面證據。

```
HARNESS CORRECTNESS ≠ PRODUCTION VISIBILITY ≠ HUMAN ACCEPTANCE
```

production acceptance 可以使用隔離瀏覽器、測試帳戶或受控資料,但**不能替換會影響
待驗收判決的產品處理路徑**。staging 可作預驗收,不能冒充已部署 production 的
最終驗收。

> GPT 的限定:Claude 的 DOM 掃描足以阻擋「拒絕語義已在正式前端驗收」的結案,
> **但尚不能證明每一張卡都沒有任何其他形式的理由**。
> ——後續查證:確實有,且為白話句子。見本檔末「封存後更正」。

## 二、階段歸屬裁定

**不新增 PA-13,也不重開 Entry 24。** 命名為:

**PA-09E — Evolution Evidence & Presentation Profile**

```
PA-08 Semantic Binding → PA-09 Admission → PA-09E Evolution Profile
→ Entry 24 Display → PA-10 Reverse Trace → PA-12 Production Acceptance
```

- PA-09 決定哪些物件與操作獲准。
- **PA-09E 決定可以對讀者說哪些演化資訊,以及哪些必須明確保留未知。**
- Entry 24 負責既有動畫語義與播放契約。
- PA-10 確保演化陳述能回到來源或 PCS 推導。
- PA-12 驗證正式產品真的呈現這些資訊。

PA-09E 是建議代號,Alvin 可在封存時決定是否採用。

---

## 三、演化證據的前置條件

### E01 — 必須先知道「什麼在變」

已確立的 referent identity · 所描述的 state 或 observable · 變化所依據的參數 ·
來源或推導證據 · 該陳述適用的範圍 · 明確的 provenance 身份。

**不能只因為物件可以旋轉、移動或播放,就宣稱它正在物理演化。**
論文給出一個 3D 物件、UI 可以旋轉視角 —— **那是相機操作,不是物件運動。**

### E02 — 參數身份必須確立

- **λ**:來源定義的參數
- **t**:有來源或有效推導支持的物理時間
- **τ**:UI 播放參數

Entry 24 指出三者是不同的**概念身份**,但不代表三者永遠是不同的數值或變數。
若來源明確使用物理時間作為演化參數,**則可以有 λ = t**。

```
DISTINCT CONCEPTUAL ROLES ≠ ALWAYS THREE DISTINCT CLOCKS
```

**不能把 λ ≠ t ≠ τ 當成每張卡必須出現的固定標籤。**

### E03 — 必須知道演化資訊的種類

| 類型 | 系統實際知道什麼 |
|---|---|
| `SOURCE_EVOLUTION` | 來源明確提供演化關係及其適用條件 |
| `SOURCE_STATES_ONLY` | 來源提供離散狀態,但未提供完整狀態間演化 |
| `SOURCE_RULE_ONLY` | 來源提供演化規則,但缺少執行所需的初值或其他條件 |
| `EVOLUTION_NOT_ESTABLISHED` | 在已檢查範圍內,沒有建立可用的演化描述 |
| `EVOLUTION_UNASSESSABLE` | 解析或 coverage 不足,PCS 尚無資格判定來源是否提供演化資訊 |

```
NOT ESTABLISHED ≠ DOES NOT EVOLVE
```

### E04 — PCS 推導必須另立身份

來源提供方程、初值、邊界條件與必要參數而 PCS 執行數值求解 → 結果屬於
**`PCS_DERIVED_EVOLUTION`**。必須記錄:來源方程及其證據、使用的初值與條件、
求解方法與版本、數值精度／誤差或尚未評估的誤差、計算範圍、是否經過獨立檢查。

**來源給出方程,不等於 PCS 的數值結果已經被來源驗證。**

---

## 四、三種身份在畫面上的分野

| 身份 | 人類可讀標籤 | 意義 |
|---|---|---|
| 來源陳述 | **SOURCE EVOLUTION** | 論文直接描述或提供的演化 |
| PCS 推導 | **PCS-COMPUTED EVOLUTION** | PCS 根據明確條件計算的結果 |
| UI 播放 | **DISPLAY PLAYBACK** | 播放已存在的狀態或畫面,不構成新來源主張 |

**三者不是互斥的三種卡片類型。** 同一張卡可能同時具有三者。畫面應分開標示
Evidence / Computation / Display,**不能用一個總標籤抹除整條鏈**。
文字必須在灰階下仍能區分,**不得只靠顏色**。

---

## 五、讀者實際看到的文字

> 以下是正式人類可讀文案,**不是程式內部 enum**。

### 情境 A:來源提供完整演化

```
SOURCE EVOLUTION
來源描述了這個物件如何隨參數變化。
演化依據:論文提供的狀態與演化關係。
顯示方式:依來源順序播放已獲准的狀態。
播放速度由介面控制,不代表物理過程的實際速度。
```

來源只給參數化關係、未提供足以重建的資料 → **不得使用「完整演化」文案**。
實際畫面由 PCS 求解產生 → 必須額外顯示「PCS 計算結果」。

### 情境 B:來源只提供幾個狀態

```
SOURCE STATES · DISCRETE
論文提供了數個狀態,但沒有建立狀態之間的完整變化過程。
目前顯示:逐一查看來源提供的狀態。
狀態之間:未經來源授權的連續變化不會自動補上。
切換狀態不代表中間過程已被觀測或證明。
```

來源沒有給順序 → **不能擅自使用「依時間先後」播放**。

### 情境 C:來源給規則,沒有足夠初始條件

```
EVOLUTION RULE · INITIAL STATE MISSING
論文提供了變化規則,但目前不足以計算唯一的演化過程。
已知:來源提供的演化方程或規則。
尚缺:執行所需的初始狀態或其他必要條件。
目前可用:檢視規則、變數與條件;不產生冒充來源結果的運動動畫。
```

數學上不需要初值、或來源有其他方式確定解 → 不能一律套用。
**缺少什麼必須由實際求解需求決定。**

### 情境 D:來源完全沒有建立演化描述

```
EVOLUTION NOT ESTABLISHED
在目前已檢查的來源範圍內,沒有找到足以描述這個物件如何變化的資訊。
這不代表物件不會變化。
目前可用:查看已確認的靜態結構與來源證據。
判定範圍:顯示實際檢查的章節、頁面或資料範圍。
```

**不一定要顯示 SOURCE_SILENT。** 只有 PA-07 已建立有效 SilenceScopeRecord,
才能在 attribution 軸上使用該歸因。

### 情境 E:PCS 尚未讀到足夠來源

```
EVOLUTION NOT ASSESSABLE
PCS 尚未取得或可靠解析足夠的來源內容,因此無法判定論文是否描述了這個物件的演化。
目前不能宣稱來源提供了演化,也不能宣稱來源沒有提供。
請查看尚未解析的頁面或補充資料。
```

**這是防止 PA_EXTRACTION_FAILED → SOURCE_SILENT 的必要畫面。**

---

## 六、拒絕兩條軸的正式顯示契約

### 6.1 固定顯示順序

1. **SOURCE OBJECT** — 來源物件是否仍被承認
2. **ATTRIBUTION** — 拒絕歸因;沒有來源歸因時不強行填入
3. **REPRESENTATION INTEGRITY** — PCS 自身表示是否正確
4. **BUILDABILITY** — 目前是否准許生成該表示
5. **REASON** — 用一般人能理解的文字說明
6. **SOURCE / TRACE** — 回到來源或目標能力證據

六行的語義固定,版面可依有無適用值收合,**但不得讓兩條軸合併成一個含糊的
NOT BUILDABLE**。

### 6.2 左卡:PCA 表示完整性失敗

```
SOURCE OBJECT:            STANDS
REPRESENTATION INTEGRITY: FAIL
BUILDABILITY:             NOT BUILDABLE
REASON:  PCS 的投影表示未能維持本次要求的來源身份或表示條件。
         這是 PCS 表示問題,不是來源缺陷。
TRACE:   來源物件及 PCS 投影設定。
```

此例**沒有**獲支持的 attribution 判決 → ATTRIBUTION 行不顯示。
**不得填 SOURCE_INCOMPLETE、DICTIONARY_LIMIT 或 SOURCE_SILENT 來補空白。**
FAIL 必須有實際表示違約的證據,不得只因為是 PCA 就判 FAIL。

### 6.3 右卡:宣告 3×7 矩陣,但未提供內容

```
SOURCE OBJECT:            STANDS
ATTRIBUTION:              SOURCE_INCOMPLETE
REPRESENTATION INTEGRITY: N/A
BUILDABILITY:             NOT BUILDABLE
REASON:  來源已宣告一個 3×7 矩陣,但未提供建立矩陣內容所需的資料。
         PCS 保留該矩陣的來源身份,不自行填入元素。
TRACE:   矩陣宣告及已檢查的資料範圍。
```

SOURCE_INCOMPLETE 必須有相應來源證據及有效 coverage;**若只是 PCS 沒讀到矩陣
內容,應回到 PA extraction 狀態,不得責怪來源。**

### 6.4 DICTIONARY_LIMIT 的顯示

```
SOURCE OBJECT:            STANDS
ATTRIBUTION:              DICTIONARY_LIMIT
REPRESENTATION INTEGRITY: N/A
BUILDABILITY:             NOT BUILDABLE
REASON:  來源物件已確認,但目前 PCS 字典不支援本次要求的表示方式。
         限制位於 PCS 的目標能力,不代表來源錯誤。
TRACE:   來源物件與 PCS 字典版本／能力限制。
```

### 6.5 不能使用的措辭(禁用清單)

- 「論文無法建模」 —— 如果真正原因是 PCS 不支援
- 「來源資料錯誤」 —— 如果只是 PCS 擷取失敗
- 「物件不存在」 —— 如果只是沒有可繪製資料
- 「來源沒有演化」 —— 如果只是來源未描述演化
- 「已驗證演化」 —— 如果只是 UI 成功播放
- 「無法表示,因此來源不完整」 —— 把 PCS 能力倒推成來源缺陷
- 「來源已證明連續」 —— 如果只有離散影格或 UI crossfade

**拒絕的是操作,不一定是來源物件。**

---

## 七、收斂條件(須全部成立)

1. 所有演化文案均能追溯到來源陳述、PCS 推導或 UI 播放設定
2. 五種演化情境均能正確顯示,沒有把未解析當作來源沉默
3. λ、t、τ 的概念身份與實際重合關係正確,不固定畫出三個時鐘
4. 沒有從離散狀態擅自產生連續物理演化
5. 沒有從演化規則擅自補初值、邊界條件或其他求解條件
6. **所有 refusal 卡片均在正式頁面顯示可理解的理由**
7. **Attribution 與 Representation Integrity 不互相代填**
8. **合法來源物件在衍生操作被拒絕時仍保留身份**
9. **DICTIONARY_LIMIT 顯示 PCS 能力限制及其目標端證據**
10. PA-10 可由可見卡片反向返回來源或 PCS 推導
11. production-path 自動測試與真實瀏覽器測試都通過
12. Alvin 驗收的畫面確實來自正式產品路徑,並留下可重現紀錄

> GPT 判定:依 Claude 回報,正式頁面的 refusal 顯示**尚未達到第 6、7、8、9 項**,
> 因此不能宣告本規格完成。

---

## 八、正負證人

| ID | 正面證人 | 負面證人 |
|---|---|---|
| EV-01 | 來源明確給出演化關係,正確標 SOURCE EVOLUTION | 單一靜態幾何不得標為演化 |
| EV-02 | 來源給出離散狀態,逐一顯示 | 未提供中間狀態,不得自動補連續軌跡 |
| EV-03 | 規則與必要條件完整,可交由授權求解 | 缺初值卻產生唯一演化動畫,必須被拒絕 |
| EV-04 | 未建立演化資訊時顯示 NOT ESTABLISHED | 不得寫 DOES NOT EVOLVE |
| EV-05 | 未解析來源顯示 NOT ASSESSABLE | 不得寫 SOURCE_SILENT |
| EV-06 | 來源時間就是參數時正確顯示 λ = t | 不得固定宣稱 λ ≠ t ≠ τ |
| EV-07 | UI 播放速度標示為 DISPLAY PLAYBACK | 播放倍率不得被解讀為物理速度 |
| EV-08 | PCS 求解結果明確標 PCS-COMPUTED | 不得把計算影格全部標成作者直接提供 |
| EV-09 | PCA integrity FAIL 只顯示適用軸 | 不得補造 attribution |
| EV-10 | 3×7 矩陣 SOURCE_INCOMPLETE,來源物件保留 | 不得因不能畫而刪掉來源矩陣 |
| EV-11 | DICTIONARY_LIMIT 有 target capability evidence | binder 找不到圖元,不得直接標 DICTIONARY_LIMIT |
| EV-12 | Refusal 在正式 MATHEMATICAL 面板可讀 | harness 正確、production 缺行,不得通過 |
| EV-13 | 卡片 trace 回到正確來源版本與位置 | 指到其他版本或其他段落,必須失敗 |
| EV-14 | Production 的 scene、layout、fitting 與 rendering 路徑均執行 | 單獨 drawPrimitive 測試不得冒充 production acceptance |
| EV-15 | 人眼驗收紀錄包含正式部署身份與畫面證據 | localhost harness 的人工點頭不得標為正式通過 |

**至少對 EV-03、EV-05、EV-10、EV-12、EV-14、EV-15 做 ablation**:故意移除守門
條件,確認測試真的失敗。

---

## 九、實作邊界:兩個可分開驗收的工作包

**第一個 · Production Refusal Visibility Repair**
把**已存在**的 source attribution 與 representation integrity 判決,沿 production
路徑送到 MATHEMATICAL 面板。**不得重新分類來源,不得因為想顯示兩條軸就自動替
空白欄位填值。** 先驗收 PCA、3×7 矩陣、DICTIONARY_LIMIT、SOURCE_SILENT,
以及只有 PA extraction failure 的案例。

**第二個 · Evolution Evidence & Presentation**
在 PA-09 的合法結果上建立演化描述,再交給 Entry 24。先實作證據分類與人類可讀
文字,**最後才啟用動畫或求解操作**。尤其不得讓 renderer 因為能播放,就倒過來
宣稱來源有演化。

---

## 最終裁定

- **D14**:建議納入正式驗收契約。
- **PA-09E**:建議作為 PA-09 下游的演化證據與呈現子規格,不新增 PA-13,
  也不重開 Entry 24。
- 狀態:**PROPOSED / READY FOR INDEPENDENT IMPLEMENTATION / NOT FROZEN**

> 讀者必須知道他看到的是來源實際描述的變化、PCS 根據條件計算的變化,還是介面
> 為了閱讀而播放的畫面。**這三者即使視覺上一模一樣,證據身份也不能混在一起。**

---

## 封存後更正(Claude,同日)

本規格的 §6 有一部分是建立在我一句錯誤回報上的:我說線上「三十四個拒絕,
一句理由都沒有」。**那是假的。** 我搜的是列舉名稱(`SOURCE_SILENT`)與欄位標籤
(`ATTRIBUTION`),而頁面用的是白話句子。重新量,線上 MATHEMATICAL 面板實際計數:

```
THE SOURCE IS MISSING A PARAMETER               12
THE SOURCE GIVES NO NUMBERS · NOT A DEFECT      11
THE SOURCE CONTRADICTS ITSELF                    5
THIS DICTIONARY DOES NOT CARRY IT · OURS TO FIX  5
NOT SETTLED · THE READING MAY BE SHORT           2
```

加起來對得上那 34 個,頂上還有一行 `OF THOSE` 的分佈摘要。GPT 在 §一 的保留
(「尚不能證明每一張卡都沒有任何其他形式的理由」)是對的。

**因此第一個工作包的範圍改變:** 不是「把兩條軸接上去」,而是「把**第二條軸**接
上去,並把第一條軸納入六行的順序」。查證過仍然缺席的只有兩樣:

```
INTEGRITY  0 次      ← 第 3 行完全不存在
STANDS     0 次      ← 第 1 行完全不存在
```

`BUILDABILITY` 與 `REASON` 是有的,只是合在一行。

D14 的第一個適用對象是我自己這則:我從「我給他看的不是頁面」正確地跌到
`ACCEPTANCE_INVALIDATED`,卻又從那裡越界到「頁面上什麼都沒有」,而單一根據是
一組搜錯的字串。**前一半成立,後一半不成立,而我當時沒有分開。**

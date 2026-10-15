# PCS Scientific Visualization — Primitive Viewer Integration Contract v0.5

**狀態:PROPOSED / NOT FROZEN / TEXT ONLY**
**來源:GPT,2026-10-15** · **封存者:Claude,實作之前。**

適用範圍:Paper Analysis Research Card → Primitive Registry → Primitive Viewer
→ Parameter Interaction → Export。

不修改既有 01–24 字典的數學語義,不解除 PA-09 admission,不新增 PA-13。

> 起因:Alvin 指出 Autodesk 影片 §2 裡的圖元檢視器(STATUS / DEFINITION /
> 參數滑桿 / TIME DOMAIN / PLAYBACK)**PCS 的使用者用不到**。查證:那是二十個
> 早已上線的獨立頁面,`pcs-primitive-registry.js` 每條都寫著 `preview:`,
> 而 `index.html` 連到它們的連結數量是 **0**。

---

## 一、四項裁定

**裁定 1 · 既有檢視器保留為字典標本,另開受控的論文參數模式。**
不能把 `primitive-trajectory.html` 直接當成「論文軌跡檢視器」。兩種模式:

- **DICTIONARY SPECIMEN** — 字典條目本身的解析標本
- **SOURCE-BOUND VIEW** — 來源身份、參數、表示與操作均獲准時,論文資料所約束的表示

兩者可用同一套 renderer,但**必須有不同的資料身份、狀態與輸出紀錄**。

**裁定 2 · 先接字典標本的入口,再開放論文參數模式。**
這樣研究者先用得到那二十個檢視器,而不會因為功能接通就把標本誤認為來源物件。

**裁定 3 · RESET 是返回來源基準的操作,不是證據清洗。**
使用者改過參數後,即使手動調回原值,仍須保留曾經操作的紀錄。但
「目前數值是否等於來源」與「本階段是否曾修改」**必須分成兩個判斷**。

**裁定 4 · 兩套文字語言不應競爭。**
正式資料欄位保留 `SOURCE OBJECT` / `REPRESENTATION INTEGRITY`;
人類可讀群組標題採用 `THE SOURCE'S PART` / `PCS'S OWN PART`。
前者是判決名稱,後者是讀者理解的分類。**必須確立唯一的語義來源。**

---

## 二、卡片到檢視器:證據鏈契約

### V01 — Viewer link is not source evidence

從 Research Card 點擊一個字典圖元,只能建立:

```
Research Card → Dictionary Entry → Viewer
```

**它不表示:** 論文已提供該圖元的全部參數 · 檢視器中的形狀來自論文 ·
字典標本與來源物件數學等價 · 論文已驗證該圖元 · 檢視器中的運動來自觀測資料。

建議入口文字:**`Open dictionary specimen`**
輔助說明:「查看 PCS 字典中此類幾何結構的可操作標本。**標本數值不取自這篇論文。**」

> 即使 PA-09 拒絕來源表示,只要候選字典身份足夠明確,仍可允許讀者開啟字典標本
> 作為教學或比較用途。**但不得把它標成來源結果。**

### V02 — Source-bound view requires a new binding

必須有獨立的 **`ViewerBindingRecord`**,不能只含一個 primitiveId。至少需要:

原始 BindingRecord 身份與版本 · PA-09 admission 判決 · 字典條目與版本 ·
來源 referent 與 claim 身份 · 來源參數及其原始證據 · 參數名稱/單位/型別/定義域/
必要條件 · 字典參數與來源參數之間的對應 · renderer 使用的轉換或座標系統 ·
來源基準狀態 · 允許的互動範圍 · 禁止的衍生操作 · viewer 版本及可追溯依賴。

> **來源參數與檢視器參數名稱相同,不等於語義相同。** 來源中的 *t* 可能是物理時間,
> 檢視器中的 t 也可能只是曲線參數。**必須確認角色,不能靠名稱自動對應。**

---

## 三、兩種模式的能力與代價

| | Dictionary Specimen | Source-Bound View |
|---|---|---|
| 主要目的 | 理解字典能力 | 檢視來源約束的表示 |
| 參數來源 | PCS 標本設定 | 經確認的論文資料 |
| 能否調整滑桿 | 可以 | 在授權範圍內可以 |
| 是否代表論文物件 | **否** | 僅代表已獲准的表示 |
| 是否需要完整來源參數 | 不需要 | 需要本次操作所必需的參數 |
| 是否可用於驗證論文 | 不能單獨作為驗證 | 可輔助檢查,不等於驗證完成 |
| 主要成本 | 身份隔離與清楚標示 | 參數對應、單位、版本、操作、回溯及匯出證據 |

> **不建議把二十個現有檢視器一次改造成可接受任意論文參數的通用求解器。**
> 第一階段只建立安全入口與標本身份;第二階段再依各條目明確支援的參數能力,
> 逐一開放 Source-Bound View。

---

## 四、守門條件

### V03 — Source-Bound Admission Gate

**「允許開啟字典標本」與「允許以來源數值建立檢視器」不能共用一個布林值。**

| 情況 | Dictionary Specimen | Source-Bound View |
|---|---|---|
| 合法來源物件,參數完整 | 可開啟 | 可依操作授權 |
| 參數不全 | 可開啟,標本身份清楚 | 拒絕需要缺失參數的操作 |
| DICTIONARY_LIMIT | 若有合適標本,可供比較 | 拒絕不受支援的表示 |
| UNATTRIBUTED / NOT_SETTLED | 可在不冒充來源的前提下查看候選標本 | 不得當作已確認來源對應 |
| SOURCE_SILENT | 可查看標本 | **不得用來源未提供的值填入** |
| SOURCE_INCOMPLETE | 可查看標本 | 視缺失是否為必要輸入而拒絕 |
| PA_EXTRACTION_FAILED | 可獨立查看標本 | **不得把未抽取當成來源不存在** |
| PCS integrity FAIL | 可查看獨立字典標本 | 拒絕已知失真的來源表示 |
| 來源與 viewer 參數語義不一致 | 可查看標本 | 拒絕來源綁定 |

> `SOURCE_SILENT` 只能使用已確認的 scope。不能因為某段落沒有參數,就斷言全文沒有。

### V04 — 被拒絕時的讀者畫面

**拒絕 Source-Bound View 不應把整個檢視器隱藏。**

```
SOURCE-BOUND VIEW NOT AVAILABLE
目前無法使用這篇論文的資料建立此圖元。
缺少必要的初始位置及速度。PCS 不會替論文填入數值。

[ View dictionary specimen ]
改為查看 PCS 自己的解析標本;其中的數值不是論文數值。
```

- `DICTIONARY_LIMIT` → 「PCS 目前的字典或檢視器不支援此表示。**這是工具能力限制,
  不代表論文錯誤。**」
- `NOT_SETTLED` → 「目前尚未確立來源物件與此圖元的語義對應,因此**不能把標本視為
  論文結果**。」

**不能用「來源錯誤」作為所有拒絕的共同文案。**

---

## 五、畫面身份

### V05 — Identity must survive visual similarity

每個檢視器**頂部固定顯示目前模式**。

**模式 A · 字典標本**
```
DICTIONARY SPECIMEN
PCS 字典解析標本 · 非論文觀測資料
SOURCE LINK:  Related research card only
PARAMETERS:   PCS example values
VALIDATION:   Dictionary specimen acceptance only
```
`FROZEN v1.0 · ACCEPTED` 可保留,但**必須說明它是字典條目或標本的驗收狀態,
不是論文研究結論的驗證狀態**。

**模式 B · 來源綁定**
```
SOURCE-BOUND VIEW
論文來源約束的數學表示
SOURCE:         文件版本及對應段落
PARAMETERS:     Source values
REPRESENTATION: PCS viewer, admitted scope only
VALIDATION:     顯示本次實際完成的檢查
```
**不得只因為使用了論文數值,就標為 OBSERVATION-DERIVED。**

> 兩種模式應以**固定文字及清楚的版面位置**區分;**顏色只能輔助,不得作為唯一身份訊號。**

---

## 六、滑桿操作:來源基準、當前狀態與歷史

> 這是本規格最重要的新部分。

### V06 — Source Baseline is immutable

成功建立 Source-Bound View 時,產生**不可變**的 `SourceBaselineRecord`:

`baselineId` · `documentVersion` · `sourceSpanIds` · `referentId` ·
`dictionaryEntryId` · `viewerVersion` · `sourceParameterValues` · `units` ·
`parameterMapping` · `transformVersion` · `baselineHash`

> 若論文有多組實驗條件或多個初始狀態,應建立**不同的具名 baseline**,
> 不得擅自混成一組。

### V07 — Slider interaction creates a parameter variant

使用者修改參數時,**不得覆寫 `SourceBaselineRecord`**。應建立
`ParameterVariantRecord`:

`variantId` · `parentBaselineId` · `changedParameters` ·
`currentParameterValues` · `changeSequence` · `operationTimestamp` ·
`viewerVersion` · `renderConfiguration` · `variantHash`

證據身份為 **`USER-MODIFIED PARAMETER VARIANT`**,不是 `SOURCE EXTRACTED`、
不是 `SOURCE OBSERVED`、不是 `SOURCE VERIFIED`、不是原論文參數。

> 滑桿改動只代表使用者要求 PCS 以不同參數呈現。涉及數值求解時另需記錄計算方法
> 與檢查狀態;**不能把所有滑桿改動都稱為科學推導。**

---

## 七、RESET 與「現在在哪裡」

> Alvin 的提案,GPT 接受並長成三個維度。

**7.1 當前數值身份** — `AT SOURCE VALUES` / `MOVED FROM SOURCE`
(描述**現在的數值**)

**7.2 操作歷史身份** — `UNMODIFIED SESSION` / `MODIFIED SESSION`
(描述**怎麼來到現在**,即使已恢復原值)

**7.3 返回方式** — `RESET TO SOURCE VALUES`:恢復所有可調參數到指定 baseline ·
保留操作歷史 · 不改寫 baseline · 不清除已建立的 variant provenance。

**裁定:** 使用者手動拉回原值時,數值狀態是 `AT SOURCE VALUES`,歷史狀態仍是
`MODIFIED SESSION`。**不能強迫二選一,因為兩者回答不同問題。**

```
CURRENT VALUES:  AT SOURCE VALUES
SESSION HISTORY: MODIFIED · RETURNED TO SOURCE
CHANGES:         Parameter A: 2 → 5 → 2
RESET:           Source baseline restored
```

> 這不算過度紀錄;但不需要永久保存每一個滑桿滑動的每個像素事件。保留有意義的
> 參數變更、最終狀態與必要的重現資訊,避免高頻事件造成無限制的日誌膨脹。

---

## 八、匯出與截圖

### V08 — Export Provenance Must Travel With Artifact

任何正式匯出的圖片、影片或圖表必須保留:檢視模式 · 字典條目與版本 ·
來源文件身份及版本 · baseline 或 variant 身份 · 當前參數與來源基準的差異 ·
表示或計算方法 · 驗證狀態 · 非來源觀測的必要聲明。

修改過的 Source-Bound View,**圖片本身必須有可見文字**:

```
USER-MODIFIED VARIANT · NOT SOURCE VALUES
```

**不能只把 provenance 放進 PNG metadata 或另一個 JSON** —— 圖片被複製、裁切或
貼入簡報後 metadata 可能消失。

**技術邊界(明確承認):** PCS 保證自己正式匯出的 artifact 帶 provenance,
**不能保證**使用者用作業系統截圖工具裁切或移除文字後資訊仍存在。
能做的是:畫面內固定顯示身份 · 修改後的參數差異靠近可視化主體 ·
正式匯出時烙入影像或影片 · 另提供機器可讀 manifest。
**不得宣稱能阻止所有外部截圖失去來源資訊。**

---

## 九、收斂條件 — 分兩次驗收

### Phase A — Dictionary Viewer Connection

- Registry 中有 `preview` 的條目,Research Card 能開啟**正確**檢視器
- 開啟時固定標示 `DICTIONARY SPECIMEN`
- **不帶入論文參數**
- 不暗示標本就是來源物件
- 原有 `FROZEN` 與 `DEFINITION` 的意義保持不變
- production 路徑可由 Research Card 實際點擊進入
- 返回 Research Card 後保留正確上下文
- D14 真實瀏覽器驗收通過

### Phase B — Source-Bound Viewer

- 所有來源參數有合法證據與映射
- PA-09 admission 及必要操作授權通過
- 不足條件時正確拒絕,並提供字典標本作為獨立替代
- `SourceBaselineRecord` 不可被滑桿修改
- 修改參數建立可追溯 variant
- 當前數值身份與歷史身份獨立顯示
- RESET 正確恢復指定來源 baseline
- 來源與修改後的圖形即使外觀相同,仍可由文字區分
- 正式匯出包含可見 provenance
- production browser 完成端到端測試

**Phase A 通過不等於 Phase B 通過。**

---

## 十、正負證人

| ID | 正面證人 | 負面證人 |
|---|---|---|
| PV-01 | Research Card 依 registry 開啟正確標本 | 錯誤 primitive 或錯誤 viewer 不得通過 |
| PV-02 | 標本清楚顯示 PCS example values | 不得標成論文來源值 |
| PV-03 | Source-Bound 有完整來源參數及 admission | 缺必要參數不得進入來源模式 |
| PV-04 | DICTIONARY_LIMIT 有 target capability evidence | 不得以另一個看似相近圖元繞過 |
| PV-05 | NOT_SETTLED 可查看獨立標本 | 不得建立已確認來源綁定 |
| PV-06 | SOURCE_SILENT 只作用於已證明的範圍 | 未讀取頁面不得當作來源沉默 |
| PV-07 | 有效 baseline 不可變 | 拉滑桿不得覆寫來源數值 |
| PV-08 | 修改參數建立 variant | 修改後不得仍標為 SOURCE VALUES |
| PV-09 | 手動調回原值,CURRENT 為 AT SOURCE VALUES,HISTORY 為 MODIFIED | 不得清除操作歷史 |
| PV-10 | RESET 恢復所有相關來源值 | 只恢復部分參數卻宣稱完成不得通過 |
| PV-11 | 正式匯出有可見 variant provenance | 只寫 metadata、圖片上沒有身份不得通過 |
| PV-12 | 外觀相同的標本與來源表示仍可區分 | 只靠形狀或顏色區分不得通過 |
| PV-13 | Entry 24 正確區分來源參數、物理時間與播放時間 | 不得因滑桿變化就宣稱物理演化 |
| PV-14 | 來源物件在表示拒絕後仍保留身份 | 不得因 NOT BUILDABLE 刪除 referent |
| PV-15 | 從 production index.html 實際進入 viewer | 只測 localhost harness 不得算 D14 通過 |
| PV-16 | 匯出可回查來源版本、baseline、variant、viewer 版本 | 缺少任一必要依賴卻宣稱可重現不得通過 |

---

## 十一、顯示語言的最後裁定

```
THE SOURCE'S PART     ← 白話群組標題
  SOURCE OBJECT、來源證據、來源缺漏、attribution

PCS'S OWN PART        ← 白話群組標題
  REPRESENTATION INTEGRITY、buildability、字典限制、viewer 狀態
```

兩個群組是白話標題,底下的正式判決欄位維持機器可檢驗的穩定名稱。
**不得讓這兩個群組各自擁有獨立的判決邏輯 —— 它們只能讀取同一組 canonical records。**

> 這樣 Entry 24 的白話精神可以保留,也不需要犧牲剛完成的雙軸顯示契約。

---

## 最終裁定

**先完成 Phase A**:把已存在的二十個字典檢視器安全接到 PCS Research Card。
**不要立刻讓所有 viewer 接受論文參數。** 之後再按條目能力逐步實作 Phase B。

> **同一個形狀,可以有不同的證據身份;同一組數值,也可以有不同的操作歷史。**

> 而 Alvin 要的 RESET,真正完整的形式不是只有一顆按鈕,而是:
> **知道來源在哪裡、知道自己現在在哪裡、知道如何回去,也知道自己曾經離開過。**

以上仍是待 Alvin 封存的文字規格,不能視為已完成實作或 production 驗收。

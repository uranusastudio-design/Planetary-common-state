# 整合任務 · Scientific Evolution Player

**狀態:整合定義 / 未實作 / 等 Alvin 裁定分級衝突**
**整合對象:Alvin 的 Evolution Player 簡報 × GPT v0.4 / v0.5 / v0.6 × 已完成的 PA-09E**

> 寫這份是因為額度快用完。下一個窗從這裡開始,不必重讀整條對話。

---

## 一、一句話

簡報要的是**讓研究者看見一個數學結構在指定條件下如何變化**,而且第一句就點名了
它最怕的事:

> **Do not confuse camera movement, parameter changes, and physical time evolution.**

三方混淆。我已經做完的部分守住了後兩個,**第一個完全沒碰**。

---

## 二、簡報 × 現況對照

### 對得上的(已完成,部分已上線)

| 簡報要求 | 已有 | 位置 |
|---|---|---|
| Parameter Sweep 模式 | `LEVEL_1_SPECIMEN_SWEEP` · `SPECIMEN PARAMETER SWEEP` | `pcs-viewer-capability.js` |
| 說明不必然是物理時間 | `timeAxis` / `physicalTimeClaimed` / `sourceEvolutionClaimed` | 同上 |
| Model Time Evolution,條件不足就停用並說明 | `LEVEL_2` + 八種 `BOUND_REFUSAL`,每種說清楚缺什麼、誰的限制 | `pcs-source-bound-view.js` |
| Reset | `resetToSource()` · 保留歷史 · 不改寫 baseline | 同上 |
| Source equation and provenance | `SourceBaselineRecord` · 卡片 span · `exportProvenance()` | 同上 |
| Visualization classification | 四種播放身份 + 四個正交呈現欄位 | `pcs-figure-verdict.js` |
| 正式介面驗收(非 harness) | D14 · 已走兩輪 | `PA_09E_..._v0.4` |
| 不得宣稱構成證明 | 各模組 `does_not_imply`,測試抓得到 | 全部 |

### 缺的三塊

**1. 播放器 UI 本身 —— 一個控制項都沒建。**

```
Play / Pause · Reset · Prev / Next frame · Timeline slider
Playback speed · Current parameter or time value
```

我做的是**決定要不要給播放器**的那一層(`playbackOffer()`)。
17 個檢視器裡只有 `primitive-trajectory.html` 原本就有播放。

**2. Camera Orbit —— 完全沒編碼。** ← 最重要的缺口

簡報把它列為**第一模式**,而我的能力清單把相機當成範圍外。
GPT 在 v0.4 的 **E01** 講過:

> 論文給出一個 3D 物件,UI 可以旋轉視角。**這是相機操作,不是物件運動。**

而它是三者裡**最容易騙到人的**:拖曳視角會讓畫面上所有東西一起動,
跟演化在視覺上無法區分。簡報也指定了一條我沒有的驗收:

> Verify that playback **changes the intended state**, rather than merely moving the camera.

**3. 示範素材與七步工作流。**
Unified Field、三篇千禧年、Hilbert 23 —— **一篇都沒跑過現在的 binder**。
七步裡做到第 4 步一半(開得了可視化,但只是字典標本)。

---

## 三、必須先裁定的衝突

**簡報的三模式讀起來是「每個物件都有播放器,只是選模式」。
我的能力清單說 17 個裡有 5 個一個播放鍵都不該有。**

具體撞點(Alvin 自己指的那一頁):

```
POINT_CLOUD   3 個滑桿,全部是 DISPLAY_SETTING
              n(畫幾個點) · size(標記大小) · alpha(不透明度)
              order: NONE   level: LEVEL_0_NONE
```

照簡報,它會拿到 Parameter Sweep,掃這三個 →
**點會長大、變多,看起來很像演化,而點雲根本沒有順序。**

GPT 的裁定:那最多叫 `DISPLAY SETTING PREVIEW`,**不能叫演化**。

**這一題我不自己決定。** 兩種可能的解法:

- **A.** 播放器永遠有,但模式按能力開關;Level 0 的物件只開 Camera Orbit,
  並顯示 `PLAYBACK NOT IMPLEMENTED` 或「此條目沒有可播放的順序」。
- **B.** Level 0 的物件完全不出現播放器,只有相機。

我傾向 **A** —— 它同時滿足簡報的「每個物件都有播放器」與清單的「不給它時間軸」,
而且讓讀者**看見邊界在哪**,而不是看見一個空白。
但這要 Alvin 或 GPT 點頭。

---

## 四、四種身份(整合後的最終詞彙)

簡報三模式 + GPT v0.6 四標籤,合併成一套:

| 模式 | 畫面標籤 | 動的是什麼 | 誰的 |
|---|---|---|---|
| Camera Orbit | `CAMERA ORBIT · OBJECT UNCHANGED` | 視角 | 讀者的眼睛 |
| Parameter Sweep(標本) | `SPECIMEN PARAMETER SWEEP` | 字典標本的參數 | PCS |
| Parameter Sweep(路徑) | `PARAMETRIC PATH PLAYBACK` | 沿曲線/流線的位置 | 字典的結構 |
| Model Time Evolution(來源狀態) | `SOURCE STATE PLAYBACK` | 論文給的狀態序列 | 來源 |
| Model Time Evolution(PCS 求解) | `PCS-COMPUTED EVOLUTION` | PCS 依條件算出的狀態 | PCS |

**五種,不是三種。** 因為 Parameter Sweep 與 Model Time Evolution 各自有兩種身份,
而它們的證據來源不同。

**沒有任何一種可以在畫面上只靠顏色區分**(GPT v0.5 §V05)。

---

## 五、執行順序(下一個窗從這裡開始)

1. **裁定上面第三節的 A/B。** 未裁定前不要動播放器 UI。
2. **把 Camera Orbit 編碼進能力清單** —— 它是第四種參數角色
   (`CAMERA_CONTROL`),而且是唯一一種**所有 17 個檢視器都有**的。
   加負面證人:相機動了,物件的 hash 不變。
3. **ISOSURFACE 的 Level 1** —— 掃 isovalue 是走過同一個場的一族等值面,
   是真的數學掃描。`point_cloud` 當負面證人。
4. Phase B 接到檢視器(先決定哪些條目的參數能力足夠)。
5. 八欄 Research Card(建在已驗收的判決資料上)。
6. 示範素材:三組論文用現在的 binder 重新分析。

**每一步都會改到畫面,所以照推送規則 C:我做完 commit,推由 Alvin。**

---

## 六、現在的狀態

| 項目 | 狀態 |
|---|---|
| Phase A 連線 + 橫幅 | **已上線 · D14 走過** |
| 雙軸顯示 | **已上線 · D14 走過** |
| Phase B 資料契約 | 完成 · 未接線 · **未推送** |
| 播放能力清單(55 滑桿 / 17 條目) | 完成 · 未接線 · **未推送** |
| Camera Orbit 編碼 | **未開始** |
| 播放器 UI | **未開始** |
| 三組示範論文 | **未開始** |

**3140 測試,0 失敗,1 skipped。**

等推:`1caf04cb`(含 Phase B 模組 + 符記重鑄 + 工作日誌)。

---

> **拒絕不是研究流程的終點;它應該指出研究尚未跨越的邊界。** — GPT

---

# 追加 · Manual Research Input Extension(2026-10-16,Alvin)

> 第二份簡報。**不是修改上面,是加一整條入口。** 下一個窗把兩份當一份讀。

## A、最大的改變:兩個入口,不是一個

```
A. Paper Analysis Mode     上傳/選論文 → 抽結構 → 檢視方程 → 生成可視化
B. Manual Research Input   研究者直接輸入自己的資料、方程、參數、初始條件
                           ——— 不需要任何論文 ———
```

**兩者接同一套可視化與演化引擎。**

### 這對已完成的部分造成什麼

**整條證據鏈都是繞著「一篇論文」建的。** `SOURCE_EVIDENCE` / `MODEL_INFERENCE` /
`PCS_REPRESENTATION` 三種身分、五種來源歸因、PA-01..08 的 span 與 claim ——
全部預設有一份文件可以指回去。

**手動輸入沒有文件、沒有 span、沒有歸因可言。**
不能說來源沉默或自相矛盾,**因為根本沒有來源**。

具體撞點:

```js
sourceBaseline({ documentId, documentVersion, sourceSpanIds, ... })
// ↑ 手動輸入三個都沒有。sufficient 會是 false,而那是錯的判斷 ——
//   它不是「證據不足」,它是「這條路不走證據鏈」。
```

**不得**替手動輸入捏造 documentId。需要的是一個**平行的身分**,
例如 `UserInputBaseline`,或在 baseline 上加 `origin` 欄位把兩條路分開。
**這一題下一個窗要先解,否則 Phase B 會被硬塞成不是它的形狀。**

## B、六種科學完整性標籤(簡報 §7)

```
OBSERVED DATA                  實際觀測
USER-SUPPLIED DATA             ← 新的。研究者自己輸入的
ANALYTIC SPECIMEN              字典標本(已有)
PARAMETER SWEEP                參數掃描(已有)
MODEL SIMULATION               PCS 跑求解器的結果
UNKNOWN / INSUFFICIENT EVIDENCE
```

> **Do not label user-entered values as independently verified observations.**

`USER-SUPPLIED DATA` 是**第三條軸**(前兩條:來源歸因、PCS 表示完整性)。
它跟 `CONTENT ORIGIN` 的四個正交欄位要對齊,**不能各開一套**。

## C、PCS 第一次真的要跑求解器

`MODEL SIMULATION` 不只是標籤 —— 簡報 §4 要求:

> Numerically evolve a defined model using specified **equations, initial conditions,
> time steps, and solver settings**.

這讓兩條既有規則第一次真正承重:

- **D03** 模型推論 ≠ 實驗觀測 —— 現在螢幕上真的會有求解器算出來的東西
- **V07** 滑桿改動若涉及數值求解,**另需記錄計算方法與檢查狀態**;
  不能把所有滑桿改動都稱為科學推導

§6 的可重現清單要全部進記錄:原始輸入 · 方程與參數 · 單位與座標系 ·
初始與邊界條件 · **求解器與版本** · 時間步長與設定 · **警告、數值誤差與限制**。

> A saved simulation should be reproducible **subject to documented numerical and
> platform limitations.** ← 這句話本身要寫進畫面,不能只寫在文件裡。

## D、輸入驗證(簡報 §2)

```
維度 · 單位 · 缺值 · 必要條件  ——  在 simulation 之前驗
```

> **Do not silently invent missing measurements.**

這跟 D01(不替來源補初始條件)是同一條規則換一個主語:
**現在要補的對象從「論文」變成「使用者自己」**,而使用者更容易希望你補。

## E、又一次「16」

簡報 §3 再次寫 `16-primitive dictionary`。**實際是 24 個條目,其中 17 個有檢視器。**
GPT v0.5 已裁定正式名稱為 `PCS Scientific Visualization Dictionary — Entries 01–24`,
且不得宣稱 24 個都能以同一方式動畫化。

## F、驗收變成兩條工作流(簡報 §8)

```
Workflow A:  Paper → Analysis → Geometry → Supported Evolution
Workflow B:  Manual Data → Equation / Model → Geometry → Supported Evolution
```

兩條都要走**正式 Observatory 介面**,並測:無效輸入 · 缺條件 · 單位 ·
確定性重播 · 不支援的模型。

---

## 整合後的待辦(取代上面第五節)

1. **裁定 A/B**(Level 0 物件要不要有播放器外殼)— 未解
2. **裁定手動輸入的身分**:`UserInputBaseline` 平行身分,還是 baseline 加
   `origin` 欄位 — **新,且擋著 Phase B**
3. **Camera Orbit 編成第四種參數角色** — 17 個檢視器全部都有,目前一個字都沒說它
4. ISOSURFACE 的 Level 1(掃 isovalue),`point_cloud` 當負面證人
5. 六種完整性標籤與既有四個正交欄位對齊
6. 手動輸入的驗證層(維度/單位/缺值/必要條件),**不補任何缺值**
7. 求解器與可重現記錄(含警告與數值誤差)
8. 播放器 UI(Play/Pause/Reset/Prev/Next/Timeline/Speed/可編輯參數與範圍/
   時間步長與時長/匯出設定與結果)
9. 兩條工作流各自的 D14 驗收
10. 三組示範論文用現在的 binder 重新分析

**前三項是裁定,不是實作。沒裁定之前動後面七項會做錯形狀。**

---

## 一句話總結這次追加

> 原本的問題是:**論文說了什麼,PCS 能不能誠實地畫。**
> 追加之後是:**研究者自己帶資料來,PCS 能不能誠實地算、誠實地畫,
> 並且說清楚哪些是他輸入的、哪些是 PCS 算的、哪些根本還不知道。**

那條「不得把使用者輸入的值標成獨立驗證過的觀測」,
跟「不得把 PCS 的推導標成作者的主張」是同一條規則,換了一個主語。

---

# 追加二 · Formula & Model Explorer v0.7(2026-10-16,Alvin)

> 第三份簡報。Alvin 自己的話說得最清楚:
>
> 「使用者不一定要丟論文。也許我輸入了牛頓的公式、愛因斯坦的公式,我直接把公式丟進去,
> 找對應的東西就好。**因為那些公式是本來就存在的東西。**」

## A、這一份撞到我自己寫死的一條規則

`pcs-paper-mathematics.js` 裡有這個,而且它**丟錯**:

```js
export function meaningFromShape(expression) {
  throw new TypeError(
    `the shape of "${expression}" does not give its meaning · `
    + "F = ma in shape is not a paper about Newtonian mechanics, "
    + "and four symbols in a row are not a 4-vector · read what the paper defines",
  );
}
```

**那句話裡的 `F = ma`,就是這份簡報的第三個範例輸入。**
加上 D04:「不准用公式外形判定物理身份」。

### 但 Alvin 的理由讓這不是矛盾

他說的是 **「那些公式是本來就存在的東西」** —— 關鍵不在形狀,在**它有沒有出處**。

```
從形狀推出意義        ← 禁止。meaningFromShape() 繼續丟錯,Explorer 永遠不呼叫它
對照既有參考並引用      ← 允許。這不是推論,是查出處
```

**分界線:語法 PCS 可以讀,意義 PCS 必須引用。**

- 讀出 `∂_μ A_ν − ∂_ν A_μ` 有兩個反對稱的偏導項 → **語法**,PCS 讀得了
- 說「這是電磁場強度張量」→ **意義**,必須指向一份具名、可查的參考,否則就是推論

所以 Explorer 需要一份**帶引用的參考語料**,而不在語料裡的一律標成
`MODEL_INFERENCE`,並說清楚它是 PCS 的猜測。

### 那兩個 Yang–Mills 範例正是這條規則的考題

```
F_{μν} = ∂_μ A_ν − ∂_ν A_μ                    ← 無對易子
F_{μν} = ∂_μ A_ν − ∂_ν A_μ + [A_μ, A_ν]       ← 多了 [A_μ, A_ν]
```

簡報要求:**explain differences, not merely match keywords。**

差別在那個對易子項 —— 這是**結構差異,PCS 讀得出來**。
而「第一個是 abelian、第二個是 non-abelian / Yang–Mills」是**對應關係**,
要引用,不能從「它看起來像」推。

**兩者都做得到,但必須分開標示,而且第二個要說出引用的是什麼。**

## B、第三種輸入身分

簡報指定 `USER_PROVIDED_EXPRESSION`,而現在總共三條入口各有身分:

```
論文分析      SOURCE_EVIDENCE          有文件、有 span、有五種歸因
手動資料輸入   USER-SUPPLIED DATA       無文件,是使用者自己的量測
公式輸入      USER_PROVIDED_EXPRESSION  無文件,而且不是他的 —— 是既有知識
```

第三種最特別:**它既不是來源也不是使用者的資料。** 它是對既有數學的一次引用,
所以對應結果應該帶 `ESTABLISHED_REFERENCE`(有引用)或 `MODEL_INFERENCE`(沒有),
**兩者不能混成一個「找到了」**。

## C、可重用模組(簡報要求的 integration points)

已有、可直接接的:

| 模組 | 在 Explorer 的角色 |
|---|---|
| `pcs-paper-mathematics.js` | `symbolRecord` · `formulaInspection`(四欄不是四級)· `mathCheck` · `dimensionalCheck` |
| `pcs-paper-claims.js` | `CLAIM_TYPE` 八種 · `ORIGIN` 三種 · `POLARITY` / `MODALITY` |
| `pcs-paper-binding.js` | PA-08 的 M01–M08 八個對應檢查 · `PA_BIND_*` 八種結果 |
| `pcs-figure-verdict.js` | 六行判決 + 四個正交呈現欄位 |
| `pcs-specimen-link.js` | 卡片 → 字典標本(Phase A,已上線) |
| `pcs-viewer-capability.js` | 55 滑桿 / 17 檢視器的能力分級 |
| `pcs-source-bound-view.js` | baseline / variant / RESET / 匯出 provenance |

**關鍵:PA-08 的 M01 就是「Term」,M02 是「Semantic sense」,而規則寫著
M01 不能代替 M02。** 那正是 Explorer 的核心 —— 關鍵字對上不等於語義對上。
這一層不用重做。

需要新建的:

1. 數學輸入區(LaTeX + 純文字),保留原始輸入
2. 符號 / 運算子 / 變數 / 結構 / 已述條件的**語法**解析
3. **帶引用的參考語料** ← 新,而且是整件事的重心
4. 對應候選 + 差異說明的 Research Card

## D、簡報自己列的約束,與既有規則對齊

| 簡報 | 既有 |
|---|---|
| Do not treat user input as verified source evidence | 三條入口三種身分(上面 §B) |
| Do not invent initial conditions, parameters, or physical evolution | D01 · V03 的八種拒絕 |
| Do not claim mathematical equivalence from visual similarity | D04 · `meaningFromShape()` 丟錯 |
| Preserve D07, D13, D14 | 已實作,D14 走過兩輪 |
| Do not introduce new source-attribution categories | 五種不變;`PA_BIND_*` 與呈現欄位各自獨立 |
| **24-entry dictionary** | ✓ 這份終於寫對了(前兩份寫 16) |

## E、實作順序(簡報指定,照辦)

> First inspect existing reusable modules and report the integration points.
> Then implement **the smallest functional path**:
> `Input → Analysis → Research Card → Dictionary Specimen`
> Do not begin generalized equation solving, source-bound simulation, or new animation engines.

**最小路徑的終點是 Dictionary Specimen —— 那條線 Phase A 已經接好了。**
所以 Explorer 要做的是前半段:輸入 → 分析 → 卡片,然後接上既有的那條線。

驗收:四個範例公式 + 一個格式錯誤 + 一個不支援的結構 + 一個缺條件的輸入,
走正式 production 路徑(D14)。

---

## 三份簡報整合後的裁定清單

**裁定(擋著實作):**

1. **A/B** — Level 0 物件要不要有播放器外殼
2. **手動輸入的身分** — `UserInputBaseline` 平行身分,還是 baseline 加 `origin`
3. **Camera Orbit** 編成第四種參數角色
4. **參考語料的來源與引用格式** ← 新。Explorer 的「對應」要引用什麼?
   是手動建立的對照表,還是別的?**沒有這個,Explorer 只能做語法解析。**

**實作(裁定後):**

5. Explorer 的最小路徑:輸入 → 語法解析 → Research Card → 既有標本連結
6. ISOSURFACE 的 Level 1
7. 六種完整性標籤與四個正交欄位對齊
8. 手動輸入的驗證層(不補任何缺值)
9. 求解器與可重現記錄
10. 播放器 UI
11. 三條工作流各自的 D14 驗收
12. 三組示範論文重新分析

**第 4 項是這份追加帶來的,而且它決定 Explorer 能不能回答 Alvin 真正問的那句
「對應了什麼?」—— 沒有引用,PCS 只能說「它有一個對易子項」,說不出
「所以它是 Yang–Mills」。**

---

## 一句話

> 三份簡報合起來,PCS 要回答的是同一個問題在三種來源下的版本:
>
> **這個東西是什麼,我憑什麼這樣說,以及我哪裡還不知道。**
>
> 論文給的、使用者量的、數學本來就有的 —— 三種憑據,三種說法,
> **不能混成一句「找到了」。**

---

# 追加二之二 · v0.7 第二版比對(2026-10-16,Alvin)

> 同名,**內容變大**。逐項比對後的差異如下。

## A、狀態變了

```
前一版:  PROPOSED / NOT FROZEN
         「First inspect existing reusable modules and report the integration points」
         最小路徑:Input → Analysis → Research Card → Dictionary Specimen

這一版:  Implementation authorized; specification not yet frozen
         八項實作,含一個全新模式
```

**實作授權了,規格仍未凍結。** 但第 4 題裁定(參考語料與引用格式)還沒解 —— 見下面 §E。

## B、全新:Mathematical Gap Mapping(§8)

> identifies **the specific unresolved step** and suggests **conditions or
> counterexamples worth examining**.

這是整個專案裡**風險最高的一個功能**,原因不在技術:

把它用在 Alvin 自己的三篇千禧年論文上,一個標籤沒貼對,
它讀起來就會變成「**PCS 找到了黎曼猜想的缺口**」。

簡報自己立了三條口號擋這件事,**全部是新的**:

```
STRUCTURAL MATCH ≠ MATHEMATICAL EQUIVALENCE
VISUALIZATION ≠ PROOF
NARROWING ≠ SOLVING
```

而且目標段落自己寫死了:

> The purpose is **structural correspondence and research narrowing**,
> not automatically solving mathematical problems.

### 它的證據身分是第四種

```
SOURCE_EVIDENCE            論文說的
USER-SUPPLIED DATA         使用者量的
USER_PROVIDED_EXPRESSION   既有數學,他引用的
PCS 建議的缺口與反例        ← 全部是 PCS 自己想的
```

第四種**沒有任何外部憑據**。它必須嚴格是 `MODEL_INFERENCE`,
而且**不能長得像結果**。

### 好消息:機器已經有了

PA-06 的 `openQuestion()` 就是為這件事做的:

```js
line: `${subject} is unresolved${why} · a check elsewhere on this formula
       does not settle it`
answered: false
paStatus: PA_CHECK_INCONCLUSIVE
```

**「指出某一步未解決」已經可以表達,而且它跟通過的檢查並存不互相覆寫**
(那是 CR-03 修掉的事)。Gap Mapping 要做的是**把那一步變成使用者可讀的敘述**,
不是重建判定邏輯。

## C、新增的輸入型態

```
前一版: LaTeX + plain text
這一版: LaTeX + mathematical notation + plain-language models
         + unresolved mathematical conditions
```

新範例,而且它不是公式:

```
Given A and B, under what conditions does C follow?
```

**這是自然語言的數學缺口。** 它沒有符號可解析,
所以前一版那套「語法 PCS 讀,意義 PCS 引用」的分界在這裡不適用 ——
**沒有語法可讀。** 這一類只能走 Gap Mapping,而且全程是 `MODEL_INFERENCE`。

## D、驗收變成四個獨立狀態

> Report **implemented, tested, deployed, and human-accepted** states separately.

這跟 D14 一致,但更細。往後報告要四欄,不能合併:

| 狀態 | 意思 |
|---|---|
| implemented | 程式寫完 |
| tested | 測試綠 |
| deployed | 線上真的有 |
| human-accepted | **Alvin 看過並說通過** |

(這幾天的教訓:前三個全綠而第四個沒發生,是最容易誤報的組合。)

另外新增一條驗收,前一版沒有:

> 7. **Return to their input and continue narrowing the same mathematical gap.**

**這代表輸入是有狀態的,不是一次性查詢。** 使用者要能回到同一個缺口繼續縮小範圍 ——
那需要保存輸入、保存分析、保存他走過哪些分支。

## E、裁定清單更新

**原第 4 題仍未解,而且現在更關鍵:**

4. **參考語料的來源與引用格式** — 沒有它,Explorer 只能做語法解析

**新增:**

5. **Gap Mapping 的建議從哪來,以及怎麼標才不會讀成結果。**
   PCS 建議「試試這個反例」,憑什麼?如果憑的是模型推論,
   那它跟 D09(不准把 AI 補的推導寫成作者主張)是同一條規則的延伸 ——
   **現在作者是使用者本人,而他會更想相信那個建議。**

   具體要裁定的:
   - 建議是否必須引用既有文獻中的反例類型,還是允許 PCS 自己構造?
   - 若允許構造,畫面上怎麼寫才不會讓讀者以為那是一個已知的反例?

**這一題不解,Gap Mapping 不能動。** 其餘七項(輸入、語法解析、Research Card、
接既有標本連結)不受它擋。

---

## 三份簡報 + 一次改版,整合後的最終清單

### 裁定(五題)

1. **A/B** — Level 0 物件要不要有播放器外殼
2. **手動輸入的身分** — 平行 baseline 還是 `origin` 欄位
3. **Camera Orbit** — 編成第四種參數角色
4. **參考語料與引用格式** — 擋著「對應了什麼」
5. **Gap Mapping 的建議憑據與標示** — 擋著 §8,**風險最高**

### 可以現在做(不被任何裁定擋)

6. **Explorer 最小路徑**:輸入區(LaTeX/notation/自然語言)
   → 保留 `USER_PROVIDED_EXPRESSION`
   → **語法**解析(符號、運算子、變數、結構、已述條件)
   → Research Card
   → 接 Phase A 已上線的標本連結
7. 四個範例公式 + 一個格式錯誤 + 一個不支援結構 + 一個缺條件 的負面證人
8. ISOSURFACE 的 Level 1
9. 六種完整性標籤與四個正交欄位對齊

### 裁定後

10. 參考語料與對應候選(第 4 題)
11. Gap Mapping(第 5 題)
12. 手動資料輸入與驗證層(第 2 題)
13. 求解器與可重現記錄
14. 播放器 UI 與 Camera Orbit(第 1、3 題)
15. 三條工作流各自的 D14
16. 三組示範論文重新分析

---

## 比對後最重要的一句

前一版問的是:**這條公式對應了什麼?**
這一版多問了:**這個缺口卡在哪一步,下一步該檢查什麼?**

第一個問題有可能靠引用回答。
**第二個問題沒有任何外部憑據可引用 —— 答案只能是 PCS 自己的推論,
而使用者會最想相信它。**

> `NARROWING ≠ SOLVING` 這條口號不是裝飾。
> 它是整個 Gap Mapping 模式唯一的護欄。


---

# 進度更新 · 2026-10-19

## 已完成並上線

**Formula & Model Explorer 最小路徑** —— `index.html` 的 `PCS PAPERS` 上方。
線上七個案例實測,禁用詞(Maxwell / Yang / Mills / abelian / electromagnetic
/ gauge)**七張卡全部 0 次**。D14 走過,截圖留存。

```
輸入 → USER_PROVIDED_EXPRESSION → 語法 → Research Card → Phase A 標本連結
```

## 第 3 題裁定:不需要裁定了

**Camera Orbit** 原本列為待裁定,但 Alvin 的簡報自己定義了它
(`Camera Orbit: Change viewpoint only`),所以直接實作:

- `PARAM_ROLE.CAMERA_CONTROL` —— 第四種參數角色
- `CAMERA` 宣告一次,17 個檢視器全部適用
- `playbackOffer()` 在**有播放與無播放兩條路**上都附帶相機
  —— 一個沒有播放的檢視器仍然有視角可動,不說的話讀者會以為什麼都不能做,
  然後他拖了視角,不知道動的是什麼

**驗收(簡報指定的那條):**

```
orbitCamera × 12 次  → 相機變了 · 物件 JSON 一字未改 · 同一個物件
sphere r=1 → r=2    → 物件真的變了
```

兩個並排才有意義:**掃描會改變物件,相機不會。** 這就是
「verify that playback changes the intended state, rather than merely moving
the camera」。

## 裁定清單剩四題

1. ~~A/B — Level 0 播放器外殼~~ ← 仍未解
2. 手動輸入的身分 — 平行 baseline 還是 `origin` 欄位
3. ~~Camera Orbit~~ **已做**
4. 參考語料與引用格式 — 擋著「對應了什麼」
5. Gap Mapping 的建議憑據與標示 — 擋著 §8

**實際剩:1、2、4、5。**

## Level 1 掃描 · 已實作(ISOSURFACE 起)

`pcs-sweep-controller.js` —— 一條 transport:`◀ PLAY ▶ RESET` + 時間軸 + 速率。

**它驅動的是頁面自己的滑桿**(設值 + 派送 `input`),頁面自己的 `draw()`
原封不動跑。證人驗到 `drawCount` 真的加一。**沒有重寫任何凍結的幾何、
renderer 或方程** —— 掃描若自己重畫一遍,同一個東西就會有兩張可能不一致的圖。

### 三件它拒絕成為的

**不是掃到 range input 就給。** `sweepPlan()` 問的是能力清單,不是頁面。
point cloud 有三個 range input,回 `available: false`。

**不是時間。** 標籤 `SPECIMEN PARAMETER SWEEP`,速率寫明是畫面更新速率。
禁止出現 `SOURCE EVOLUTION` / `PCS-COMPUTED`,有證人。

**它的 RESET 不是 Phase B 的 RESET。**

```
resetKind: "SPECIMEN_BASELINE_RESET"   isSourceReset: false
iso = 3  →  RESET  →  iso = 1
AT SPECIMEN BASELINE · MODIFIED SESSION    ← 動過的事實留著
```

標本重設回到「這次造訪時的值」,來源重設回到「論文的值」(PV-12)。

### 長得出 transport 的 / 長不出的

```
有:SPHERE ELLIPSOID CUBOID CYLINDER CONE CURVE SURFACE SOLID REGION
    ISOSURFACE TRAJECTORY            (12)
無:POINT_CLOUD MESH VECTOR VECTOR_FIELD POINT_STATE_4D   (5)
```

無的那五個仍然有相機,而且畫面會說是哪一種缺口
(`PLAYBACK NOT IMPLEMENTED` 或「此條目沒有可播放的順序」)。

### 一個回歸證人被我自己觸發,並且改強了

橫幅那包留下的「凍結頁面只能多一行」在掃描控制器加第二行時開火。
**正確地開火。** 修法不是把 byte 上限調大 —— 那會順便放進不相干的行 ——
而是改成**列出允許新增哪幾行**,並加一條不依賴舊快照的檢查:
**凍結檢視器只能載入那兩個宣告過的 PCS script,多一個就點名。**

Ablation:塞一個 `pcs-primitive-scene.js` 進去 →
`primitive-sphere.html loads pcs-primitive-scene.js, which is not a declared addition`

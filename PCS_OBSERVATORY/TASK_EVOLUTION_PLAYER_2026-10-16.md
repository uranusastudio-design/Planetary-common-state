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

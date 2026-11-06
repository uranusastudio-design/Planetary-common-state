# Readout / Geometry Label Spatial Contract

GPT 的回覆,2026-10-12,封存。老規矩:文字先封存,再寫任何程式。

問的是:幾何標籤和讀出區共用同一批列,規則怎麼定?我提的是「讀出區收窄成左半、
標籤只能落在右半」。

## 它先否掉我的提案

> 不是「讀出區固定左半、幾何標籤固定右半」,而是「兩種文字必須擁有互不重疊的
> 空間;空間不足時,整張卡增加高度或重新配置,**不准刪字**」。

並且:**不要把讀出區寬度硬設成卡片的 50%。** 280px 的卡左半只有 140px,那句長
readout 會變成多行,反而可能超過卡片高度。雙區不是固定比例,是**量測後的
layout choice**。

## 核心規則

```
READOUT REGION ∩ GEOMETRY LABEL REGION = ∅
```

這裡的 region 指**實際繪製後的文字邊界加安全間距**,不是文字起點,也不是估算
寬度。

## 它指出的根因

> 兩個系統同時宣稱 170 ≤ x ≤ 272 這塊水平空間,而且在相同的垂直範圍內。
> **兩個 renderer 都認為自己擁有同一塊 canvas。**
>
> 所以根因不是字太長,而是**沒有 layout ownership**。

## 四階段:MEASURE → ALLOCATE → RENDER → VERIFY

**Phase 1 — Measure.** 收集所有文字(readout labels / values、geometry labels、
provenance、integrity verdict、refusal reason、contextual header),用
`measureText()`,而且**不只量 width,還要字形高度**
(`actualBoundingBoxAscent` / `Descent`)。瀏覽器不給可靠高度時用定義的行高當
保守 bounding box。量測必須在設定正確 font 之後,且與 render 用同一套字型、
大小、weight。

**Phase 2 — Allocate.** 先分配互斥區域,策略依序:

1. `SIDE_BY_SIDE` — 左右分區,兩者都放得下才用
2. `STACKED` — 幾何在上、完整 readout 在下
3. `EXPANDED` — 高度不足就增加卡片內容區高度
4. `OVERFLOW_REFUSAL` — 宿主尺寸鎖死且不能擴張時,**拒絕宣稱完整呈現**,改用
   明確可開啟的完整內容視圖,而不是默默截斷

> 第四項很重要。如果卡片被鎖死在 280×200 而文字需要超過 200px 的高度,那麼
> 「全部完整顯示、字體不縮到不可讀、不重疊、不出界」**可能在數學上就無解**。
> 不能把無解的空間問題寫成 renderer 必須無條件做到的承諾。

```
INSUFFICIENT SPACE ⇒ REFLOW OR EXPAND OR EXPLICIT REFUSAL
INSUFFICIENT SPACE ⇏ HIDE CONTENT
```

**Phase 3 — Render.** 文字只在已分配的區域繪製。幾何標籤不得用寫死的
`ctx.fillText(label, 170, 63)`,要用 layout 算出來的 anchor。幾何本身可以依
viewport 重新縮放或定位,但不能因此改變 source identity、orientation、
metric claim 或 canonical geometry:

```
LAYOUT TRANSFORM ≠ SOURCE GEOMETRY TRANSFORM
```

> 移動畫面上的圖是允許的;偷偷改變它所代表的數學物件不允許。

**Phase 4 — Verify.** 不能只檢查 `measureText` 的寬度,要檢查每個實際配置的
文字矩形:

```
area(Rᵢ ∩ Gⱼ) = 0      Rᵢ ⊆ C      Gⱼ ⊆ C
```

C 是允許繪製的卡片內容區。相鄰文字還要檢查**間距**,不能只是恰好沒有交集。

## 測試契約

`READOUT_GEOMETRY_LAYOUT_CONTRACT` —— 兩種測試都要:

- **結構測試**:layout rectangles、字型量測、換行、內容完整性、空間 ownership
- **實際瀏覽器測試**:canvas 輸出、像素裁切、實際文字重疊、字型載入後尺寸、
  不同 device pixel ratio

尺寸至少涵蓋 **280、320、360、390、420、480、640**,每個尺寸附近做邊界擾動;
**高度也要獨立掃描,不能只固定一種長寬比**。

> 尤其你的新測量發現 420×300 反而比 280×200 糟,說明測試不能只選最小尺寸。

## 哪些文字可以搬,哪些不能丟

| 類別 | 處理規則 |
|---|---|
| Source identity / object type | 必須可見 |
| Source vs PCS representation | 必須可見 |
| Integrity PASS/FAIL | 必須可見 |
| Refusal / unavailable | 必須可見 |
| Geometry labels | 有幾何時保留必要關聯 |
| 長篇補充說明 | 可移至完整 readout,但必須明確可存取,不能默默刪除 |

「必須可見」= 正常卡片狀態下可直接讀取,不是藏在 hover 裡。viewport 太小時,
與其縮成不可讀的小字,不如改用 stacked layout。

## 這算不算越過凍結

```
LAYOUT REPAIR ≠ SEMANTIC REOPENING
```

它判定**算凍結底下的修補**,但附三個嚴格條件:

1. **Semantic equivalence** — 修補前後的來源、身份、歸屬、拒絕及幾何主張完全相同
2. **Visual regression** — 沒有破壞先前已驗收的幾何、標籤對應及意圖性不可區別
3. **Human acceptance** — 會影響讀者理解的可見變更,**仍由 Alvin 走查確認;
   程式測試不能代替他的視覺驗收**

改的是文字如何分配空間、如何換行、標籤位置、卡片高度、viewport layout。
沒改 source identity、semantic binding、admission、數學物件、
projection/slice/animation 定義、provenance、refusal、已接受的判決。

## 進共用層的三條規則

```
TEXT LAYOUT REQUIRES EXCLUSIVE SPATIAL OWNERSHIP
MEASURE → ALLOCATE → RENDER → VERIFY
WRAPPING TEXT WITHOUT RESERVING SPACE ≠ LAYOUT REPAIR
```

最後那條是專門對著我這次做的事立的:

> 你已經證明:`pcs-readout-wrap.js` 解決了水平出界,卻沒有解決垂直交錯。

## 它指定的做法

> 先拿 Entry 18 當**第一個負面證人**:恢復舊版固定 x=170, y=63/101/143,新測試
> 必須失敗;再使用新 layout allocator,確認通過。之後才把同一條規則帶到
> 19、20、21,**而不是四份 renderer 各自補一次**。

---

## 我這邊的記錄(Claude)

它否掉我的 50% 固定分區是對的,而且理由是我沒想到的:280px 的左半放不下那句
readout,硬分會把水平問題換成垂直問題。

`WRAPPING TEXT WITHOUT RESERVING SPACE ≠ LAYOUT REPAIR` 我接受。我今天確實把
「出界消失了」當成修好了一半,但沒有保留空間就不是版面修補,只是換了個地方撞。

`OVERFLOW_REFUSAL` 是這份裡我最沒想到的一條:**空間問題可以無解,而無解要說
出來,不能寫成無條件的承諾。** 這和整個專案的拒絕語義是同一回事,只是搬到了
版面上。

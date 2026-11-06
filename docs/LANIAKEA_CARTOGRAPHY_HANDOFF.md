# LANIAKEA 科學製圖 — findings handoff

```text
DATE:        2026-09-14
FOR:         Codex(large-scale-phase2-v1 部署中)
FROM:        Claude Opus 5 — repo 查證,非目視推測
SCOPE:       PCS_OBSERVATORY 深空 Level 12 拉尼亞凱亞
STATUS:      4 findings — 2 需修,1 需決策,1 不要動
CODE CHANGED: 無。本文件只記錄發現。
SIBLING DOC:  FIGURE_SUPPORT_STATUS_GATE_HANDOFF.md — 另一個子系統(論文擷取 / 產圖)
```

本文件自足,不需要產生它的對話。

---

## 0. 觀察來源

部署站上四個畫面:

```text
/PCS_OBSERVATORY/                                    互動 Level 12(Cesium)
/PCS_OBSERVATORY/scientific-cartography/output/large-scale-phase2-v1/laniakea/
    peculiar-velocity-map/plate.png
    composite-map/plate.png
    groups-map/plate.png
```

三張 plate 共同 header:

```text
DIAGNOSTIC_VIEW isometric · AZ 45.00 · ELEV 35.26
RECONSTRUCTED STRUCTURE + EXPLICIT CONTEXT LAYERS · SUPERGALACTIC CARTESIAN · Mpc/h · PHYSICAL LINEAR SCALE
NO PER-VIEW NORMALIZATION · NO SYNTHETIC GEOMETRY · UNKNOWN REMAINS UNKNOWN
SOURCE: CF4_new_128-z008_BoA.fits + Cosmicflows-4 group/velocity context
PCS 96c365557c1a · SYNTHETIC 0
```

**可觀察現象:** `peculiar-velocity-map/plate.png` 近乎全黑,整張只有約 12 個藍色短刻痕。
`composite-map` 與 `groups-map` 各有數千個橘點,正常。

---

## 1. 資料事實(已從 repo 驗證)

來源 `PCS_OBSERVATORY/assets/deep-space/phase-4c/laniakea-context.json`:

```text
群數          2387
|v_pec|       min 0.0   p50 441.0   p90 1315.0   p99 3112.0   max 5223.0  km/s
半徑          p50 51.5  max 79.8 Mpc/h      → 盒寬約 160 Mpc/h
超過 2000km/s  81 個
```

`laniakea.test.js:4` 對**每一個**群斷言:

```js
assert.ok(r.distanceMpc > 0 && r.distanceMpc <= 80);
assert.ok(r.fractionalDistanceError > 0);
assert.equal(r.observationStatus, "Catalog Observation");
assert.ok(r.supergalacticCartesianMpc.every(Number.isFinite));
```

**2387 個群全部有量測距離、有距離誤差、狀態為 Catalog Observation。**

---

## 2. FINDING-1 — 只畫 600 條向量,佔 25%,且無測試守著

`PCS_OBSERVATORY/laniakea-layer.js`(minified,line 3):

```js
const vectorRows = this.groups.slice()
  .sort((a,b) => Math.abs(b.peculiarVelocityKmS) - Math.abs(a.peculiarVelocityKmS))
  .slice(0, 600);
```

`laniakea.test.js:2` 鎖的是**資料**:

```js
assert.equal(b.contextGroupCount, 2387);
assert.equal(b.vectorCount, 2387);
```

`laniakea.test.js:5` 鎖的是**程式碼含有哪些字串**:

```js
assert.match(code, /PolylineCollection/);
assert.match(code, /radial-peculiar-velocity/);
```

**沒有任何一條測試斷言實際畫了幾條向量。** `600` 這個數字沒有守衛,改掉不會有人發現。

使用者看到「特異速度」圖層會合理假設 2387 個群都畫了。實際看到的是 |v| 最大的
四分之一,UI 沒有任何地方說明。

### 要求

1. UI 要標示取樣:`顯示 |v| 最大的 600 / 2387 群`,或改為全畫   **← 仍未做,是 UI 行為變更**
2. ~~補測試鎖住繪製條數,而非只鎖資料條數~~   **已完成**

### 第 2 項已完成(2026-09-16)

`laniakea.test.js` 新增三條 runtime 測試。不是比對原始碼字串 —— 用 sandbox
(stub 的 `Cesium` 與 `PCSPhase4Coordinates`)真的把 layer 載進來跑,量 `debug()`:

```text
the layer draws every catalog point but caps the drawn velocity vectors
  points  === 2387      每個群都畫成點
  vectors === 600       繪製上限,改動即紅

the drawn vectors are exactly the largest peculiar velocities
  斷言選取規則是 |v| 遞減,不是目錄順序
  並報出被省略的群數

every drawn vector is tagged as a derived quantity, not an observation
  向量帶 phase4Derived = "radial-peculiar-velocity"
  目錄點不得帶該標記
```

變異驗證:cap 改 900 → 紅;改 2387 → 紅;整個移除 → 紅。

**第 1 項仍然開著。** 那是使用者看到的東西的變更,我沒有單方面做 ——
現在的狀態是:畫面上顯示 |v| 最大的四分之一,而 UI 沒有任何地方說。

---

## 3. FINDING-2 — 箭頭長度不是速度

`laniakea-layer.js` line 3:

```js
const length = 5e5 + Math.min(Math.abs(r.peculiarVelocityKmS), 2000) / 2000 * 3e6;
```

三個後果:

```text
v = 0 的群仍得到 5e5 長的箭頭
  → 把「沒有特異運動」這個量測畫成一個有方向的可見記號

在 2000 km/s 截斷
  → 81 個超過 2000 的群(最大 5223)全部畫得與 2000 完全相同

最長/最短僅 7 倍
  → 實際 |v| 範圍是 0 → 5223
```

這與 plate header 的 `NO PER-VIEW NORMALIZATION · PHYSICAL LINEAR SCALE` 對不起來。
讀者會以為箭頭長度可讀。

### 必須二擇一

```text
(A) 真的用物理長度  → 接受多數箭頭很短,並移除 v=0 的下限
(B) 承認是 legibility mapping
    → 在速度圖層標註,並把該圖層的 PHYSICAL LINEAR SCALE 字樣拿掉
    → 下限至少改為 v=0 時長度為 0
```

目前是兩邊都宣稱。

---

## 4. FINDING-3 — 互動層與 plate 對同一宣稱有兩種視覺語意

`peculiar-velocity-map/plate.png` 只顯示約 12 條,**不能**用「plate 比互動層誠實地
使用物理縮放」解釋。

計算:盒寬約 160 Mpc/h,取可見門檻為盒寬的 0.5%(= 0.8 Mpc)。
把 km/s 換成位移需要一個時間尺度 τ:

```text
τ = 0.01 Mpc per km/s  →  2154 / 2387 條超過門檻
τ = 0.05               →  2355 / 2387
τ = 0.10               →  2367 / 2387
```

任何合理的 τ 都該讓絕大多數向量可見。只畫出 12 條表示 plate 端另有閾值或另一個
scale factor。

```text
互動層  有 5e5 下限  → 600 條全部看得見
plate   無下限        → 幾乎全部看不見

同一個科學宣稱,兩個 writer,兩種視覺語意。
```

這違反已記錄的 `pcs-truthfulness-rules` — **one UI state, one writer**。

### 未驗證範圍

`scientific-cartography/` 不在 branch `claude/pcs-continuity-independent-review-fa985e`
的 worktree 內。plate 產生器我沒讀到。上述關於 plate 端的部分是由觀察與計算推論,
**不是**讀過程式碼的結論。Codex 手上有部署中的版本,請直接核對:

```text
plate 產生器裡 peculiar velocity 的 arrow scale factor 是多少?
有沒有 |v| 或 SNR 的過濾門檻?
它與 laniakea-layer.js 的 5e5 + ramp 是否刻意不同?
```

---

## 5. FINDING-4 — `0 distance-supported objects` 與測試矛盾

互動層 Level 12 面板顯示:

```text
PHYSICAL 3D — 0 distance-supported objects
距離       無資料
座標框架   無資料
資料狀態   Unavailable
```

同一面板的說明文字:「基於觀測的重建情境。星系群點為量測距離觀測」

而 `laniakea.test.js:4` 證明 2387 個群**每一個**都有 `distanceMpc ∈ (0, 80]`。

面板由 `PCS_OBSERVATORY/unified-object-card.js` 渲染
(`科學忠實度 / 距離 / 座標框架 / 資料狀態` 四列)。
`unified-object-card.test.js:13` 斷言 `model.dataStatus === "Unavailable"`。

### 可能是合理的,但目前無法分辨

若面板描述的是 **Laniakea 這個標籤物件**(分水嶺盆地,確實沒有單一距離),
則 `距離 無資料` 正確。

但 `0 distance-supported objects` 是全域徽章,旁邊正在渲染 2387 個有距離支撐的點。

**這個錯的方向特別糟:它把真的觀測資料講成沒有觀測支撐。**

### 要求

決定該格在講哪一個物件,然後只留一個 writer:

```text
若在講 Laniakea 標籤    → 徽章改為「Laniakea:無單一距離;群目錄:2387 個有量測距離」
若在講群目錄            → 徽章應為 2387,不是 0
```

`PHYSICAL 3D` 徽章的字串在本 worktree 的 JS 內找不到,可能在部署版或建置產物中。

---

## 6. FINDING-5 — 科學視覺分類四選一全空,且兩處自相矛盾

同一面板:

```text
頂部徽章     LD · 代表性大尺度視覺化
科學忠實度   Level D — 代表性大尺度視覺化
說明文字     「基於觀測的重建情境」
四個圓鈕     星表觀測 / 衍生量測 / 基於觀測的重建 / 代表性視覺化   ← 皆未選中
```

`代表性視覺化` 與 `基於觀測的重建` 是同一分類法裡的兩個不同等級。
面板同時宣告兩者、一個都沒選中。

分類 radio 定義在 `PCS_OBSERVATORY/deep-space.js`。
`phase-4f.test.js:81` 只斷言 copy 含 `合成代表性視覺化`,未覆蓋此一致性。

往低報是安全方向(符合 FAIL CLOSED),但讀者無法判斷這張圖屬於哪一級 ——
而這正是這套分類存在的理由。

---

## 7. 不要動 — 這是整組圖裡最好的決定

```text
「不顯示僵硬的拉尼亞凱亞邊界」
```

`laniakea.test.js:3` 已經守著它:

```js
test("Laniakea remains a reconstruction context without a fabricated boundary", ...)
```

Laniakea 的「邊界」是速度場的分水嶺(Tully et al. 2014),隨定義與方法而變。
把它畫成清脆曲面,就是把 hypothesis 變成看起來像事實 —— 正是 `NO SYNTHETIC GEOMETRY`
要擋的東西。

**任何「補上邊界讓圖更完整」的修改都應被拒絕,並引用本節與該測試。**

---

## 8. 建議順序(便宜 → 貴)

```text
1  FINDING-4  面板矛盾        純顯示層,不動資料,錯誤方向最糟,先修
2  FINDING-1  補繪製條數測試   低成本,防止 600 被無聲改動
3  FINDING-5  分類一致性       決策 + 小改
4  FINDING-2  箭頭語意二擇一   需要決策,影響 plate 與互動層兩端
5  FINDING-3  兩端對齊         需要先讀 plate 產生器
```

---

## 9. 驗證方式

```bash
node --test PCS_OBSERVATORY/laniakea.test.js
node --test PCS_OBSERVATORY/unified-object-card.test.js
node --test PCS_OBSERVATORY/phase-4f.test.js
```

修 FINDING-1 時必須新增一條斷言繪製條數的測試,否則等於沒修。

---

## 10. 本文件的 provenance

```text
ORIGIN:              AI_GENERATED
MODEL:               claude-opus-5
CREATED_AT:          2026-09-14
AUTHOR_ATTRIBUTION:  NONE
IS_DERIVED:          TRUE
EVIDENCE_STATE:      OBSERVATION(§1 §2 §5 §6 已從 repo 驗證)
                   + HYPOTHESIS(§4 關於 plate 產生器的部分,未讀到程式碼)
REVIEW_ATTESTATION:  NONE
```

§4 明確標為未驗證。**不要**把它當成已確認的程式碼缺陷處理,先核對再說。

# 3D Primitive 人工視覺驗收稿 v1.0

> ⚠️ **這份是對照用的清單，不要上傳到 Research Workspace。**
> 要上傳的是 **`primitive-binding-test-paper.md`**：
> https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-binding-test-paper.md
>
> 清單裡引用了預期畫面的文字（例如 `a = 2 · b = 1.2 · c = 0.8`），上傳它會被讀成形狀，結果不固定，不能拿來驗收。

給人看的驗收稿。自動測試已經證明數學是對的；這張稿子只檢查**只有眼睛能判斷的東西**：畫面看起來是不是那個形狀、前後遮擋是不是符合直覺、介面有沒有誤導。

每一項只記 PASS 或 FAIL。FAIL 請寫一句「看到什麼、預期什麼」，不用寫原因。

---

## 0. 共通檢查（每個 primitive 都做一次）

打開頁面後，先不要動任何東西。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 0.1 | 看左上角 | `3D SOURCE SPACE` 與 `PRIMITIVE · NO ARTIFACT LOADED` | |
| 0.2 | 看座標軸 | z 軸（藍）朝上；x（紅）、y（綠）各只標一次字 | |
| 0.3 | 看右欄 STATUS | 已凍結的顯示 `FROZEN v1.0 · ACCEPTED 日期`；待驗收的顯示 `PASS · AWAITING HUMAN VISUAL ACCEPTANCE` | |
| 0.4 | 看 LIVE ACCEPTANCE | 全部是綠色 PASS | |
| 0.5 | 看 REPRESENTS | `null`，下面列出 NOT Earth / Rain / Kakeya / Planet / Field / Phenomenon | |
| 0.6 | 拖曳畫面轉一圈 | 形狀跟著轉；LIVE ACCEPTANCE 在任何角度都保持 PASS | |
| 0.7 | 按方向鍵 ▲▼◀▶，再按 ● | ▲ 讓相機往下、▼ 往上（箭頭是場景轉動的方向）；● 回到初始視角 | |
| 0.8 | 拖動每個參數滑桿 | 形狀、DEFINITION 公式、MEASURED 數字同時更新；沒有畫面消失或跳位 | |
| 0.9 | 把視窗縮到手機寬度 | 版面改成單欄，圖還在畫面內 | |

已知、不算 FAIL：滾輪縮放幾乎沒有效果（`VIEWER.ZOOM_RANGE`，共用層的問題，另案處理）。

---

## 01 Sphere 球體 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-sphere.html

回歸檢查用；已凍結，只在懷疑有東西被改壞時再做。

| # | 操作 | 應該看到 |
|---|---|---|
| 1.1 | 初始畫面 | 圓形外框；前半的經緯線是實線、後半是淡虛線 |
| 1.2 | 移動 cx、cy、cz | 公式寫成 `(x − 0.600)²`、`(y + 0.400)²`，中心為 0 時寫 `x²`，不會出現 `− -` |
| 1.3 | 拖動 r | 外框大小跟著變，形狀一直是圓 |

---

## 02 Ellipsoid 橢球體 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-ellipsoid.html

| # | 操作 | 應該看到 |
|---|---|---|
| 2.1 | 按 `a = b = c` | 變成球，CLASS 顯示 SPHERE，外框是圓 |
| 2.2 | 按 OBLATE | 扁的，CLASS 顯示 OBLATE_SPHEROID · z axis |
| 2.3 | 按 PROLATE | 瘦長的，CLASS 顯示 PROLATE_SPHEROID |
| 2.4 | 開 POINT CLOUD | 點平均分布在表面上，不會集中在兩極 |
| 2.5 | 開 SECTIONS | 三條紫色虛線橢圓，右欄三張切片的長寬與 a、b、c 對得上 |
| 2.6 | 轉到接近正側面 | 已知邊界：若有一條經線剛好落在輪廓上，它會整條變成虛線。這是正確的，不算 FAIL（精確情況由自動測試覆蓋） |

---

## 03 Cube / Cuboid 立方體／長方體 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-cuboid.html

| # | 操作 | 應該看到 |
|---|---|---|
| 3.1 | 初始畫面 | 看得到 3 個面；3 條隱藏邊是虛線，其餘 9 條是實線 |
| 3.2 | 看 a、b、c 標註 | a 標在沿 x 的邊、b 在沿 y 的邊、c 在垂直邊，都在看得見的邊上 |
| 3.3 | 按 CUBE | CLASS 顯示 CUBE |
| 3.4 | 按 SLAB 再開 TRANSPARENT FACES | 薄板；正面比背面亮 |
| 3.5 | 轉到正對一個面 | IN VIEW 顯示只剩 1 個面、4 條輪廓邊、8 條隱藏邊 |
| 3.6 | 看 TOPOLOGY | `V 8 · E 12 · F 6 · V − E + F = 2` |

---

## 04 Cylinder 圓柱體 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-cylinder.html

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 4.1 | 初始畫面（從斜上方看） | 上蓋的圓整圈實線；下蓋的圓前半實線、後半虛線 | |
| 4.2 | 看左右兩側 | 兩條較亮的垂直線，就是側面輪廓，剛好貼著外框 | |
| 4.3 | 看 r、h 標註 | r 從上蓋中心拉到邊緣；h 在左側輪廓旁 | |
| 4.4 | 按 ● 重置，再按 ▲ 四次（φ 顯示 −0.13），相機到下方 | IN VIEW 變成 `top cap hidden · bottom cap shown`；上蓋的圓後半變虛線 | |
| 4.5 | 按 ● 重置，再按 ▲ 三次（φ 顯示 −0.01），接近水平 | 看得到的那個蓋子壓成極細的橢圓，外框接近 2r × h 的長方形。完全水平時兩蓋都不顯示（掠射），這由自動測試覆蓋 | |
| 4.6 | 按 FLAT | 變成扁圓盤，PROPORTION 顯示 FLAT | |
| 4.7 | 按 ELONGATED | 變成細長柱，PROPORTION 顯示 ELONGATED | |
| 4.8 | 按 `r = 1 · h = 2` | VOLUME 6.283（= 2π），AREA 18.850（= 6π） | |
| 4.9 | 開 POINT CLOUD | 點分布在側面與兩個蓋子上；蓋子上的點不會擠在圓心 | |
| 4.10 | 開 SECTIONS | XY 切片是圓，XZ、YZ 切片是長方形 | |
| 4.11 | 開 TRANSPARENT SURFACES | 看得到的蓋子比看不到的亮 | |

**Cylinder 的邊界政策**（跟 Cuboid 一致，請確認是否認可）：

```
側面內部   → 法向量唯一（水平、朝外）
上下蓋內部 → 法向量唯一（±z）
邊緣圓     → 法向量不唯一 → 拒絕
蓋子掠射   → 可見性分界（水平視角時兩蓋都不顯示）
```

---

## 05 Cone 圓錐體 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-cone.html

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 5.1 | 初始畫面（斜上方） | 頂點 V 有一個黃點；底緣圓前半實線、後半虛線；左右兩條較亮的輪廓母線從 V 拉到底緣 | |
| 5.2 | 看 DEFINITION | 同時列出 C、B、V 三個點：C 在中間，B 低 h/2，V 高 h/2 | |
| 5.3 | 按 ▼ 幾次把相機升到正上方 | IN VIEW 顯示 `lateral ALL_VISIBLE · 0 silhouette generators`、`base hidden`；外框是底緣的圓，V 在中間 | |
| 5.4 | 按 ● 再按 ▲ 幾次把相機降到下方 | 顯示 `base shown · lateral ALL_HIDDEN` | |
| 5.5 | 按 EQUILATERAL 30° | PROPORTION 顯示 `EQUILATERAL · half-angle 30.0°`（軸向截面是正三角形） | |
| 5.6 | 按 NARROW、WIDE | 分別顯示 NARROW、WIDE，形狀是細長針狀／扁平 | |
| 5.7 | 按 `r = 1 · h = 2` | VOLUME 2.094（= 2π/3），AREA 10.166（= π(1 + √5)） | |
| 5.8 | 開 SECTIONS | XY 切片是半徑 r/2 的圓（通過 C 的截面）；XZ、YZ 是三角形 | |
| 5.9 | 開 POINT CLOUD | 點分布在側面與底面；側面的點不會擠在頂點附近 | |
| 5.10 | 看 LIVE ACCEPTANCE | 6 項全 PASS，其中一項是「silhouette generators graze with a unique normal」 | |

**Cone 的邊界政策**（照設計筆記，請確認是否認可）：

```
C = 軸中點 · B = 底面中心 · V = 頂點 · 三者不同義
頂點 V     → 法向量不唯一 → 拒絕
底緣圓     → 法向量不唯一 → 拒絕
輪廓母線   → 法向量唯一，是可見性分界（n·v = 0），不是奇異點
底面掠射   → 可見性分界（水平視角時底面不顯示）
```

---

## 06 3D Point Cloud 三維點雲 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-point-cloud.html

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 6.1 | 初始畫面（BLOB） | 一團斜放的扁長點雲；黃色質心、虛線包圍盒、三條彩色主軸；RANK `3 · general` | |
| 6.2 | 按 PLANE、LINE、SINGLE | RANK 依序是 `2 · coplanar`、`1 · collinear`、`0 · a single position`，都有畫出來，沒有被拒絕 | |
| 6.3 | 按 CUBE CORNERS | AXES 三個都寫 `not unique`，畫面上**沒有**主軸線（特徵值重複時不宣稱主軸） | |
| 6.4 | 按 LINE | 只有第一主軸唯一、有畫線；另外兩個寫 `not unique (eigenspace dim 2)` | |
| 6.5 | 按 DUPLICATES | ROWS 顯示 `600 rows · 600 points · 12 unique positions`：重複點全部保留 | |
| 6.6 | 按 WITH INVALID ROWS | 不畫圖，橘色提示 `INVALID_ROWS_PRESENT · 598 valid / 2 …`；按 `EXCLUDE 2 INVALID ROWS` 後才畫，並寫出排除了第 3、10 列 | |
| 6.7 | 拖動 size、α，切換 colour | 點變大變小、變色，但 CENTROID、BOUNDS、λ 的數字完全不變 | |
| 6.8 | 開 2σ ELLIPSOID | 紫色虛線橢圓是統計量，不是點雲的表面 | |
| 6.9 | CSV 框改成 `lon,lat,alt` 開頭再按 LOAD CSV | 提示 `UNRESOLVED_COORDINATE_SYSTEM`，不畫 | |
| 6.10 | 看 LIVE ACCEPTANCE | 6 項全 PASS，其中「no normal, inside or volume exists」「no axis claimed where eigenvalues repeat」 | |

**Point Cloud 的邊界政策**（照設計筆記，請確認是否認可）：

```
只有位置：沒有表面、法向量、內外、體積
rank 0 / 1 / 2 / 3 都合法；空集才不能建
重複點保留（列數 ≠ 不同位置數）
壞資料列：數出來、擋下，按了才排除並記錄列號
特徵值重複 → 不宣稱主軸（和法向量不唯一就拒絕同一條規則）
畫出來的點有面積，數學上的點沒有
```

---

## 07 3D Curve 空間曲線 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-curve.html

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 7.1 | 初始畫面（HELIX） | 螺旋線；沿線有 9 組 T（粉）N（紫）B（綠）短箭頭；AT t 顯示 `REGULAR` | |
| 7.2 | 按 SEGMENT · κ = 0 | 只有 T 箭頭，沒有 N、B；`STRAIGHT · κ 0 · τ undefined` | |
| 7.3 | 按 CUSP，把 t 拉到 0.50 | `NON_REGULAR`，T、N、B 全部 ✕；畫面尖點有橘色圈 | |
| 7.4 | 按 NEAR-STRAIGHT，ε 拉到 1e-7、t 拉到 0.50 | `TORSION_UNDEFINED_NEAR_ZERO_CURVATURE`，τ `undefined`，沒有出現巨大的數字 | |
| 7.5 | 按 CIRCLE | CLOSURE `SMOOTHLY_CLOSED`，κ = 1 | |
| 7.6 | 按 HELIX 再開 REPARAMETERISE | ARC LENGTH、κ、τ 數字不變（換參數化不改幾何） | |
| 7.7 | 按 POLYLINE | 標出頂點、沒有 T/N/B 箭頭；ARC LENGTH 寫 `Σ‖pᵢ₊₁ − pᵢ‖` | |
| 7.8 | 按 SELF-INTERSECTING | SELF-INT. 顯示 `points 0 = 4`；自交點保留 | |
| 7.9 | 看 LIVE ACCEPTANCE | 6 項全 PASS | |

**Curve 的邊界政策**：t 是參數不是時間；解析曲線與折線分開；κ = 0 只給 T；r′ = 0 全部拒絕；τ 分母太小時拒絕，門檻依曲線尺度；自交保留；折線頂點不給平滑框架。

---

## 08 Surface 曲面 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-surface.html

H 的符號約定：法向量 n = r_u × r_v（朝外），所以球面 K = 1/R²、**H = −1/R**；圓柱 H = −1/(2R)。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 8.1 | 初始畫面（SPHERE） | 經緯線球面；綠色短線是法向量；白點和白色箭頭是探針位置；K·H 一行寫 `K 1.000 · H -1.000` | |
| 8.2 | SPHERE，把 u 拉到 0 | AT 寫 `NON_REGULAR · PARAMETERIZATION_SINGULAR · GEOMETRICALLY_REGULAR · n ✕`；K·H 寫 `refused`；畫面兩極各有**琥珀色圈**（不是紅色） | |
| 8.3 | 按 IMPLICIT SPHERE | 同一顆球換成 F = 0：K、H 和參數球一樣；**兩極沒有任何圈**（換個表示法，極點就不是問題）；I 寫 `— (implicit: no chart)` | |
| 8.4 | 按 IMPLICIT CONE，u 拉到 0.50 | 錐頂：`NON_REGULAR · IMPLICIT_REGULARITY_FAILED · GEOMETRIC_SINGULARITY`；畫面頂點是**紅色圈加叉** | |
| 8.5 | 按 PLANE、CYLINDER | 平面 `K 0.000 · H 0.000`；圓柱 `K 0 · H -0.6250`（= −1/(2×0.8)） | |
| 8.6 | 按 TORUS，拖動 v | K 有正有負（外側正、內側負）；ORIENT. 寫 `ORIENTABLE · KNOWN_FAMILY` | |
| 8.7 | 按 MÖBIUS | 粉紅虛線沿中心線繞一圈；ORIENT. 寫 `NON_ORIENTABLE`，`n_end · n_start = -1.000000`；但 AT 仍是 `REGULAR · n ✓`（局部有法向量） | |
| 8.8 | 在 TORUS 開 REPARAMETERISE | REPR. 多了 `reparameterised`；K、H 數字不變 | |
| 8.9 | 看 TOPOLOGY | SPHERE `hasBoundary false · compact true`；PLANE、CYLINDER、MÖBIUS `true · true`；IMPLICIT CONE `false · false`（x² + y² − z² = 0 本身沒有邊界、無限延伸） | |
| 8.10 | 看 LIVE ACCEPTANCE（每個族都看） | 7 項全 PASS | |

**Surface 的邊界政策**：參數式與隱式分開；r_u × r_v = 0 或 ∇F = 0 不給法向量、不給曲率；參數在極點退化 ≠ 曲面有奇點；錐頂才是幾何奇點；一條反向迴圈證明不可定向，沒反向不證明可定向；曲面不是網格。

---

## 09 Mesh 網格 ◻ 待驗收

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-mesh.html

這一關存在的理由只有一句：**網格不是曲面**。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 9.1 | 初始畫面（TETRAHEDRON） | 四個藍色三角面，`V 4 · E 6 · F 4`、`χ 2`、`MANIFOLD`、`WATERTIGHT`、`signed 0.5132` | |
| 9.2 | 按 TRIANGLE、PLANE GRID | 邊界邊是**橘色**；`NOT_WATERTIGHT`；VOLUME 寫 `VOLUME_UNDEFINED` 並說出理由 | |
| 9.3 | 按 TORUS | `χ 0`（環面）、`WATERTIGHT`；旁邊註明「genus not inferred」 | |
| 9.4 | 按 ICOSPHERE，拉細分 0 → 3 | 面數變多，體積往 4π/3 ≈ 4.189 靠近但**永遠小於它**；REFUSED 區塊始終寫 `smooth K = NOT_DEFINED_FROM_MESH` | |
| 9.5 | 按 BROKEN | 橘色邊界邊、**紅色**非流形邊、紅圈加叉的領結頂點、粉紅繞向衝突；`NON_MANIFOLD`，理由列出「more than two faces」和「bow-tie」 | |
| 9.6 | 看 BROKEN 的 MANIFOLD 那一行 | 結尾寫 `edges-only: NON_MANIFOLD`——只數邊的答案與完整判定分開列出，不會被當成同一件事 | |
| 9.7 | 看 BROKEN 的 MESH AREA | 標示 `1 degenerate · 1 near-degenerate`；退化的那一面**沒有上色**（沒有法向量就不打光） | |
| 9.8 | 按 FACE n、DERIVED n | 面法向量是綠色、頂點法向量是紫色——顏色不同，因為後者是為了畫圖推導的量 | |
| 9.9 | 在 ICOSPHERE 按 PROVENANCE | SURFACE? 從 `UNKNOWN_UNDERLYING_SURFACE — appearance is not evidence` 變成 `APPROXIMATES_KNOWN_SURFACE · SPHERE(R=1)`；只有來源說了才算 | |
| 9.10 | 看 LIVE ACCEPTANCE（每個族都看） | 8 項全 PASS | |

**Mesh 的邊界政策**：邊由面推導；零面積三角形沒有法向量；只數邊不足以判定流形（領結頂點會漏）；水密要同時滿足無邊界、每邊兩面、流形、繞向一致、無退化面；體積只在水密且定向一致時計算，不補洞；χ = V − E + F，但不由 χ 推 genus；光滑的 I、II、K、H 一律拒絕；底下是什麼曲面只由來源說，外觀不算證據。

---

## 10 Volume / Solid 體積・實體 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-volume.html

這一關的一句話：**曲面 ≠ 網格 ≠ 實體，而且邊界不是內部**。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 10.1 | 初始畫面（IMPLICIT BALL） | 藍色取樣點**填滿**整顆球（不是一層殼）；`4.189 · EXACT_ANALYTIC_VOLUME`（= 4π/3）；橘色十字是幾何質心 | |
| 10.2 | 拉「剖面」滑桿 | 上半被切掉、看得到內部是實心的；CUT 那行寫 `N shown / M sampled · a view, not a change`；**VOLUME 數字完全不動** | |
| 10.3 | 按 IMPLICIT CUBOID | `2.520`（= 8 × 1 × 0.7 × 0.45）；`EXACT_ANALYTIC_VOLUME` | |
| 10.4 | 按 SHELL · 空腔 | TOPOLOGY 寫 `boundary 2 · cavities 1`；體積是外球減內球，不是把空腔填滿 | |
| 10.5 | 按 VOXEL BALL | `VOXEL_SOLID_VOLUME · 16×16×16`——解析度跟著數字走；UNDERLYING 寫 `UNKNOWN_UNDERLYING_SHAPE`（解析度不等於精確） | |
| 10.6 | 在 VOXEL BALL 開 PROVENANCE | UNDERLYING 才出現連續體積 4.189，並註明是來源說的，不是從體素量出來的 | |
| 10.7 | 按 TET CUBE | `CELL_SUM_VOLUME`；TOPOLOGY 寫 `NO_OVERLAP_DETECTED`（是偵測，不是證明不重疊） | |
| 10.8 | 按 繞向相反 | VOLUME 寫 `NOT_DEFINED · BOUNDARY_ORIENTATION_REVERSED`，舞台上**什麼都不畫**；REFUSED 說明這是方向錯誤，不是負體積 | |
| 10.9 | 按 邊界自交 | `SELF_INTERSECTING_BOUNDARY`，理由寫「內外沒有定義」；一樣不畫 | |
| 10.10 | 拉「密度」滑桿 0 → 2.5，並看每個族的 LIVE ACCEPTANCE | 密度 0 時 MASS 是 `NOT_DEFINED · DENSITY_NOT_PROVIDED`；給密度才有質量，但**物理慣性張量始終 NOT_DEFINED**；九個族都是 10/10 PASS | |

**Volume 的邊界政策**：四種表示法不互換；邊界開放、非流形、退化、繞向不一致或自交一律拒絕；有向體積為負是方向錯誤；體素解析度不冒充精確體積；重疊的四面體不能相加；沒有密度就沒有質量與物理慣性；空腔、把手、多元件都是合法的實體。

---

## 串連測試：上傳稿件 → 3D 圖

測試用稿件：[primitive-binding-test-paper.md](primitive-binding-test-paper.md)
（也可以從 https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-binding-test-paper.md 下載）

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| L.1 | Research Workspace → UPLOAD PAPER 選 **primitive-binding-test-paper.md** → ADD PAPER TO QUEUE → ANALYZE | Model Space 自動切到 MATHEMATICAL；中間大舞台出現 `SOURCE PRIMITIVES · 12 DRAWN · 8 PLACED · 7 NOT BUILDABLE`；**不再**出現點雲球 | |
| L.2 | 看切換列 | `ALL · 8 PLACED`、`#1 SPHERE` … `#12 CONE` 共 13 個按鈕，預設選 ALL | |
| L.3 | 看 ALL 場景 | 8 個形狀排在原文給的位置：#1 球在原點、#2 橢球在 +x、#3 長方體在 −x、#4 圓柱在 −y、#5 細圓柱在 +y、#6 小球在上方、#10 圓錐在球的正下方（頂點碰到球底）、#11 小圓錐在 (3, 3) 附近；x、y、z 軸穿過 #1 球心 | |
| L.4 | 按 `#2 ELLIPSOID` | 舞台只剩橢球，放大置中；左上寫 `#2 ELLIPSOID · PLACED` 與 `a = 2 · b = 1.2 · c = 0.8 · centre (4, 0, 0)` | |
| L.5 | 按 `#7 CUBOID` | 顯示邊長 1.5 的立方體，標 `LOCAL FRAME`、`centre not stated · local frame`（它不會出現在 ALL 場景裡） | |
| L.6 | 點左欄 `FIGURES IN THE SOURCE` 裡的任一張卡片 | 舞台切到那個形狀，卡片外框變亮，切換列同步 | |
| L.7 | 按舞台右下的 ◀ ▶ ▲ ▼、＋ −、● | 形狀轉動、放大縮小；● 回到初始視角 | |
| L.8 | 看左欄 7 張橘色卡片 | CUBOID 沒參數、CYLINDER 沒參數、ELLIPSOID 缺第三軸、SPHERE 半徑與直徑矛盾、CYLINDER 半徑為負、CONE（light cone）沒參數、SPHERE（three-sphere S³）維度不符 | |
| L.8b | 看圓錐卡片 | #10 寫 `derived from base centre (0, 0, -3)`；#11 寫 `derived from vertex (3, 3, 1)`；#12 標 `LOCAL FRAME`、寫 `point (5, 5, 0) given, but not which point of the cone` | |
| L.8c | 看 S³ 那張卡片 | 理由是 `DIMENSION_MISMATCH`，寫著「3-dimensional in ℝ^4 … ND_PROJECTION_REQUIRED」，不是「沒給參數」 | |
| L.9 | 找第 14–16 句 | 「spherical」「cylindrical」「atmosphere」「hemisphere」「E = mc²」都**沒有**產生卡片 | |

| L.11 | UPLOAD MODEL 選 **primitive-point-cloud-test-data.csv** → ADD MODEL TO QUEUE → ANALYZE | MATHEMATICAL 顯示 `#1 POINT_CLOUD · DATA · OWN FRAME`；卡片寫 `401 points · 400 unique · rank 3 · columns x (m), y (m), z (m) · frame UNSTATED · units m · attributes value` | |
| L.12 | 自己做一份 `lon,lat,alt` 開頭的 CSV 上傳 | 橘色卡片 `UNRESOLVED_COORDINATE_SYSTEM`，不畫 | |
| L.13 | UPLOAD MODEL 選 **primitive-curve-test-data.csv**（開頭有 `# order_by: t`，資料列故意打亂）→ ANALYZE | MATHEMATICAL 顯示 `#1 CURVE · DATA · OWN FRAME`；畫面是**一條平滑的螺旋**（不是亂線），頂點有小白點、沒有 T/N/B 箭頭；卡片寫 `81 ordered points · length … m · OPEN · ordered by t (s) (declared in CSV_HEADER) · range 0–20 s · time recorded, not motion` | |
| L.14 | 把同一份檔案的前三行 `#` 刪掉再上傳 | 變成 `#1 POINT_CLOUD`：沒有宣告順序，就算有 `t` 欄也只是點雲 | |
| L.15 | 在 `# order_by:` 後面改寫 `row_order` 再上傳 | 橘色卡片 `ORDER_NOT_DECLARED`：列的順序永遠不算順序證據 | |

## 11 Vector 向量 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-vector.html

這一關的一句話：**向量不是三個數字**——三個數字是它在某一組基底下的分量。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 11.1 | 初始畫面（FREE (3,4,0)） | 一支青色箭頭；尾巴是**空心小圈**（顯示錨點，不是物件的一部分）；紫色 b1/b2/b3 是基底；虛線階梯從原點走 v₁b₁ → +v₂b₂ → +v₃b₃ 剛好走到箭頭尖端；`‖v‖ 5.000` | |
| 11.2 | 按 BOUND at (1,2,3) | 箭頭移到 (1,2,3) 出發，尾巴變成**實心橘點**（作用點）；ANCHOR 那行寫 `作用點 (1,2,3) → 端點 (4,6,3)` | |
| 11.3 | 按「左手基底 B′」 | COMPONENTS 變成 `(4,3,0)`、WORLD 仍是 `(3,4,0)`；**箭頭跟 11.1 指向同一個方向、同樣長**；基底畫成粉紅色並標 `LEFT_HANDED`。左手系是合法的，不是錯誤 | |
| 11.4 | 按「斜基底」 | 基底三支不再互相垂直，虛線階梯歪斜；箭頭仍然落在階梯終點 | |
| 11.5 | 拉「箭頭」滑桿到 ×3 | 箭頭變長；**‖v‖ 那一行完全不動**；GLYPH 那行寫 `15.00 · arrowScale 3 · VISUAL ONLY` | |
| 11.6 | 按「與視線平行」 | 箭頭變成一個**紅點加紅圈**；PROJECTION 寫 `PROJECTION_DEGENERATE_POINT · PARALLEL_TO_VIEW`；`‖v‖ 3.000` 照常顯示——這是可見性邊界，不是拒絕 | |
| 11.6b | 接著按方向鍵轉視角 | 同一個向量**恢復成箭頭**，`‖v‖` 全程都是 3.000。方向是選樣本當下固定的，不跟著相機跑 | |
| 11.7 | 按「零向量」 | 不拒絕：`‖v‖ 0.000`；REFUSED 區寫「零向量**合法**」，被拒絕的是 `VECTOR_ZERO_DIRECTION_UNDEFINED` 與 `VECTOR_NORMALIZE_ZERO` | |
| 11.8 | 按「抽象 frame」 | 向量**仍然有效**（KIND 有值），但 WORLD 寫 `NOT_REALISED`、‖v‖ 寫 `NOT_DEFINED`、畫面上畫不出來。有身分不等於畫得出來 | |
| 11.9 | 按「沒有基底」 | 橘紅色 `VECTOR_COMPONENTS_WITHOUT_BASIS`：三個數字沒有基底就不是向量 | |
| 11.10 | 按「單位不一致」 | `VECTOR_UNIT_DIMENSION_MISMATCH`：(2 m, 3 s, 4 m) 不是一個向量 | |
| 11.11 | 看 LIVE ACCEPTANCE 十項 | 11.1–11.10 全部 PASS（綠色） | |

## 12 Vector Field 向量場 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-vector-field.html

這一關的一句話：**場是映射，箭頭只是它的取樣**。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 12.1 | 初始畫面（解析 · 渦旋） | 箭頭繞著 z 軸轉一圈，顏色由藍到紅代表 ‖F‖；DOMAIN 寫 `ANALYTIC_DOMAIN · F = (−y, x, 0)`；SAMPLING 寫 `ANALYTIC_GRID · [5,5,1] · 13 samples`；INVENTED 是 **0** | |
| 12.2 | 拉「取樣」滑桿從 5 到 11 | 箭頭變多變密，但 **IDENTITY 那一行完全不動**；SAMPLING 變成 `[11,11,1]`。同一個場，兩種表示 | |
| 12.3 | 按「解析 · 徑向」 | 箭頭全部由原點向外；F(1,1,0) 那行變成 `(1,1,0)` | |
| 12.4 | 按「結構化取樣」 | 只有 9 支箭頭，落在規則格點上；**BETWEEN 那行變成 `FIELD_VALUE_UNDEFINED_BETWEEN_SAMPLES`**——離散場在取樣點之間沒有值 | |
| 12.5 | 按「非結構取樣」 | 6 支箭頭落在不規則位置；BETWEEN 仍然是 `FIELD_VALUE_UNDEFINED_BETWEEN_SAMPLES` | |
| 12.6 | 回到渦旋，看 BETWEEN 那行 | 寫 `· 解析求值`——解析場在 Ω 裡處處有值，跟離散場不同 | |
| 12.7 | 按 LOG | 箭頭長度改變，DECL 那行寫 `LENGTH IS NOT PROPORTIONAL TO FIELD MAGNITUDE`；右下角出現**色階圖例**；‖F‖ RANGE 不變 | |
| 12.8 | 按 UNIFORM | 所有箭頭**一樣長**，DECL 寫 `LENGTH ENCODES DIRECTION ONLY`；原點那個零向量**不是箭頭**，是一個小圈加橫線 | |
| 12.9 | 拉「箭頭」滑桿 | 箭頭變長變短，**‖F‖ RANGE 完全不動** | |
| 12.10 | 拉「色階」滑桿到 40% | BOUNDARIES 出現 `FIELD_VISUAL_MAGNITUDE_CLIPPED`，說明寫「they are in the data」——被裁掉的值仍在資料裡 | |
| 12.11 | 按「抽象 frame」 | REFUSED 寫 `FIELD_RENDER_FRAME_UNAVAILABLE`，畫不出來；但 ‖F‖ RANGE 寫 `NOT_DEFINED`、場本身沒有失效。有身分 ≠ 畫得出來 | |
| 12.12 | 按「重複取樣點」 | `FIELD_DUPLICATE_SAMPLE_POINT`，而且訊息要指出是**哪一個**位置重複 | |
| 12.13 | 按「單位不一致」 | `FIELD_PHYSICAL_DIMENSION_MISMATCH`：sample 1 是 FORCE，場是 VELOCITY | |
| 12.14 | 看 OPERATIONS 那一區 | 散度、旋度、通量三行都是 `NOT_IMPLEMENTED_IN_V1`，只保留名字 | |
| 12.15 | 轉動視角 | BOUNDARIES 可能出現 `FIELD_GLYPH_FORESHORTENED` 或 `FIELD_GLYPHS_OCCLUDED`；**整個場始終在畫面內**，沒有箭頭跑出舞台 | |
| 12.16 | 看 LIVE ACCEPTANCE 十項 | 12.1–12.10 全部 PASS（綠色） | |

## 13 Streamline / Tube 流線・管狀結構 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-streamline.html

這一關的一句話：**同一條流線，可以有很多種數值近似；換積分器不是換了曲線**。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 13.1 | 初始畫面（渦旋 · 圓） | 一個彩色的圓，橘點是種子；TIER 1 寫 `vortex · F = (−y, x, 0)`、`SEED (1,0,0)`、`VALUES ANALYTIC`；TIER 2 寫 `RK4/h=0.05/FORWARD`、`ARC LENGTH 6.249`、`TERMINATION MAX_ARC_LENGTH_REACHED` | |
| 13.2 | 按 EULER | 圓明顯**向外螺旋**、閉不起來；`vs 圓` 那行的誤差比 RK4 大好幾個數量級；但 **TIER 1 四行完全不動** | |
| 13.3 | 拉「步長」滑桿變小（EULER） | 螺旋收斂回圓，`vs 圓` 誤差變小；TIER 2 的 `REPR. ID` 跟著變，TIER 1 仍然不動 | |
| 13.4 | 回 RK4，看 `vs 圓` | 誤差是 1e-7 量級——同一條數學流線，RK4 是比較好的近似 | |
| 13.5 | 按 BACKWARD | 圓往反方向繞（從 +z 看變順時針）；TIER 1 的 DIRECTION 變成 BACKWARD | |
| 13.6 | 按「雙向」 | 一條完整曲線穿過種子，種子只出現一次；TERMINATION 變成 `{"forward":…,"backward":…}` 兩個 | |
| 13.7 | 按「螺旋」 | 曲線沿 z 往上繞，不再是平面圓；`DOMAIN_EXIT` | |
| 13.7b | 按「鞍點 · ‖F‖ 會變」 | 雙曲線形狀的曲線；這是唯一 ‖F‖ 沿曲線真的變化的樣本（約 0.95 → 1.92），顏色因此真的有梯度 | |
| 13.8 | 按「走出定義域」 | 直線走到帶狀區邊界就停；`TERMINATION DOMAIN_EXIT`，**不是拒絕**，曲線正常顯示 | |
| 13.9 | 按「駐點 F = 0」 | 畫面上只有一個**小圈加橫線**的標記，沒有線；`POINTS 1 · CONSTANT（駐點）`、`ARC LENGTH 0.000`、`TERMINATION ZERO_FIELD_EQUILIBRIUM`。**這不是失敗** | |
| 13.10 | 按「離散場 · 無插值」 | 紅字 `STREAMLINE_FIELD_INTERPOLATION_REQUIRED`，畫不出來。離散場在取樣點之間沒有值，積分器不准自己挑插值法 | |
| 13.11 | 按「離散場 · 有插值」 | 積得出來了；`VALUES INTERPOLATED_DISCRETE`、`INTERP. TRILINEAR`。讀數不會讓人以為它直接來自取樣 | |
| 13.12 | 按「種子在域外」 | `STREAMLINE_SEED_OUTSIDE_DOMAIN`，訊息指出是 (5, 0, 0) | |
| 13.13 | 拉「管徑」從 0.002 到 0.3 | 線變粗；**TIER 1 與 TIER 2 全部不動**，`ARC LENGTH` 也不動；宣告寫 `TUBE RADIUS: VISUAL ONLY` | |
| 13.14 | 在「鞍點」上按「管徑編碼 ‖F‖」 | 管粗細沿曲線**真的變化**（細→粗）；宣告是 `TUBE RADIUS ENCODES ‖F‖ — 0.948… … 1.92… mapped to radius …`；左下角出現色階圖例 | |
| 13.14b | 換回「渦旋 · 圓」，維持編碼模式 | 管徑**不再變化**，宣告改成 `CONSTANT along this curve at 1 (relative spread 1.36e-8, below the displayed precision)`，色階圖例消失。**沒有東西可編碼時就說沒有，不把浮點雜訊畫成變化** | |
| 13.15 | 轉動視角（正對 → 側看） | 側看時圓疊成一條線，BOUNDARIES 出現 `STREAMLINE_PROJECTION_OVERLAP`；DIAGNOSTIC 仍寫「空間中沒有自交」。**螢幕上重疊 ≠ 空間中自交** | |
| 13.16 | 看 NOT IMPLEMENTED 區 | `PHYSICAL_STREAMTUBE — NOT_IMPLEMENTED_IN_V1`，說明它是一束鄰近流線掃出來的區域 | |
| 13.17 | 看 LIVE ACCEPTANCE 十項 | 13.1–13.10 全部 PASS（綠色） | |

## 14 Isosurface 等值面 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-isosurface.html

這一關的一句話：**網格可以近似等值面；它看起來光滑，不證明等值面是光滑曲面**。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 14.1 | 初始畫面（球，c = 1） | 一顆藍色的球；TIER 1–2 寫 `r2 · f = x²+y²+z²`、`ISOVALUE 1.000`、`VALUES ANALYTIC`、`REGULARITY REGULAR_SURFACE`；TIER 3 寫 `MARCHING_TETRAHEDRA/20x20x20/ABOVE/DIAGONAL_0_7`、`WATERTIGHT` | |
| 14.2 | 拉「解析度」從 6 到 40 | 三角形數大增、球變光滑；**TIER 1–2 四行完全不動**，只有 TIER 3 的 EXTRACTION 與 TRIANGLES 變。面積與體積的誤差百分比**下降** | |
| 14.3 | 看 AREA 與 VOLUME 那兩行 | 都標著「誤差 x%（對 …）」——4π 與 4π/3 是**參考值**，網格只報估計值與誤差 | |
| 14.4 | 拉「等值 c」從 1 到 4 | 球變大（半徑 √c）；TIER 2 的 ISOVALUE 跟著變。這是**另一個等值面**，不是同一個 | |
| 14.5 | 把 c 拉到 0 | 畫面上只剩一個**橘色十字圈**的標記，沒有曲面；`REGULARITY CRITICAL_LEVEL_PRESENT`。**不是失敗，而且不畫成小球** | |
| 14.6 | 按「環面」 | 甜甜圈形狀；`WATERTIGHT`；VOLUME 標 `ESTIMATE`（沒有解析參考值可對） | |
| 14.7 | 按「兩團 · 拓樸會變」，再拉 c | 兩顆分開的團在某個 c 之後**合併成一體**——拓樸真的變了，但那是不同的 c、不同的等值面 | |
| 14.8 | 按「模糊格 · 策略會變」，切 `分解 0–7` / `分解 1–6` | **同樣的資料，兩種策略給出不同的三角形數**（8 vs 4）；`AMBIGUOUS 1 / 1 cells`。這就是為什麼策略必須記進 provenance | |
| 14.9 | 按「離散場 · 無重建」，解析度停在 **6** | 正常萃取、`WATERTIGHT`、144 個三角形——這是這個場自己的取樣格 | |
| 14.9b | 把解析度拉離 6 | `ISOSURFACE_INTERPOLATION_REQUIRED`，訊息指出「the field is sampled on a 6×6×6 grid」。離散場只在自己的取樣格上有值 | |
| 14.9c | 按「離散場 · 有重建」，再拉解析度 | 任何解析度都萃取得出來，`VALUES` 變成 `RECONSTRUCTED_DISCRETE`。宣告了重建，值才存在 | |
| 14.10 | 解析度拉到 **10**，在「平面著色」與「平滑著色」之間來回切 | 平面著色看得見一格一格的三角面；平滑著色下**同一個網格**看起來像一顆光滑的球。TIER 3 的三角形數、面積誤差**一個數字都沒變**；TIER 4 寫 `MESH_VERTEX_SHADING_NORMAL` 並附橘色警語「**smooth shading … says nothing about whether S_c is smooth**」。**這是整本字典裡最有說服力的假象，這一關就是要讓你親眼看見它** | |
| 14.11 | 拉「不透明」到 0.3 | 看得到背面；BOUNDARIES 出現 `TRANSPARENCY_STACKED`，說明讀到的是**層疊的總和，不是一個曲面** | |
| 14.12 | 按 WIREFRAME | 看得到三角形網格本身——那才是實際被畫出來的東西 | |
| 14.13 | 轉動視角 | BOUNDARIES 同時列出 `BACKFACE_HIDDEN` 與 `SELF_OCCLUSION`，並說明「它們在網格裡，只是被擋住」；**整個曲面始終在畫面內** | |
| 14.14 | 看 LIVE ACCEPTANCE 十項 | 14.1–14.10 全部 PASS（綠色） | |

判讀規則（資料決定它代表什麼）：

```
形狀 + 全部參數 + 中心   → PLACED       放進共同場景
形狀 + 全部參數，無中心  → LOCAL FRAME  只畫在自己的小圖，不放進場景（不捏造位置）
只有形狀名稱            → NOT BUILDABLE，寫出原因，不畫
```

拿你自己的論文測試時：論文裡只寫「a sphere」「cylindrical domain」而沒有數字，是正常的，會列成 NOT BUILDABLE 或完全不出現。

---

## 15 Trajectory 軌跡 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-trajectory.html

這一關的一句話：**同一條空間路徑，不代表同一條軌跡**。把時間拿掉是有損的投影。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 15.1 | 初始畫面（圓 · 速率 1、時間色階） | 一個彩虹漸層的圓——藍在起點、紅在終點，左下有時間色階圖例標 `0` 到 `6.283`。T1 寫 `unit-circle-rate-1`、`[0, 6.28319] second`、`ELAPSED`、`FORWARD` | |
| 15.2 | 看左上兩個框 | **上面是 `ANIMATION PLAYBACK ×1`**，底下小字「second of trajectory per second of wall clock」；**下面是 `PHYSICAL SPEED 1 m/second`**，底下小字「object speed at t = …」。兩個是分開的、各自有單位 | |
| 15.3 | 把「播放 ×」從 0.25 拉到 16 | **PLAYBACK 的數字變，SPEED 的數字一個都不動**，永遠是 1。拖播放速度動不到物理速度 | |
| 15.4 | 按「同一個圓 · 速率 2」 | **畫面上的圓長得一模一樣**（同一條空間路徑）；但 T1 的 TRAJECTORY 變成 `unit-circle-rate-2`、TIME DOMAIN 變成 `[0, 3.14159]`，SPEED 變成 **2**。這就是這一關的核心 | |
| 15.5 | 按「純空間折線」 | 顏色全部變成單一灰色、時間圖例消失；BOUNDARIES 出現 `TRAJECTORY_TIME_COLLAPSED_IN_SPATIAL_VIEW`；T4 寫 `TIME COLLAPSED`。**切回「時間色階」，這條邊界就消失**——它會觸發，也會不觸發 | |
| 15.6 | 按「不均勻 Δt · 觀測」 | T3 的 `Δt` 寫 **`不等間距 · 1, 2, 3`**；`v̂ ESTIMATED` 三段全都是 `(2, 0, 0)`——間隔不同，速度一樣。**`v ANALYTIC` 那行寫 `TRAJECTORY_DERIVATIVE_NOT_DEFINED — 觀測沒有解析導數`，而軌跡本身仍然有效** | |
| 15.7 | 按「空間自交」 | 一條 8 字形；BOUNDARIES 出現 `TRAJECTORY_SPATIAL_SELF_INTERSECTION`，說明「同一個 xyz 在兩個時間是兩個狀態」。**這是 diagnostic，不是拒絕**——軌跡照畫 | |
| 15.7b | 按「長時距 · 短事件」 | T3 的 `Δt` 寫 **`不等間距 · 300, 0.5, 300, 300`**；BOUNDARIES 出現 `TRAJECTORY_TEMPORAL_COMPRESSION`，寫「the typical interval is 450× the shortest」。十五分鐘的路徑中間有半秒的事件，固定色階和固定播放倍率都分不出那半秒裡發生了什麼。**回到「圓 · 速率 1」，不論取樣數拉到多少，這條都不會出現**——取樣多不是壓縮 | |
| 15.8 | 按「非定常場 · pathline」 | 一條彩虹曲線**往上彎**，旁邊一條**紫色虛線**標著 `STREAMLINE t₀ = 0 (13)` **是直的**。同一個場、同一個起點，兩條不同的曲線、兩個不同的名字 | |
| 15.9 | 按「離散場 · 無重建」 | 畫面上**什麼都不畫**，只剩格線和座標軸；右上寫 `REFUSED / TRAJECTORY_FIELD_INTERPOLATION_REQUIRED`；T1 四行全是 `—`。**按「離散場 · 有重建」，同一條就畫得出來** | |
| 15.10 | 按「方程解 · r̈ = −r/‖r‖³」 | 一個傾斜的橢圓軌道；T2 寫 `EQUATION_SOLVED`，DETAIL 寫出方程本身；T3 的 SOLVER 寫 `RK4`。**方程和它的數值解是兩層** | |
| 15.11 | 切到「移動標記」，拉「時刻 t」 | 一個橘點沿著軌跡走；SPEED 那行跟著 t 變（圓上永遠是 1）。切「拖尾」，拉「拖尾」滑桿，只有標記後面那一段被畫出來 | |
| 15.12 | 切到「取樣點」，把「取樣數」拉到最大 | 點密到擋住結構；BOUNDARIES 出現 `TRAJECTORY_DENSE_SAMPLING_OCCLUSION`。**把取樣數拉小，這條消失** | |
| 15.13 | 把「取樣數」拉到最小（5） | 圓變成明顯的多邊形；BOUNDARIES 出現 `TRAJECTORY_SPARSE_SAMPLING_LINEARIZATION`，說明「取樣之間折線是直的，運動不是」 | |
| 15.14 | 切到「速度箭頭」，把「箭頭×」拉到 40 | 箭頭長到蓋住軌跡；BOUNDARIES 出現 `TRAJECTORY_DIRECTION_GLYPH_OCCLUSION`。**拉回 0.4，這條消失** | |
| 15.15 | 看 π_space 那一段 | 寫 `LOST TEMPORAL_COORDINATE`、「這條曲線對應無限多條軌跡」，以及 `velocity · acceleration · speed · period → NOT_DEFINED_FROM_SPATIAL_PATH_ALONE` | |
| 15.16 | 轉動視角、縮到手機寬度 | 軌跡始終完整在畫面內；左上三個框、時間圖例、底部那行、相機鍵盤**互相不遮** | |
| 15.17 | 看 LIVE ACCEPTANCE 十項 | 15.1–15.10 全部 PASS（綠色） | |

這一關特別要盯的三件事：

```
PLAYBACK ×4   是動畫倍率        單位：秒/秒
SPEED 4 m/s   是物體的速度      單位：公尺/秒
——兩個永遠不共用一欄，也不共用一個標籤

有限差分永遠叫 ESTIMATED，即使它剛好精確
Δtᵢ 一律從資料讀，不假設等間距
```

---

## 16 Boundary / Region 邊界與區域 ✓ FROZEN

https://planetarycommonstate.org/PCS_OBSERVATORY/primitive-boundary-region.html

這一關的一句話：**佔據一個區域的東西，不等於把它和外部分開的那個東西**。

字典的最後一關。驗收方式從這關起改成：**Claude 跑完 16.1–16.26 並回報**，
下面 16.27–16.30 四條規格明定要 Alvin 本人前景看過，Claude 不代打勾。

| # | 操作 | 應該看到 | PASS / FAIL |
|---|---|---|---|
| 16.1 | 初始畫面（球） | 綠色點是 INTERIOR、橘色點是 ∂Ω 附近的取樣、紫色是 UNKNOWN —— **圖例的顏色和畫面上的顏色一致**。T1 寫 `ANALYTIC_PREDICATE`、`INTERIOR SIDE NEGATIVE`、`DIMENSIONS (3, 3, 2)` | |
| 16.2 | 看 T3 的 DISPLAY BAND 那行 | 有一個具體長度，而且 `IS THE REGION` 寫 **false — 這是取樣，不是區域本身**。畫面上的橘點是「∂Ω 附近」的取樣，不是 ∂Ω | |
| 16.3 | 按「沒宣告內側」 | 什麼都不畫；`AMBIGUOUS_INSIDE_OUTSIDE`。**f、∇f、ambient、名字全都齊了，只差沒說哪一側是內部** | |
| 16.4 | 按「球殼 · 空腔」 | T2 的 ∂ COMPONENTS 寫 **2 · CONSTRUCTION**；中心是空的 —— 空腔是 EXTERIOR，不是 INTERIOR | |
| 16.5 | 把「不透明」拉到 1（球殼） | 可見性標記出現 `INNER_BOUNDARY_HIDDEN_BY_FILL` 與 `CAVITY_READS_AS_INTERIOR`。**拉回 0.45，兩條都消失** | |
| 16.6 | 按「剖切」，拉「剖面」滑桿 | 球殼被切開，看得見裡面的空腔與內邊界；`INNER_BOUNDARY_HIDDEN_BY_FILL` 不再出現。T1、T2 一個字都沒變 | |
| 16.7 | 按「長方體 · 稜與角」 | 面、稜、角都是 BOUNDARY。**稜和角沒有唯一外法向，但那不是錯誤** —— REGULARITY 寫 `PIECEWISE_SMOOTH` | |
| 16.8 | 按「半空間 · 無界」 | BOUNDED 寫 **false**；標記出現 `UNBOUNDED_REGION_TRUNCATED` 與 `VIEWPORT_EDGE_RESEMBLES_BOUNDARY`；畫面上有**紅色虛線框**寫「visualization window — not ∂Ω」。**回到球，兩條都消失、虛線框不見** | |
| 16.9 | 按「兩個分量」 | T2 的 COMPONENTS 寫 **2 · CONSTRUCTION**。回到球，寫 **未知 · INSUFFICIENT_EVIDENCE** —— 任意區域的分量數**拒絕回答，不猜** | |
| 16.10 | 按「聯集 · 接縫消失」 | 兩球相交處**沒有邊界點** —— (1,0,0) 在 ∂A 上，在 ∂(A∪B) 上卻是 INTERIOR。接縫自己消失，沒有人去修剪它 | |
| 16.11 | 按「遠離原點」 | 球在 (500, −300, 400)，**畫面正中央、撐滿舞台**；底下那行寫「相機對準所繪幾何，原點可能不在畫面內」。座標軸跟著移動，因為相機看的是區域 | |
| 16.12 | 把「線寬」拉到 60 | 標記出現 `STROKE_READ_AS_THICKNESS`。**拉回 3，消失** | |
| 16.13 | 按「分類器說 UNKNOWN」 | 中間帶是**紫色**的 UNKNOWN 點，計數 `unknown` 不是 0；`∂附近 0`（分類器從不說 BOUNDARY）。標記出現 `MEMBERSHIP_PROBE_UNRESOLVED` | |
| 16.14 | 按「開放網格」 | `OPEN_BOUNDARY_CANNOT_ENCLOSE`，訊息指出有 boundary edge | |
| 16.15 | 按「繞向不一致」 | `INCONSISTENT_ORIENTATION` —— **跟上一條是不同的碼**。同樣的頂點、只差一個面反向 | |
| 16.16 | 切過七種 mode | 每一種畫面都不同，但 T1「關係」六行與 T2「來源」四行**一個字都沒變** | |
| 16.17 | 按「切片」 | 標記出現 `SLICE_PRESENTED_AS_GEOMETRY`，寫明「Ω ∩ P 是導出的視圖，它的平面內輪廓不宣稱等於 ∂Ω ∩ P」 | |
| 16.18 | 轉視角、縮到手機寬度 | 區域始終在畫面內；上方三個框、圖例、底部那行、相機鍵盤互相不遮 | |
| 16.19 | 看 LIVE ACCEPTANCE 十項 | 16.1–16.10 全部 PASS（綠色） | |

### 要 Alvin 本人看的四條（Claude 不代打勾）

規格 §33 原文：**Automated tests do not substitute for gates 16.27–16.30.**

| # | 你要親眼判斷的事 |
|---|---|
| 16.27 | 取景／framing 是否誠實 —— 遠離原點的區域有沒有被框成一個不起眼的小點 |
| 16.28 | 空腔與多重邊界是否真的看得見 —— 不是「程式說有」，是你看得到 |
| 16.29 | 裁切看起來是不是像一道真的牆 |
| 16.30 | 不同來源的拒絕訊息是不是都講真話，而不是同一句話套到底 |

---

## 驗收結果怎麼回報

全部 PASS：

> 記住：Boundary / Region 驗收通過，凍結。

有 FAIL：

> 停。Boundary / Region 16.x FAIL：看到＿＿＿，預期＿＿＿

只想先看、還沒決定：

> 休息

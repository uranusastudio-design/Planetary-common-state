收到。先對齊狀態：**14 Isosurface = FROZEN v1.0，14 / 16。現在正式進 15
Trajectory。**

你在 14 抓到的四個缺陷我接受，而且第 8 條現在應固定成完整版本：

> **Demonstrability Rule**：任何控制、警告、拒絕或 representation
> claim，都必須至少有固定樣本能讓它「觸發」與「不觸發」。永遠為真、永遠為假、或宣稱存在但視覺上根本沒有實作效果，都不能算已演示。

15 是很重要的一關，因為這是目前字典第一次把**物理時間 (t)** 放進
identity，而不是把 (t) 當一般曲線參數。

# 15 Trajectory --- Canonical Specification v0.1

## A. Trajectory 是什麼

15 的 canonical object 不應定義成單純的 3D curve。

定義時間域：

\[ I`\subseteq`{=tex}`\mathbb `{=tex}R \]

以及帶時間單位的時間座標 (t`\in `{=tex}I)。軌跡為：

\[ `\boxed{
r:I\rightarrow\Omega\subseteq\mathbb R^3,\qquad
t\mapsto r(t)
}`{=tex} \]

完整的 trajectory object 應理解為：

\[ `\boxed{
\Gamma=\{(t,r(t)):t\in I\}
}`{=tex} \]

所以資料層保存的是：

``` text
TRAJECTORY
├─ time domain I
├─ temporal coordinate t
├─ spatial state r(t)
├─ frame
├─ provenance
└─ optional spatial projection → 07 Spatial Curve
```

這直接回答第 2 題：

\[ `\boxed{\text{Trajectory}\neq\text{Spatial Curve}}`{=tex} \]

但：

\[ `\boxed{\pi_{\text{space}}(\Gamma)}`{=tex} \]

可以是一條 07 curve。

------------------------------------------------------------------------

## B. 為什麼不能只存 3D 曲線

例如：

\[ r_1(t)=(`\cos `{=tex}t,`\sin `{=tex}t,0) \]

和

\[ r_2(t)=(`\cos `{=tex}2t,`\sin `{=tex}2t,0). \]

空間 image 都是：

\[ x^2+y^2=1. \]

所以：

\[ `\pi`{=tex}\_{`\rm space`{=tex}}(`\Gamma`{=tex}*1) =
`\pi`{=tex}*{`\rm space`{=tex}}(`\Gamma`{=tex}\_2). \]

但：

\[ v_1(t)`\neq `{=tex}v_2(t), `\qquad`{=tex} a_1(t)`\neq `{=tex}a_2(t),
\]

週期也不同：

\[ T_1=2`\pi`{=tex},`\qquad `{=tex}T_2=`\pi`{=tex}. \]

因此這應成為 15 的核心 invariant：

\[ `\boxed{
\text{same spatial path}
\not\Rightarrow
\text{same trajectory}
}`{=tex} \]

這其實就是之後進 4D 最乾淨的交接點。

------------------------------------------------------------------------

# C. Streamline / Pathline / Streakline 必須分開

這三個詞不能共用一個 identity。

對時間依賴的向量場：

\[ F(x,t) \]

### C1. Streamline

在固定時間 (t_0)：

\[ `\frac{dr}{ds}`{=tex} `\parallel`{=tex} F(r(s),t_0). \]

它描述：

> 某一瞬間場的方向結構。

這是 13。

### C2. Pathline / Trajectory

對單一 material point/object：

\[ `\boxed{
\frac{dr}{dt}=F(r(t),t)
}`{=tex} \]

它描述：

> 同一個物體隨時間去了哪裡。

這是 15。

### C3. Streakline

固定釋放位置 (x_s)，不同釋放時刻 (`\tau`{=tex}) 的粒子，在觀察時間 (t)
所形成的集合：

\[ `\mathcal `{=tex}S(t) = { r(t;`\tau`{=tex},x_s) `\mid`{=tex}
`\tau`{=tex}`\le `{=tex}t }. \]

它回答的是：

> 所有曾經通過某個 source 的粒子，現在在哪裡？

**15 v1.0 不實作 Streakline。**

只保留：

`STREAKLINE_RESERVED_NOT_IMPLEMENTED`

因為它需要：

-   release source
-   release-time family
-   多條 trajectories
-   observation time

它已不是單一 trajectory primitive。

------------------------------------------------------------------------

# D. 「定常場裡三者全部重合」要再精確一點

你說的方向基本對，但 canonical 規格不要寫成「三者完全相同」。

若：

\[ `\frac{\partial F}{\partial t}`{=tex}=0, \]

在通常適當條件下，streamlines、pathlines、streaklines
的**空間曲線族**可以重合。

但資料 identity 仍不同。

因為：

``` text
STREAMLINE
source = instantaneous vector field

TRAJECTORY
source = time evolution of one object

STREAKLINE
source = release-time family
```

所以：

\[ `\boxed{
\text{geometric coincidence}
\neq
\text{semantic identity}
}`{=tex} \]

這跟你前面所有 primitive 的規則完全一致。

------------------------------------------------------------------------

# E. 時間是 15 的第一級資料

07 裡：

\[ `\gamma`{=tex}(u) \]

的 (u) 只是 parameter。

15 裡：

\[ r(t) \]

的 (t) 是 physical temporal coordinate。

因此 v1.0：

``` text
time.value
time.unit
time.origin
time.scale
```

至少要能明確表達。

例如：

``` text
unit = second
origin = 0
scale = elapsed
```

或資料型來源：

``` text
unit = second
origin = UTC epoch
scale = UTC
```

15 不需要現在建立完整天文時間系統，但不能把：

UTC / TAI / TT / TDB

偷偷當同一個東西。

如果時間系統對計算有影響但未聲明：

`TRAJECTORY_TIME_SCALE_REQUIRED`

這對之後 Deep Space 特別重要。

------------------------------------------------------------------------

# F. 不均勻時間取樣完全合法

例如：

\[ t_i= 0, 0.1, 0.4, 1.7, 2.0. \]

完全可以。

因此：

\[ `\Delta `{=tex}t_i=t\_{i+1}-t_i \]

不必相等。

任何 numerical derivative 都必須使用真實：

\[ `\Delta `{=tex}t_i \]

不能偷偷假設 constant timestep。

------------------------------------------------------------------------

# G. 重複與倒退時間

對單一 forward trajectory representation，要求：

\[ `\boxed{
t_{i+1}>t_i
}`{=tex} \]

因此：

### 重複時間

如果：

\[ t_i=t\_{i+1} \]

且是同一 trajectory sample sequence：

`TRAJECTORY_TIME_DUPLICATE`

拒絕。

即使位置相同也拒絕，因為 sample identity 模糊。

### 時間倒退

如果：

\[ t\_{i+1}\<t_i \]

而 representation 宣稱 forward-time：

`TRAJECTORY_TIME_NOT_MONOTONIC`

拒絕。

但這不代表 backward integration 本身非法。

若明確宣告：

`timeDirection = BACKWARD`

則要求：

\[ t\_{i+1}\<t_i. \]

所以真正 invariant 是：

\[ `\boxed{
\text{sample ordering must agree with declared temporal orientation}
}`{=tex} \]

------------------------------------------------------------------------

# H. 三種 provenance 必須分開

我同意你提出的三型。

## H1. OBSERVED_TRAJECTORY

例如 GPS、衛星測量、tracking data。

保存：

``` text
sourceType = OBSERVED
timestamps
positions
measurementFrame
measurementUnits
uncertainty
instrument/source
```

不能因為畫成平滑線，就聲稱 sample 之間的位置已被觀測。

------------------------------------------------------------------------

## H2. FIELD_INTEGRATED_TRAJECTORY

來自：

\[ `\frac{dr}{dt}`{=tex}=F(r,t). \]

保存：

``` text
sourceType = FIELD_INTEGRATED
fieldIdentity
integrator
stepPolicy
tolerance
interpolation/reconstruction
initialCondition
termination
```

沿用 13 的規則：

離散場若 integration 需要 sample 之間的 (F)，卻沒有
interpolation/reconstruction：

\[ `\boxed{\text{cannot integrate}}`{=tex} \]

拒絕：

`TRAJECTORY_FIELD_INTERPOLATION_REQUIRED`

------------------------------------------------------------------------

## H3. EQUATION_SOLVED_TRAJECTORY

例如：

\[ `\ddot `{=tex}r = G(r,`\dot `{=tex}r,t) \]

或其他明確 dynamical system。

保存：

``` text
sourceType = EQUATION_SOLVED
equationIdentity
initialConditions
parameters
solver
stepPolicy
tolerance
frame
termination
```

不能把：

`equation`

和：

`numerical solution`

當成同一層。

------------------------------------------------------------------------

# I. 建議 identity 分四層

### T1 --- Trajectory mathematical/state identity

\[ `\Gamma`{=tex}=(I,r,`\text{frame}`{=tex}) \]

及必要的 temporal semantics。

### T2 --- Source / derivation provenance

OBSERVED / FIELD_INTEGRATED / EQUATION_SOLVED。

### T3 --- Numerical / sampled representation

例如：

\[ {(t_i,r_i)}\_{i=0}\^N. \]

包括 sampling / solver / interpolation 等。

### T4 --- Render representation

例如：

-   polyline
-   points
-   time-color
-   moving marker
-   trail
-   tube
-   arrows

因此：

\[ `\boxed{
\text{Trajectory}
\rightarrow
\text{Sample/Numerical Representation}
\rightarrow
\text{Spatial Projection}
\rightarrow
\text{Render}
}`{=tex} \]

------------------------------------------------------------------------

# J. 速度與加速度必須分來源

這一點你的判斷完全正確。

### J1. Analytic velocity

如果 (r(t)) 可微：

\[ `\boxed{
v(t)=\frac{dr}{dt}
}`{=tex} \]

### J2. Analytic acceleration

\[ `\boxed{
a(t)=\frac{d^2r}{dt^2}
}`{=tex} \]

這是 mathematical derivative。

### J3. Sample-estimated velocity

對觀測點：

\[ (t_i,r_i) \]

例如最簡單 forward difference：

\[ `\hat `{=tex}v_i= `\frac{r_{i+1}-r_i}`{=tex} {t\_{i+1}-t_i}. \]

必須叫：

`ESTIMATED_VELOCITY`

不能叫 `ANALYTIC_VELOCITY`。

並保存：

``` text
estimator
stencil
sampleTimes
uncertainty / errorEstimate if available
```

### J4. Sample-estimated acceleration

同理：

`ESTIMATED_ACCELERATION`

不是 analytic acceleration。

所以：

\[ `\boxed{
\text{finite difference derivative}
\neq
\text{analytic derivative}
}`{=tex} \]

即使兩者數值很接近也不能合欄。

------------------------------------------------------------------------

# K. 不得從 spatial curve 推回速度

這條應單獨成 invariant。

如果只有：

\[ C={r} \]

沒有 (t)，則：

\[ v, a, `\text{speed}`{=tex}, `\text{period}`{=tex} \]

全部：

`NOT_DEFINED_FROM_SPATIAL_PATH_ALONE`.

因為同一 spatial path 可以被任意合法的時間參數化走過。

這是 15 最值得讓 Alvin 親眼看到的一關之一。

------------------------------------------------------------------------

# L. 空間自交是合法的

Trajectory 可以：

\[ r(t_1)=r(t_2), `\qquad `{=tex}t_1`\neq `{=tex}t_2. \]

這不是 contradiction。

因為完整 state：

\[ (t_1,r(t_1)) `\neq`{=tex} (t_2,r(t_2)). \]

因此：

`TRAJECTORY_SPATIAL_SELF_INTERSECTION`

是 diagnostic / representation boundary，

**不是 rejection。**

甚至這是非常好的 4D 交接例子：

3D projection 看起來相交；

\[ (t,x,y,z) \]

中其實是兩個不同點。

------------------------------------------------------------------------

# M. 圓周運動 canonical witness

固定：

\[ `\boxed{
r(t)=(\cos t,\sin t,0)
}`{=tex} \]

\[ t`\in[0,2\pi]`{=tex}. \]

### M1. Position

\[ r(0)=(1,0,0) \]

\[ r(`\pi`{=tex}/2)=(0,1,0) \]

\[ r(`\pi`{=tex})=(-1,0,0) \]

\[ r(2`\pi`{=tex})=(1,0,0). \]

空間起點終點相同，但：

\[ (0,r(0)) `\neq`{=tex} (2`\pi`{=tex},r(2`\pi`{=tex})). \]

------------------------------------------------------------------------

### M2. Velocity

手算：

\[ `\boxed{
v(t)=(-\sin t,\cos t,0)
}`{=tex} \]

因此：

\[ v(0)=(0,1,0). \]

------------------------------------------------------------------------

### M3. Speed

\[ \|v(t)\| = `\sqrt{\sin^2t+\cos^2t}`{=tex} = `\boxed{1}`{=tex}. \]

------------------------------------------------------------------------

### M4. Acceleration

\[ `\boxed{
a(t)=(-\cos t,-\sin t,0)
}`{=tex} \]

所以：

\[ a(t)=-r(t). \]

在：

\[ t=0 \]

有：

\[ a(0)=(-1,0,0), \]

指向圓心。

------------------------------------------------------------------------

### M5. Orthogonality

\[ r(t)`\cdot `{=tex}v(t)=0. \]

另外：

\[ v(t)`\cdot `{=tex}a(t)=0. \]

全部可手算。

------------------------------------------------------------------------

### M6. Period

\[ r(t+2`\pi`{=tex})=r(t). \]

最小正週期：

\[ `\boxed{T=2\pi}`{=tex}. \]

------------------------------------------------------------------------

### M7. Spatial arc length

因：

\[ \|v\|=1, \]

所以：

\[ L= `\int`{=tex}\_0\^{2`\pi`{=tex}}1,dt = `\boxed{2\pi}`{=tex}. \]

------------------------------------------------------------------------

# N. 第二個 witness：同一路徑、不同時間律

一定要加，否則 15 最核心的功能沒有被演示。

取：

\[ r_A(t)=(`\cos `{=tex}t,`\sin `{=tex}t,0) \]

與：

\[ r_B(t)=(`\cos `{=tex}2t,`\sin `{=tex}2t,0). \]

兩者 spatial image 都是 unit circle。

但：

\[ \|v_A\|=1 \]

而：

\[ \|v_B\|=2. \]

週期：

\[ T_A=2`\pi`{=tex}, `\qquad`{=tex} T_B=`\pi`{=tex}. \]

因此：

``` text
SAME SPATIAL PATH
DIFFERENT TRAJECTORY
```

這個 sample 建議直接成為頁面的核心比較。

------------------------------------------------------------------------

# O. 第三個 witness：不均勻時間

固定資料，不要由測試函數生成：

\[ t=(0, 1, 3, 6) \]

\[ x=(0, 2, 6, 12) \]

其實：

\[ x=2t. \]

所以每一段：

\[ `\frac{\Delta x}{\Delta t}`{=tex}=2. \]

即使：

\[ `\Delta `{=tex}t=1,2,3, \]

估計速度仍應為：

\[ (2,0,0). \]

這能抓出偷偷假設 uniform timestep 的 implementation。

------------------------------------------------------------------------

# P. 可見性 / Representation Boundaries

全部**標記，不拒絕**：

`TRAJECTORY_TIME_COLLAPSED_IN_SPATIAL_VIEW`

整條軌跡一次畫成 3D curve，時間順序不可直接辨識。

`TRAJECTORY_SPATIAL_SELF_INTERSECTION`

不同時間投影到相同 spatial position。

`TRAJECTORY_PROJECTION_OVERLAP`

不同 3D 段投影到相同/接近 screen position。

`TRAJECTORY_SPARSE_SAMPLING_LINEARIZATION`

取樣太疏，polyline 看起來比真實運動更直。

`TRAJECTORY_DENSE_SAMPLING_OCCLUSION`

點/marker 太密遮蔽結構。

`TRAJECTORY_TIME_COLOR_UNRESOLVED`

時間色階差異低於可辨識/display resolution。

`TRAJECTORY_DIRECTION_GLYPH_OCCLUSION`

速度/方向箭頭遮住 trajectory。

`TRAJECTORY_CLIPPED_BY_VIEWPORT`

軌跡超出 viewport。

`TRAJECTORY_MARKER_OVERLAP`

不同時間 marker 在投影上重合。

`TRAJECTORY_TEMPORAL_COMPRESSION`

很長時間範圍被壓到固定動畫/色階範圍，局部事件難辨。

同時存在必須累積回報。

------------------------------------------------------------------------

# Q. Render modes 與時間編碼

15 建議至少允許：

``` text
SPATIAL_POLYLINE
TIME_COLORED_PATH
MOVING_MARKER
POINT_SAMPLES
TRAIL
VELOCITY_GLYPHS
```

但所有這些都是 T4。

改：

-   trail length
-   point density
-   marker size
-   playback speed
-   color map
-   tube radius
-   arrow scale

都不得改 trajectory identity。

尤其：

\[ `\boxed{
\text{playback speed}\neq\text{physical speed}
}`{=tex} \]

UI 必須把兩者分開。

例如：

`PLAYBACK ×4`

只能表示動畫播放倍率。

不能讓人讀成：

`OBJECT SPEED ×4`.

------------------------------------------------------------------------

# R. Rejection Codes

建議 **19 個**：

  ---------------------------------------------------------------------------------------
  Code                                        原因
  ------------------------------------------- -------------------------------------------
  `TRAJECTORY_TIME_DOMAIN_MISSING`            沒有時間域

  `TRAJECTORY_TIME_UNIT_MISSING`              physical time 沒有單位

  `TRAJECTORY_TIME_SCALE_REQUIRED`            此資料需要 time scale，但未宣告

  `TRAJECTORY_TIME_NON_FINITE`                timestamp NaN/∞

  `TRAJECTORY_POSITION_NON_FINITE`            position 含 NaN/∞

  `TRAJECTORY_SAMPLE_COUNT_MISMATCH`          timestamps 與 positions 數量不符

  `TRAJECTORY_TIME_DUPLICATE`                 單一 ordered trajectory 出現重複時間

  `TRAJECTORY_TIME_NOT_MONOTONIC`             sample ordering 與 declared temporal
                                              direction 不一致

  `TRAJECTORY_POSITION_DIMENSION_MISMATCH`    position 維度不符合 declared spatial domain

  `TRAJECTORY_FRAME_MISSING`                  spatial frame 缺失

  `TRAJECTORY_FRAME_TRANSFORM_INVALID`        要求轉 frame 但 transform 缺失/非法

  `TRAJECTORY_POSITION_UNIT_MISMATCH`         position components 的量綱/單位不相容

  `TRAJECTORY_SOURCE_TYPE_MISSING`            OBSERVED/FIELD_INTEGRATED/EQUATION_SOLVED
                                              未宣告

  `TRAJECTORY_FIELD_INVALID`                  field-integrated trajectory 的 source field
                                              非法

  `TRAJECTORY_FIELD_INTERPOLATION_REQUIRED`   離散 field integration 需要中間值但無
                                              reconstruction

  `TRAJECTORY_INITIAL_CONDITION_MISSING`      numerical trajectory 缺 initial condition

  `TRAJECTORY_SOLVER_PROVENANCE_INCOMPLETE`   solver/integrator 必要 provenance 缺失

  `TRAJECTORY_EQUATION_MISSING`               EQUATION_SOLVED 宣稱有 equation，但無
                                              equation identity

  `TRAJECTORY_DERIVATIVE_NOT_DEFINED`         要求 analytic derivative，但 representation
                                              不提供足夠微分結構
  ---------------------------------------------------------------------------------------

最後一條要注意：若只是「沒有 analytic derivative」，有時候應回傳
capability status 而不是把整個 trajectory object 判 invalid。

所以實作上建議：

``` text
trajectory.validate() → VALID

trajectory.analyticVelocity()
→ reject TRAJECTORY_DERIVATIVE_NOT_DEFINED
```

不要因為不能求解析速度就把觀測軌跡整個拒絕。

------------------------------------------------------------------------

# S. 正常結果，不是 rejection

固定列出：

``` text
TRAJECTORY_COMPLETE
TRAJECTORY_DOMAIN_EXIT
TRAJECTORY_TIME_LIMIT_REACHED
TRAJECTORY_STEP_LIMIT_REACHED
TRAJECTORY_SPATIAL_SELF_INTERSECTION
TRAJECTORY_CLOSED_SPATIAL_PATH
```

對 solver-derived trajectory，termination 是 provenance。

跟 13 一樣：

\[ `\boxed{\text{termination}\neq\text{rejection}}`{=tex} \]

------------------------------------------------------------------------

# T. Acceptance Gates --- 15 Trajectory

建議 **30 gates**。

  ---------------------------------------------------------------------------------------------------
  Gate                                驗收內容
  ----------------------------------- ---------------------------------------------------------------
  T01                                 Trajectory identity 必須含 temporal coordinate；不得等同 07
                                      curve

  T02 \[NC\]                          固定兩條 unit-circle trajectories，證明 same spatial path /
                                      different temporal identity

  T03                                 Streamline / trajectory / streakline semantic types
                                      分開；streakline v1.0 NOT IMPLEMENTED

  T04 \[NC\]                          固定非定常場案例，streamline 與 pathline 不得被 identity
                                      collapse

  T05                                 physical time 與 generic curve parameter 分開

  T06                                 time unit 必須存在

  T07                                 需要 time scale 的資料缺 scale 時精確拒絕

  T08 \[NC\]                          固定不均勻時間 witness (t=(0,1,3,6))，差分必須得到速度 2

  T09                                 duplicate timestamp 單缺陷樣本精確拒絕

  T10                                 forward-time 中倒退 timestamp 精確拒絕

  T11 \[NC\]                          明確 BACKWARD trajectory
                                      使用遞減時間合法，證明「倒退數值」本身不是錯

  T12                                 OBSERVED / FIELD_INTEGRATED / EQUATION_SOLVED provenance 分開

  T13                                 離散 field 無 interpolation/reconstruction 時 integration
                                      精確拒絕

  T14                                 analytic velocity 與 estimated velocity 分欄

  T15                                 analytic acceleration 與 estimated acceleration 分欄

  T16 \[NC\]                          unit-circle velocity witness：(v(0)=(0,1,0))

  T17 \[NC\]                          unit-circle speed witness：(\|v\|=1)

  T18 \[NC\]                          unit-circle acceleration witness：(a(0)=(-1,0,0))

  T19 \[NC\]                          (r`\cdot `{=tex}v=0)、(v`\cdot `{=tex}a=0) 使用固定點手算

  T20 \[NC\]                          period (2`\pi`{=tex}) 與 arc length (2`\pi`{=tex}) 由解析
                                      reference 驗證

  T21 \[NC\]                          (r(t)) 與 (r(2t)) 同 path、speed 1 vs 2、period (2`\pi`{=tex})
                                      vs (`\pi`{=tex})

  T22                                 spatial self-intersection 標 diagnostic，不 rejection

  T23 \[NC\]                          固定 spatial self-intersection sample，證明相同 xyz 可對應不同
                                      t

  T24                                 playback speed 改變不得改 physical trajectory 或 physical speed

  T25                                 render controls 不得改 trajectory identity

  T26 \[NC\]                          projection/time-collapse boundary
                                      必須可由固定相機觸發，也必須存在另一相機/representation 不觸發

  T27 \[NC\]                          **Demonstrability：time encoding** 至少一個 sample
                                      能清楚顯示時間色階/marker 的變化；另有模式能關閉它。不能永遠
                                      on/off

  T28 \[NC\]                          **Viewport acceptance** 掃頁面實際可產生的 viewport
                                      range；trajectory、時間圖例、播放控制、讀數、警告不得互相遮蔽

  T29 \[NC\]                          **Truthful display** 浮點格式、時間單位、playback
                                      multiplier、physical speed 不得互相冒充；禁止裸露浮點垃圾

  T30 \[NC\]                          所有 rejection 做 single-defect + guard ablation；所有
                                      tolerance 無因次並跨 (10^{-6}`\ldots`{=tex}10^7)
  ---------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

## U. 規則 8 在 15 的專門落地

這一關我建議不要只測「某功能有沒有變」。

要固定做一組 **A/B demonstrability pair**。

例如時間顯示：

``` text
A — TIME_COLORED_PATH
同一條 trajectory：
早期 → 中期 → 晚期
顏色/legend 清楚可辨。

B — SPATIAL_POLYLINE
同一條 trajectory：
不做時間編碼。
明確標 TIME COLLAPSED。
```

以及 self-intersection：

``` text
A — 某視角下兩段投影重疊
→ boundary ON

B — 改固定相機角度
→ boundary OFF
```

重點就是你剛從 14 得出的完整規則：

\[ `\boxed{
\text{Can trigger}
+
\text{Can cease to trigger}
}`{=tex} \]

才證明這個 mechanism 真正在工作。

------------------------------------------------------------------------

## V. 15 的 freeze 核心

15 最後真正要守住的不是「會動的線」。

而是：

\[ `\boxed{
\text{Spatial Path}
+
\text{Time}
=
\text{Trajectory}
}`{=tex} \]

一旦把時間拿掉：

\[ (t,r(t)) `\xrightarrow{\pi_{\rm space}}`{=tex} r(t), \]

這是一個**有資訊損失的投影**。

所以同一條 3D 曲線：

\[ `\boxed{
\text{可以對應無限多個不同的 trajectories}
}`{=tex} \]

而 15 正好是我們從 3D primitive dictionary
走向下一階段的第一個真正接口：

\[ (x,y,z) `\quad`{=tex}`\longrightarrow`{=tex}`\quad`{=tex}
`\boxed{(t,x,y,z)}`{=tex} \]

但現在 **不要提前開 4D renderer**。15 v1.0
只需要把這個資料結構與資訊損失守住。

等這份進 repo，再跟我要 **15 Trajectory 示意圖**。

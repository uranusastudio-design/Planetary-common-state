# 六題狀態總表（中文對照）

```text
ORIGIN                 AI_GENERATED
AUTHOR_ATTRIBUTION     NONE
IS_DERIVED             TRUE
TRANSFORM_TYPE         TRANSLATION
CREATED_AFTER_AUTHOR   FALSE
MODEL                  Claude Opus 5
CREATED_AT             2026-09-20
DERIVED_FROM           millennium-v4-working.tex
                       SHA-256 c85f164ff5dbd0c9f2e405d6fc997bf3f7a42cc7f37557ad23cf7b5fac677ada
                       節次 Six-Problem Status at a Glance（目錄前）
SCIENTIFIC_AUTHORITY   NONE
REVIEW_ATTESTATION     NONE
```

## 翻譯規則（防漂移）

依 `DERIVED_WORK_MODEL.md` §5，下列詞**一律不翻譯**，保持原文：

```text
GAP   PASS   PROOF CANDIDATE   LOAD-BEARING GAP
```

理由：`GAP` 一旦翻成「待補」「差一點」，語氣即軟化；`SUPPORTED → PROVEN`、
`UNRESOLVED → FAILED` 這類漂移正是該節要求必須被測到的。**本檔寧可中英夾雜，
不求通順。**

專有名詞（Serrin、Selmer、Kato、Razborov–Rudich 等）同樣保留原文。

---

## 手稿卷首第一句

> All six problems remain unsolved in this manuscript; no chapter claims `PROOF CANDIDATE`.

**六題在本手稿中皆未解出；無任何一章宣稱 `PROOF CANDIDATE`。**

---

## 總表

### Navier–Stokes

| | |
|---|---|
| **已推到哪裡** | 臨界渦度／enstrophy 與 alignment 輸運；局部化通量與跨尺度審計 |
| **LOAD-BEARING GAP** | 從 Clay 容許的初始資料推出一個非循環、全域可用的 depletion／臨界可積性估計，以阻止 blow-up |
| **已淨化的死路** | Serrin／`L^∞`-strain 當假設；把方向相干性當免費輸入；固定尺度的 residual；未證的臨界 Morrey／alignment 傳播；把源項留著不控制的 packing 與 cyclic-cancellation 捷徑 |
| **STATUS** | `GAP` |

### Yang–Mills

| | |
|---|---|
| **已推到哪裡** | 格點到連續的譜目標，經 OS 重建、RG／尺度生成、以及一個均勻 coercivity／譜隙 gate 收窄 |
| **LOAD-BEARING GAP** | 建構非平凡的四維連續理論，並證明一個對 cutoff 與體積均勻的正物理譜隙，且**不得**假設 confinement、clustering 或譜隙本身 |
| **已淨化的死路** | 單通道質量；有限格點／Monte-Carlo 證據；裸 loop 緊緻性；只靠 plaquette telescoping；未重整化的局部 Hessian；有限階微擾的尺度生成；commutator／flat-direction 捷徑；local-gap 與 one-slab 捷徑 |
| **STATUS** | `GAP` |

### Hodge

| | |
|---|---|
| **已推到哪裡** | 有理 Hodge class 收窄到所缺的「代數 cycle／support 生產」機制 |
| **LOAD-BEARING GAP** | 建構一個非循環的定理，迫使每個有理 `(p,p)` Hodge class 落在代數 cycle class map 的像裡 |
| **已淨化的死路** | 把 Hodge 分解／調和代表當成解答；vector-bundle／Chern-character 換標籤；未生產 cycle 的代數 `K`-theory 等價；重述目標的 support-production 陳述 |
| **STATUS** | `GAP` |

### Riemann

| | |
|---|---|
| **已推到哪裡** | 把偏離臨界線的零點轉成質數分布的症狀；目前活著的門檻是獨立的平方根尺度算術消去 |
| **LOAD-BEARING GAP** | 證明一個獨立成立的算術／譜機制，迫使那個 half-exponent，從而排除 `Re ρ > 1/2` 的零點 |
| **已淨化的死路** | 目標 residual `\|Re ρ − 1/2\|`；假設 Hilbert–Pólya 實現；止於絕對收斂的正性；與 RH 等價的正性；無條件 PNT 誤差；把 Möbius 平方根界當假設；沒有新消去的泛用 bilinear 記號 |
| **STATUS** | `GAP` |

> **注意**：第一項死路是**作者自己這套 residual formalism 用在 RH 上的形式**。
> 手稿在這一題把自己的核心構造列為死路。

### Birch–Swinnerton-Dyer

| | |
|---|---|
| **已推到哪裡** | rank-one 機制已校準；高 rank 路線經 exterior／Selmer／Kato 與 rank-two derived-height 審計而收窄 |
| **LOAD-BEARING GAP** | 均勻地把解析的 leading order 橋接到算術／Selmer rank，並排除可能的 Tate–Shafarevich 貢獻，且**不得**引入 BSD／Bloch–Kato／ETNC 等價的輸入 |
| **已淨化的死路** | 純量 rank residual；同一個點的重複倍數；未建構的 regulator／高階 cycle；形式化的「複數階 → p-adic 階」轉移；「第 r 階導數 ⇒ r 個獨立方向」；過度限制的 exterior-vector 偵測器；沒有定理支撐的階數相符記號 |
| **STATUS** | `GAP` |

### P versus NP

| | |
|---|---|
| **已推到哪裡** | 函數不變量路線已審計並收窄；演算法路線與 hardness-magnification 路線**連同其障礙**一併記錄 |
| **LOAD-BEARING GAP** | 產出一個有效的 unrestricted 下界機制：現有的不變量路線撞上 RR／parity 障礙；Williams 需要更快的 general CircuitSAT；magnification 需要一個越過 locality barrier 的弱下界 |
| **已淨化的死路** | 單靠 witness geometry；counting；Fourier support；一般 degree；satisfying-set 拓樸；局部消元／CNF 爆炸；輸入區分數與 dependency-support 計數；**經 parity 淘汰的 dependency dispersion**；**把 magnification 當成接近解答** |
| **STATUS** | `GAP` |

> **注意**：最後一項死路是「**把放大定理當成接近答案**」——
> 手稿把這個**誇大行為本身**列進死路清單。

---

## 全本翻譯的風險（尚未進行）

全本 268 頁的中文翻譯**尚未製作**，且不建議草率進行：

- 手稿的價值在於狀態詞的精確性。翻譯是 `DERIVED_WORK_MODEL.md` §5
  所列漂移（`UNRESOLVED → FAILED`、`SUPPORTED → PROVEN`）最容易發生的環節。
- 若要進行，必須：逐 gate 比對狀態詞、狀態詞保持原文、另行登記為
  `TRANSFORM_TYPE: TRANSLATION` 的獨立衍生件，並保留來源 SHA-256。
- 產生原稿的對話已封閉，翻譯須在新對話進行，該對話沒有任何上下文。

**本檔涵蓋的是需要被核對的那一部分，不是全文的替代品。**

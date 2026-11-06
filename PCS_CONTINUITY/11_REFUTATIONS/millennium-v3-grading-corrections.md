# 三處被評級機制抓出的假對應

```text
RECORD_ID:      REF-0001
SOURCE:         millennium-v3.0 §2.2(3), §13.3
DOI:            10.5281/zenodo.22769958
EVIDENCE_STATE: OBSERVATION(作者自陳,逐字引用)
ORIGIN:         AUTHOR_ORIGINAL 之轉錄;本檔為 IS_DERIVED: TRUE
```

---

## 為什麼這筆紀錄值得單獨存

有框架的人通常只報成功。這是**框架抓到自己的假對應**,而且作者把它寫在
「本工作的貢獻」清單裡,不是藏在勘誤表。

三處全部來自本系列**較早的草稿**,被 V3.0 新引入的評級準則擋下。

論文自己的總結:

> Their common form is that **similarity of name or of notation concealed a
> difference of structure**, which is precisely what the grading criteria exist
> to prevent.

以及:

> the three corrections above being that mechanism in operation.

---

## 第一處 — Yang–Mills → 電漿工程

**位置** §6.9  **原等級** 被當成可承載推論的連結  **改判** Level D

> plasma propulsion and magnetic shielding rest on abelian Maxwell theory and
> MHD, in which `[A_μ, A_ν] = 0` and the non-abelian structure of Yang–Mills
> plays no part.

錯在哪:電漿推進與磁屏蔽靠的是**阿貝爾** Maxwell 理論與 MHD。
對易子為零,Yang–Mills 的非阿貝爾結構**完全沒有參與**。

共用的是「規範場」這個詞,不是結構。

---

## 第二處 — Hodge *theory* 與 Hodge *conjecture* 混用

**位置** §7.8  **改判** 工程對應掛在已證的分解上,與猜想無關

> the engineering correspondences derive entirely from the proved decomposition;
> the truth or falsity of the conjecture would change none of them.

錯在哪:所有工程對應(Helmholtz–Hodge 分解、離散外微積分)來自**已經證明的**
Hodge 分解。Hodge **猜想**的真偽不會改變其中任何一項。

把兩者混用,會讓讀者以為工程應用依賴一個未解的猜想 —— 或反過來,以為工程
上的成功替猜想提供了支持。兩個方向都錯。

---

## 第三處 — Poincaré *conjecture* 與 Poincaré *lemma* 混用

**位置** §4.8  **改判** 對應到的是引理,不是分類定理

> the statement corresponding to `Γ = ∮ F⃗ · dr⃗ = 0` is that closed forms are
> exact on a simply connected domain — the lemma, not the classification theorem.

錯在哪:環流積分為零所對應的,是「單連通域上閉形式必為恰當形式」——
那是 **Poincaré 引理**。與三維流形的**分類定理**(即 Poincaré 猜想)無關。

兩者共用一個人名。

---

## 這三處的共同形態

```text
similarity of NAME       concealed a difference of STRUCTURE
similarity of NOTATION   concealed a difference of STRUCTURE
```

三處都不是計算錯誤,是**命名相似掩蓋了結構差異**。
這一類錯誤不會被數值檢查抓到 —— 兩邊各自都對,只有橋是假的。

對 PCS 的意義:`pcs-math-relation-extraction.js` 若以名稱或符號相似度建立關聯,
會系統性地製造這一類連結。**名稱相似度不是結構證據。**

---

## Table 13.1 — 評級後的實際分布

論文稱這張表為「the most direct self-check in the work」:

> it shows that the links able to carry an inference are **few**.

| 等級 | 條目 |
|---|---|
| **A** | Navier–Stokes = 工程流動模型;quantum Yang–Mills = QCD;NP-complete 問題 = 任務規劃與排程;群 `E(F_p)` = 橢圓曲線密碼學;explicit formula 與 BSD main formula(數學內部) |
| **B** | Hodge 分解 → Helmholtz–Hodge 與離散外微積分;能量不等式 → 離散耗散性;mass gap → glueball 質量;`℘` 函數 → 可積系統;三維流形 → 能量能階集 |
| **C** | Leray 弱解 → CFD 收斂;ζ 零點對關聯 → GUE 統計;worst-case 複雜度 → 真實實例難度;RANS/LES → Navier–Stokes |
| **D** | Poincaré 猜想 → 閉迴路系統;Yang–Mills → 電漿推進;Hodge **猜想** → 多孔材料;ζ 零點 → 通訊頻譜;`rank E(Q)` 與 `Sha(E)` → 軌道穩定性;搜尋空間的「幾何」 |

### 推論規則(§3.3)

```text
Level A / B   推論可以沿著它走
Level C       必須標記為 conjectural
Level D       不得作為論證中的一個連結,carry no argumentative weight
```

> Level D is not an error: it can be a useful figure of speech.
> But it **may not appear as a link in an argument**.

注意 Level D 那一列 —— 那些正是**最好看、最容易被畫成圖**的對應。
自動產圖若沒有等級閘門,會優先畫出恰恰不能承載推論的那些。

---

## 作者自陳的限制(§13.4)

必須與上表一起保存,不得分離:

> **Subjectivity of the grading**: levels are assigned by the author.
> Borderline cases, especially between B and C, may be disputed.
> The value of the table is that it makes such disputes *specific*,
> not that it claims the grading is beyond question.

以及:

> **Cross-problem**: shared vocabulary such as "topology", "field" and
> "spectrum" denotes different mathematical objects in different chapters.
> As Table 13.1 shows, most cross-problem commonality sits at Level D —
> shared words, not shared structure — and no inference in this work rests on it.

---

## 待辦

```text
§6.9 / §7.8 / §4.8 原文尚未逐字讀取     僅讀了 §13.3 的摘述
Table 13.1 尚未轉成機器可讀              見 ../03_DATA_PROVENANCE/
較早草稿(V1.0 / V2.0)中這三處的原始文字   未定位 —— 那是 Timeline A 的證據
```

最後一項值得做:V1.0 與 V2.0 都在 `../01_AUTHOR_ORIGINALS/`。
把被改正前的原句找出來並列,就是 Two-Timeline Rule 的一個完整實例 ——
錯的那一版與改正並存,而不是讓改正看起來一直都在。

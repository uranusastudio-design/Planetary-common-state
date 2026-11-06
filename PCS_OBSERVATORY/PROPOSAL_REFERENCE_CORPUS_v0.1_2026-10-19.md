# 提案 · 參考語料與引用格式(裁定 ④)
**v0.1-PROPOSED · 2026-10-19 · 提案人 Claude · 採納人 (空)**

> 這是上一段我欠的那一題。我當時只問了,沒提案。
> **這一版是給你刪的。** 刪掉的就不進語料,不需要理由。

---

## 1 · 為什麼它存在

你的那句話就是全部的理由:

> 「也許我輸入了牛頓的公式、愛因斯坦的公式,我直接把公式丟進去,找對應的東西就好。
> **因為那些公式是本來就存在的東西。**」

公式本來就存在,**定義它們的論文也本來就存在**。所以語料只放兩樣:**一個名字 + 一條引用**。
不放解釋。要意思的人,照引用走到來源去。

`PCS MAY READ SYNTAX · PCS MUST CITE MEANING` —— 語料是**索引**,不是**權威**。

---

## 2 · 引用格式(四個必填欄)

```
author · year · title · where
```

`where` 是章節/頁/文章編號 —— **把一本書變成一個地方**的那個欄位。

**裸的 DOI 或網址不算引用。** `url` 只是方便,可以是 null。
→ `RC-05 A CITATION IS NOT A LINK`,少任何一欄模組直接 throw。

---

## 3 · 收錄層級

這一版**只開一層**:

| 層級 | 定義 | 這版 |
|---|---|---|
| `TEXTBOOK_STANDARD` | 研究所教科書當常識陳述、且能引到一個人打得開的地方 | ✅ 唯一 |
| 其餘 | — | ❌ 不收。卡片已經有 `MODEL_INFERENCE` 放它們 |

---

## 4 · 候選 13 筆 —— **請在這裡刪**

| 刪? | id | 名字 | 引用 |
|---|---|---|---|
| ☐ | `NEWTON_SECOND_LAW` | Newton 第二定律 | Newton (1687), *Principia*, Lex II |
| ☐ | `MASS_ENERGY_EQUIVALENCE` | 質能等價 | Einstein (1905), *Annalen der Physik* 18, 639 |
| ☐ | `EM_FIELD_TENSOR` | 電磁場張量 | Jackson (1998), *Classical Electrodynamics* 3e, §11.9 |
| ☐ | `YANG_MILLS_FIELD_STRENGTH` | Yang–Mills 場強 | Yang & Mills (1954), *Phys. Rev.* 96, 191 |
| ☐ | `EINSTEIN_FIELD_EQUATIONS` | Einstein 場方程 | Einstein (1915), *Sitzungsberichte*, 844 |
| ☐ | `SCHRODINGER_EQUATION` | Schrödinger 方程 | Schrödinger (1926), *Annalen der Physik* 79, 361 |
| ☐ | `DIRAC_EQUATION` | Dirac 方程 | Dirac (1928), *Proc. R. Soc. A* 117, 610 |
| ☐ | `CANONICAL_COMMUTATION` | 正則交換關係 | Dirac (1958), *Principles of QM* 4e, §21 |
| ☐ | `NAVIER_STOKES_MOMENTUM` | Navier–Stokes 動量式 | Batchelor (1967), *Intro to Fluid Dynamics*, §3.3 |
| ☐ | `EULER_LAGRANGE` | Euler–Lagrange 方程 | Goldstein 等 (2002), *Classical Mechanics* 3e, §2.3 |
| ☐ | `CONTINUITY_CURRENT` | 守恆流 | Noether (1918), *Nachr. Ges. Wiss. Göttingen*, 235 |
| ☐ | `HEAT_EQUATION` | 熱傳導方程 | Evans (2010), *PDE* 2e, §2.3 |
| ☐ | `WAVE_EQUATION` | 波方程 | Evans (2010), *PDE* 2e, §2.4 |

**這 13 條引用沒有任何一條被人檢查過。**
每筆 `verifiedByHuman: false`,`corpusScope()` 印的是 **「0 checked by a person」**。
→ `RC-03 CITED ≠ VERIFIED`。頁面沒辦法假裝相反。

---

## 5 · 五條新界線(這一階段加的)

| | 句子 | 擋住什麼 |
|---|---|---|
| RC-01 | `CANONICAL FORM MATCH ≠ THE USER MEANT THAT ENTRY` | 形對上 ≠ 你想說的是它 |
| RC-02 | `NAMED ≠ EXPLAINED` | 給了名字和引用 ≠ 給了意思 |
| RC-03 | `CITED ≠ VERIFIED` | 有引用 ≠ PCS 查過 |
| RC-04 | `ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED` | 語料裡沒有 ≠ 那不是成立的數學 |
| RC-05 | `A CITATION IS NOT A LINK` | 丟個網址不算引用 |

**沒有動到那五個來源歸因,也沒有動到七個 `PA_*`。** 有一支測試專門擋這件事。

---

## 6 · 你最早問的那條,現在答得出來了

輸入 `F_{\mu\nu} = \partial_\mu A_\nu - \partial_\nu A_\mu`,語料回:

```
electromagnetic field tensor · classical electrodynamics · TEXTBOOK_STANDARD
cited: J. D. Jackson (1998), Classical Electrodynamics, 3rd edition, §11.9
not checked by a person · CITED ≠ VERIFIED
does not say: this form is also the abelian limit of a non-abelian field
              strength; the shape alone does not say which one is meant
NAMED ≠ EXPLAINED
```

加上對易子 → 換成 **Yang–Mills 場強**,引 1954 那篇。

**我寫錯過一次,留著:** 我原本的註解說這條會回「同時是電磁場張量和 Yang–Mills」。
程式做不到 —— Yang–Mills 的標準形都帶對易子,兩筆不共用同一個形。
**阿貝爾極限是推導出來的事實,不是一種寫法。** 註解已改,警告改放在那筆自己的
`whatItDoesNotSay` 上,讀的人看得到。

`AMBIGUOUS_CANONICAL_FORM` 因此**今天的資料到不了**。我沒有為了讓它看起來有用而偽造一筆資料 ——
改成用**植入的一對**(熱傳導 / 擴散,同一條式子兩個文獻傳統)把它證出來,
另外一支測試斷言**今天 13 筆沒有任何一對撞形**。以後你加的筆撞到了,行為已經定義好。

---

## 7 · 狀態

| | |
|---|---|
| implemented | ✅ `pcs-reference-corpus.js` |
| tested | ✅ 22 支 · 全套 **3194 · pass 3193 · fail 0 · skipped 1**(今天跑的) |
| deployed | ❌ **還沒接到頁面** —— 語料內容要等你刪完才值得上線 |
| human-accepted | **空** |

**沒有動任何一個 `.html`,沒有重鑄 token。** 線上畫面跟昨天一樣。

---

*等你的刪除。刪完我接上卡片,然後走 D14。*

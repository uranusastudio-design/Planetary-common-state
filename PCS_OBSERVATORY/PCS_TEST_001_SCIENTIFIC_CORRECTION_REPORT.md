# PCS-TEST-001 — 科學判定修正報告

> MODE: SCIENTIFIC CORRECTION + REGRESSION TEST
> 未部署 · 未修改正式 D1 · 未合併 main · 未碰 Deep Space · 未重鑄部署 token
> 正式庫這一輪一次都沒有被寫入

## 結果

| | 修正前 | 修正後 |
|---|---|---|
| 有學術搜尋結果 | 5 / 7 | **7 / 7** |
| `NO_RESULT` | 2 | **0** |
| 有最近 canonical 候選 | 4 / 7 | **7 / 7** |
| F01/F02 的條目身分 | `STRING_IDENTICAL`(無條件) | **`EQUIVALENT_UNDER_CONDITION` + `entryIdentity: CONDITIONAL`** |
| 入庫 / 讀回 / B 重用 | 7 / 7 / 3 | 7 / 7 / 3(不變) |
| 正式產圖授權 | 0 | **0**(不變) |

**兩個科學問題都修掉了,而且沒有任何一條因此變成「已驗證」。**

---

## 0 · 先更正我上一份報告的診斷

上一份報告 §4 寫:LaTeX 召回失敗是因為「召回打分與查詢都用原始表示式,
沒有先跑 `normaliseNotation()`」。

**那是錯的。** `pcs-candidate-retrieval.js` 一直都有呼叫 `normaliseNotation`。

真正的原因是兩邊正規化**到不同的表示法**:

```
bundle 寫        div E = rho/epsilon0     curl E = -dB/dt      div B = 0
文章寫           \nabla \cdot \mathbf{E}  \nabla \times ...    \nabla \cdot \mathbf{B}
正規化之後       ∇*e=ρ/ε_0                ∇*e=-∂b/∂t           ∇*b=0
```

`∇` 與 `div` 是同一個算子的兩種寫法,而符號集合交集是 0、左邊主符號一個 `∇`
一個 `d`,分數永遠到不了 0.8 的門檻 —— **儘管那三條就在 bundle 裡**
(`PHY-F-00006` / `00007` / `00008`)。

不是沒有正規化,是正規化到了另一個表示法。

---

## Task A · 牛頓第二定律

### A.1 缺陷的精確位置

上一份報告說「參考語料把兩式無條件合併了」。更精確地說:

`pcs-entry-adjudication.js` 的檔頭註解寫著「資料裡已經有現成的例子:Observatory 的
`NEWTON_SECOND_LAW` 同時收錄…」,而且 `pcs-entry-adjudication.test.mjs` 早就斷言
它對 `PHY-F-00001` 要判 `MIXED_REVIEW_REQUIRED`。**那條目同時收兩種形式是刻意的
設計。** 裁定層一直是對的。

錯的是上游:**`matchRegistry` 在逐形式字串命中就短路回傳**,於是

```
F = dp/dt  →  STRING_IDENTICAL, found  →  「Registry 已有」
F = m a    →  STRING_IDENTICAL, found  →  「Registry 已有」
```

兩次都對,因為輸入確實與某一個 `canonicalForm` 逐字相同。但「對上了一個形式」
不等於「對上了這個條目」,而**條件等價那條規則從頭到尾沒有被呼叫過**。

規則存在於某個檔案裡,跟規則被執行,是兩件事。

### A.2 做了什麼

**沒有動語料。** 52 條、schema、`canonicalForms` 一個字都沒改 ——
`F = dp/dt` 與 `F = ma` 都還在條目裡,一般式仍是一般式。
既有測試明文禁止語料條目長出 `conditions` 欄位,那個分工被保留。

改的是兩處:

**1. `pcs-formula-conditions.js` 新增 `FORM_CONDITIONS`** —— 逐形式的適用條件:

```
F = dp/dt   一般式。不要求質量固定。
F = ma      僅在質量固定時成立。
F = m a     僅在質量固定時成立。與 F = ma 是同一式的不同排版。
```

三條的 basis 都是 `PCS_INFERRED_PENDING_REVIEW`,**不是** `SOURCE_STATED` ——
這幾句是人依 12.3A 指令寫的,不是從 Principia 讀出來的。宣稱來源明文寫出
就必須附得出位置,這裡沒有。

條目層級 `applicableConditions` 的 basis **維持 `NOT_DECLARED`**,而那仍然是對的:
那個欄位本身沒有被逐項宣告過,真正的宣告在 `FORM_CONDITIONS`,它有自己的 basis。
把它調強會讓「條目層級已經宣告完畢」變成一句不實的話。

**2. `matchRegistry` 去問條件層,並實際執行條件等價規則** ——
命中時把對上的形式與同條目其他形式真的比一次:

```js
matchRegistry("F = m a")
→ matchedForm:   "F = m a"
  formVerdict:   STRING_IDENTICAL        ← 關於那個形式,是真的,保留
  entryIdentity: CONDITIONAL             ← 條目身分是有條件的
  verdict:       EQUIVALENT_UNDER_CONDITION   ← 舊欄位因此降級
  matchedFormCondition: 僅在質量固定時成立 [PCS_INFERRED_PENDING_REVIEW]
  siblingForms: [{ form: "F = dp/dt", verdict: EQUIVALENT_UNDER_CONDITION,
                   condition: "質量固定 · mass is constant" }]
```

舊的 `verdict` 欄位在條目身分有條件時**降為 `EQUIVALENT_UNDER_CONDITION`**,
免得既有呼叫端沿用它就把條件丟掉。

### A.3 沒有被波及的

```
S = k_B ln W  →  BOLTZMANN_ENTROPY  entryIdentity: UNCONDITIONAL  verdict: STRING_IDENTICAL
```

單一形式的條目行為完全不變。`formsInterchangeable()` 對沒有宣告過的條目回
`interchangeable: true` **但 `declared: false`** —— true 不是「檢查過而且可以」,
是「這個條目沒有多形式的問題」,兩者分得出來。

### A.4 回歸測試

`pcs-registry-conditional-identity.test.mjs`,10 項,釘的是**規則被執行**:

- 牛頓三種寫法都不得回無條件的條目身分
- 形式層級的事實仍照實回報(`formVerdict` 與 `verdict` 刻意不同名)
- 對上的形式帶著自己的條件,一般式不得被標成需要質量固定
- **條件等價規則確實被跑過**:`siblingForms` 裡有一組 `EQUIVALENT_UNDER_CONDITION`,
  而且它的 condition 字串與 `CONDITIONAL_EQUIVALENCE` 那條宣告逐字相同
- 語料 52 條、schema、`canonicalForms` 一個都沒動
- 條件沒有被偽裝成來源說過的話(basis 不得是 `SOURCE_STATED`)
- 這次修正沒有授予任何驗證資格(`verifiedByHuman` / `humanReview` / `statementMatch` 不變)

---

## Task B · LaTeX 召回

### B.1 召回:多重表示法

新模組 `pcs-notation-representations.js` 產生同一條式子的幾種表面寫法:

```
ORIGINAL         \nabla \cdot \mathbf{B} = 0
NORMALISED       ∇*b=0
ASCII_OPERATORS  div b=0        ← 這一個才碰得到 bundle 的 "div B = 0"
```

接進 `pcs-candidate-retrieval.js` 成為第六個訊號 `SHARED_REPRESENTATION`(權重 2.0)。

結果:

| | 修正前 | 修正後 |
|---|---|---|
| F06 Gauss electric | 無候選 | **`PHY-F-00006` Gauss's Law for Electricity** (2.14) |
| F07 Gauss magnetic | 無候選 | **`PHY-F-00007` Gauss's Law for Magnetism** (2.40) |
| F08 Faraday | 無候選 | **`PHY-F-00008` Faraday's Law** (2.60) |

三條都召回到**正確的**那一筆。

**判定一個字都沒變** —— 三條仍然是 `UNDECIDABLE`。召回寬、裁定嚴,那條既有規矩
原封不動,`compare()` 仍然拿原始字串跑。

### B.2 實作時抓到的一個算子錯誤

第一版把算子交給 `normaliseNotation` 處理,結果**法拉第定律被寫成了散度**。

原因:`normaliseNotation` 把 `\cdot` 與 `\times` **都**映成 `*`。對純量乘法沒問題,
對向量微積分有 —— `∇·`(散度)與 `∇×`(旋度)是兩個不同的算子。

修法是表示法層從**原始字串**認算子,在正規化壓掉它們之前。
**沒有改 `normaliseNotation`** —— 它是比對器的核心,動它等於動全 repo 的判定。
測試把這件事釘住了,包括「`normaliseNotation` 仍然分不出來」這個事實本身。

### B.3 搜尋:四種寫法實測,結論跟我原本的設計相反

我原本以為把式子改寫得更可讀就能搜到。做出來之後高斯定律修好了,
**萬有引力與庫侖定律卻從有結果掉成 `NO_RESULT`** —— 改寫對純文字式子是雜訊。

所以四種查詢寫法各打一次真的 OpenAlex:

| 查詢寫法 | 重力 | 庫侖 | 磁高斯 | 電高斯 |
|---|---|---|---|---|
| 原始式子 + context | 2 | 3 | 0 | 0 |
| ASCII 寫法 + context | 0 | 0 | 3 | 0 |
| 可讀片語 + context | 0 | 0 | 3 | 1 |
| **只送 context** | **3** | **3** | **3** | **3** |

**只送 context 全面最好,而且標題最切題** —— 「Gauss's Law for Magnetism」、
「A Method Of Stating The Differential Form Of Gauss' Theorem」、「The Electrostatic Field」。

道理不難:OpenAlex 搜的是標題與摘要,式子字串在那裡是雜訊,人寫的描述才對得上。

所以查詢改成 **context 優先,沒有 context 才退回用式子片語**,
並記下 `queryBasis` 是哪一種。這是量出來的,不是設計出來的。

**這同時再一次說明為什麼證據等級封頂在 `BIBLIOGRAPHIC_ONLY`:**
我們搜到的是**關於這個主題的論文**,從來就不是「寫著這條式子的論文」。

### B.4 沒有升級任何證據

- `evidenceLevel` 最高仍是 `BIBLIOGRAPHIC_ONLY`
- `confirmsFormulaInSource` 十條裡**沒有任何一條**是 true
- `NO_RESULT` 與 `SEARCH_FAILED` 的 `evidenceLevel` 都是 `NONE`
- 原始式子一個字都沒改,原樣記在 `expression` 與 `representations[0]`

`pcs-notation-representations.test.mjs`,12 項回歸測試釘住以上每一條。

---

## Task C · 重跑逐條比較

全新隔離 D1,起跑 0 筆候選,相同文章、相同條件。

| ID | 公式 | Registry 判定(前 → 後) | 最近候選(前 → 後) | 搜尋(前 → 後) | 入庫 | 讀回 | B 重用 | 產圖 |
|---|---|---|---|---|---|---|---|---|
| **F01** | `F = dp/dt` | `STRING_IDENTICAL` → **`EQUIVALENT_UNDER_CONDITION`** · `entryIdentity: CONDITIONAL` | — | 未進行 → 未進行 | 未提交 | — | — | — |
| **F02** | `F = m a` | `STRING_IDENTICAL` → **`EQUIVALENT_UNDER_CONDITION`** · `entryIdentity: CONDITIONAL` | — | 未進行 → 未進行 | 未提交 | — | — | — |
| F03 | `E_k = (1/2) m v^2` | NOT_FOUND → NOT_FOUND | PHY-F-A0001 → PHY-F-A0001 | BIBLIOGRAPHIC_ONLY → 同 | ✅ | ✅ | ✅ | false |
| F04 | `F = G m_1 m_2 / r^2` | NOT_FOUND → NOT_FOUND | PHY-F-00005 → 同 | BIBLIOGRAPHIC_ONLY → 同 | ✅ | ✅ | ✅ | false |
| F05 | `F = k q_1 q_2 / r^2` | NOT_FOUND → NOT_FOUND | PHY-F-00003 → 同 | BIBLIOGRAPHIC_ONLY → 同 | ✅ | ✅ | ✅ | false |
| **F06** | Gauss electric | NOT_FOUND → NOT_FOUND | **無 → `PHY-F-00006`** | **`NO_RESULT` → `BIBLIOGRAPHIC_ONLY`** | ✅ | ✅ | 未引用 | false |
| **F07** | Gauss magnetic | NOT_FOUND → NOT_FOUND | **無 → `PHY-F-00007`** | **`NO_RESULT` → `BIBLIOGRAPHIC_ONLY`** | ✅ | ✅ | 未引用 | false |
| **F08** | Faraday | NOT_FOUND → NOT_FOUND | **無 → `PHY-F-00008`** | BIBLIOGRAPHIC_ONLY → 同(但命中更切題) | ✅ | ✅ | 未引用 | false |
| F09 | `dU = Q - W` | NOT_FOUND → NOT_FOUND | CF-THERMO-FIRST-LAW-CLOSED → 同 | BIBLIOGRAPHIC_ONLY → 同 | ✅ | ✅ | 未引用 | false |
| F10 | `S = k_B ln W` | `STRING_IDENTICAL` → `STRING_IDENTICAL` · `entryIdentity: UNCONDITIONAL` | — | 未進行 → 未進行 | 未提交 | — | — | — |

**重複提交**:7 條全部 `EXISTING_UNCHANGED`,候選 7 → 7、來源 7 → 7,一筆都沒多。

**跨使用者重用**:User B 引用三條,全部 `EXISTING_SOURCE_LINKED` +
`CONSISTENT_MATCH_CANDIDATE`,那三條的來源數 1 → 2。

**科學授權**:`verifiedByHuman` 0/7,`grantsFigureAuthorization` 0/7,
全庫 `figureAuthorized = 0`。後端與前端的 eligibility 判斷 7 筆全部一致。

---

## Task D · 面板 CSS

新增 `pcs-knowledge-panel.css`。原本的畫面是這樣:

```
資料庫已經有的公式 · Formulas already in the database7
```

標籤與數字之間什麼都沒有。現在標籤與數字分列兩端,中間虛線牽著,窄螢幕換行。

一條規則貫穿:**可信度的差別要看得出來,而且不只靠顏色。**
待審候選用虛線邊框與自己的標籤列,`✓` / `✗` 記號在「可以 / 不可以」前面,
所以單色列印、色覺差異、高對比模式下都還分得出來 —— 待審候選如果長得跟已驗證
紀錄一樣好看,那個層級就只存在於資料裡,不存在於讀者眼裡。

**這一支不在部署閉包裡**,正式頁面沒有載入它。要上線需要連同
`paper-analysis.html` 的閉包與版本標記一起處理,那是另外一次核准。

---

## 測試數量與新增失敗

| 範圍 | 基準 | 現在 | 新增失敗 |
|---|---|---|---|
| Observatory `node --test` | 3604 · pass 3601 · fail 2 | **3666 · pass 3663 · fail 2 · skip 1** | **0** |

既有失敗照實列出,沒有為求全綠改動不相關測試:
`deep-space-full-orbit.test.js`、`virgo-cluster.test.js`,都是 Deep Space 自己的,
基準就有。

新增的回歸測試:

```
pcs-registry-conditional-identity.test.mjs   10 項(Task A)
pcs-notation-representations.test.mjs        12 項(Task B)
```

---

## 這一輪沒有做的事

| 限制 | 狀態 |
|---|---|
| 不部署正式環境 | ✅ |
| 不修改正式 D1 | ✅ 這一輪一次都沒有寫入,連讀都沒有再讀 |
| 不合併 main | ✅ |
| 不改寫 Canonical Bundle 的科學身分 | ✅ 44 條一個欄位都沒動 |
| 不自動合併條目 | ✅ `mayAutoMerge()` 恆 false,候選入庫仍走條目裁定 |
| 不將 bibliographic match 升級為 formula verification | ✅ `confirmsFormulaInSource` 十條皆 false |
| 不因搜尋不到而假裝已驗證 | ✅ `NO_RESULT` / `SEARCH_FAILED` 的證據等級都是 `NONE` |
| 不因 CSS 而動部署閉包或重新部署 | ✅ CSS 未被任何已部署頁面載入 |

---

## 還需要你核准的事(沒有變)

三項正式操作仍然保留:

1. **`PCS_SUBMITTER_KEY`** —— 你自己設,不要給我
2. **正式 D1 套 `0008`** —— 先備份並核對 schema;正式庫的 `d1_migrations` 與 repo
   不一致那件事要一起看
3. **正式網站部署閉包** —— 並且**必須同時移除舊的 `latest-report.json` 報告機制**,
   不能只加新面板卻留著舊的洩漏路徑

第 3 項再說一次:**那個會把一個人的論文內容發佈給所有訪客的舊 mount,
現在仍然是線上頁面用的那一個。**

---

## 建議(不是待辦,等你決定)

**`NEWTON_SECOND_LAW` 的三條 `canonicalForms` 要不要拆成兩個條目。**
這一輪的修法是讓條目身分帶條件,語料沒動 —— 那解決了「被當成無條件相同」
這個下游問題。但語料裡一個條目同時是一般式與特例,本身仍然是一個會讓人誤讀的
形狀。拆開會讓 52 變成 53,動到既有驗收數字,所以我沒有自己做。

**`FORM_CONDITIONS` 目前只有一條。** 其他 51 條如果也有多形式的情況,
現在會回 `declared: false` —— 那是誠實的「沒檢查過」,不是「檢查過沒問題」。
要逐條補,需要人看。

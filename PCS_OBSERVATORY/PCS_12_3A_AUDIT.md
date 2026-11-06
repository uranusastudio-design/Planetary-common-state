# PCS §12.3A · 第一段 · 數據與測試審核

> 本輪只審核,未擴大實作。沒有 commit、沒有推 main、沒有部署。
> 每個數字都附可重現的算法,目的是讓人與 AI 都能自己跑一次驗證。

## 1 · 6,486 是怎麼來的 —— 不是 52 × 44

52 × 44 = **2,288**。實際配對數是 **6,486**,因為比對是在**式子**層級做的,不是條目層級。

| | 條目 | 展開後的式子總數 |
|---|---|---|
| Observatory Reference Corpus | 52 | **A = 138** |
| Canonical bundle | 44 | **B = 47** |

**6,486 = A × B = 138 × 47**,程式實際計數與這個乘積相符(已斷言)。

展開規則:

- Observatory 每條的 `canonicalForms` 是**同一條公式的多種寫法**。分布:2 種寫法的 21 條、3 種的 28 條、4 種的 3 條 → 138。
- Canonical 每筆取 `expression` + `equivalent_forms`。分布:1 種的 41 筆、2 種的 3 筆 → 47。(只有 3 筆帶 `equivalent_forms`。)
- 兩邊的每一對 `(mine, theirs)` 比對一次。因為展開彼此獨立,總數就是乘積。

**可重現**:`pcs-formula-normalization.test.mjs` 的「the 52 and the 44 are compared with every verdict recorded」斷言 `pairs > 6000`,並對 `tally` 做統計。

## 2 · 11 與 6 的口徑差異 —— 兩個不同的計數單位

**六種判定確實互斥**:一次 `compare()` 回傳且僅回傳一個 `verdict`,判定統計總和 = 6,486 = 配對總數,沒有任何一對被重複計入(已驗算)。

差異在**計數單位**:

| 單位 | 數 | 意義 |
|---|---|---|
| form-pair(式子對) | **11** | 4 STRING_IDENTICAL + 4 SYNTACTIC + 3 EQUIVALENT_UNDER_CONDITION |
| entry-pair(條目對) | **6** | 11 個式子對收斂到 6 組條目對應 |

一個條目對之所以能有多個判定,是因為兩邊各有多種寫法。完整對照:

| 條目對 | 式子對判定 |
|---|---|
| `NEWTON_SECOND_LAW` ↔ `PHY-F-00001` | EQUIVALENT_UNDER_CONDITION ×2 · **STRING_IDENTICAL** |
| `NEWTON_SECOND_LAW` ↔ `PHY-F-00002` | SYNTACTIC · **STRING_IDENTICAL** · EQUIVALENT_UNDER_CONDITION |
| `HOOKES_LAW` ↔ `PHY-F-00003` | SYNTACTIC · STRING_IDENTICAL |
| `GAUSS_LAW_MAGNETIC` ↔ `PHY-F-00007` | STRING_IDENTICAL |
| `FARADAY_INDUCTION` ↔ `PHY-F-00008` | SYNTACTIC |
| `LORENTZ_FORCE` ↔ `CF-EM-LORENTZ-FORCE` | SYNTACTIC |

11 = 3 + 3 + 2 + 1 + 1 + 1。

## 3 · 審核中發現的事:Observatory 的牛頓第二定律把兩個陳述收在同一條裡

`NEWTON_SECOND_LAW` 的 `canonicalForms` 同時包含 `F = ma`、`F = m a` **與 `F = dp/dt`**。

所以它對上 `PHY-F-00001`(`F = dp/dt`)時:

- `F = dp/dt` ↔ `F = dp/dt` → **STRING_IDENTICAL**
- `F = ma` ↔ `F = dp/dt` → **EQUIVALENT_UNDER_CONDITION**(質量固定)

**同一個條目對,同時存在「完全相同」與「只在條件下相同」。** 這不是比對器矛盾,是那個條目本身跨越了一個物理區別 —— 一般式與定質量形式被當成同一條公式的兩種寫法收錄了。

這正是「不得無條件合併」要擋的情況,而且它在資料裡**已經發生了**,發生在 Observatory 這一側。

### 由此產生一個未決的設計問題

當一個條目對的式子對判定不一致時,條目層級該取哪一個?

- 取最強(STRING_IDENTICAL)→ **條件會被靜默丟掉**,正是要防的事。
- 取最弱(EQUIVALENT_UNDER_CONDITION)→ 保守,但會說「牛頓第二定律只在條件下與它自己相同」,讀起來不對。
- 標為 `MIXED` 並要求人工裁定 → 誠實,但需要新的狀態。

**我沒有自己決定。** 目前的 `mayMerge()` 作用在**式子對**,不在條目對,所以此問題尚未影響任何輸出。接入 Registry 前必須先裁定。

## 4 · 六組對應的逐筆證據

| # | Observatory | Canonical | 判定 | 式子(左=Observatory) | 條件 |
|---|---|---|---|---|---|
| 1 | NEWTON_SECOND_LAW | PHY-F-00001 | EQUIVALENT_UNDER_CONDITION | `F = ma` ↔ `F = dp/dt` | 質量固定 |
| 2 | NEWTON_SECOND_LAW | PHY-F-00001 | EQUIVALENT_UNDER_CONDITION | `F = m a` ↔ `F = dp/dt` | 質量固定 |
| 3 | NEWTON_SECOND_LAW | PHY-F-00001 | STRING_IDENTICAL | `F = dp/dt` ↔ `F = dp/dt` | — |
| 4 | NEWTON_SECOND_LAW | PHY-F-00002 | SYNTACTIC_STRUCTURE_MATCH | `F = ma` ↔ `F = m a` | — |
| 5 | NEWTON_SECOND_LAW | PHY-F-00002 | STRING_IDENTICAL | `F = m a` ↔ `F = m a` | — |
| 6 | NEWTON_SECOND_LAW | PHY-F-00002 | EQUIVALENT_UNDER_CONDITION | `F = dp/dt` ↔ `F = m a` | 質量固定 |
| 7 | HOOKES_LAW | PHY-F-00003 | SYNTACTIC_STRUCTURE_MATCH | `F = -kx` ↔ `F = -k x` | — |
| 8 | HOOKES_LAW | PHY-F-00003 | STRING_IDENTICAL | `F = -k x` ↔ `F = -k x` | — |
| 9 | GAUSS_LAW_MAGNETIC | PHY-F-00007 | STRING_IDENTICAL | `div B = 0` ↔ `div B = 0` | — |
| 10 | FARADAY_INDUCTION | PHY-F-00008 | SYNTACTIC_STRUCTURE_MATCH | `curl E = - dB/dt` ↔ `curl E = -dB/dt` | — |
| 11 | LORENTZ_FORCE | CF-EM-LORENTZ-FORCE | SYNTACTIC_STRUCTURE_MATCH | `F = q(E + v×B)` ↔ `F = q(E + v × B)` | — |

第 10、11 兩組的差別只有一個空格;第 7 組只有一個空格;第 4 組只有一個空格。**這就是先前讀錯欄位時完全看不到的那一層** —— 兩個語料庫在同一條公式上只差排版。

## 5 · 十八支新測試

### `pcs-formula-normalization.test.mjs`(11 支)
1. F = ma 與 F = dp/dt 不合併,條件跟著判定走
2. 六種判定可達且互斥
3. 每種判定都說出它不主張什麼
4. 正規化只統一拼法,不做數學(斷言 `a+b ≠ b+a`、`2x/2 ≠ x`)
5. 符號名稱保留,兩條不同的律不會變同一形狀
6. 重寫規則無條件,條件式等價必帶條件
7. 沒有東西被推論進條件表
8. 只有掙到的判定才允許合併
9. 52 × 44 全矩陣比對並記錄判定
10. 六組對應就是這六組,附證據
11. 語法相同不繼承 canonical 的驗證狀態

### `dependency-closure.test.mjs`(7 支)
1. 走訪涵蓋 script src、靜態 import、字面值動態 import
2. 四條動態邊正是過去看不見的那四個目標,且都從凍結資產出發
3. 18 個模組無守衛,語料鏈三個檔案在其中
4. 四種狀態皆可表達,含 BASELINE_MISMATCH
5. 覆蓋宣稱只涵蓋真正解析到的邊;無法解析者列出
6. 同一檔案被多個 token 引用時看得見
7. 既有凍結守衛未被削弱(81 條完整、無例外清單)

## 6 · 測試現況

```
基準(本階段開始前)  3523 · pass 3520 · fail 2 · skip 1
現在                  3541 · pass 3538 · fail 2 · skip 1
新增失敗              0
既有失敗              deep-space-full-orbit.test.js:7 · virgo-cluster.test.js:19
```

兩項既有失敗屬 Deep Space,未碰。**整套 CI 未通過,因此不推 main、不部署。**

## 7 · 本輪未做

- 未接入任何一條到 Registry。
- 未更動任何 Canonical ID、驗證狀態、`frozen-assets.json`。
- 未對 18 個模組做納管(僅偵測與分類)。
- 未補 `corpus_commit`。
- 未與 Deep Space 協調 token。

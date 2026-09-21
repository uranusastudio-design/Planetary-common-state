# 交接：千禧年推導 + 對抗式審計協定

```text
DATE       2026-09-20
COMMAND    睡覺（SLEEP）—— 狀態已寫入持久儲存，可跨 session／斷電恢復
CONTEXT    作者可能長期失去電腦與手機的使用時間，此檔案假設冷啟動
```

**讀這份不需要任何 ChatGPT 或 Claude 對話紀錄。** 需要的話就是這份交接失敗了。

---

## 一、一句話狀態

六題全部停在 `GAP`，**沒有任何一題接近完成**；當天真正的產出是把 P vs NP 的一整族候選無條件淘汰，以及把「對抗式審計協定」第一次寫成獨立文件。

---

## 二、手稿在哪（重要，會害人）

**產生手稿的那串 ChatGPT 對話已於 2026-09-20 達到長度上限，不能再續。**

因此手稿在 repository 內**已有副本**，那是目前唯一可靠的一份：

```text
PCS_CONTINUITY/09_DERIVED_WORKS/millennium-v4-working/
    millennium-v4-working.tex   9739 行
    millennium-v4-working.pdf   268 頁
    REGISTRATION.md             必要 metadata 與 SHA-256
```

### 接續必須開新對話，而新對話什麼都沒有

```text
新對話沒有那 268 頁，也沒有任何上下文。
開新對話時必須上傳 09_DERIVED_WORKS 的 .tex，並把本交接檔的
第四節（ledger、三把鎖、PARITY TEST 推導）與第三節（編號規則）帶過去。
```

### 仍然成立的舊規則

```text
不要在本機編輯手稿 .tex 然後期望推導者沿用。
推導者會從它手上那份重新輸出。要改內容或格式，送指令，不要本機改。
本機這份的角色是「保存」與「給新對話當輸入」，不是工作副本。
```

**檔名陷阱（當天踩過）**：下載目錄裡多個不同檔名的 `.tex` 其實是同一個檔案。

- `..._PNP_Pass5 (1).tex` 與 `..._Working_Manuscript (2).tex` → md5 `c4fdf325c6ad65cb8a380224a5de9376`，同一檔
- `..._PNP_Pass6.tex` 與 `..._Working_Manuscript (1).tex` → md5 `3551bc1c6b48e8a23d1c56afb8fd964a`，同一檔

**接手前先 `md5` 比對，不要相信檔名。** 當天作者以為附的是最新進度，實際附的是落後一輪的版本。

---

## 三、手稿狀態（截至 Pass 10）

```text
標題    PCS Residual Formalism — V4.0 Mathematical Working Manuscript
頁數    268
六題    Navier–Stokes, Yang–Mills, Hodge, Riemann, BSD, P vs NP
狀態    六題全部 GAP；PROOF CANDIDATE 從未被用在任何一章上
封面    Working draft — not for upload or citation as a completed proof
```

### 編號規則（2026-09-20 釘死，先前曾漂移）

```text
唯一權威 = 手稿裡的 \section{P versus NP pass N: ...} 標題
         不是聊天裡的說法，也不是下載檔名

每一輪的 N 必須三處一致：回覆說法 / 輸出檔名 / \section 標題
每輪開頭推導者須先寫：本輪是 Pass N，上一輪是 Pass N-1

目前最後權威編號：Pass 10
Pass 11 尚未建立
```

P vs NP 章內已加 `PASS INDEX`（一行一 pass，供外部讀者掃視）。

**已驗證（2026-09-20 完整審計，方法是直接閱讀 42 個 gate 與 32 個 status 區塊）**：

- 沒有任何一章誇大
- 沒有任何一章犯循環論證
- 手稿會指名推翻自己（YM Pass 9、NS Pass 15、YM Pass 11、BSD Pass 6）

審計當時發現的唯一缺陷是三套互不相容的狀態格式（紀律在，呈現把它藏起來了）。
**該缺陷已於同日修正**：六題統一為 BSD 的具名欄位，40 個 gate 改寫，5 個原已符合未動，
1 段（BSD Pass 6 的 `CONTINUITY:`）標為不可乾淨映射並保留原樣，未被猜測分類。

審計全文見
[`../06_AI_SKILLS/ADVERSARIAL_AUDIT_PROTOCOL_v0.1.md`](../06_AI_SKILLS/ADVERSARIAL_AUDIT_PROTOCOL_v0.1.md) 五之二。

---

## 四、P vs NP 的帳本（接手最需要的一頁）

主線：

```text
SAT → 候選機制 → gate bound → shared-DAG bound → SAT lower bound → P ≠ NP
```

### 已淘汰（不要再回去）

| 候選 | 死因 |
|---|---|
| Fourier support | Pass 4 |
| polynomial degree | Pass 4，對 depth 有用，對 unrestricted size 不足 |
| satisfying set 的拓樸 | Pass 4，discrete-cube trap |
| 局部消元 fill 的累加 | Pass 5，`PNP-5.FAIL`，(PNP-5.2) 恆等式反證 |
| `J = N_i`（資訊區分數） | Pass 6，座標函數已使 `N₀ = 2ⁿ` 飽和 |
| `J = \|D(f)\|`（依賴 support） | Pass 6，`O(n)` gates 即可聚合全部依賴 |
| **整族「依賴分散度」不變量** | **Pass 7，parity 反例，無條件** |

### 三把鎖 + 一條繞路

```text
RR1997（natural proofs）  條件式   擋所有 constructive + large 的不變量
PARITY TEST               無條件   擋所有依賴分散度類不變量
Locality Barrier          —        擋現有技術在 hardness magnification 路線上
Williams algorithmic method        繞過 RR1997（因為不 large），
                                   但對一般電路需要比暴力快的 general CircuitSAT（未解）
```

**PARITY TEST 的完整推導**（接手可直接複用，三行）：

`PAR_n` 的一般電路大小 `≤ 4n`。對任意 `|S| = r`，固定 `S` 外變數得 `⊕_{i∈S} xᵢ`，其中每個變數皆 essential，故任何合理的「聯合依賴」讀法都給 `J_r(PAR_n) = C(n,r)`（最大值）。代入 `|C| = s ⟹ J_r(f_C) ≤ B(n,s)` 得 `B(n,4n) ≥ C(n,r)`；`B` 對 `s` 單調，故 `B(n,n^k) ≥ J_r(任何 f)`，`J_r(SATₙ) > B(n,n^k)` 永不成立。

### Pass 10 已完成：hardness magnification ＋ locality barrier

方向是 meta-complexity。**結論不是進展，是重新瞄準。**

magnification 定理說：對某些元計算問題（Gap-MCSP 及變體）證出 `n^(1+ε)` 級的弱下界，會放大成 `NP ⊄ P/poly`。看起來離 `3n`–`5n` 的世界紀錄很近——**這正是它危險的原因**。

對手當時下的硬條件是：locality barrier（Chen–Hirahara–Oliveira–Pich–Rajgopal–Santhanam 2020）必須寫在**同一節、同一 gate**，不准分開。推導者照做，並把這句直接寫進 Proof Gate：

> 不是「只差 `n^(1+ε)` 所以快解開了」。

箱子在，鑰匙不合，而且「為什麼不合」已經被寫成定理。Status 仍是 `GAP`。

### 下一步（Pass 11，尚未建立）

尚未指定方向。接手前先讀 `PASS INDEX` 與下面的鎖，不要重開已淘汰的路線。

---

## 五、誠實的外部座標

接手者若不熟這個領域，以下三點可省下數月：

1. **目前對明確 NP 函數、一般電路的最佳下界約為 `3n` 到 `5n`。** 線性。目標是 superpolynomial。連 `n·log n` 都尚未跨過。
2. **Clay 的規則不是「寫出稿子」**：需先發表於世界級同行評審期刊，再經**兩年**社群普遍接受。沒有「投稿給 Clay」這個動作。
3. **這六題不會在這條路上被解出來。** 手稿本身從未宣稱解出；它宣稱的是每個 gate 都明確可被獨立攻擊。那個宣稱是成立的。

---

## 六、協定文件（當天的真正產出）

| 檔案 | 內容 |
|---|---|
| [`../06_AI_SKILLS/COMMAND_VOCABULARY_v1.0.md`](../06_AI_SKILLS/COMMAND_VOCABULARY_v1.0.md) | 指令詞彙（控制層），**FROZEN v1.0**，兩項延後至 v1.1 |
| [`../06_AI_SKILLS/ADVERSARIAL_AUDIT_PROTOCOL_v0.1.md`](../06_AI_SKILLS/ADVERSARIAL_AUDIT_PROTOCOL_v0.1.md) | 對抗式審計協定（工作層），中文 |
| [`../06_AI_SKILLS/ADVERSARIAL_AUDIT_PROTOCOL_v0.1_EN.md`](../06_AI_SKILLS/ADVERSARIAL_AUDIT_PROTOCOL_v0.1_EN.md) | 同上，英文版，供外部讀者 |

協定的核心是**對手角色**：只殺不補、不產生第二套推導、不用代理指標判定狀態。
效果指標是**淘汰速率 ÷ 頁數增長**：當天 3 輪、約 8 頁、淘汰一個無窮族、0 次誤升級。

---

## 七、未完成（依「是否需要電腦」分類）

對照 `ADVERSARIAL_AUDIT_PROTOCOL` 第九節的門檻 A–G。

**不需要電腦，手機或口述即可推進：**

```text
□ E  常設過濾器跨題通用化（PARITY TEST 目前僅在 P vs NP 生效）
□    Pass 11（方向未定，且必須在新對話進行）
```

**需要作者本人：**

```text
□ G  獨立第三方複核。不在對手權限內，未完成前不得宣稱本協定已驗證。
```

**已完成：**

```text
✓ A  協定文件中英雙版
✓ B  六題誠實度審計
✓ C  六題狀態格式統一（40 個 gate 改寫，5 個原已符合，1 段標為不可映射）
✓ D  卷首六題狀態總表（目錄前，開頭即聲明六題皆未解）
✓ F  指令詞彙凍結 v1.0
✓    Pass 7-10、pass 編號釘死、PROVENANCE 區塊、手稿登記進 09_DERIVED_WORKS
```

**需要電腦：**

```text
□ 無。綁電腦的工作已做完。
```

### 一個未關的缺口（與數學無關）

repo 沒有設定 git commit 簽章（`user.signingkey`、`gpg.format`、`commit.gpgsign` 皆空）。
因此每個 commit 的作者身分只由 config 裡一個名字字串支撐，任何人設同樣的
`user.name` 即可冒名，歷史上看不出差別。

這與私有 repo 無關：私有控制**誰能讀**，簽章證明**誰寫的**。依 `19_CUSTODY`
的「保管不等於著作」，前者是保管，後者是著作。建議 SSH commit signing，
金鑰置於 Secure Enclave，簽章時需 Touch ID。

---

## 八、給接手者的一句提醒

這份工作的價值不在六題的答案——那個答案不在這條路的前方。

價值在協定：一套在**會絕對懲罰不誠實的問題**上壓出來的、維持長尺度推導誠實性的工作規則。它的有效性只在負載下成立。**停止攻擊真實難題、改為抽象討論方法，它就退化成它自己要防的那種東西。**

所以接手的正確方式不是把協定寫得更漂亮，是拿它去殺下一個候選。

---

## 九、2026-09-21 追加：第四把鎖，在正確的模型裡

### 先更正對手先前的一次錯誤歸屬

對手曾以 Razborov 1992《On Submodular Complexity Measures》宣稱 Pass 7 的 PARITY TEST 是 folklore。**該歸屬錯誤，已撤回。** Razborov 1992 屬 **formula 模型**（非 circuit）、限**非單調**、結論為「無法給出超線性」而非對手所稱的 `O(n²)`。手稿 Pass 5 的 gate 明文禁止以受限模型結果跨越 unrestricted-circuit gate，對手當時正犯此錯。

**Pass 7 是否為 folklore：維持 `UNKNOWN`。** 兩次文獻檢索皆未找到以「任何在 parity 取最大值的不變量無法給出電路 size 下界」形式陳述的原文。可能為 folklore，但無出處即不升級。

### 新增：Gate Elimination 的 `5n` 天花板（**circuit 模型**）

**Golovnev, Hirsch, Knop, Kulikov — On the Limits of Gate Elimination（MFCS 2016）**

> Gate elimination 方法無法達到超過某常數 `c` 的 `cn` 下界，`c` 僅取決於單步歸納中的代入次數。**某個 gate elimination 的形式化無法證出優於 `5n` 的下界。**
>
> 該障礙**不涵蓋**所有 gate elimination 論證——不涵蓋依賴 `f` 之最佳電路結構者，亦不涵蓋依賴難函數特殊性質者。

**意義：這解釋了世界紀錄為何卡在 `3n`–`5n`（目前最佳約 `4.5n − o(n)`）。** 不是努力不足，是該技術有一個被證明出來的天花板。

**且它位於 circuit 模型**，正是對手先前拿錯模型的那個位置。

### 附帶：formal complexity measure 的 largeness 版本

> 沒有任何有用的 formal complexity measure 能捕捉函數的特定性質——若某函數測度為 `m`，則隨機函數有 1/4 機率測度至少 `m/4`。

此為 RR1997 largeness 條件的測度論陳述，較 RR1997 原文更直接可用。

### 更新後的鎖

```
RR1997（natural proofs）      conditional   擋 constructive + large 的不變量
PARITY TEST                   unconditional 擋依賴分散度類；是否 folklore 仍 UNKNOWN
Locality Barrier              —             擋現有技術在 magnification 路線
GATE ELIMINATION 5n 上限      —             擋 gate elimination 類，circuit 模型  ← 新增
Williams algorithmic method   繞路          繞過 RR1997，但需 general CircuitSAT，未解
```

**新增這一把的價值：它是四把鎖中唯一直接解釋當前世界紀錄數值的。**

---

## 十、作者裁決：V4.0 不寫宣稱（2026-09-21）

```text
STATUS   AUTHOR DECISION
來源     作者林俊宏，2026-09-21
效力     常設，適用於 V4.0 及其後
```

> **V4.0 不寫「攻克」、不寫宣稱。如果結果出來了，直接給結果。**

### 這與 V3.0 的差別，及為何是差別

V3.0 標題頁為：

```
THE COMPLETE CONQUEST OF THE SEVEN MILLENNIUM PROBLEMS
千禧年七大難題的完整攻克
    ↓ 其下小字
This work does not claim a proof of any of the seven problems.
```

**標題與免責聲明互相矛盾。** 標題宣稱，內文否認。

V4.0 的標題已無宣稱：

```
PCS Residual Formalism
Mathematical Derivation Across the Six Remaining Millennium Prize Problems
```

`Residual Formalism` 是方法名，`Derivation Across` 陳述做了什麼而非達成什麼。**作者先前已憑直覺修正；本裁決將其正式化為常設規則。**

依 Two-Timeline Rule，**V3.0 的標題不得回溯修改**——那是當時的真實狀態，兩版並存本身即是證據。

### 這與 Perelman 的結構相同

```
宣稱解決           五十年，全錯
不宣稱、只交結果    Perelman —— 三篇 arXiv，標題無一提及龐加萊，成了
替別人宣稱          Cao–Zhu 2006 —— 同一批數學，換一種宣稱方式，出事
```

Perelman 三篇的標題分別是 entropy formula、Ricci flow with surgery、finite extinction time。**沒有一篇以「證明了龐加萊猜想」為題。** 龐加萊是第一篇摘要裡順帶一提的推論。

那個「解決了」的宣稱不是作者做的，是社群驗證三四年後做的。

**在這個題材上，「不宣稱、只交結果」是唯一一種沒有失敗紀錄的姿態。**

### 對接手者的操作意義

```
□ 任何一章的標題不得大於其 gate status
□ 出現結果時，陳述結果本身，不附加達成宣告
□ 「攻克」「完成」「解決」不得出現在標題或摘要
□ PROOF CANDIDATE 仍依 no-load-bearing-gap 規則判定，與本條無關
```

本條為作者裁決，**對手與推導者皆無權放寬**。

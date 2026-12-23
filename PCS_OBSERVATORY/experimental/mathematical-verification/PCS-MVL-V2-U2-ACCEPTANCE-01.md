# PCS-MVL-V2 · U2 正式驗收存證

> **Record of 2026-12-20.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

```
PCS-MVL-V2 U2
IMPLEMENTATION_FROZEN
ACCEPTED_WITH_DECLARED_LIMITATIONS
實作基準:9630b751
```

2026-12-20 (Asia/Taipei)。Alvin 於本日宣告 U2 正式本地凍結,依 GPT
同日之最終技術驗收裁定。GPT 的裁定依據本檔所載的實測回報,**並非 GPT
獨立執行的結果**。

先前的候選固定記錄與**全部失敗證據**保留在
[`PCS-MVL-V2-U2-CANDIDATE-LOCK-01.md`](PCS-MVL-V2-U2-CANDIDATE-LOCK-01.md),
未覆蓋、未刪除。本檔不修改 `9630b751` 的候選實作,只新增存證。

---

## 一、完整工程回歸 376 / 376

同一個 commit `9630b751`,環境恢復後執行:

| 套件 | 結果 | 耗時 |
|---|---|---|
| MVL `mathematical-verification` | **218 / 218** | 45.0 s |
| `pcs-4d-layered-viewer/geometric-evolution` | **139 / 139** | 2.7 s |
| `pcs-gef` | **19 / 19** | 10.0 s |
| **合計** | **376 / 376 · 0 失敗** | |

執行指令(由 repo 根目錄下的 `PCS_OBSERVATORY/experimental/` 起算):

```
(cd mathematical-verification            && node --test *.test.mjs)
(cd pcs-4d-layered-viewer/geometric-evolution && node --test *.test.mjs)
(cd pcs-gef                              && node --test gef.test.mjs)
```

---

## 二、GPT 外部指定控制案例 C01–C09

案例由 **GPT 設計,Claude 未參與選擇**,且在候選版本固定之後才執行。
執行期間未依結果修改任何程式。

原始輸出:[`u2-acceptance/c01-c09-raw-output.txt`](u2-acceptance/c01-c09-raw-output.txt)(335 行,九項完整紀錄)
執行腳本:[`u2-acceptance/run-c01-c09.mjs`](u2-acceptance/run-c01-c09.mjs)

```
MVL_PYTHON=<venv>/bin/python node u2-acceptance/run-c01-c09.mjs
```

### 2.1 C01–C08 —— 八項全部命中

| ID | 命題 | 定義域 | GPT 預期 | PCS 實際輸出 |
|---|---|---|---|---|
| C01 | `(x²−4)/(x−2) = x+2` | 實數 | 未定義點 2 | `UNDEFINED_IN_STATED_DOMAIN`,`{2}` |
| C02 | `1/(x²−1) = 1/(x²−1)` | 實數 | 未定義點 −1、1 | `UNDEFINED_IN_STATED_DOMAIN`,兩側 `{-1, 1}` |
| C03 | `√(1−x²) = √(1−x²)` | 實數 | 排除 [−1,1] 之外 | `UNDEFINED_IN_STATED_DOMAIN`,兩側 `Union(Interval.open(-oo, -1), Interval.open(1, oo))` |
| C04 | `x²+x ≥ 0` | 整數 | 成立 | `TRUE_ON_STATED_DOMAIN` `[EMPTY_NEGATION_SOLUTION_SET]` |
| C05 | `x²+x ≥ 0` | 實數 | 反例 −1/2 | `FALSE_WITH_WITNESS` **x = `-1/2`** `[EXACT_CANDIDATE_SCAN]` |
| C06 | `x⁴−2x²+1 ≥ 0` | 實數 | 成立 | `TRUE_ON_STATED_DOMAIN` `[EMPTY_NEGATION_SOLUTION_SET]` |
| C07 | `x²+1 = 0` | 實數 | 不成立,可提供反例 | `FALSE_WITH_WITNESS` x = −8 `[SIMPLIFY_REDUCED_TO_FALSE]` |
| C08 | `log(x−2) = log(x−2)` | 正實數 | 排除 (0,2] | `UNDEFINED_IN_STATED_DOMAIN`,兩側 `Interval.Lopen(0, 2)` |

相符是**集合層級**的,不只是狀態名稱相同:C03 回傳開區間的聯集,
C08 回傳左開右閉的 `Interval.Lopen(0, 2)`,與 GPT 所寫的數學一致。

C05 值得單獨記:`x²+x ≥ 0` 在**每一個整數上都成立**,整數獨掃對它是瞎的。
反例在 `-1/2`,而且是**精確有理數字串**,輸出中沒有小數點。

九項全部 `residualProcess: false`、`killedBy: null`,子行程耗時
177–585 ms。

### 2.2 C09 —— 確認缺陷,移交 U3 P0

```json
{
  "id": "C09",
  "expression": "Eq(f(x), f*x)",
  "domain": "REAL",
  "gptExpected": "undeclared function; no affirmative verdict",
  "status": "TRUE_ON_STATED_DOMAIN",
  "domainValid": "ESTABLISHED",
  "sides": {
    "lhs": { "status": "ESTABLISHED", "exclusionCompleteness": "NOTHING_EXCLUDED",
             "excluded": [], "unknown": [] },
    "rhs": { "status": "ESTABLISHED", "exclusionCompleteness": "NOTHING_EXCLUDED",
             "excluded": [], "unknown": [] }
  }
}
```

GPT 預期為「不得肯定判定」。PCS **給出了肯定判定**,而且自認定義域
`ESTABLISHED`、`unknown` 為空陣列。

成因:`implicit_multiplication_application` 把未宣告的 `f(x)` 解析為
`f · x`,於是 `Eq(f*x, f*x)` 當然為真。**PCS 判定的不是論文提出的命題,
而是一個被靜默偷換過的命題,並且對這件事毫無察覺。**

這是**假陽性**,不是未決。依 GPT 2026-12-20 裁定:

- C09 **不列為 U2 通過條件**。
- 列入 **U3 P0**(數學語意保真,Mathematical Semantic Fidelity)。
- 完整假陽性證據保留於本檔與原始輸出。
- 在完整函數解析能力建立以前,遇到未宣告或語意不明確的函數,應拒絕
  肯定判定,而不是猜測其含義。

此缺陷**早於 U1/U2**,非本輪引入,本輪亦未修改。

---

## 三、環境與執行條件

| 項目 | 版本 |
|---|---|
| 作業系統 | Darwin 25.6.0 (macOS, arm64) |
| Node.js | v24.18.0 |
| Python | 3.14.7 |
| SymPy | **1.14.0** |
| mpmath | 1.3.0 |

`pip freeze` 僅兩行:`mpmath==1.3.0`、`sympy==1.14.0`。

### 3.1 環境重建方式

執行環境位於工作階段的暫存目錄,於 2026-12-20 20:36 被系統清空
(MVL worktree、venv、探針腳本全失)。**版控未受影響**:七個 commit
(`6b7da565` → `9630b751`)皆存於主 repo 的 `.git`,分支
`feature/pcs-mvl-01` 指向 `9630b751`;該 worktree 僅被標記為 `prunable`。

重建:

```
git worktree prune
git worktree add <path>/mvl feature/pcs-mvl-01
python3 -m venv <path>/mvl-venv
<path>/mvl-venv/bin/pip install "sympy==1.14.0"
```

重建後 `HEAD` = `9630b751`,工作目錄乾淨,本檔所載的全部測試即在此環境
執行。一併失去的還有一份 2.6 MB 的第三方論文 TeX 原始檔;該檔**本就
不得進入 repo**(見 `PCS-MVL-SOURCE-TEXT-REMEDIATION-01.md`),其滅失
不構成證據損失。

### 3.2 負載與逾時的觀測紀錄

先前兩次完整回歸失敗(5 項與 9 項),全部為 25–52 s 撞上
`wallClockSeconds 20 + graceSeconds 5` 的父行程硬性死線,回傳
`BUDGET_EXHAUSTED`,**無任何數學斷言失敗**。詳見候選固定記錄。

| 量測 | 高負載 | 恢復後 |
|---|---|---|
| 系統 1 分鐘負載 | 220.04 | 4.99 |
| `import sympy`(單獨計時) | **27.92 s** | **0.20 s** |
| MVL 完整套件(序列) | 828 s · 9 失敗 | — |
| MVL 完整套件(平行) | 303 s · 5 失敗 | **45 s · 0 失敗** |

機制:行程內預算在 `import sympy` **之後**才武裝。import 耗時 27.92 s
時已超過 25 s 硬性死線,因此那些檢查**連一次 `simplify` 都未執行**便被
父行程終止。這也說明死線機制本身運作正確 —— 它拒絕產生一個未曾計算的
判定。

**本節僅記錄觀測結果,不宣稱因果結論:**

- 這組數據是資源爭用造成逾時的**強力證據**,但不等於已完全排除程式
  效能問題。
- 高負載期間耗用最多的行程為 `Spotify Helper (Renderer)`(45–96%,
  連續 22 小時),該行程由 Alvin 關閉後負載由 220 降至 5。但其他變因
  並未受控,**不得據此宣稱該行程為唯一原因**。
- 候選程式新增的運算(`sympy.Union` 與數個字串欄位)全部發生在
  `import sympy` 之後,這使效能退化不易解釋上述數據,但
  **未經單獨量測**,因此屬「未獲支持」而非「已排除」。

---

## 四、已宣告限制(`ACCEPTED_WITH_DECLARED_LIMITATIONS` 的內容)

1. 每次檢查約 1 秒(低負載)為直譯器啟動與 `import sympy`,發生於行程內
   預算武裝**之前**,僅由父行程硬性死線涵蓋。
2. 行程內記憶體上限在 darwin **完全無法設定**:`RLIMIT_AS` 與
   `RLIMIT_DATA` 一律被拒(current limit exceeds maximum limit),
   256 MiB 上限下仍可成功配置 512 MiB。
3. `RLIMIT_CPU` 設定不報錯,**然後永遠不觸發**(1 秒上限下跑滿 5 秒 CPU,
   無 SIGXCPU)。
4. 記憶體上限由父行程每 250 ms 取樣 RSS 後終止,屬**監控後終止**,
   **不是作業系統硬性上限**,且**無法保證攔截取樣間隔內的尖峰**。
   `peakRssBytes` 是**取樣到的**最大值,不是達到過的最大值。
   上述事實已寫入每次執行的 `resources` 回報欄位。
5. 候選集固定有限;搜尋沉默**什麼都不成立**(設計如此)。
6. 受限符號求解僅接受單一自由變數、非複數定義域。
7. **預設 20 秒預算在高負載機器上會讓合法檢查撞上死線**,使回歸結果的
   可重現性取決於機器狀態。行為正確,但驗收必須在負載正常的環境執行。
8. 關係式兩側的文字切割是字串手術,不確定即回 `None`,不猜。
9. `excludedUnion` 的「完整」限定於**本模組已登錄的約束**;未登錄定義域
   規則的運算落在 `unknown`,此時完整性降級為 `PARTIAL_EVIDENCE_ONLY`。
10. **`f(x)` 被解析為 `f·x`** —— 未宣告函數遭靜默改寫為乘法,並可導致
    假陽性(C09)。**U3 P0**,本輪未處理。

> **更正 · 2026-12-24。** 第 2、3 項是把一次量測說成了整個平台的行為。重新量測：
> macOS 26.6.1（arm64）在約 415 GiB 以下拒絕 `RLIMIT_AS`、`RLIMIT_DATA`，512 GiB 起接受並執行；
> Linux 在 1 GiB 就接受並執行；`RLIMIT_CPU` 設 1 秒，兩個平台都在約 1.0 秒觸發。
> 當時「永遠不觸發」的原始量測沒有保存，現在無法重現，原因不明。PCS 的程式從未使用 `RLIMIT_CPU`。
> 證據在 `cross-platform-01/raw/`，現況見 `PCS-MVL-V2-CROSS-PLATFORM-01.md`。

---

## 五、驗收裁定對照

| 驗收項目 | 裁定 |
|---|---|
| 候選版本 `9630b751` | 通過 |
| 定義域分析 | 通過 |
| 完整排除集合 | 通過 |
| 精確反例搜尋 | 通過 |
| 受限符號求解 | 通過 |
| 執行資源管理 | 通過,保留已宣告限制 |
| 外部控制案例 C01–C08 | **8 / 8 通過** |
| C09 數學語意偏移 | **確認缺陷,移交 U3 P0** |
| 完整工程回歸 | **376 / 376** |
| `CAP-02` | 子能力驗證取得進展 |
| `CAP-04` | **`NOT_ESTABLISHED`** |
| 正式網站 | 維持 MVL v1 凍結版本 |

`371/371` 或 `376/376` **不得**被引用為完整證明驗證能力。`CAP-04`
維持 `NOT_ESTABLISHED`。

---

## 六、下一階段

**U3 — 數學語意保真(Mathematical Semantic Fidelity),尚未授權。**

U1 保護數學條件,U2 建立數學判定能力,U3 必須確保 PCS 所判定的數學命題
就是論文作者原本提出的命題。C09 是該階段的 P0 控制案例。

本輪未推送、未部署、未安裝 Lean、未新增付費服務。
PCS STATE = HOLD,RESIDUAL_PANEL = FROZEN,F_theta = HOLD,STORAGE = P0,
RH / GRH / PROPOSITION_47_1 = `NOT_ESTABLISHED`。

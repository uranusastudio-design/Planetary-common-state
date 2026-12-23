# PCS-MVL-V2 · U2 收口候選版本固定記錄

> **Record of 2026-12-20.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

`CANDIDATE_LOCKED` · 2026-12-20 (Asia/Taipei)

Alvin 於 2026-12-20 授權 GPT 提出的「候選版本固定與正式驗收分離」方案。
本檔記錄候選版本的狀態與**全部失敗證據**。失敗紀錄不得刪除。

---

## 一、狀態

| 項目 | 狀態 |
|---|---|
| 三項收口修正 | 已實作 |
| 候選版本 | `CANDIDATE_LOCKED` —— 不再修改 |
| **U2 正式本地凍結** | **HOLD** |
| MVL 完整回歸 | **尚未通過** |
| 幾何演化 139 / 139 | 通過 |
| PCS-GEF 19 / 19 | 通過 |
| C01–C09 外部控制案例 | 尚未執行 |
| `CAP-04` | `NOT_ESTABLISHED` |

正式驗收需要:**MVL 218 + 幾何演化 139 + GEF 19 = 376 項**完整通過,之後
才以**同一個 commit** 執行 C01–C09。

---

## 二、三項收口修正

### 1. 排除集合:單一缺陷證據 vs 完整排除集合

GPT 核對 `1/x + 1/(1−x) = 1/(x(1−x))` 的排除集合,指出數學上應為
`{0, 1}` 而驗收報告只寫 `{0}`。重跑後結論與該假設相反:**引擎從頭就有
完整的集合**,壓縮失真發生在報告。

`domain_analysis.py` 每一側的紀錄新增:

| 欄位 | 語意 |
|---|---|
| `excluded[]` | **單一約束**的缺陷證據。永遠不是排除集合 |
| `excludedUnion` | 各筆的聯集 |
| `exclusionCompleteness` | 四級:`COMPLETE_FOR_RECORDED_CONSTRAINTS` / `PARTIAL_EVIDENCE_ONLY` / `NO_EXCLUSION_ESTABLISHED` / `NOTHING_EXCLUDED` |
| `exclusionNote` | 為什麼是這一級 |

`COMPLETE_FOR_RECORDED_CONSTRAINTS` 的三個前提缺一不可:沒有未決約束、
聯集成功形成、每一筆都帶著集合。而且那句話明寫「對本模組**已登錄的
約束**而言完整」—— 沒有登錄定義域規則的運算會落在 `unknown`,正是第一個
前提擋掉的情形。

### 2. 記憶體上限:接受現狀,把缺口寫進欄位

每一次執行的 `resources` 現在帶著:

```
memoryEnforcement: "PARENT_RSS_SAMPLING_THEN_KILL"
memoryHardLimit: false
memorySpikeBetweenSamplesGuaranteedCaught: false
memorySampleIntervalMs: <實際生效的間隔,非預設值>
wallClockScope: "TOTAL_PROCESS_INCLUDING_INTERPRETER_START_AND_IMPORT"
```

`peakRssBytes` 的說明改為「**取樣到的**最大值,不是達到過的最大值」。

### 3. 因果敘述更正

`execution_budget.py` docstring 先前以「0.4 秒預算在 2.47 秒後回報了正常
判定」作為截止訊號被 `except Exception` 吞掉的證據。**撤回。**該 2.47 秒
中約一秒是直譯器啟動與 `import sympy`,發生在計時器武裝之前,因此與
「預算正常、import 很慢」完全相容。

證據改為對照實驗 —— 同一份模組、同一個 0.3 秒預算、同一個確定性忙迴圈,
只改一個條件:

| 基底類別 | 結果 |
|---|---|
| `BaseException` | 穿過 `except Exception` → `BUDGET_EXHAUSTED`,附階段名 |
| `Exception` | **被 `except Exception` 吞掉** → 死線什麼都沒做 |

---

## 三、回歸失敗證據(完整保留)

### 3.1 通過的部分

| 範圍 | 結果 | 當時負載 |
|---|---|---|
| `domain-preservation` + `counterexample-search` | **34 / 34 · 0 失敗** · 117 s | 8–27 |
| `geometric-evolution` | **139 / 139 · 0 失敗** | 27–30 |
| `pcs-gef` | **19 / 19 · 0 失敗** | 27–30 |

### 3.2 失敗的部分 —— MVL 完整套件兩次都沒通過

**第一次(預設平行),218 項 · 213 過 · 5 失敗 · 303 s**

```
✖ an empty negation solution set can establish a claim, under three conditions (25027ms)
✖ the declared domain decides whether a logarithm is a defect              (39338ms)
✖ an inverse trigonometric bound is an excluded set, not a warning        (25356ms)
✖ an exact witness refutes what the backend left undecided                (26580ms)
✖ a satisfying point establishes nothing, and an out-of-domain one refutes nothing (52734ms)
```

**第二次(`--test-concurrency=1` 序列化),218 項 · 209 過 · 9 失敗 · 828 s**

```
✖ an exact integer refutes what simplify would not decide                 (28150ms)
✖ a claim true at every integer and false between them is still refuted   (33560ms)
✖ an empty negation solution set can establish a claim, under three conditions (32554ms)
✖ a silent search establishes nothing, and says so                        (25093ms)
✖ a normal run leaves no residual process and reports what it used        (25483ms)
✖ the result says the memory ceiling is sampling, not a hard limit        (25353ms)
✖ SymPy answers relative to the domain it was given                       (45817ms)
✖ an exact witness refutes what the backend left undecided                (25529ms)
✖ a satisfying point establishes nothing, and an out-of-domain one refutes nothing (26878ms)
```

**另有一次單獨執行 `domain-preservation.test.mjs`**(加入新測試後的第一次),
218 項之中的 `exact witness refutation is unchanged` 於 60847 ms 失敗,
斷言為 `actual: 'BUDGET_EXHAUSTED'`,`expected: 'FALSE_AT_WITNESS'`。
同一項在負載降低後的 34/34 那一次通過。

### 3.3 失敗的性質

- 全部失敗的耗時 **≥ 25 s**,等於 `wallClockSeconds 20 + graceSeconds 5`
  的硬性死線。
- 全部回傳 `BUDGET_EXHAUSTED`。**沒有任何一項是數學斷言失敗。**
- 兩次的失敗清單**不相同**,只有三項重疊。
- 序列化之後**更慢**(828 s vs 303 s)且**失敗更多**(9 vs 5)。

### 3.4 機器負載紀錄

| 時間 (Asia/Taipei) | 1 分鐘負載 |
|---|---|
| 18:02 | 52.25 |
| 18:18 | 8.37 |
| 18:31 | 86.47 |
| 18:41 | 23.38 |
| 18:52 | 40.79 |

行程總數 487。`ps -r` 前幾名:`Spotify Helper (Renderer)` 45–96%(連續
22 小時)、`WindowServer` 42%、`WebKit.WebContent` 30%、多個
`Google Chrome Helper`。

**沒有任何一個高耗用行程屬於 PCS 的測試。**查核 `mvl-venv` 的 Python
行程:**零個殘留**。這一點反過來再次驗證了 `residualProcess: false`。

同一套 MVL 測試在負載正常時的基準是 **213 項 / 37 s**。

### 3.5 尚未排除的可能

依 GPT 第 8 項裁示,**不得直接認定為環境問題**。目前證據支持機器資源
爭用是主要嫌疑,但以下未被排除:

1. 候選程式本身的效能退化(新增的 `sympy.Union` 計算雖小,未單獨量測)。
2. 子行程啟動成本在高負載下的非線性放大,未量測。
3. 每次檢查約 1 秒的直譯器啟動與 `import sympy`,在負載下可能遠不只 1 秒,
   而這段**發生在行程內預算武裝之前**,只由父行程的 25 秒硬性死線涵蓋。

環境恢復後若仍逾時,須提交效能與資源管理診斷,不得推給環境。

---

## 四、已知限制(第 7 項為本輪新增)

1. 每次檢查約 1 秒是直譯器啟動與 `import sympy`,在行程內預算之外。
2. 行程內記憶體上限在 darwin **完全無法設定**;上限由父行程 RSS 取樣執行。
3. 250 ms 取樣間隔內的記憶體尖峰**無法保證攔截**(本輪已寫入回報欄位)。
4. `RLIMIT_CPU` 設定不報錯,然後永遠不觸發。
5. 候選集固定有限;搜尋沉默什麼都不成立(設計如此)。
6. 受限求解只接受單一自由變數、非複數定義域。
7. **預設 20 秒預算在高負載機器上會讓合法檢查撞上死線**,導致回歸結果
   的可重現性取決於機器狀態。行為正確(算不完不給判定),但驗收必須在
   負載正常的環境執行。
8. 文字切割是字串手術,不確定就回 `None` 不猜。
9. **`f(x)` 被解析為 `f·x`** —— 未宣告函數遭靜默改寫成乘法。U1/U2 之前
   就存在,列為 **U3 P0**,本輪未處理。

> **更正 · 2026-12-24。** 第 2、4 項是把一次量測說成了整個平台的行為。重新量測：
> macOS 26.6.1（arm64）在約 415 GiB 以下拒絕 `RLIMIT_AS`、`RLIMIT_DATA`，512 GiB 起接受並執行；
> Linux 在 1 GiB 就接受並執行；`RLIMIT_CPU` 設 1 秒，兩個平台都在約 1.0 秒觸發。
> 當時「永遠不觸發」的原始量測沒有保存，現在無法重現，原因不明。PCS 的程式從未使用 `RLIMIT_CPU`。
> 證據在 `cross-platform-01/raw/`，現況見 `PCS-MVL-V2-CROSS-PLATFORM-01.md`。

---

## 五、接下來的順序(不得跳過)

1. 候選版本固定 —— **本 commit**。
2. 等待機器負載恢復正常。**不調高預算、不弱化測試、不修改候選程式、
   不反覆重跑。**
3. 以**同一個 commit** 執行完整 376 項回歸。
4. 回歸通過後,以同一個 commit 執行 GPT 外部指定的 C01–C09。
5. 全部通過後才宣告 U2 正式本地凍結,再進入 U3。

若候選程式需要修改,建立**新候選版本並重新驗收**;已執行過的外部控制
案例不得再稱為未參與開發的獨立案例。

未推送、未部署、未安裝 Lean、未新增付費服務。
PCS STATE = HOLD,RESIDUAL_PANEL = FROZEN,F_theta = HOLD,STORAGE = P0,
RH / GRH / PROPOSITION_47_1 = `NOT_ESTABLISHED`。

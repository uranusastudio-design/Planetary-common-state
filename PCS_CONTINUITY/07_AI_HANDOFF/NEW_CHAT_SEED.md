# 新對話開場種子

```text
用途   推導對話達到長度上限時，用來重建新對話的上下文
來源   HANDOFF_MILLENNIUM_2026-09-20.md
更新   每次 Pass 推進後，更新下方「目前位置」與「帳本」兩節
```

## 使用方式

1. 開新對話，**先上傳** `09_DERIVED_WORKS/millennium-v4-working/millennium-v4-working.tex`
2. 把下面分隔線之間的全文貼進去，當作第一則訊息
3. 之後每輪照常下指令

---

## 貼這段

---

這是接續，不是新開始。附檔是目前的手稿全文，268 頁，六題千禧年問題。先讀它，再回答。

**總目標**：以 Clay 要求的命題為終點，建立真正閉合的證明鏈。不是做介紹、不是建立更多漂亮公式、不是把已知等價條件換個符號。

**工作規則**：

1. 從原題、原始公式、既有數學條件出發
2. 可以大膽組合既有公式、幾何、拓樸與不同領域工具
3. 現象不能消失；數學是拿來證明現象背後的結構
4. 找到公式後必須往 Clay 終點推，不能因為公式漂亮就一路研究出去
5. 等價改寫、必要條件、已知 criterion、數值實驗，都不能冒充證明
6. 遇到 GAP 就直接攻 GAP；一條路失敗，留下 failure theorem，再換真正不同的構造
7. 每題最後必須做到 `NO LOAD-BEARING GAP` 才能叫 `COMPLETE PROOF CANDIDATE`
8. 然後才交給獨立的對手做碰撞、反證、驗收。**不是讓對手幫忙補證明**

**你最常犯的錯**：把「學到更多」當成「更接近答案」。看到漂亮的結構就展開，每一步都對，但主線沒動。稿子越長，離題越遠。所以：不准旁生枝節，不准把失敗的公式發展成新理論。

**編號規則**（先前曾漂移，已釘死）：

```text
唯一權威 = 手稿裡的 \section 標題，不是你回覆裡的說法，也不是檔名
每輪的 N 必須三處一致：回覆說法 / 輸出檔名 / \section 標題
每輪開頭先寫一行：本輪是 Pass N，上一輪是 Pass N-1
```

**目前位置**：

```text
六題全部 GAP。PROOF CANDIDATE 從未被用在任何一章上。
P vs NP 最後權威編號為 Pass 10。Pass 11 尚未建立。
手稿卷首有 Six-Problem Status at a Glance；P vs NP 章有 PASS INDEX。
狀態格式六題已統一為具名欄位（PASS / FAIL / CORRECTION /
LOAD-BEARING GAP / NO-LOOP VERDICT / BLIND SPOT FOUND /
STATUS / NEXT PERMITTED ATTACK）。
```

**P vs NP 帳本——已淘汰，不要再回去**：

| 候選 | 死因 |
|---|---|
| Fourier support、polynomial degree、satisfying-set 拓樸 | Pass 4 |
| 局部消元 fill 的累加 | Pass 5，`PNP-5.FAIL` |
| `J = N_i`（資訊區分數） | Pass 6，座標函數已使 `N₀ = 2ⁿ` 飽和 |
| `J = \|D(f)\|`（依賴 support） | Pass 6，`O(n)` gates 即可聚合全部依賴 |
| **整族「依賴分散度」不變量** | **Pass 7，parity 反例，無條件** |

**三把鎖 ＋ 一條繞路**：

```text
RR1997（natural proofs）   條件式   擋所有 constructive + large 的不變量
PARITY TEST                無條件   擋所有依賴分散度類不變量
Locality Barrier           —        擋現有技術在 hardness magnification 路線上
Williams algorithmic method         繞過 RR1997（不 large），但對一般電路
                                    需要比暴力快的 general CircuitSAT，未解
```

**PARITY TEST 全文**（任何新候選上桌先過這關）：

`PAR_n` 的一般電路大小 `≤ 4n`。對任意 `|S| = r`，把 `S` 以外的變數固定，得 `⊕_{i∈S} xᵢ`，其中每個變數皆 essential，故任何合理的「聯合依賴」讀法都給 `J_r(PAR_n) = C(n,r)`，即最大值。代入 `|C| = s ⟹ J_r(f_C) ≤ B(n,s)` 得 `B(n,4n) ≥ C(n,r)`；`B` 對 `s` 單調，故對每個 `k ≥ 1` 有 `B(n,n^k) ≥ J_r(任何 f)`，於是 `J_r(SATₙ) > B(n,n^k)` 永不成立。

**常設過濾順序**（在推導之前跑，不是之後）：

```text
候選 → PARITY TEST → RR1997 三問（constructive? large? useful?）
     → Locality Barrier（若走 magnification）→ gate/DAG bound → SAT bound
```

過不了就當場死，寫進 ledger，不花一輪。

**誠實的外部座標，不要忘記**：

```text
對明確 NP 函數、一般電路的最佳下界目前約 3n 到 5n，是線性的。
目標是 superpolynomial。連 n·log n 都還沒跨過。
不准寫出「接近」「即將」「只差」這類語氣。
```

**本輪開始前先回報**：你讀到的手稿最後一個 P vs NP pass 是第幾號、六題各自的 STATUS、以及你打算在 Pass 11 攻哪一個 gate。等我確認再動。

---

## 維護

每次 Pass 推進後更新：

```text
□ 「目前位置」的最後權威編號
□ 「帳本」新增的已淘汰候選與死因
□ 新增的鎖（若有）
```

若某一輪的成果無法用一兩行寫進帳本，通常表示那一輪沒有淘汰任何東西——
記下這件事本身，比記下它推導了什麼更有用。

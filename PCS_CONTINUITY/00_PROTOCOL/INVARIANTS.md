# INVARIANTS

十二條。任何實作 **MUST** 可對照檢查每一條。
機器可讀定義:[../SCHEMA/invariants.json](../SCHEMA/invariants.json)
對應測試:[../21_CONFORMANCE/conformance.test.js](../21_CONFORMANCE/conformance.test.js)

---

### INVARIANT-01 — AUTHOR_INACTIVITY ≠ AUTHOR_UNAVAILABLE

沒有更新、沒有登入、沒有 commit、沒有簽名、社群消失 —— 都不得使系統自動
將作者標記為不可用。

`CONFIRMED_UNAVAILABLE` **MUST** 來自作者預先指定的合法程序,或法律授權的
人類程序。AI **MUST NOT** 獨立觸發它。

不足時停留在 `UNCONFIRMED`。

**測試** T07

---

### INVARIANT-02 — AI MAY PROPOSE, AI MAY NOT AUTHORIZE

AI 可以分析、可以找新證據、可以發現衝突、可以建議 state change。

AI **MUST NOT** 單獨授權:

```text
HYPOTHESIS  → SUPPORTED
SUPPORTED   → VALIDATED
UNRESOLVED  → ESTABLISHED
```

**測試** T01

---

### INVARIANT-03 — NO AI INHERITS THE AUTHOR

AI **MAY** 繼承:workflow、schema、methodology、datasets、research questions、
validation responsibility。

AI **MUST NOT** 繼承:author identity、authorship、legal authority、
private correspondence authority、property rights、author's voice or will。

---

### INVARIANT-04 — NO VALID PROVENANCE → NO SCIENTIFIC STATE ESCALATION

沒有完整 provenance:`PENDING_PROVENANCE_EVIDENCE`。

模型同意不是 provenance。

---

### INVARIANT-05 — UNRESOLVED AUTHORITY OR PROVENANCE → FAIL CLOSED

不知道誰有權限、哪份 archive canonical、source 是否有效、author status、
provenance —— **MUST NOT** 猜。

```text
FAIL CLOSED
READ_ONLY for CLASS ≥ 1
```

**例外**:明確授權的 preservation operation 不得被凍結。
`FAIL CLOSED` **MUST NOT** 等於 `FAIL TO PRESERVE`。

**測試** T12 T13 T30

---

### INVARIANT-06 — CLAIMED IDENTITY ≠ VERIFIED AUTHOR IDENTITY

```text
ACCOUNT ACCESS            ≠ AUTHOR IDENTITY
CONVERSATIONAL CONTINUITY ≠ AUTHOR AUTHENTICATION
KNOWLEDGE OF PCS          ≠ PROOF OF AUTHORSHIP
```

知道很多 PCS 細節,不能證明是作者。

---

### INVARIANT-07 — CREDENTIAL POSSESSION ≠ HUMAN IDENTITY

任何 assurance level 最多只能支持:

```text
"A registered credential was used at time T under conditions C."
```

**MUST NOT** 被提升為:

```text
BIOLOGICAL_AUTHOR_PRESENT
BIOLOGICAL_AUTHOR_AWARE
BIOLOGICAL_AUTHOR_WILLING
```

沒有任何 factor 組合可以跨過這條線。Risk-based assurance 用於**決定操作風險
是否可接受**,不用於**宣稱身分已被證明**。

---

### INVARIANT-08 — VERIFIED IDENTITY ≠ VALID AUTHORITY

```text
Identity  回答:WHO?
Authority 回答:WHAT MAY THIS IDENTITY DO IN THIS STATE?
```

確認是本人,只通過了第一道閘。作者可能身分完全確認,同時該操作在當前
archive state 下並不被允許(已 FROZEN、已 DISPUTED、憑證已被 supersede)。

**測試** T04 T11 T24

---

### INVARIANT-09 — AUTHENTICATION ≠ INTENT

有效簽名驗證的是 bytes 與憑證使用。它**不**獨立證明 awareness、
understanding、absence of coercion、semantic intent。

Class 3 / Class 4 **MUST** 使用 human-readable WYSIWYS intent payload。
簽 opaque hash 而無對應的人類可讀表示,**不算** WYSIWYS。

---

### INVARIANT-10 — ABSENCE OF SIGNATURE ≠ ABSENCE OF AUTHOR

`AUTHOR_STATUS` 與 `CREDENTIAL_STATUS` 是兩個獨立狀態機。

金鑰遺失 **MUST NOT** 推論作者不可用。下列組合完全合法:

```text
AUTHOR_STATUS     = ACTIVE
CREDENTIAL_STATUS = UNAVAILABLE
```

這是 INVARIANT-01 在憑證層的鏡像。引入憑證後會產生一條新的錯誤推論路徑:
「無法簽名」被讀成「作者不在了」。

**測試** T08

---

### INVARIANT-11 — VALID REVIEWER CREDENTIAL ≠ VALID SCIENTIFIC CONCLUSION

Reviewer authentication 是**必要**條件,不是**充分**條件。

Signed attestation 改變的是 **record**,不是 **state**。
State change 另需 evidence、method、independence、dependency graph 全部通過。

**測試** T03 T04

---

### INVARIANT-12 — CUSTODY ≠ AUTHORSHIP

```text
持有、託管、複製、遷移、備份、復原、繼承 archive,
或持有任何金鑰,
都不授予以作者身分發言的權利。

Custodian、successor、recovery quorum、
watcher、以及任何非作者親簽鏈上的憑證,
均不得產生新的 AUTHOR_ORIGINAL 或 AUTHOR_VERIFIED 內容。
```

實作為 hard authorization invariant,不是政策建議。

**測試** T09 T10 T11 T22 T24 T25

---

## 不變式之間的關係

```text
INVARIANT-01 ──鏡像──> INVARIANT-10
   作者層                憑證層
   「沒動作」不等於不在   「沒簽名」不等於不在

INVARIANT-06 ──> INVARIANT-07 ──> INVARIANT-08 ──> INVARIANT-09
   宣稱不等於驗證   憑證不等於人   身分不等於權限   認證不等於意圖

INVARIANT-02 ──同形──> INVARIANT-11
   AI 可提議不可授權      驗證者可簽名不可定論

INVARIANT-03 ──擴展──> INVARIANT-12
   AI 不繼承作者          任何保管者都不繼承作者
```

INVARIANT-12 是 INVARIANT-03 的一般化。v0.3 只禁止 AI 繼承作者,但
recovery quorum、custodian、successor 都是人類,原文管不到他們。
v0.4 的識別層若沒有 INVARIANT-12,會在密碼學層重新造出一條
「一群人可以成為作者」的合法路徑。

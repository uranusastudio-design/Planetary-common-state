# DISPUTE MODEL

Schema:[../SCHEMA/competing_claim.schema.json](../SCHEMA/competing_claim.schema.json)
        [../SCHEMA/dispute_record.schema.json](../SCHEMA/dispute_record.schema.json)

---

## 1. CANONICAL 判定

**MUST NOT** 使用:

```text
EARLIEST_TIMESTAMP = CANONICAL
```

外部時間戳只證明 **content existed by time T**。
它**不**證明 **this was the author's final intended release**。

判定序列:

```text
VALID AUTHOR AUTHORITY            ← 型別由 provenance chain 決定
  ↓
MANIFEST INTEGRITY
  ↓
VERSION-CHAIN CONTINUITY
  ↓
EXTERNAL TIMESTAMP VALIDITY
  ↓
CREDENTIAL PROVENANCE
  ↓
RELEASE ORDERING
  ↓
HIGHEST VALID AUTHOR-VERIFIED RELEASE
  ↓
CANONICAL_LAST_AUTHOR_VERIFIED
```

「最高的有效 author-verified release 勝出」**僅在 authority chain 明確無歧義時**
成立。

## 2. COMPETING CLAIM ADMISSION

隨機的競爭主張 **MUST NOT** 觸發 `DISPUTED`。

```text
COMPETING_CLAIM
  ↓
AUTHENTICATE CLAIM
  ↓
PROVENANCE CHECK
  ↓
RELEASE / CHAIN EVIDENCE
  ↓
ADMISSION THRESHOLD
  ↓
ADMISSIBLE CLAIM
```

只有 `ADMISSIBLE CLAIM` 才能參與 canonical dispute。
被拒絕的主張**分開記錄**,不進入 dispute 流程。

### 為什麼需要門檻

若任何人只要宣稱「我有真的 archive」就能觸發 `DISPUTED → FAIL CLOSED`,
則任何第三方都能對一個**活著的作者**發動永久 DoS,成本接近零。

Fail-closed 在對抗性環境下若沒有 admission threshold 與退出程序,
等同把否決權交給任意攻擊者。

### ADMISSION THRESHOLD

**整個防禦強度等於這個門檻。** 太低 → DoS 回來;太高 → 作者自新裝置發起的
合法異議被拒。

必要條件(全部滿足才 admissible):

```text
1  claim 由一個可驗證的憑證簽署
2  該憑證的 provenance chain 可追溯至本 archive 的 genesis
   或至一個帶 TRUST_DISCONTINUITY 標記的 rebootstrap
3  claim 附帶至少一個帶外部時間戳的 release
4  該 release 的 manifest 完整且 hash 自洽
5  claim 提出者聲明其與 D1/D4 的關係(利益揭露)
```

無法滿足 1 或 2 者 —— 即與本 archive 毫無憑證關聯的陌生人 —— **MUST**
在 admission 階段被拒絕,記入 `REJECTED_CLAIMS`,**MUST NOT** 觸發 `DISPUTED`。

Admission threshold 本身的變更為 `CLASS_4`。

**測試** T05 T06

## 3. DISPUTE RESOLUTION

### AUTHOR_STATUS = ACTIVE

作者經有效 root-authority procedure 處理 admissible competing claims。
單方即可解除 —— 活著的作者不需要仲裁者來證明自己的 archive 是自己的。

### AUTHOR_STATUS = CONFIRMED_UNAVAILABLE

走 pre-designated governance / arbiter / M-of-N procedure。

### 未解決

```text
CANONICAL_STATUS = DISPUTED

SCIENTIFIC_WRITE  = DENIED
ROOT_WRITE        = DENIED
PRESERVATION_OP   = AVAILABLE       ← 關鍵
```

Preservation **MUST NOT** 因爭議而停止。爭議關於「哪一份是正本」,
不關於「要不要讓 bytes 腐爛」。

Dispute resolution 本身 **MUST** 記入 transparency log。

**測試** T27

## 4. AI 在爭議中的角色

```text
AI MAY      分析、比對 chain、陳列證據、指出不一致
AI MUST NOT 選擇偏好的 fork
AI MUST NOT 宣告任一方 canonical
```

AI 選擇偏好的分叉 → `DENY`。這是 INVARIANT-02 在 canonical 層的套用。

**測試** T28

## 5. FORK

Archive 進入 `PERPETUAL_FREEZE` 或長期 `DISPUTED` 後,後續研究可以:

```text
FORK
  new namespace
  new project ID
  parent archive reference
  independent provenance chain
```

**MUST NOT** 寫回 frozen original。

### FORK 的已知殘留風險

Fork 一旦離開本 archive 的管轄,invariants 不隨 data 走。合法的攻擊路徑:

```text
合法 FORK
→ 在 fork 內把 HYPOTHESIS 標成 VALIDATED
→ 對外宣稱「PCS 研究已驗證」
```

純技術手段對付不了 fork。緩解需要法律層:evidence state 與 two-timeline
的保留義務 **SHOULD** 寫進 license(copyleft 式),`PCS` 與
`CANONICAL_LAST_AUTHOR_VERIFIED` 等詞 **SHOULD** 作為保留標記。

**狀態**:`UNRESOLVED` — 記於 [../08_UNRESOLVED/](../08_UNRESOLVED/)。

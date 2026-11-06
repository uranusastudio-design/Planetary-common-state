# CREDENTIAL MODEL

適用不變式:07 08 12
Schema:[../SCHEMA/credential.schema.json](../SCHEMA/credential.schema.json)

---

## 1. 憑證型別

```text
AUTHOR_CREDENTIAL
VALIDATOR_CREDENTIAL
CUSTODIAN_CREDENTIAL
GOVERNANCE_CREDENTIAL
RECOVERY_CREDENTIAL
RECOVERED_OPERATIONAL_CREDENTIAL
```

## 2. 型別由 PROVENANCE CHAIN 決定

**這是整個識別層最關鍵的一條規則。**

```text
憑證型別 MUST 由 provenance chain 的終點推導。
憑證型別 MUST NOT 因為 JSON 欄位寫著 "type": "AUTHOR_CREDENTIAL" 而被信任。
```

```text
chain 終止於 GENESIS AUTHOR AUTHORITY
或 chain 終止於 AUTHOR-SIGNED ROTATION
  → 可推導為 AUTHOR_CREDENTIAL
  → MAY mint AUTHOR_VERIFIED

其他一切
  → MUST NOT mint AUTHOR_VERIFIED
```

驗證器 **MUST** 走完整條鏈。宣告的欄位僅為 hint,遇衝突時 **chain 覆蓋欄位**。

**測試** T22

## 3. 型別不可經 ROTATION 升級

```text
RECOVERED_OPERATIONAL_CREDENTIAL
  → CLASS_4 ROTATION
  → AUTHOR_CREDENTIAL

MUST FAIL
```

Rotation **保留**型別。型別僅能由**作者本人的 attestation** 升級。

沒有這條,NC-3 的修正只需一步即可繞過。

**測試** T10

## 4. CREDENTIAL_STATUS 狀態機

```text
ACTIVE ──► SUPERSEDED      (rotation)
   │
   ├─────► REVOKED         (明確撤銷)
   ├─────► COMPROMISED     (宣告遭洩)
   ├─────► UNAVAILABLE     (遺失、裝置損毀)
   ├─────► EXPIRED         (到期)
   └─────► FORKED          (偵測到分叉 rotation)
```

`FORKED` → Class 3/4 fail closed,僅 recovery 路徑可解。

### 狀態變更不得影響 AUTHOR_STATUS

見 [IDENTITY_MODEL.md](IDENTITY_MODEL.md) §3。

## 5. 能力矩陣

| 型別 | C0 | C1 | C2 | C3 | C4 | PRESERVATION |
|---|---|---|---|---|---|---|
| `AUTHOR_CREDENTIAL` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `VALIDATOR_CREDENTIAL` | ✓ | ✓ | ✓(僅其 domain) | ✗ | ✗ | ✗ |
| `CUSTODIAN_CREDENTIAL` | ✓ | ✗ | ✗ | ✗ | ✗ | ✓ |
| `GOVERNANCE_CREDENTIAL` | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ |
| `RECOVERY_CREDENTIAL` | ✓ | ✗ | ✗ | ✗ | ✓(僅 recovery) | ✗ |
| `RECOVERED_OPERATIONAL_CREDENTIAL` | ✓ | ✓ | ✓ | **✗** | ✓ | ✓ |

`RECOVERED_OPERATIONAL_CREDENTIAL` 的 C3 欄位是 `✗` 而非「需額外條件」。
它**結構上**不可能鑄造 `AUTHOR_VERIFIED`,不是政策限制。(INVARIANT-12)

## 6. ROTATION

```text
ROTATION_RECORD
  OLD_KEY_FINGERPRINT
  NEW_KEY_FINGERPRINT
  SIG_BY_OLD_KEY(new_key)       continuity
  SIG_BY_NEW_KEY(old_key)       bidirectional attestation
  PREVIOUS_ROTATION_HASH        強制成鏈,不得成樹
  CREDENTIAL_TYPE               MUST 等於舊憑證型別
  EFFECTIVE_FROM
  EXTERNAL_TIMESTAMP_PROOF
  TRANSPARENCY_COMMITMENT
  REASON: ROUTINE | DEVICE_CHANGE | SUSPECTED_COMPROMISE
```

雙向簽名兩個方向證明的事不同,兩個都需要:
單向只證明舊 key 認可新 key;雙向同時證明新 key 的持有者確實參與了交接。

### RO-1 SUPERSEDED,不是 retroactive invalidation

舊 key 標記 `SUPERSEDED_AT`。Supersession 之前且具外部時間戳的簽名維持可驗證。

若 rotation 等於 revoke,所有歷史 release 會在 rotation 當下全部失效。

### RO-2 Superseded key 保留異議資格

```text
SUPERSEDED key
  MUST NOT  signing authority
  MUST      保留 veto standing 與 dispute standing(永久)
```

**理由**:被偷的 old key → 攻擊者 rotate 到自己的 key → 真作者的 key 被標記
`SUPERSEDED` → 撤銷路徑 (a)「current key」對真作者已不可用。

無此條,一次成功的 rotation 即可把真正的作者永久鎖在門外。

### RO-3 分叉偵測

同一 old key 產生兩份 chain-valid 但指向不同 new key 的 rotation:

```text
CREDENTIAL_STATUS = FORKED
→ CLASS 3/4 FAIL CLOSED
→ 僅 recovery 可解
```

偵測依賴 transparency log 的 total order。

## 7. REVOCATION

```text
(a) current key 自簽
(b) offline recovery credential
(c) pre-designated M-of-N recovery quorum
```

### RV-1 TIME_UNKNOWN 規則

簽名本身不含時間。只有外部時間戳賦予它時間。

```text
任何不具外部時間戳證明的簽名
  → TIME = TIME_UNKNOWN
  → MUST NOT 針對任何 EFFECTIVE_FROM 窗口評估
  → MUST NOT 被 admit 為 CLASS 3/4 之證據
```

這是 backdating 的唯一防線。

### RV-2 撤銷不得無條件回溯

```text
release timestamped BEFORE compromise EFFECTIVE_FROM   → 仍然 VALID
release timestamped AFTER                              → DISPUTED
```

沒有這條,金鑰被偷一次 = 整個研究歷史作廢。而那正是攻擊者想要的結果 ——
偷 key 不為了偽造,只為了讓你自己把歷史全部宣告無效。

### RV-3 時間戳來源

**MUST** 使用 ≥2 個**類型不同**的時間戳機制。同類型有共同失效模式。

### RV-4 TSA 會停止營運

一個在 20XX 關閉的 TSA,會讓它服役期間的所有時間戳變得不可驗證,除非在
關閉前重新錨定 —— 而重新錨定是 `P4_CRYPTOGRAPHIC_REANCHOR`,需要有效的
custodian。

**此依賴直接連回 [../19_CUSTODY/CUSTODY_MODEL.md](../19_CUSTODY/CUSTODY_MODEL.md):
custodian 機制失效將導致密碼學證據隨時間自然失效。**

## 8. 不得存入 Archive

```text
PRIVATE KEYS
PASSWORDS
RECOVERY SECRETS
BIOMETRIC TEMPLATES
AUTH TOKENS
LIVE CREDENTIALS
```

**MAY** 記錄:asset location、lawful access procedure、authorization requirements。

**MUST NOT** 把 `DATA + KEYS` 放在一起。

測試用憑證 **MUST** 標記 `TEST_ONLY` 與 `NON_PRODUCTION`。

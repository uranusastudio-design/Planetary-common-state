# PRESERVATION MODEL

Schema:[../SCHEMA/original_bytes_manifest.schema.json](../SCHEMA/original_bytes_manifest.schema.json)
        [../SCHEMA/format_migration_record.schema.json](../SCHEMA/format_migration_record.schema.json)

---

```text
FAIL CLOSED  MUST NOT  等於  FAIL TO PRESERVE
```

保存不是一個靜止狀態。它是一組持續的寫入動作:複製、異地備援、
fixity 檢查、bit-rot 修復、載體更新、格式遷移、密碼學重新錨定。

凍結全部寫入,就是規定了一個漂亮的死亡程序。

## 1. 權限分層

```text
AUTHOR_RECORD_WRITE        ← PERPETUAL_FREEZE 凍結
SCIENTIFIC_STATE_WRITE     ← PERPETUAL_FREEZE 凍結
PRESERVATION_OPS_WRITE     ← MUST 保持可用
```

`PRESERVATION_OP` 獨立於科學/根權限階梯。
Preservation **MUST NOT** 被視為增加科學權威。

## 2. 操作族

```text
P0_FIXITY_VERIFY            唯讀驗證              任何人,永不凍結
P1_BITWISE_REPLICATION      逐位元複製            custodian
P2_STORAGE_MIGRATION        更換儲存載體/位置     custodian
P3_FORMAT_MIGRATION         產生衍生格式          executor + independent verifier
P4_CRYPTOGRAPHIC_REANCHOR   重新錨定時間戳/hash   custodian
```

全部 **MUST NOT**:改變 scientific semantics、改變 evidence state、
改作者文字、產生作者新聲明、偷偷替換 canonical content。

偵測到 semantic drift → `QUARANTINE` → `FAIL CLOSED` → `DO NOT PROMOTE`。

## 3. P0 — FIXITY

**MUST** 對任何人開放,供獨立驗證。

### ORIGINAL_BYTES MANIFEST

維護一份列出**應存在**的完整 `ORIGINAL_BYTES` 物件清單。

```text
ORIGINAL_OBJECT_ID
PATH_OR_LOGICAL_ID
HASH_ALGORITHM
HASH
SIZE
CREATED_AT
PROVENANCE
PRESENCE_STATUS     PRESENT | MISSING | QUARANTINED
```

### 為什麼 manifest 是必要的

**刪除是靠「省略」發生的,不是靠「取代」。**

一個 custodian 執行 storage migration 時,只要不把某些 original 複製過去,
它就安靜地消失了 —— 沒有任何 hash 不匹配,因為根本沒有東西可以比對。

```text
缺席 MUST 可被偵測
MUST NOT allow migration by omission
```

**測試** T14

## 4. P1 — BITWISE REPLICATION

```text
source bytes == destination bytes     逐位元
verify hash equality
record CUSTODIAL_RECORD
```

`BEFORE_HASH == AFTER_HASH` 為此操作的不變式。

## 5. P2 — STORAGE MIGRATION

原始 bytes **MUST** 保持逐位元相同。儲存載體或位置 **MAY** 改變。

```text
verify complete manifest BEFORE
verify complete manifest AFTER

detect:
  missing object
  extra unexpected object
  hash mismatch
```

三種偵測缺一不可。只檢查 hash mismatch 會漏掉 omission;只檢查 missing
會漏掉注入。

## 6. P3 — FORMAT MIGRATION

格式遷移**會**改變 bytes。因此:

```text
BEFORE_HASH == AFTER_HASH     NOT required
```

取而代之:

```text
ORIGINAL_BYTES MUST remain preserved forever
migrated output IS a DERIVED_ARCHIVAL_COPY
```

### FORMAT_MIGRATION_RECORD

```text
SOURCE_OBJECT_ID
SOURCE_HASH
DERIVED_OBJECT_ID
DERIVED_HASH
TRANSFORM_TOOL
TRANSFORM_VERSION
TRANSFORM_PARAMETERS
TRANSFORM_REPRODUCIBLE       TRUE | FALSE
TRANSFORM_TOOL_ARCHIVE_REF
VALIDATION_METHOD
VALIDATION_RESULT
EXECUTOR
INDEPENDENT_VERIFIER         MUST ≠ EXECUTOR
CANONICAL_FOR_CITATION       預設指向 SOURCE_OBJECT_ID
TIMESTAMP
CUSTODIAL_SIGNATURE
```

### EXECUTOR ≠ INDEPENDENT_VERIFIER

P3 是唯一被允許改變 bytes 的操作。若執行者同時是驗證者,就是
self-certification —— 而語意等價在一般情況下不可判定,沒有任何自動檢查
能替代獨立的第二方。

**測試** T15 T16

### TRANSFORM_REPRODUCIBLE

第三方 **MUST** 能從 `ORIGINAL_BYTES` 重跑 transform 得到 bit-identical
`DERIVED_HASH`。

不可重現者標記 `FALSE`,assurance 降級 —— 該衍生副本永遠無法被獨立驗證。

### TRANSFORM_TOOL_ARCHIVE_REF

工具本身 **MUST** 被封存。2026 年的工具版本在 2060 年不會存在,
而沒有工具就無法重現,`TRANSFORM_REPRODUCIBLE: TRUE` 會變成空話。

### CANONICAL_FOR_CITATION

預設指向 `ORIGINAL_BYTES`。Derived 僅作為 access aid。

沒有這個欄位,引用會隨時間自然漂到衍生副本上,語意漂移會以預設方式獲勝。

## 7. 語意保存的已知限制 — 誠實記錄

```text
「偵測到 semantic drift 就隔離」是一條規則。
它沒有一個通用的偵測器。
```

* PDF → PDF/A、資料集重新編碼、檔案系統遷移後的語意等價,一般情況下**不可判定**
* 文字可比對抽取結果,但抽取本身有損且依賴工具版本
* 圖、程式、二進位資料、儀器原始檔沒有通用等價檢查

因此本協定**不依賴**自動漂移偵測作為主要防線。主要防線是三個結構性機制:

```text
1  ORIGINAL_BYTES 永不被取代            損害不可逆性被消除
2  EXECUTOR ≠ INDEPENDENT_VERIFIER      self-certification 被消除
3  CANONICAL_FOR_CITATION → ORIGINAL    預設漂移被消除
```

`VALIDATION_METHOD` 欄位記錄該次遷移**實際使用**的檢查方式,
**MUST NOT** 宣稱該方式證明了語意等價。

## 8. PERPETUAL_FREEZE

```text
AUTHOR_RECORD_WRITE        DENIED
SCIENTIFIC_STATE_WRITE     DENIED
ROOT_SCIENTIFIC_MUTATION   DENIED

PRESERVATION_OPS_WRITE     PERMITTED    依 preservation authority 規則
CUSTODIAL_SUCCESSION       PERMITTED    窄範圍
CLASS_0_READ               PERMITTED
```

**測試** T12 T13

## 9. 格式保存

```text
ORIGINAL_FORMAT
+
ARCHIVAL_REPRESENTATION
```

轉換後的一律 `IS_DERIVED = TRUE` + `SOURCE_HASH`。
Sanitization **MUST NOT** 產生新的 Author Original。

```text
RESTRICTED_RAW
  → SECRET / PII SCAN
  → SANITIZATION
  → RESEARCH_ARCHIVE
  → optional PUBLIC
```

Sanitized copy:`IS_DERIVED = TRUE` + `RAW_SOURCE_HASH`。

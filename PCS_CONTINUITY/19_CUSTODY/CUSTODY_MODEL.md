# CUSTODY MODEL

適用不變式:05 08 12
Schema:[../SCHEMA/custodial_record.schema.json](../SCHEMA/custodial_record.schema.json)

---

## 核心規則

```text
INVARIANT-12   CUSTODY ≠ AUTHORSHIP
```

Custodian credential **MUST NOT** 蘊含 author authority。

**測試** T11

## 1. 為何 custodian 需要完整 lifecycle

C3 允許 `PERPETUAL_FREEZE` 下繼續 preservation。但「允許」必須回答
**允許誰**。

若 custodian 域沒有 lifecycle,在 freeze 下會發生:

```text
PERPETUAL_FREEZE
→ PRESERVATION_OPS_WRITE = PERMITTED
→ 需要 CUSTODIAL_SIGNATURE
→ 需要有效 custodian credential
→ 取得/更換 custodian credential = CLASS_4
→ CLASS_4 = DENIED
→ 沒有有效 custodian
→ 沒有合法的 preservation op
→ FAIL TO PRESERVE
```

而時間尺度讓它必然發生:custodian 是機構,機構會倒閉、被併購、退出業務。
在數十年尺度上,「凍結當下預先註冊的那一個 custodian 仍然存在且仍持有可用
金鑰」的機率很低。

不合規的另一個結局更糟:讓 preservation op 在無有效簽名下執行 →
任何取得儲存存取權的人都能自稱 custodian → **custodian 成為架構中唯一不需
憑證就能改變 bytes 的角色**。

## 2. CUSTODIAN CREDENTIAL LIFECYCLE

與 D1 平行的完整生命週期:

```text
registration
rotation
revocation
compromise handling
succession
expiry
transparency records
```

Schema 與 D1 共用 [../SCHEMA/credential.schema.json](../SCHEMA/credential.schema.json),
`credential_type = CUSTODIAN_CREDENTIAL`。

## 3. CUSTODIAL SUCCESSION

正常交棒 **MUST** 極窄。

```text
MAY  transfer preservation responsibility

MUST NOT transfer:
  AUTHORSHIP
  SCIENTIFIC_STATE_AUTHORITY
  AUTHOR_VERIFIED authority
```

要求:transparency commitment + 適當 delay。

### Freeze 下的豁免範圍

```text
PERPETUAL_FREEZE

AUTHOR_RECORD_WRITE        DENIED
SCIENTIFIC_STATE_WRITE     DENIED
ROOT_SCIENTIFIC_MUTATION   DENIED
CLASS_4 (一般)              DENIED

CUSTODIAL_SUCCESSION       PERMITTED   ← 唯一豁免
PRESERVATION_OPS_WRITE     PERMITTED
```

豁免**僅限**「既有 custodian 依預先登記名單交棒予繼任者」。
**MUST NOT** 擴及任何其他 CLASS_4 操作。

### 這個窄通道是全系統價值最高的目標

它是 freeze 下唯一的寫入路徑。因此 **MUST** 附帶:

```text
transparency commitment
delay window
veto path (watcher set,若仍存在)
```

損害上限由兩個獨立機制設定:P3 需要兩方,`ORIGINAL_BYTES` 永不被取代。

## 4. CUSTODIAN_CHAIN_EXHAUSTED

繼任需要一個還活著的前任來交棒。名單耗盡或全部繼任者消失時,鏈就斷了。

明確狀態:

```text
CUSTODIAN_CHAIN_EXHAUSTED
```

退出路徑:

```text
CUSTODIAN_OF_LAST_RESORT_CLAIM

  HIGH_ADMISSION_THRESHOLD
  LONG_DELAY
  TRANSPARENCY_PUBLICATION
  OPEN_OBJECTION_WINDOW
```

成功的 last-resort authority **限於**:

```text
P0_FIXITY_VERIFY            ALLOW
P1_BITWISE_REPLICATION      ALLOW
P2_STORAGE_MIGRATION        ALLOW
P4_CRYPTOGRAPHIC_REANCHOR   ALLOW
P3_FORMAT_MIGRATION         DENY    ← P3 需要獨立雙方
```

任何人 **MAY** 主張,但只能透過緩慢、公開、可被反對的程序,且所得權限
不足以改變任何 bytes。

**Last-resort custody MUST NEVER grant authorship.**

**測試** T23 T24

## 5. CANONICAL LOCATION 不是 preservation

```text
infrastructure relocation / canonical location change
  → CLASS_4
  → NOT a PRESERVATION_OP
```

實體搬遷資料(複製到新硬碟、新機房)是 `P2_STORAGE_MIGRATION`。
變更「canonical 指向哪裡」是重新導向全世界對正本的指標。

把它歸為 preservation 構成 **privilege escalation by classification**:
一個惡意 custodian 執行一次「基礎設施搬遷」,就能讓所有人指向他的副本,
而他完全在 preservation 授權範圍內。

## 6. CUSTODIAL_RECORD

每次 preservation op 產生一筆:

```text
RECORD_ID
OPERATION          P0 | P1 | P2 | P3 | P4
BEFORE_HASH
AFTER_HASH
ACTOR              custodian credential id
VERIFIER           P3 必填,MUST ≠ ACTOR
AUTHORIZATION
TIMESTAMP
PROVENANCE
MANIFEST_VERIFIED  BEFORE / AFTER 皆須
```

Append-only。

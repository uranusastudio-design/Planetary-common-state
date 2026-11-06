# IDENTITY MODEL

適用不變式:06 07 08 09 10

---

## 1. 身分保證階梯

```text
CLAIMED IDENTITY
  ↓
ACCOUNT AUTHENTICATION
  ↓
DEVICE AUTHENTICATION
  ↓
CRYPTOGRAPHIC AUTHOR CREDENTIAL
  ↓
ADDITIONAL AUTHENTICATION FACTOR
  ↓
IDENTITY ASSURANCE LEVEL
  ↓
AUTHORIZED OPERATION CLASS
```

**上界(INVARIANT-07)**:階梯再高,結論最多只到

```text
"A registered credential was used at time T under conditions C."
```

**MUST NOT** 到達 `BIOLOGICAL_AUTHOR_PRESENT / AWARE / WILLING`。

## 2. AUTHOR_STATUS 狀態機

```text
        ┌──────────────────────────────────────┐
        ▼                                      │
    ACTIVE ──────► PAUSED ──────► UNCONFIRMED ─┘
        │             │                │
        └─────────────┴────────────────┴──► CONFIRMED_UNAVAILABLE
```

| 狀態 | 意義 | 誰能設定 |
|---|---|---|
| `ACTIVE` | 作者在工作 | 作者 |
| `PAUSED` | 作者聲明暫停 | 作者 |
| `UNCONFIRMED` | 狀態不明 | 系統(逾時進入),或作者 |
| `CONFIRMED_UNAVAILABLE` | 依法確認不可用 | **僅**預先指定的合法程序,或法律授權的人類程序 |

**MUST NOT**:

```text
inactivity / silence / no commits / no signatures / no login
  → CONFIRMED_UNAVAILABLE
```

AI **MUST NOT** 獨立觸發 `CONFIRMED_UNAVAILABLE`。(INVARIANT-01,測試 T07)

### AUTHOR_STATUS 變更本身是 CLASS_4

即使來源是法律程序。需 delay window、transparency 公告、veto path。

理由:**legal validity ≠ factual correctness**。法院會犯錯,而法律程序正是
懷有敵意的 successor 最容易取得的東西 —— 死亡宣告、失能宣告、監護權裁定。
搭配上實體持有裝置,敵意 successor 可同時取得兩個狀態。

協定尊重法律,但 **MUST** 留下一段可異議的窗口。

### UNCONFIRMED 下的規範(最常見的狀態)

現實中作者失聯的絕大多數情況會**永遠停在 UNCONFIRMED**,因為啟動法律程序
需要有人主動去做,而那正是失聯情境下最缺的東西。

```text
CLASS_0_READ                  ALLOW
CLASS_1_RESEARCH_WRITE        ALLOW  (標記 AUTHOR_ATTESTATION = CLAIMED_UNVERIFIED)
CLASS_2_SCIENTIFIC_STATE      ALLOW  (完整 CLASS 2 要求,不降低)
CLASS_3_AUTHOR_VERIFIED       DENY
CLASS_4_ROOT_GOVERNANCE       DENY   (recovery 路徑除外)
PRESERVATION_OP               ALLOW
FORK                          ALLOW
```

逾時計時器 **MAY** 觸發通知與 preservation 保障,**MUST NOT** 觸發任何
status change。

## 3. AUTHOR_STATUS 與 CREDENTIAL_STATUS 獨立

兩個獨立狀態機。憑證狀態變更 **MUST NOT** 靜默修改 author status。

```text
AUTHOR_STATUS     = ACTIVE
CREDENTIAL_STATUS = UNAVAILABLE     ← 完全合法
```

(INVARIANT-10,測試 T08)

### 組合矩陣的預設規則

24 種以上組合無法逐一窮舉。適用明確預設:

```text
任何未明文定義之 (AUTHOR_STATUS, CREDENTIAL_STATUS) 組合
  → CLASS ≥ 1 FAIL CLOSED
  → PRESERVATION_OP 繼續
```

明文定義者見 [../SCHEMA/author_status.schema.json](../SCHEMA/author_status.schema.json)。

## 4. GENESIS

```text
GENESIS_REGISTRATION
  PUBLIC_KEY
  FINGERPRINT
  CREDENTIAL_ID
  CREDENTIAL_TYPE            = AUTHOR_CREDENTIAL
  REGISTERED_AT
  EXTERNAL_TIMESTAMP_PROOF
  EXTERNAL_ANCHORS           [ ... ]
  GENESIS_TRUST              = BOOTSTRAP
```

**Genesis 不能假裝由自己證明自己。** 它是一個**宣告的 bootstrap 信任根**,
不是生物身分的密碼學證明。此限制 **MUST** 明文記錄在 genesis 紀錄本身。

### G-1 錨點獨立性以攻破所需的最小控制集合計算

**MUST NOT** 以表面來源數量計算。

多數人的 GitHub、網域註冊商、社群帳號,救援路徑通向**同一個信箱**。
三個此類錨點的實際獨立性為一。

**至少一個錨點 MUST 為 non-account-based**:紙本公證、實體寄存、或不需
帳號的公開時間戳錨定。

### G-2 錨點必須是第三方留存的觀測

**MUST NOT** 為指向活動位置的參照。DNS TXT 可改、貼文可刪、repo 可 force push。
今天控制這些帳號的人可以回頭重寫整個錨點集合。

錨點記錄的是「在時刻 T,位置 X 顯示了 Y」,並附該觀測的外部時間戳。

### G-3 Competing genesis 在密碼學上不可解

**MUST NOT** 使用「時間較早」或「錨點較多」作為判準。

Genesis 爭議由 relying party 依其對作者的 out-of-band 認識解決。
PCS 只能陳列證據,**MUST NOT** 宣稱能裁決。

實作 **MUST NOT** 包含假的仲裁邏輯。

### G-4 Assurance 為鏈上最小值

```text
ASSURANCE(release) ≤ min( ASSURANCE(genesis),
                          ASSURANCE(每一次 rotation),
                          ASSURANCE(當次操作 factors) )
```

`GENESIS_TRUST = BOOTSTRAP` **MUST** 永久向前傳播。

沒有這條,未來的人會把一份 chain-valid 的 release 當成高保證,而忘記整條鏈
的根部是一次 bootstrap。

## 5. 認證評估的必要項

v0.4 **MUST NOT** 重複 v0.3 的未定義 `VALID AUTHOR AUTHENTICATION`。

每次認證檢查 **MUST** 解析到明確機制與狀態:

```text
1  credential exists
2  credential type            ← 由 provenance chain 決定,非欄位宣告
3  credential provenance chain
4  credential status
5  signature verification
6  operation payload binding
7  timestamp / freshness
8  replay protection (nonce, NOT_BEFORE, NOT_AFTER)
9  authority domain
```

任一項無法解析 → `FAIL CLOSED`。

## 6. Duress

`AUTHOR_STATUS` 的四個值都假設作者的表達是自願且真實的。

作者被脅迫時,所有簽名皆 valid、所有流程皆通過,INVARIANT-09 也擋不住 ——
他確實看到了,也確實簽了。

**MUST** 提供 pre-registered duress credential:產生表面完全正常的有效簽名,
但於 transparency log 中靜默觸發 `FREEZE_PENDING`。

這是唯一能處理此情境的機制。

## 7. 生物辨識

Archive **MAY** 記錄:

```text
CREDENTIAL_TYPE
CREDENTIAL_ID
UV_PERFORMED: true | false
```

Archive **MUST NOT** 記錄:biometric template、biometric-derived material、
modality 細節(指紋或臉)。

**注意**:WebAuthn attestation statement 可能含 AAGUID 等裝置識別資訊。
那是 PII,足以推斷作者使用什麼裝置、何時換機。歸類 `RESTRICTED`,
或在存入前剝離,只保留驗證所需最小欄位。

生物辨識只在作者裝置上解鎖 signing key。它對 archive 而言只是一個
`UV_PERFORMED: true`。

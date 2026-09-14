# RECOVERY MODEL

適用不變式:03 08 12
Schema:[../SCHEMA/recovery_record.schema.json](../SCHEMA/recovery_record.schema.json)

---

## 核心規則

```text
Recovery 恢復的是「系統運作能力」。
Recovery 恢復的不是「作者身分」。
```

成功的**非作者** recovery 產生:

```text
RECOVERED_OPERATIONAL_CREDENTIAL
```

**不是**:

```text
AUTHOR_CREDENTIAL
```

## 為什麼這條是必要的

若 recovery 產生的憑證與作者憑證同型別,則:

```text
M-of-N recovery quorum 達成
→ rotate 到 quorum 控制的 key
→ 該 key 在密碼學上「就是」author credential
→ quorum 可產生 AUTHOR_VERIFIED RELEASE
→ 與作者親簽的 release 不可區分
```

一群人可以透過 recovery 程序,在密碼學上成為作者。

這正面違反 INVARIANT-03(沒有人繼承作者)、INVARIANT-08(身分不等於權限)、
以及非仿冒原則 —— 而且是最強形式的仿冒:帶有效簽名的。

**這不是理論風險。** Successor 是最可能同時接觸到裝置、紙本備份、
與 M-of-N 持有人社交網絡的人。遺物就在他們手上。把 successor 當成外部
攻擊者來建模是錯的。

## 1. Recovery 路徑

```text
PRIMARY:   offline recovery credential
           紙本或金屬備份,地理分散,永不上線

BACKUP:    M-of-N pre-designated recovery quorum
           建議 3-of-5
           持有者跨不同司法管轄,且不全部可由同一 successor 觸及
```

## 2. Recovery 程序

```text
RECOVERY_INITIATED
  ↓
PUBLIC / TRANSPARENCY ANNOUNCEMENT
  ↓
DELAY WINDOW              MUST 長於 credential 發起的 CLASS_4
  ↓
VETO / OBJECTION PATH     期間持續開放
  ↓
ROTATION → RECOVERED_OPERATIONAL_CREDENTIAL
  ↓
AUDIT RECORD
```

Delay window 期間,任何仍有效的作者金鑰 **MAY** 否決。
Superseded key 亦保留否決資格(見 CREDENTIAL_MODEL RO-2)。

## 3. WATCHER SET — 解決「veto 需要作者在看」的矛盾

Delay window 的安全性完全等於作者的注意力。

但一個在遠征、住院、或單純沒在監看的作者,會以預設方式輸掉。
**協定最主要的防盜機制,依賴了協定自己假設不可靠的那個變數。**

```text
WATCHER SET  (M-of-N,MUST NOT 與 recovery quorum 為同一組人)

  MAY       凍結 pending 的 CLASS_4 操作,強制延長 delay
  MUST NOT  執行任何操作
  MUST NOT  解凍
  MUST NOT  簽發任何東西
```

警報權,非執行權。「只能拉警報,不能開門」。

權限極小,因此可安全交付較多人;也因此較可能在數十年後仍有人在。

## 4. Recovery 是最大的攻擊面

必須正面承認:

```text
recovery 繞過 primary credential 的全部保護
M-of-N 持有人依社會信任挑選,不依安全能力挑選
  → 他們的金鑰保管方式很可能是全系統最弱的一環
recovery 極少被行使 → 從未被演練 → 需要時大機率是壞的
quorum 串通時,他們的簽名全部是真的
  → 鏈上不會留下任何「作惡」的密碼學證據
```

緩解:

| 措施 | 作用 |
|---|---|
| `RECOVERED_OPERATIONAL_CREDENTIAL` 型別分離 | quorum 即使全體串通也無法鑄造 authorship |
| Recovery delay > credential delay | 繞過更多保護者承受更多觀察時間 |
| Watcher set | 不依賴作者注意力的警報 |
| Transparency 公告 | 串通無法隱藏「發生過 recovery」 |
| 定期演練 | 未演練的 recovery 等同不存在的 recovery |

## 5. RECOVERY_DRILL_RECORD

Recovery **MUST** 定期演練,含**失敗路徑**。

```text
DRILL_ID
DRILL_DATE
PATH_EXERCISED:  PRIMARY | M_OF_N | REBOOTSTRAP
PARTICIPANTS
RESULT:          PASS | FAIL
FAILURES_FOUND
REMEDIATION
```

Drill 失敗本身是需要處理的事件,不是可忽略的噪音。

`FROZEN` **MUST NOT** 在至少一次真實 recovery drill 之前發生。

## 6. 全部 recovery 機制失效

```text
NEW GENESIS / REBOOTSTRAP

TRUST_DISCONTINUITY       = TRUE
SUPERSEDES_PREVIOUS_CHAIN = <old chain id>
```

**MUST NOT** 假裝 cryptographic continuity 存在。

誠實標記斷點,而不是偽裝連續 —— 偽裝連續才是真正的 provenance laundering。

## 7. Post-recovery 內容

在 `RECOVERED_OPERATIONAL_CREDENTIAL` 下產生的內容:

```text
ORIGIN_TYPE MUST 永久保留
即使作者日後回來 re-attest
```

作者補簽時:

```text
ATTESTED_RETROACTIVELY_AT: <補簽時間>
ORIGINAL_ORIGIN_TYPE:      RECOVERED_OPERATIONAL_CREDENTIAL   ← 不改寫
```

**MUST NOT** backdate。**MUST NOT** 改寫原 origin record。
這是 Two-Timeline Rule 在憑證層的套用。

**測試** T29

## 8. 作者永不 re-attest 時

```text
AUTHOR_VERIFIED 鑄造能力永久不可用
```

**這是可接受的安全狀態,不是缺陷。**

作者不在了,就不應該再有新的「作者已驗證」內容出現。

```text
如果我是對的,不要花太多時間證明我曾經存在。
去處理那個問題。
```

## 9. 作者仍在但憑證遺失

```text
AUTHOR_STATUS     = ACTIVE
CREDENTIAL_STATUS = UNAVAILABLE
```

**MUST NOT** 因此將 `AUTHOR_STATUS` 改為 `UNCONFIRMED`。(INVARIANT-10)

分層降級,而非全面凍結:

```text
CLASS_0  ALLOW
CLASS_1  ALLOW  — 產出標記 AUTHOR_ATTESTATION = CLAIMED_UNVERIFIED
CLASS_2  ALLOW  — 需額外 reviewer,或延後
CLASS_3  FAIL CLOSED
CLASS_4  FAIL CLOSED — 僅 recovery 路徑可用
PRESERVATION_OP  不受影響
```

作者仍能繼續工作,產出誠實標記為未驗證,recovery 完成後可補簽。

**測試** T08

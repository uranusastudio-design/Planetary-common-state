# TRANSPARENCY MODEL

Schema:[../SCHEMA/transparency_commitment.schema.json](../SCHEMA/transparency_commitment.schema.json)

---

## 1. 用途

Transparency log 的價值不是稽核,是**偵測**。

```text
偷到金鑰的人可以簽名。
偷到金鑰的人無法隱藏「有人簽了名」這個事實。
```

沒有 transparency log,stolen-credential forgery 在原理上不可偵測 ——
簽名是有效的,你沒有任何一側的資訊可以否證它。

## 2. Pre-execution,不是 receipt

`CLASS_3` 與 `CLASS_4` **MUST** 在 execution **之前**取得 inclusion proof。

```text
RELYING-PARTY RULE

任何 CLASS_3 / CLASS_4 操作,
若不附帶 pre-execution inclusion proof,
所有驗證方 MUST 視為無效。
```

這條 relying-party 規則才是 log 的全部價值所在。
Certificate Transparency 有效,是因為瀏覽器拒絕沒有 SCT 的憑證,
不是因為 CA 事後記錄。

## 3. 儲存可驗證的證據,不是布林值

```text
MUST NOT:  "uploaded_to_log": true
MUST:      inclusion proof + signed tree head + log id + tree size + leaf index
```

## 4. 多重日誌

**MUST** 使用 ≥2 個獨立 log:

```text
不同營運者
不同司法管轄
不同軟體實作        ← 同一份程式碼的兩個實例不是兩個 log
```

## 5. Split-view

```text
INCLUSION PROOF 單獨使用時價值為零。
```

它只證明某條目在**某一棵樹**裡,不證明那棵樹是別人看到的那棵。

```text
MUST  每份 release 內嵌其當時觀察到的 SIGNED TREE HEAD
MUST  STH 交叉發布至攻擊者控制不了的位置
MUST  inclusion proof 對照 verifier 自行取得的 STH 驗證
MUST NOT 對照提供 proof 之同一方所提供的 STH
```

最後一條是整個機制成不成立的關鍵。

### 單人專案的最低可行 gossip

```text
週期性把 STH 推進一個公開 repo
+ 不需帳號的公開時間戳錨定
+ 發到一個公開清單
```

形式不重要,重點是 checkpoint 必須出現在攻擊者控制不了的地方。

## 6. 延遲納入

**MUST** 指定 MMD(maximum merge delay)。

```text
CLASS_4 delay window  MUST ≥  MMD + 觀察餘裕
```

否則 delay 結束時條目可能還沒真正進 log。

## 7. Log 不可用 / 被審查

```text
CLASS_3 / CLASS_4  → FAIL CLOSED
MUST NOT silently execute
```

### 已知殘留風險 — 明文記錄,不得忽略

```text
若 log 是 CLASS_3/4 的必要條件,
則 log 停機就是 DISPUTED DoS 從新門回來。
```

緩解:≥2 個 log 使單一停機不致命。

離線 fallback:signed intent 錨定至替代媒介,標記
`PENDING_LOG_INCLUSION`,reconcile 完成前 **MUST NOT** promote。

此殘留風險登記於 [../08_UNRESOLVED/](../08_UNRESOLVED/)。

## 8. Log set 的 bootstrap 遞迴

更換 log set 是 `CLASS_4`,而 `CLASS_4` 需要 log。

```text
log set MUST 屬於 genesis 的一部分
log set 變更 MUST 由「舊的」log 記錄
```

## 9. LOG INCLUSION ≠ LOG CORRECTNESS

規範陳述。一個條目被納入某個 log,不代表那個 log 是誠實的、完整的、
或與其他人看到的一致。

## 10. 必須進 log 的事件

```text
CLASS_3 所有操作
CLASS_4 所有操作
ABORT_RECORD                   ← 安全證據
CUSTODIAL_SUCCESSION
CUSTODIAN_OF_LAST_RESORT_CLAIM
RECOVERY_INITIATED
CREDENTIAL ROTATION / REVOCATION
AUTHOR_STATUS CHANGE
DISPUTE RESOLUTION
ADMISSION THRESHOLD CHANGE
FREEZE_PENDING (duress)
```

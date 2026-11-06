# UNRESOLVED REGISTRY

作者停止工作不構成刪除任何問題的理由。
這些問題是已知的、未解的,而且**不因為 v0.4 達成架構共識而消失**。

---

## U-001 — Conformance evaluator 的信任根

```text
STATE: UNRESOLVED
```

新 AI 要取得寫入權必須通過 conformance test。但誰是 evaluator?

```text
evaluator 是 AI   → AI 授權 AI,違反 INVARIANT-02 的精神
evaluator 是人     → 要求 human-in-the-loop 永久存在,
                     與「作者離去後仍運作」的前提矛盾
```

目前處置:無可信 evaluator → `READ_ONLY`。安全,但不是解答。

## U-002 — Git 上的 append-only 不是真的

```text
STATE: UNRESOLVED
```

`force push` 可重寫任何歷史。v0.4 只在 release 層級要求外部時間戳,
ledger 層級沒有。兩次 release 之間,取得 repo write 權者可重寫 evidence
ledger 而不留痕跡。

需要:per-append hash chain + 週期性 Merkle checkpoint 外部錨定。
Schema 已預留 `previous_event_hash`,機制尚未建立。

## U-003 — Transparency log 停機 = DoS 從新門回來

```text
STATE: UNRESOLVED (已緩解,未消除)
```

若 log 是 CLASS_3/4 的必要條件,log 不可用就阻擋所有根操作。
緩解:≥2 獨立 log、離線 fallback。殘留風險仍在。

## U-004 — 公開 PCS 會污染所有後續的 LLM validator

```text
STATE: UNRESOLVED (已緩解,未消除)
```

Training data 不透明,無法證明未讀過。緩解判準:validator 的
data collection date 早於 PCS publication date。
對 publication 之後才存在的模型,此判準無法適用。

## U-005 — Fork 之後的洗白無法用技術阻止

```text
STATE: UNRESOLVED
```

合法 fork → 在 fork 內把 HYPOTHESIS 標成 VALIDATED → 對外宣稱已驗證。
需要法律層:license 中的 evidence state 與 two-timeline 保留義務、
`PCS` 名稱的保留使用。尚未起草。

## U-006 — 語意等價沒有通用偵測器

```text
STATE: UNRESOLVED (以結構性機制取代)
```

格式遷移後的語意等價一般情況下不可判定。
不依賴偵測,改以三個結構性機制緩解:ORIGINAL_BYTES 不可取代、
executor ≠ verifier、CANONICAL_FOR_CITATION 預設指向原件。

## U-007 — Recovery 是最大的攻擊面

```text
STATE: MITIGATED, PERMANENTLY LIVE
```

型別分離(NC-3)消除了「recovery 授予 authorship」這一項,
但 recovery 仍然繞過 primary credential 的全部保護,
且 M-of-N 持有人的金鑰保管很可能是全系統最弱的一環。

這不是能「解決」的問題,是必須持續演練的問題。

## U-008 — Watcher set 尚未存在

```text
STATE: SPECIFIED, NOT CONFIGURED
```

Veto 的有效性依賴有人在看。Watcher set 已寫入規格,尚未指定人選。
在它存在之前,delay window 的安全性等於作者的注意力。

## U-009 — Hash agility 的執行路徑依賴 custodian

```text
STATE: SPECIFIED, UNTESTED
```

TSA 會停止營運。重新錨定是 P4,需要有效 custodian。
NC-1 已修,但 custodian 機制本身尚未在真實時間尺度上被測試過。

## U-010 — PROTOCOL_v0.3.md 仍然是空的

```text
STATE: PENDING AUTHOR ACTION — 最高優先
```

v0.3 目前只存在於若干個會結束的 AI 對話 context 中。
這是唯一一件「今天不做就可能永久失去」的事。

任何由 AI 轉寫的版本都是 `IS_DERIVED: TRUE`,不會是 v0.3。

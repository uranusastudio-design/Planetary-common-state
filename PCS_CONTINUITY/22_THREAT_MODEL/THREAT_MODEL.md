# THREAT MODEL

沒有 threat model,就無法判斷任何 review 的覆蓋率。

---

## 1. 攻擊者能力 — IN SCOPE

| # | 能力 | 防線 |
|---|---|---|
| A1 | 宣稱自己是作者(僅憑對話) | INVARIANT-06 |
| A2 | 取得作者帳號 | INVARIANT-06、CLASS_3 需 credential |
| A3 | 竊取作者金鑰 | delay + transparency + watcher veto + superseded key standing |
| A4 | 取得作者裝置(含解鎖) | 同 A3;duress path 不適用(作者未參與) |
| A5 | 偽造 validator attestation | 簽名要求 + reviewer domain 檢查 |
| A6 | 偽造 `HUMAN_REVIEWED = TRUE` | 該欄位已移除 |
| A7 | 第三方宣稱持有正本 | ADMISSION THRESHOLD |
| A8 | 製造 competing genesis | G-3:密碼學不可解,明文交由 relying party |
| A9 | 時間戳偽造 / backdating | RV-1 TIME_UNKNOWN 規則 |
| A10 | Transparency log 營運者作惡 | ≥2 獨立 log + gossip + 獨立取得 STH |
| A11 | Split-view attack | STH 交叉發布 |
| A12 | 語意提升(RAG / 摘要) | claim ID 綁定 + verifier |
| A13 | Recovery quorum 串通 | `RECOVERED_OPERATIONAL_CREDENTIAL` 型別分離 |
| A14 | 敵意 successor 取得法律宣告 | AUTHOR_STATUS change = CLASS_4 + veto |
| A15 | Custodian 竄改 bytes | `ORIGINAL_BYTES` 不可取代 + P3 雙方 |
| A16 | Custodian 靠省略刪除 | ORIGINAL_BYTES MANIFEST |
| A17 | Custodian 偽裝成 preservation 改 canonical | canonical location change = CLASS_4 |
| A18 | 憑證型別欄位偽造 | 型別由 provenance chain 決定 |
| A19 | Rotation 型別提權 | 型別不可經 rotation 升級 |
| A20 | Replay 舊的有效簽名 | nonce + NOT_BEFORE/NOT_AFTER + state binding |
| A21 | Delay 期間撤銷後仍執行 | CONTINUOUS_REVALIDATION + CAS |
| A22 | TOCTOU(狀態於檢查後改變) | CAS 在 atomic boundary 內 |
| A23 | 喚醒過期的 pending CLASS_4 | 過期永久不可執行 |
| A24 | AI 自行授權 state escalation | INVARIANT-02 |
| A25 | AI 選擇偏好的 disputed fork | INVARIANT-02 於 canonical 層 |
| A26 | Conformance test 過擬合 | public + held-out 分離,seed 封存 |
| A27 | Rotation 分叉 | `PREVIOUS_ROTATION_HASH` + FORKED 狀態 |
| A28 | 作者被脅迫 | duress credential → FREEZE_PENDING |

## 2. OUT OF SCOPE — 明確不防

| # | 不防什麼 | 原因 |
|---|---|---|
| B1 | 作者本人自願做出錯誤決定 | 協定不裁決作者的判斷 |
| B2 | 全球密碼學基礎被攻破 | 超出任何應用層協定 |
| B3 | 所有 external anchor 同時被法律強制 | 需要跨司法管轄的抵抗,非技術問題 |
| B4 | Fork 之後在 fork 內洗白 evidence state | 需要法律層(license);見 DISPUTE_MODEL §5 |
| B5 | Relying party 自己選擇相信偽造的 genesis | G-3 已明文:PCS 只陳列證據 |
| B6 | 語意等價的通用自動判定 | 一般情況下不可判定;改以結構性機制緩解 |
| B7 | 物理銷毀所有副本 | 屬於複本策略,非授權協定 |

## 3. 信任假設

```text
D5 INFRASTRUCTURE / OPERATOR
  被信任於:  availability、ordering 的盡力交付
  不被信任於: content、authority
```

### D5 不誠實時失效的保證

```text
可用性             失效 —— 無緩解,只能靠複本數量
Ledger 順序        失效 —— 除非 per-append hash chain + 週期性外部錨定
Git 的 append-only 失效 —— force push 可重寫歷史
                          兩次外部錨定之間存在可竄改窗口
Transparency 提交  部分失效 —— ≥2 獨立 log 緩解
內容完整性         不失效 —— hash + manifest + ORIGINAL_BYTES
授權               不失效 —— 全部操作需憑證與簽名
```

**已知殘留風險:** git 上的 append-only 不是真的。Ledger 需要
per-append hash chain 與週期性 Merkle checkpoint 外部錨定。
在該機制存在之前,兩次 release 之間取得 repo write 權者可重寫 ledger
而不留痕跡。登記於 `08_UNRESOLVED/`。

## 4. 已知的自我矛盾 — 誠實記錄

| 矛盾 | 說明 | 目前處置 |
|---|---|---|
| Veto 需要作者在看 | 而協定的前提是作者可能不在看 | Watcher set(警報權,非執行權) |
| Log 必要 ⇒ log 停機即 DoS | fail-closed 產生可用性攻擊面 | ≥2 log + 離線 fallback;殘留 |
| 公開 PCS ⇒ 污染所有後續 LLM validator | independence 自我封鎖 | 以時間分界判準緩解;殘留 |
| Recovery 是最大攻擊面 | 但沒有 recovery 則單點故障 | 型別分離 + delay + watcher + 演練 |
| 語意漂移無通用偵測器 | 規則無機制 | 三個結構性機制取代偵測 |

## 5. 本 threat model 自身的限制

它是由參與撰寫規格的同一批模型產生的。

```text
REVIEW_INDEPENDENCE: NOT_INDEPENDENT
```

外部 adversarial review(`REVIEWED` gate)尚未進行。
本表 **MUST NOT** 被當作覆蓋率的證明。

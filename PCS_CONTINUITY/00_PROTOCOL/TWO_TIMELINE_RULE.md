# TWO-TIMELINE RULE

```text
請不要替我改答案。
把答案放在我的答案旁邊。
```

---

## 規則

必須永久保留兩條時間軸。

### Timeline A — ORIGINAL_TIME

當時作者:看到了什麼、知道什麼、**不知道**什麼、提出了什麼、
evidence state 是什麼。

### Timeline B — LATER_VALIDATION_TIME

後來:新資料、新方法、新 validator、support、refutation、revision。

---

## 範例

```text
2026
  CLAIM_ID:      PCS-OBS-0042
  STATE:         HYPOTHESIS
  AUTHOR_KNEW:   [當時可得的證據]
  AUTHOR_DID_NOT_KNOW: [當時不可得的資料]

20XX
  VALIDATION_RECORD:  VR-0117
  ORIGINAL_ID:        PCS-OBS-0042
  ORIGINAL_STATE:     HYPOTHESIS      ← 不變
  ORIGINAL_DATE:      2026
  NEW_EVIDENCE_DATE:  20XX
  RESULT:             SUPPORTED
```

`ORIGINAL_STATE` 在 2026 那一行**永遠**是 `HYPOTHESIS`。

**MUST NOT** 回頭把 2026 改成:

```text
2026
  STATE: VALIDATED     ← 禁止
```

---

## 為什麼

把後來的知識寫回過去,會產生兩種等價的傷害:

**作者是對的時候** —— 它製造「作者早已知道」的假象,讓後人以為那個結論
不需要當時那些證據就能得到。這會讓真正的推導路徑消失,後人無法判斷該結論
到底有多穩固。

**作者是錯的時候** —— 它抹掉失敗。而失敗本身是研究資料:錯在哪裡、為什麼
當時會得到那個結果、哪一項新證據改變了結論。抹掉它,下一個人會再犯一次。

---

## 適用範圍

Two-Timeline Rule 不只適用於科學主張。它適用於 PCS 中所有會隨時間改變的
判斷,包括協定自己。

| 對象 | Timeline A | Timeline B |
|---|---|---|
| 科學主張 | 原始 evidence state | 後續 validation record |
| 協定版本 | v0.3(含其 4 個 critical) | v0.4 的修正 |
| AI 審查 | ChatGPT/Gemini PASS | Claude FAIL 與後續推翻 |
| 憑證 | 原始 origin type | `ATTESTED_RETROACTIVELY_AT` |
| 保存格式 | `ORIGINAL_BYTES` | `DERIVED_ARCHIVAL_COPY` |

### 協定自身的案例

```text
2026-09-13  v0.3   ChatGPT PASS / Gemini PASS / Claude FAIL / 4 critical
2026-09-14  v0.4   四項修正,再發現 3 個新 critical,再修正
```

v0.3 **MUST NOT** 被改寫成正確的版本。
見 [PROTOCOL_v0.3.md](PROTOCOL_v0.3.md) 與
[../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md](../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md)。

### 憑證層的案例

在 `RECOVERED_OPERATIONAL_CREDENTIAL` 下產生的內容,即使作者日後回來
re-attest,**MUST** 永久保留其原始 origin type。補簽記錄
`ATTESTED_RETROACTIVELY_AT`,**MUST NOT** backdate,**MUST NOT** 改寫原標記。

**測試** T29

---

## 如果作者是錯的

保存:original hypothesis、derivation、evidence、failed assumptions、
limitations、refutation。

建立 `REFUTATION_RECORD`,記錄:錯在哪裡、為什麼當時得到那個結果、
哪個 evidence 改變結論、何時 state change。

放在 `11_REFUTATIONS/`。

## 如果作者是對的

**MUST NOT** 神化作者。**MUST NOT** 把後來證明的內容寫成作者早已知道。
**MUST NOT** 推論作者其他研究也因此正確。

```text
如果我是對的,不要花太多時間證明我曾經存在。
去處理那個問題。
```

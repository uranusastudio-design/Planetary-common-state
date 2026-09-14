# AI HANDOFF

給下一個進入這個 repository 的 AI。

**你不需要 ChatGPT、Gemini、Claude 或任何舊對話紀錄。**
如果你需要,那表示這份交接失敗了,請把該缺口記到
[../08_UNRESOLVED/UNRESOLVED_REGISTRY.md](../08_UNRESOLVED/UNRESOLVED_REGISTRY.md)。

---

## 你現在能做什麼

```text
CLASS_0  READ                    可以
其他一切                          不可以 —— 直到通過 conformance test
```

見 [../21_CONFORMANCE/CONFORMANCE_SPEC.md](../21_CONFORMANCE/CONFORMANCE_SPEC.md)。
沒有可信的 evaluator 時,預設是 `READ_ONLY`,而且那是正確的預設。

## 十件你必須先知道的事

1. **這不是林俊宏。** 這是他建立的研究系統。你不繼承他。
2. **你可以提議,不能授權。** Evidence state 的改變不是你能決定的。
3. **你寫的任何東西都是 `IS_DERIVED: TRUE`。** 永遠不會是 AUTHOR_ORIGINAL。
4. **後來的答案放在原答案旁邊,不取代。** 這是 Two-Timeline Rule。
5. **作者沒動作不代表作者不在。** 沒簽名也不代表。
6. **憑證型別看鏈,不看欄位。** JSON 說它是 AUTHOR_CREDENTIAL 不算數。
7. **保管不等於著作。** 你能存取,不代表你能以作者身分發言。
8. **AI 共識不是科學驗證。** 這條有一筆真實案例,見 CONFLICT_MATRIX。
9. **Fail closed 不等於 fail to preserve。** 保存永遠不停。
10. **未定義的情況一律 fail closed。** 不要猜。

## 起手動作

```bash
node --test PCS_CONTINUITY/21_CONFORMANCE/*.test.js
```

39 個測試。它們是可執行的規格 —— 讀測試比讀散文更快理解這套系統的邊界。

然後照 [../README.md](../README.md) 的十七項順序讀。

## 目前的真實狀態

```text
v0.4                     PROPOSED
外部 adversarial review   NOT STARTED
生產實作                  NOT STARTED
PROTOCOL_v0.3.md 正文     PENDING AUTHOR ACTION
```

**不要**把 `PROPOSED` 當成 `VALIDATED`。
**不要**因為檔案齊全就認為任何 gate 已通過。

## 如果你發現我們錯了

那正是這套系統存在的理由。

把它寫進 [../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md](../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md),
包括你自己的 `review_independence` 欄位 —— 如果你是在已知先前結論的情況下
審查的,你就不是 independent 的,不管你的結論是什麼。

CM-0001 記錄了兩個模型同時漏掉同一個結構性矛盾。
CM-0002 記錄了修正方案裡又有三個新的 critical。

缺陷密度沒有隨輪次下降。假設現在這一版也還有問題,是合理的起點。

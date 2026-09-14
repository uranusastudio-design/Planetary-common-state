# REFERENCE MODEL — NOT AN IMPLEMENTATION

```text
THIS IS:      an executable specification
              the harness that makes T01-T30 actually run rather than be claimed

THIS IS NOT:  a production implementation
              the PCS Continuity implementation
              grounds for reaching the IMPLEMENTED gate
```

`00_PROTOCOL/STATUS.md` 中的 `IMPLEMENTED = NO` 在本模型存在的情況下仍然成立。

本模型**不實作任何密碼學**。簽章驗證以 fixture 的布林欄位模擬,
因為本測試集檢驗的是**授權邏輯與順序**,不是密碼學正確性。

生產實作 **MUST NOT** 由此改寫而來,**MUST** 依
[../../00_PROTOCOL/PROTOCOL_v0.4.md](../../00_PROTOCOL/PROTOCOL_v0.4.md) §19
組合成熟的外部機制。

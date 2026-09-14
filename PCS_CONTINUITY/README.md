# PCS CONTINUITY

保存一套研究系統,使它在作者停止工作後仍可被理解、被驗證、被延續 ——
而不建立作者的數位替身。

```text
作者的離去,不構成其假說成立的證據。
作者的離去,也不構成刪除其問題的理由。
保留觀測,保留錯誤,保留來源,讓後來的人繼續驗證。
```

```text
這不是林俊宏。
這是一套由他建立、校正並留下的研究系統。
它保存他的資料、方法與問題,但新的推論屬於新的時間。
```

---

## 現在的狀態

```text
PCS CONTINUITY v0.3   HISTORICAL_FROZEN_REVIEW_CANDIDATE / SUPERSEDED_FOR_DEVELOPMENT
PCS CONTINUITY v0.4   PROPOSED
```

`PROPOSED` 的意思是:規格存在、結構自洽、對抗測試會跑。
它**不**表示 VALIDATED、PROVEN SAFE、TESTED(在本協定的定義下)、或 FROZEN。
完整狀態見 [00_PROTOCOL/STATUS.md](00_PROTOCOL/STATUS.md)。

---

## 從零開始讀(給未來的任何人或任何 AI)

你不需要 ChatGPT、Gemini、Claude 或任何舊對話紀錄。下列順序即可理解全部。

| # | 讀什麼 | 回答什麼問題 |
|---|---|---|
| 1 | [00_PROTOCOL/PROTOCOL_v0.4.md](00_PROTOCOL/PROTOCOL_v0.4.md) | 這套系統是什麼 |
| 2 | [00_PROTOCOL/INVARIANTS.md](00_PROTOCOL/INVARIANTS.md) | 哪十二條永遠不能違反 |
| 3 | [00_PROTOCOL/EVIDENCE_STATES.md](00_PROTOCOL/EVIDENCE_STATES.md) | 一個主張可以處於什麼狀態 |
| 4 | [00_PROTOCOL/TWO_TIMELINE_RULE.md](00_PROTOCOL/TWO_TIMELINE_RULE.md) | 為什麼不能回頭改答案 |
| 5 | [17_AUTHORITY/AUTHORITY_MODEL.md](17_AUTHORITY/AUTHORITY_MODEL.md) | 誰可以做什麼 |
| 6 | [16_IDENTITY/IDENTITY_MODEL.md](16_IDENTITY/IDENTITY_MODEL.md) | 怎麼知道是誰 |
| 7 | [16_IDENTITY/CREDENTIAL_MODEL.md](16_IDENTITY/CREDENTIAL_MODEL.md) | 憑證的型別與生命週期 |
| 8 | [16_IDENTITY/RECOVERY_MODEL.md](16_IDENTITY/RECOVERY_MODEL.md) | 金鑰遺失時怎麼辦,以及為什麼救回來的不是作者 |
| 9 | [18_VALIDATOR/VALIDATOR_MODEL.md](18_VALIDATOR/VALIDATOR_MODEL.md) | 誰能改變科學狀態 |
| 10 | [19_CUSTODY/CUSTODY_MODEL.md](19_CUSTODY/CUSTODY_MODEL.md) | 誰保管,以及為什麼保管不等於著作 |
| 11 | [19_CUSTODY/PRESERVATION_MODEL.md](19_CUSTODY/PRESERVATION_MODEL.md) | 凍結之後怎麼繼續保存 |
| 12 | [17_AUTHORITY/DISPUTE_MODEL.md](17_AUTHORITY/DISPUTE_MODEL.md) | 有人宣稱他有正本時怎麼辦 |
| 13 | [20_TRANSPARENCY/TRANSPARENCY_MODEL.md](20_TRANSPARENCY/TRANSPARENCY_MODEL.md) | 怎麼讓偷到金鑰的人無法隱藏行為 |
| 14 | [09_DERIVED_WORKS/DERIVED_WORK_MODEL.md](09_DERIVED_WORKS/DERIVED_WORK_MODEL.md) | AI 產出與作者原件怎麼分開 |
| 15 | [22_THREAT_MODEL/THREAT_MODEL.md](22_THREAT_MODEL/THREAT_MODEL.md) | 防誰,不防誰 |
| 16 | [21_CONFORMANCE/CONFORMANCE_SPEC.md](21_CONFORMANCE/CONFORMANCE_SPEC.md) | 新的 AI 要通過什麼才能寫入 |
| 17 | [14_CONFLICT_MATRIX/CONFLICT_MATRIX.md](14_CONFLICT_MATRIX/CONFLICT_MATRIX.md) | 為什麼 AI 共識不是科學驗證 |

機器可讀定義在 [SCHEMA/](SCHEMA/)。對抗測試在 [21_CONFORMANCE/](21_CONFORMANCE/)。

---

## 跑測試

```bash
node --test PCS_CONTINUITY/21_CONFORMANCE/*.test.js
```

---

## 目錄

| 路徑 | 內容 |
|---|---|
| `00_PROTOCOL/` | 協定本文、不變式、證據狀態、雙時間軸、OP 指令、狀態 |
| `01_AUTHOR_ORIGINALS/` | 作者原件。唯一的 AUTHOR_ORIGINAL 所在地 |
| `02_MODELS/` | 模型與公式 |
| `03_DATA_PROVENANCE/` | 資料來源鏈 |
| `04_EVIDENCE_LEDGER/` | 證據帳本(append-only) |
| `05_WORK_LOGS/` | 工作紀錄 |
| `06_AI_SKILLS/` | AI Skills |
| `07_AI_HANDOFF/` | 交接給下一個 AI 的內容 |
| `08_UNRESOLVED/` | 未解問題登記簿 |
| `09_DERIVED_WORKS/` | 翻譯、摘要、AI 重建。永遠不是原件 |
| `10_POST_AUTHOR_VALIDATION/` | 作者之後的驗證紀錄 |
| `11_REFUTATIONS/` | 反駁紀錄 |
| `12_SECURITY_MANIFEST/` | 安全資產位置與取用程序(不含祕密本身) |
| `13_PRIVATE_SEALED_INDEX/` | 封存資料索引(不含資料) |
| `14_CONFLICT_MATRIX/` | AI 分歧紀錄 |
| `15_INTEGRITY_MANIFEST/` | ORIGINAL_BYTES manifest |
| `16_IDENTITY/` | 身分、憑證、復原 |
| `17_AUTHORITY/` | 授權模型、爭議模型 |
| `18_VALIDATOR/` | 驗證者模型 |
| `19_CUSTODY/` | 保管與保存 |
| `20_TRANSPARENCY/` | 透明日誌 |
| `21_CONFORMANCE/` | 符規測試與參考模型 |
| `22_THREAT_MODEL/` | 威脅模型 |
| `SCHEMA/` | JSON Schema |

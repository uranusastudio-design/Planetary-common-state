# 登記：PCS Millennium V4.0 Working Manuscript

```text
ORIGIN                 AI_GENERATED
AUTHOR_ATTRIBUTION     NONE
IS_DERIVED             TRUE
TRANSFORM_TYPE         AI_RECONSTRUCTION
CREATED_AFTER_AUTHOR   FALSE
MODEL                  GPT-5（ChatGPT）
MODEL_VERSION          NOT_RECORDED   ← 對話未留版本字串，不編造
CREATED_AT             2026-09-20
DERIVED_FROM           01_AUTHOR_ORIGINALS/millennium-v3.0.pdf
                       （V4.0 自述其判準嚴於 V3.0 的 structural-alignment programme）
SOURCE_RECORD          作者之 ChatGPT 對話「千禧年正式數學推導解題」
                       該對話已達長度上限，無法再續；見下方「來源已封閉」
PROMPT_HASH            NOT_RECORDED   ← 逐輪指令散在對話中，未逐條雜湊
SCIENTIFIC_AUTHORITY   NONE
REVIEW_ATTESTATION     NONE
```

`HUMAN_REVIEWED` 未出現，亦不得出現。依 `DERIVED_WORK_MODEL.md` §3，
人工審閱須以 `SIGNED_REVIEW_ATTESTATION` 表示，本件尚無。

---

## 檔案

| 檔案 | SHA-256 |
|---|---|
| `millennium-v4-working.tex` | `c85f164ff5dbd0c9f2e405d6fc997bf3f7a42cc7f37557ad23cf7b5fac677ada` |
| `millennium-v4-working.pdf` | `83f9b7ea5f527f6d6b4ce8819988b2cb996dfbf4b3f1e2b34184f88336b915c9` |

衍生自本件的其他檔案：

| 檔案 | TRANSFORM_TYPE | 說明 |
|---|---|---|
| [`STATUS_SUMMARY_zh.md`](STATUS_SUMMARY_zh.md) | `TRANSLATION` | 卷首六題狀態總表的中文對照。狀態詞不翻譯 |

原始下載檔名為 `PCS_Millennium_V4_Working_Manuscript_StatusUnified.*`。

**檔名不可信**：同一對話多次以不同檔名輸出同一份檔案。比對雜湊，不要比對檔名。

---

## EVIDENCE_STATE

```text
Navier–Stokes    GAP
Yang–Mills       GAP
Hodge            GAP
Riemann          GAP
BSD              GAP
P versus NP      GAP
```

六題皆 `GAP`。`PROOF CANDIDATE` 從未被用在任何一章上。
封面自述：`Working draft — not for upload or citation as a completed proof`。

卷首第一句（目錄前）：
`All six problems remain unsolved in this manuscript; no chapter claims PROOF CANDIDATE.`

---

## 內容規模

```text
9739 行 tex
46 個 gate environment（其中 1 個為全稿共用的 no-load-bearing-gap rule，
                        六題本身 45 個）
六題皆使用統一的具名欄位格式（2026-09-20 統一，標準取自 BSD 章）
```

---

## PROVENANCE

| 部分 | 來源 |
|---|---|
| 手稿全文 | **推導者 GPT-5 產出**，作者指導 |
| BSD 具名欄位慣例（後成為全稿標準） | **推導者 GPT-5 產出** |
| `no load-bearing gap` 判準、gate／status 紀律、四級證據階梯 | **作者原創**，見 V3.0 |
| PARITY TEST（P vs NP Pass 7，無條件淘汰整族不變量） | **對手 Claude Opus 5 產出** |
| 六題誠實度審計、統一格式與卷首表的指令 | **對手 Claude Opus 5 產出** |

依 `DERIVED_WORK_MODEL.md` §4，本件及其任何摘要**不得**以作者口吻發言，
亦不得出現「PCS 的立場是」「本研究認為」「作者的觀點是」等第三人稱仿冒形式。

---

## 來源已封閉

產生本件的 ChatGPT 對話於 2026-09-20 達到長度上限，**不能再續**。

因此：

- 本檔案是該手稿目前唯一在 repository 內的副本
- 後續任何一輪必須開新對話，新對話**沒有**這 268 頁，也沒有任何上下文
- 接續所需的最小資料在
  [`../../07_AI_HANDOFF/HANDOFF_MILLENNIUM_2026-09-20.md`](../../07_AI_HANDOFF/HANDOFF_MILLENNIUM_2026-09-20.md)
- 最後權威編號為 **Pass 10**；Pass 11 不存在

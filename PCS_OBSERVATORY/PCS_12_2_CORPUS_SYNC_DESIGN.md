# PCS §12.2 · Task B · 本機 bundle 與線上發布的同步設計

> MODE: DOCUMENTATION ONLY · 沒有改任何程式、沒有發布、沒有 commit。

## 0 · 先更正我自己

我前一次說「線上 9 條」。**那是錯的,因為我只讀了 `formulas` 這一個 entity。**

線上發布的公式其實分兩個家族檔案:`formulas.json` 9 筆 + `cf-formulas.json` 15 筆 = **24 條**。模型 4 + 7 = **11**,數學結構 5 + 9 = **14**,另有 sources 20、relations 13、cf-dependency-edges 18、figure-affordances 2,**總計 102 筆紀錄**。

這跟本週那幾次是同一個毛病:**看了一個入口就當成全部。**

## 1 · 完整資料流(已查證)

```
~/公式/physics-mathematics-corpus        權威來源(人在此收錄)
   │  canonical_v2/ 19 formulas · 13_FORMULAS/ 25 CF formulas
   ↓  tools/export_production_corpus.py    欄位允許清單匯出(逐一列名,不是複製)
dist/production-corpus/ + manifest.json
   ↓  tools/publish_production_corpus.sh   先寫 versions/<commit> → 讀回比對雜湊 → 才移動 latest/
R2  pcs-corpus
   ↓
Worker  /api/corpus/{entity}              線上 200
```

另有一條**獨立**的、比較新的路徑,直接落在 Observatory 的 repo 裡:

```
~/公式/… ──(另一支腳本)──→ PCS_OBSERVATORY/data/canonical-formulas/   44 formulas · 17 relations
                                   ↓ fetch(同源,不經 R2)
                        pcs-corpus-runtime.js → pcs-formula-corpus.js → 比對器
```

**瀏覽器讀的是第二條,不是 R2。** 所以「線上落後」目前**不影響 Observatory 的比對**,只影響 `/api/corpus` 的消費者。

## 2 · 版本差異表

| | 發布版 (R2) | 本機 bundle |
|---|---|---|
| 產生時間 | **2026-09-08T12:57:34Z** | **2026-09-25T04:11:55Z** |
| corpus_commit | `f3c19931` | (manifest 記 `corpus_root`,未記 commit) |
| canonical_v2 公式 | 9 | 19 |
| CF 公式 | 15 | 25 |
| 公式合計 | **24** | **44** |
| 模型 | 11 | — (bundle 只含公式與關係) |
| 數學結構 | 14 | — |

**差集是乾淨的:本機 ⊃ 線上,20 條只在本機,0 條只在線上。**

缺的 20 條,逐條列出:

- **AI 時代 10 條** `PHY-F-A0001` … `PHY-F-A0010`
  (Scaled Dot-Product Attention、Multi-Head Attention、RMSNorm、Adam、Diffusion 前向兩式、簡化去噪目標、Neural Scaling Laws、PPO Clipped Surrogate、RoPE)
- **千禧年題相關 10 條**
  `CF-NT-ZETA-FUNCTIONAL-EQUATION`、`CF-NT-ZETA-DIRICHLET-SERIES`、`CF-NT-BSD-TAYLOR-EXPANSION`、`CF-AG-BSD-WEIERSTRASS-FORM`、`CF-AG-HODGE-DECOMPOSITION`、`CF-AG-HODGE-CLASSES`、`CF-PDE-NAVIER-STOKES-MOMENTUM`、`CF-PDE-NAVIER-STOKES-INCOMPRESSIBILITY`、`CF-QFT-YANG-MILLS-LAGRANGIAN`、`CF-QFT-YANG-MILLS-CURVATURE`

## 3 · 差異的成因(Directive §B.3 要求區分)

| 可能成因 | 判定 |
|---|---|
| 允許清單把欄位擋掉 | **不是** —— 差的是整筆紀錄,不是欄位 |
| 匯出規則排除 | **不是** —— 0 條只在線上,沒有任何紀錄被匯出流程反向丟棄 |
| 載入問題 | **不是** —— `/api/corpus` 回 200,manifest 的 count 與實際筆數一致 |
| **發布時間落後** | **是** —— 發布版的 `generated_at` 比本機 bundle 早 17 天,缺的 20 條都是那之後進語料庫的 |

**沒有發現驗證狀態、來源或版本的不一致。** 線上 24 條的 id 與驗證狀態,在本機 44 條裡逐一對得上。

## 4 · 「可搜尋」與「可授權產圖」必須分開

- 可搜尋 = 進 bundle / R2 / `/api/corpus`,供比對與研究。
- 可授權產圖 = `verification_status === CANONICAL_VERIFIED`,由 `AUTHORIZING_VERIFICATION` 這個集合決定。

**本機 44 條裡 `authorization_eligible` 是 3。** 把 20 條補上線**不會讓這個數字變動** —— 缺的 20 條全是 `SINGLE_SOURCE`,沒有一條是 `CANONICAL_VERIFIED`。這一點要寫進驗收,因為它正是「資料庫長大 ≠ 產圖權限變寬」的證明。

## 5 · 同步方案(不在本輪執行)

1. 在語料庫 repo 重跑 `tools/export_production_corpus.py`,得到新的 `dist/production-corpus/` 與 manifest。
2. **先比對再發布**:新 manifest 的每個 entity count 必須 ≥ 線上現值,且線上現有 id 必須全部仍在。少一條就停,不發布。
3. 跑 `tools/publish_production_corpus.sh` —— 它本來就是先寫 `versions/<commit>`、**從 R2 讀回比對雜湊**、才移動 `latest/`。這個順序不要改,它正是避免半寫入成為線上版本的機制。
4. 發布後以 `/api/corpus` 的 manifest `content_hash` 與本機 manifest 比對,一致才算完成。
5. **禁止直接把 44 條全部推上線而不經這個流程。**

## 6 · 驗收條件

- 發布後 `/api/corpus` 公式合計 = **44**(9+15 → 19+25),且線上現有 24 條的 id 一條不少。
- `content_hash` 線上 == 本機 manifest。
- **`authorization_eligible` 仍為 3。**
- Observatory 的既有比對行為不變(它讀的是本機 bundle,不受此次發布影響)。

## 7 · 回滾

`publish_production_corpus.sh` 以 `versions/<corpus_commit>` 保存每一版,`latest/` 只是指標。回滾 = 把 `latest/` 指回前一個 `versions/f3c19931`(2026-09-08 版),**不需要重新匯出,也不需要碰語料庫**。回滾後應再以 manifest `content_hash` 驗證一次。

## 8 · 風險與限制

- **Cloudflare MCP 目前未授權**,我讀不到 R2 的實際物件清單與配額,上面關於 R2 的敘述全部來自 `/api/corpus` 的回應與腳本原始碼,不是直接讀 bucket。
- 本機 bundle 的 manifest **沒有記 `corpus_commit`**,所以「這份 bundle 是哪一版語料庫產生的」目前答不出來。建議補上,否則第二條資料流沒有可追溯性。
- bundle 的 44 筆 `provenance` 全為空 —— 需確認是匯出未帶,還是來源未填。

## 9 · 不得修改的既有規則

- 允許清單匯出:欄位逐一列名,未列名的留在本機。
- 發布順序:versions → 讀回驗證 → latest。
- 匯出不是授權:匯出不得提升任何紀錄的 `verification_status`。

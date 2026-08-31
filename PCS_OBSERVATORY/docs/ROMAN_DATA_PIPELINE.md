# Roman Data Pipeline

## 不可跳過的流程

`MAST → DISCOVER → MANIFEST → DIFF → DOWNLOAD/CLOUD ACCESS → CHECKSUM → VALIDATE → NORMALIZE → CROSS-MATCH → SCIENTIFIC CLASSIFICATION → PCS CANDIDATE → HUMAN/AUTOMATED VALIDATION → PROMOTE → RUNTIME`

本輪實作到 candidate foundation。`scripts/roman/roman_pipeline.mjs --discover` 使用 MAST API，輸出 candidate JSON 到 stdout，不寫正式 manifest、不下載、不 promote。`--validate` 檢查本機 mission/manifest 契約。

## 科學狀態

- `GROUND_TEST`、`SIMULATION` 與 `SCIENCE_OBSERVATION` 互斥。
- L1–L5 fidelity 逐產品標示；L0 不公開。
- Prompt 與 Data Release 互斥。新的校正／pipeline／photo-z／classification 形成新 version，不覆寫舊狀態。
- `UNKNOWN` 不是零值，也不是宇宙中沒有來源。

## Normalized product schema

必要欄位：canonical ID、observation/product ID、instrument、mode、survey、program、data level、Prompt/DR、time、ICRS/native coordinates、filter/spectral mode、pipeline/version、CRDS context/reference files、scientific fidelity、source、checksum、history、simulation/ground-test/science flags。WFI/CGI 分離；GRISM/PRISM 分離；photo-z/spec-z 分離。

## 影像、光譜、目錄與時間域

- Master ASDF/FITS 保持原樣；web tiles 只供顯示，數值查詢讀 normalized science chunks。
- WCS、DQ、uncertainty、units、CRDS context 必須隨產品保存。
- 光譜保存 wavelength/flux/uncertainty/resolution/extraction/contamination/redshift quality。
- Catalog 使用 spatial/redshift/survey index 與 deterministic LOD，不同於完整科學目錄。
- epoch/visit/exposure/season 保留；difference image 不覆寫 single epoch。

## Cache 與更新

cache key：`roman:{instrument}:{level}:{product-id}:{checksum}`。Manifest diff 產生 added/changed/missing 候選；`automaticPromotion=false`。正式排程未啟用，避免未驗證資料自動進 production。

## CRDS 與 RRN

L2+ 產品保存 pipeline/version、CRDS context 及 ASDF metadata 內 reference files。大量 catalog/cutout/cross-match 優先在 RRN 或 archive-adjacent cloud 計算；本機只接收結果 index、validation sample 與必要 cache。

## 未來驗證門檻

取得實際產品後，使用固定 seed 選 pixel/row/spectrum sample，比較 source ASDF 與 PCS normalized value，報告 max/mean residual；驗證 WCS、flux、uncertainty、quality、catalog IDs。footprint 需以實際 detector/visit geometry 驗證，不得畫通用圓錐。

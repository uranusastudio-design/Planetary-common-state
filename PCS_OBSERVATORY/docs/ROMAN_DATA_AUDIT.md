# Roman Data Audit

日期：2026-08-31  
狀態：本機候選、未推送、未部署、未凍結

## 結論

Roman 已於 2026-08-30 11:26 UTC 發射並完成分離，目前採用任務狀態 `COMMISSIONING`。2026-08-31 對 MAST `Mast.Caom.Filtered`、`obs_collection=Roman` 的公開查詢為 `COMPLETE`、0 筆。這只是「本次公開 CAOM 查詢未發現產品」，不能擴張成「所有 Roman 系統均無 commissioning 資料」。NASA 預期約三個月 commissioning、首批影像於 2027 年初，日期不是保證。

目前可用於建置管線的官方資源包括 WFI Triplet 地面測試資料與 Roman Research Nexus 的模擬／分析資源。兩者必須標成 `GROUND TEST / NOT OBSERVED` 或 `SIMULATED / NOT OBSERVED`，不得稱為 Roman 科學觀測。

## 既有 PCS 可重用架構

- 單一 Deep Space Viewer/canvas、尺度切換、四語系與 Scientific Fidelity。
- SDSS、Gaia、Kepler、Planck 與 Local Cosmic Web 的來源契約、數值資料與渲染資產分離模式。
- Kepler canonical ID、時間域 metadata 與物件卡；Compact Transient 的 transient 類型基礎。
- Planck 的 manifest/checksum/normalized runtime 模式。
- 靜態 GitHub Pages 前端與 Cloudflare 後端；不適合保存持續成長的 Roman 原始資料。

缺口：Roman schema、WFI/CGI 分流、MAST discover/diff、L0–L5、Prompt/DR 歷史、CRDS provenance、footprint、ASDF 影像／光譜 adapter、Roman transient/microlensing 類型與候選更新報告。

## 今日產品可用性

| 家族 | 今日分類 | PCS 處置 |
|---|---|---|
| WFI Triplet | AVAILABLE GROUND TEST DATA | P0 小型驗證 fixture；不作天空觀測 |
| RRN simulations | AVAILABLE SIMULATION | P1 cloud-first 開發／分析 |
| Public MAST CAOM Roman products | QUERY RETURNED 0 | 保留 UNKNOWN，不建立假觀測 |
| Commissioning observations | NOT FOUND IN THIS QUERY | 等 archive metadata；不可推定不存在 |
| Science observations | NOT FOUND IN THIS QUERY | live ingestion pending |
| CGI public science products | NOT FOUND IN THIS QUERY | 僅建立獨立 schema |

## 現行資料層級

依目前 RDox，Roman 使用 L0–L5：L0 packetized raw（不公開）；L1 未校正 ASDF；L2 calibrated rate image；L3 coadd/mosaic；L4 catalog、segmentation、1-D spectrum、light curve；L5 user/community products。舊的「L1–L4」假設不足，runtime 不硬編過時定義。

Prompt 目標約為 L1 24 小時、L2 48 小時、Prompt L3 5 天、Prompt L4 7 天；全部只是服務目標。Prompt 與正式 Data Release 必須分開，且 PCS 保存 checksum/version 歷史，不能因 upstream 覆寫 prompt 而失去 provenance。

## 儀器、調查與科學範圍

- WFI：IMAGING、GRISM、PRISM，光譜模式不當濾鏡。
- CGI：高對比成像與光譜，與 WFI 隔離。
- Surveys：HLWAS、HLTDS、GBTDS、GAS、GI。
- HLTDS 對接 transient canonical graph；GBTDS 建立 microlensing event，事件不等於行星。
- weak lensing shear 是量測；mass map 僅能標 `PCS-DERIVED FROM ROMAN WEAK-LENSING OBSERVATIONS`。

## 儲存與規模

NASA 規劃量級約 1.4 TB/day，完整 mirror 不適合本機、Git 或 GitHub Pages。Git 只保存 code/schema/manifest/checksum/small fixtures/candidate report；大型 ASDF、catalog、spectra 留在 MAST/RRN/cloud；runtime 使用 index、選定 validated products、derived tiles 與 on-demand cache。尚無公開 science manifest，故今天不能宣稱實際 science bytes。

## 來源

- NASA launch/status: https://science.nasa.gov/blogs/roman/2026/08/30/nasas-roman-space-telescope-flying-on-its-own/
- MAST Roman: https://archive.stsci.edu/missions-and-data/roman
- RDox archive: https://roman-docs.stsci.edu/data-handbook/accessing-wfi-data/the-roman-archive-in-mast
- RDox data levels: https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products
- RDox prompt/data releases: https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products/prompt-products
- CRDS: https://roman-docs.stsci.edu/data-handbook/accessing-wfi-data/crds-for-reference-files
- RRN: https://roman-docs.stsci.edu/data-handbook/roman-research-nexus
- IPAC surveys: https://roman.ipac.caltech.edu/page/core-community-surveys

## 限制

- 未下載大檔；WFI Triplet 目前只登錄官方來源與分類，尚未把 detector pixels 納入 runtime。
- MAST 0-row 是時間點查詢結果，不是長期可用性聲明。
- 尚未有實際 Roman science product 可做 pixel/flux/WCS residual validation。
- 現階段為 ingestion foundation，不是完整觀測 UI 或 survey visualization。

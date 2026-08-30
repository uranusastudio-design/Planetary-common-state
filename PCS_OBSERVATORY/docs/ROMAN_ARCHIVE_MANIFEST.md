# Roman Archive Manifest

Machine-readable manifest: `assets/deep-space/roman/archive-manifest.json`  
Mission state: `assets/deep-space/roman/mission-state.json`

## Manifest contract

每次 discovery 保存 query time、service、request checksum、response checksum、record count。每個產品保存 product/observation ID、instrument、data level、時間、座標、program、filter、rights、source；product search 後再加入 filename、size、URI、checksum、format、pipeline、CRDS 與 Prompt/DR metadata。

## 2026-08-31 snapshot

- MAST CAOM collection filter：Roman
- status：COMPLETE
- normalized public observation rows：0
- available development entries：2（WFI Triplet ground test、RRN simulations）
- downloaded raw bytes：0
- derived runtime bytes：僅 JSON metadata；無 science texture/catalog
- automatic promotion：disabled

## Priority

| Priority | Product | Current action |
|---|---|---|
| P0 | Public Roman metadata + WFI Triplet fixture metadata | schema/discovery/validation |
| P0 | First commissioning/science WFI L1/L2 products | detect, candidate report, human validation |
| P1 | L3/L4 survey products and cutouts | cloud-first index and selected cache |
| P1 | HLTDS/GBTDS time-domain catalogs | canonical transient/microlensing graph |
| P1 | CGI public products | separate CGI ingestion |
| P2 | bulk catalogs/spectroscopy | RRN/cloud processing |
| P3 | full archive mirror | prohibited for local/runtime |

## Promotion rule

任何 added/changed product 都先進 candidate report。只有 metadata、checksum、classification、units/WCS/quality/CRDS 與 deterministic numerical samples 通過後才可 promote；本輪沒有 production promotion。

# COSMIC WEB SEARCH COVERAGE

PCS uses the existing `CosmicWebCatalog.search`; no second index was created.

| Search family | Searchable | Notes |
|---|---:|---|
| survey context | 1 | aliases include Cosmic Web / Large-scale structure |
| galaxies | 48,041 | deployed deterministic LOD records only |
| groups/clusters | 2,686 | object class depends on richness |
| filaments | 2,306 | reconstruction identity and source ID retained |
| voids | 1,228 | reconstruction identity; center/effective-radius semantics |
| density cells | 0 | derived spatial cells, intentionally omitted from astronomical-object search |
| walls | 0 | unavailable |

Total searchable records: **54,262**. Search results route through the existing Cosmic Web scale, wait for the dataset, focus the normalized position, and open the existing Object Card. Cards distinguish Catalog Observation, Derived Measurement, Observation-based Reconstruction, and Reference Context. No unsupported wall or density identity is fabricated.

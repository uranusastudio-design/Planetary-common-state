# OWID Grapher Connector Audit

Status: implementation complete; production deployment verified on 2026-09-01.

## Data-first boundary

The connector preserves this order:

`OWID Grapher → Worker fetch → CSV/metadata parsing → PCS normalization → observation endpoint → optional downstream PCS analysis → separate validation decision`

Dataset availability and PCS scientific validation are independent fields. A successfully retrieved but unevaluated observation is `AVAILABLE / PENDING_VALIDATION`, never `UNAVAILABLE`.

No OWID value is automatically mapped to `S(t)`, `R(t)`, `Λ(t)`, `L⃗(t)`, or `L(t)`.

## Connector architecture

Backend source: `/Users/alvin/.openclaw/workspace/projects/-PCS-Backend/cloudflare/src/providers/owid/`

- `client.js`: documented Grapher URL construction, bounded fetch and HTTP/timeout errors.
- `parser.js`: quoted CSV parser; Year/Day, aggregates, blank codes and multiple value columns.
- `normalizer.js`: `pcs-observation-v1` observations with raw-row audit evidence.
- `registry.js`: registry-driven domains and dataset configuration.
- `types.js`: independent availability and validation vocabularies.
- `index.js`: fetch/metadata/status service and KV last-good cache.
- `routes.js`: public read-only Worker endpoints.

Frontend source: `PCS_OBSERVATORY/owid-data-source.js`.

The browser calls only the PCS Worker. It does not download Grapher CSV directly.

## Observatory information panel

The existing Observatory secondary workspace now contains the native `Our World in Data` / `我們的世界數據` panel. It provides progressive disclosure across source summary, populated PCS-domain groups, dataset cards, and native expandable details.

The browser acceptance run verifies the real registered `life-expectancy` fixture at desktop 1440×900 and mobile 390×844. It confirms latest value/unit/year, World as a global aggregate, separate availability and PCS-validation states, original provenance plus OWID attribution, source/metadata links, time-series rendering, and unassigned PCS transformation stages.

## Worker endpoints

- `GET /api/owid/datasets`
- `GET /api/owid/datasets/:slug`
- `GET /api/owid/datasets/:slug/status`
- `GET /api/owid/datasets/:slug/metadata`

Example after local Worker start:

```sh
curl 'http://127.0.0.1:8787/api/owid/datasets'
curl 'http://127.0.0.1:8787/api/owid/datasets/life-expectancy?csvType=filtered&time=latest&country=~OWID_WRL'
curl 'http://127.0.0.1:8787/api/owid/datasets/life-expectancy/status'
curl 'http://127.0.0.1:8787/api/owid/datasets/life-expectancy/metadata'
```

## Verified acceptance fixture

- Slug: `life-expectancy`.
- Registry role: `CONNECTOR_ACCEPTANCE_FIXTURE`.
- PCS domain: `HEALTH`.
- Production dataset: no.
- Analysis eligible: no.
- Live CSV GET verified: HTTP 200.
- Live metadata GET verified: HTTP 200.
- Actual short-name CSV columns observed on 2026-09-01: `entity`, `code`, `year`, `life_expectancy_0`.
- Metadata unit: `years`.
- Metadata original/upstream citation is retained verbatim rather than replaced by OWID attribution.

No additional production slugs were registered. The task prohibits inventing slugs and requires individual source, schema, unit, time and entity-resolution verification before registration.

## Cache and failure policy

- Fresh KV TTL: six hours.
- Last-good retention: seven days.
- Fresh hit avoids an upstream request.
- Refresh failure with a last-good record returns `STALE` and preserves the refresh error.
- Failure without usable cached data returns a machine-readable `FETCH_ERROR` or `UNAVAILABLE` envelope.
- A metadata-only failure leaves successfully parsed CSV data `PARTIAL`.
- Browser sessions request the compact status list, whose fixture defaults to filtered World/latest data.
- `nocache` exists only in the service interface for explicit diagnostics and is not exposed by the public production route.

## Normalized observation contract

Each observation retains:

- `source`, `provider`, `datasetSlug`, `datasetTitle`;
- `entity`, nullable `entityCode`, `time`, `timeType`;
- numeric `value`, `variable`, variable title and units;
- source and metadata URLs;
- retrieval timestamp;
- independent availability and validation status;
- the raw OWID CSV row.

Dataset responses also retain the OWID distributor, upstream citation, chart metadata, entity/variable/observation counts, missing-value counts, latest observations and the explicit `automaticPcsMapping: false` boundary.

## Current limitation

- No production OWID metric is registered.
- Cache population is request-driven; no scheduled OWID refresh job is added in this checkpoint.
- Metadata absence prevents complete units/citation display but does not discard real CSV observations.
- The connector does not infer geographic meaning from entity codes and does not assume all codes are ISO country codes.
- This software integration does not constitute scientific validation of any OWID dataset for PCS.

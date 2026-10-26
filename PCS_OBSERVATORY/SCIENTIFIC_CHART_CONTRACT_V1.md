# Scientific Chart Contract V1

Status: **IMPLEMENTED / NOT FROZEN**  
Schema: `pcs-scientific-chart-contract-v1`

## Purpose and evidence boundary

- **Definition:** a chart is composable only through declared identity, space, time, variable, unit, uncertainty, missing-data and provenance metadata.
- **Fact:** `UNKNOWN` and `NOT_APPLICABLE` are distinct values. Missing metadata is never inferred.
- **Software result:** deterministic validation, overlay admission, compare fallback and rejection reasons are implemented in `scientific-chart-contract-v1.mjs`.
- **Limitation:** a valid software contract does not validate the underlying scientific claim.

## Required fields

`chartId`; `canonicalTargetId`; `sourceDataset`; `sourceVersion`; observation/model classification; `coordinateFrame`; `projection`; `spatialReference`; `spatialUnits`; observation epoch/time interval; `temporalReference`; alignment method; variable name; physical dimension; value units and transformations; uncertainty; missing-data policy; provenance; citation; original chart/data reference; compatibility records; original numerical `data`; transformations.

Classifications are `OBSERVATION`, `MODEL`, `DERIVED`, or `REPRESENTATION`. Unknown values remain `UNKNOWN`; fields genuinely outside scope use `NOT_APPLICABLE`.

## Compatibility decisions

Overlay requires exact declared agreement for canonical target, coordinate frame, projection, spatial units, temporal reference, physical dimension and value units. V1 does not silently transform frames or units. Any mismatch or unknown produces `COMPARE` with machine-readable reasons. Invalid contracts produce `REJECT`.

Implemented rejection reasons include canonical-target, frame, projection, spatial-unit, temporal-reference, physical-dimension and value-unit mismatches. Relevant but incompatible charts remain side-by-side; they are never visually merged.

## Paper Analysis adapter

The adapter accepts the existing structured `TABLE` interface only when every contract field is explicitly supplied. It preserves the original table record, rows, units, footnotes and source identity. It rejects a pasted passage or screenshot without structured numerical data. No screenshot digitization or numerical fabrication is implemented.

## Verification

Deterministic tests cover missing metadata, `UNKNOWN` versus `NOT_APPLICABLE`, compatible overlay, incompatible comparison, explicit rejection reasons and schema versioning. Frozen 114/68 registry files are outside this contract and remain byte-identical.

Formal freeze: **NO**.

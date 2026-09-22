# Scientific Artifact Contract v0.1

How another lane (Deep Space first) hands a scientific figure to the
Research Workspace. Validator: `pcs-scientific-artifact-contract.js`; tests
with fixtures: `pcs-scientific-artifact-contract.test.mjs`.

The contract describes **data**, not a picture: which dataset, in which named
coordinate system, through which transforms, as which geometric
representation. *A picture can show what the author presented; only data
decides what PCS can reconstruct.*

## Example (test fixture shape)

```json
{
  "contract": "PCS_SCIENTIFIC_ARTIFACT",
  "contract_version": "0.1",
  "artifact_id": "deep-space.local-cosmic-web.v1",
  "artifact_version": "1.0.0",
  "title": "Local Cosmic Web",
  "representation": { "type": "POINT_CLOUD", "dimensions": { "intrinsic": 0, "ambient": 3 } },
  "coordinates": { "system": "SUPERGALACTIC_CARTESIAN", "axes": ["SGX", "SGY", "SGZ"], "units": ["Mpc", "Mpc", "Mpc"] },
  "data_source": { "kind": "DATASET", "id": "local-cosmic-web-source-v1", "format": "CSV", "uri": "artifact://deep-space/local-cosmic-web/source.csv" },
  "geometry_binding": { "x": "SGX", "y": "SGY", "z": "SGZ", "topology": "NONE" },
  "attributes": [ { "name": "object_id", "role": "IDENTIFIER" }, { "name": "class", "role": "CATEGORY" } ],
  "provenance": { "producer": "DEEP_SPACE", "source_reference": "…", "dataset_version": "…" },
  "transforms": [],
  "preview": { "kind": "IMAGE", "uri": "artifact://deep-space/local-cosmic-web/preview.png", "authoritative": false }
}
```

## Required

`contract`, `contract_version`, `artifact_id`, `artifact_version`,
`representation.type`, `representation.dimensions.intrinsic / ambient`,
`coordinates.system / axes / units`, `data_source.kind / format` and
`id` or `uri`, `geometry_binding`, `provenance.producer / source_reference`.
`attributes`, `transforms` and `preview` are optional — but any transform
actually applied must be listed. `validation.status` in a contract is recorded
and never trusted: the Workspace redoes every check.

## Two layers

1. **Contract** — is the description coherent on its own?
   `CONTRACT_VALID` / `CONTRACT_INVALID`.
2. **Source** — does the dataset exist and hold what the contract says?
   `SOURCE_RESOLVED` / `SOURCE_UNAVAILABLE` / `SOURCE_MISMATCH`.

A correct contract whose dataset is not reachable reads
`CONTRACT_VALID · SOURCE_UNAVAILABLE`, never "invalid". An artifact is
admitted only when both layers pass, and it is drawn through the existing
CSV → Point Cloud binding — there is no second implementation.

## Curves

A `CURVE` contract (1 in 3) declares its order: `geometry_binding.topology`
is `ORDERED` and `geometry_binding.order_by` names the column that orders the
points. Row order is never ordering evidence, and a coordinate is not an
order. The source layer orders the rows by that column into a POLYLINE;
ties or a non-finite key are refused (`GEOMETRY_BINDING_INVALID` ·
`ORDER_AMBIGUOUS` / `ORDER_VALUES_INVALID`). A time column is recorded as
the order's parameter; the curve is not a trajectory. A `POINT_CLOUD`
contract that carries `order_by` is refused — with order, it is a curve.

## Refusal codes

| code | when |
|---|---|
| UNSUPPORTED_CONTRACT_VERSION | contract name or version not known |
| MISSING_REQUIRED_FIELD | a required field is absent |
| UNKNOWN_REPRESENTATION_TYPE | the type is not in the registry |
| SCIENTIFIC_LABEL_NOT_REPRESENTATION | COSMIC_WEB, RAIN, PLANET … used as a geometric type |
| REPRESENTATION_NOT_SUPPORTED_YET | a known type whose primitive is not frozen |
| DIMENSION_MISMATCH | intrinsic / ambient disagree with the type (POINT_CLOUD is 0 in 3) |
| UNRESOLVED_COORDINATE_SYSTEM | XYZ, LOCAL … do not name a frame |
| AXIS_SCHEMA_MISMATCH | e.g. SUPERGALACTIC_CARTESIAN without SGX, SGY, SGZ |
| UNITS_MISSING / UNITS_INCONSISTENT | a unit absent; the three differ |
| DATA_SOURCE_MISSING / DATA_SOURCE_UNRESOLVED | no source; the source cannot be reached |
| IMAGE_AS_NUMERICAL_SOURCE | PNG / JPEG / PDF figure as the data (a preview image is fine) |
| GEOMETRY_BINDING_MISSING / GEOMETRY_BINDING_INVALID | no x, y, z binding; binding off the axes, absent from the data, or a point cloud with order |
| NON_NUMERIC_COORDINATES / INVALID_ROWS_PRESENT | text or non-finite values in coordinates |
| PROVENANCE_INCOMPLETE | a placeholder such as SOURCE_REFERENCE_REQUIRED |
| UNSUPPORTED_TRANSFORM / TRANSFORM_HISTORY_INCOMPLETE | a transform the Workspace cannot reproduce; transformed data with no history |
| ARTIFACT_VERSION_CONFLICT | one id and version, two contents |

Named frames accepted in v0.1: `SUPERGALACTIC_CARTESIAN` (SGX, SGY, SGZ),
`GALACTIC_CARTESIAN` (GX, GY, GZ), `ICRF_CARTESIAN` and
`EQUATORIAL_CARTESIAN` (X, Y, Z), and `SIMULATION_FRAME:<name>` /
`INSTRUMENT_FRAME:<name>`. Reproducible transforms in v0.1: `IDENTITY` only.

## Status

Validator and resolver: built and tested against fixtures marked
`TEST_FIXTURE`. No Deep Space file is read or changed. The first real
integration test waits for that lane to hand over a contract; only the
fixture changes then.

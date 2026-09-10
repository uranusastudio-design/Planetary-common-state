# Scientific Cartography — Large Artifact Delivery

Status: LOCAL IMPLEMENTATION / PRODUCTION RELEASE NOT STARTED
Scope: CF4 Laniakea 4,079-voxel multi-view scientific derivatives

## Scientific invariants

- Canonical object: `pcs:watershed:laniakea`
- Source: `CF4_new_128-z008_BoA.fits`, basin-of-attraction label 1
- Coordinate frame: Supergalactic Cartesian
- Units: Mpc/h
- Voxel count: 4,079
- Scientific fidelity: `RECONSTRUCTED`
- Sampling: none
- Smoothing: none
- Synthetic geometry: 0

Storage location is delivery metadata. It is not part of the product identity,
scientific provenance, canonical coordinates, or checksum.

## PDF size forensics

The original PDFs already used Flate-compressed streams and embedded only two
Menlo font subsets. They did not contain rasterized full-page images. The main
growth came from expanding each of the 4,079 voxel markers into independent PDF
path operators on every page.

The lossless structural optimization defines one SVG circle glyph and references
it with 4,079 `<use>` elements carrying the original `data-source-index` and
projected coordinates. The PDF remains vector content. Text extraction, page
count, source indices, source coordinates, view geometry, bounds, scale, and
scientific metadata are unchanged.

| Views | Pages | Before bytes | Before bytes/page | After bytes | After bytes/page | Reduction |
|---:|---:|---:|---:|---:|---:|---:|
| 8 | 9 | 7,896,501 | 877,389 | 403,502 | 44,834 | 94.89% |
| 16 | 17 | 14,966,862 | 880,404 | 749,287 | 44,076 | 94.99% |
| 32 | 33 | 29,302,320 | 887,949 | 1,459,868 | 44,238 | 95.02% |
| 64 | 65 | 65,360,788 | 1,005,551 | 3,376,835 | 51,951 | 94.83% |

Minor pixel-level antialiasing differences were measured when rasterizing old
and optimized vector PDFs (`normalized RMSE ≈ 1.07e-5`). This does not represent
a coordinate, source-value, view, or geometry change.

## Delivery routing

Each generated `delivery-manifest.json` records, for every artifact:

- `productId`
- `fileType`
- `sizeBytes`
- `sha256`
- `storageBackend`
- `publicUrl`
- `generatedAt`
- `PCSVersion`
- `sourceDatasets`
- `scientificFidelity`

Routing is deterministic:

```text
sizeBytes <= 25 MiB  -> PAGES
sizeBytes >  25 MiB  -> R2
```

The stable R2 object namespace is:

```text
scientific-cartography/laniakea-multiview-v2/<view-count>/<artifact>
```

The intended public endpoint is a PCS custom domain such as
`https://data.planetarycommonstate.org`. It is deliberately configuration, not
scientific identity. No R2 domain or bucket is claimed configured by this local
implementation.

## Fail-closed release sequence

1. Build the canonical derivative bundles.
2. Run `verify-multiview.mjs` for geometry, pages, vector content and checksums.
3. Run `verify-artifact-delivery.mjs` for local bytes, hashes and routing.
4. Run `release-artifacts.mjs` in plan-only mode.
5. If any record is `R2`, require both the R2 bucket and public endpoint. Upload
   with `--upload-r2`; every uploaded R2 object is immediately downloaded and
   verified by MIME type, byte count and SHA-256. Failure aborts the release.
6. Publish Pages only after the R2 stage passes. A Pages-routed artifact above
   25 MiB fails with `PAGES_LIMIT_VIOLATION`; an oversized artifact without an
   R2 endpoint fails with `ROUTE_TO_R2_REQUIRED`.
7. Wait for the Cloudflare deployment record for the intended commit to report
   success. HTTP 200 alone is not deployment evidence.
8. Run `release-artifacts.mjs --verify-public` against every manifest URL and
   verify MIME type, byte count and SHA-256 before declaring release complete.

## Current local routing result

After lossless PDF optimization, all 15 public view-count bundles (8 through 64,
step 4) fit within the Pages per-file limit. Therefore the current candidate has:

- Pages artifacts: all required artifacts
- R2 artifacts: 0
- R2 URLs: not applicable
- Production verification: not run; this candidate has not been pushed or deployed

The R2 path remains implemented and tested for future products that exceed the
limit without changing their scientific identity.

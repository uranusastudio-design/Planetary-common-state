# Track A Phase 3D Report — Physical Scale Coverage

## Research question

Can one remaining physical-scale gap be completed without fabricating imagery, geometry, depth, membership, or motion?

## Evidence

- **【觀察】** All 18 reportable hierarchy items are reachable in production; no scale-level renderer is wholly absent.
- **【觀察】** The Magellanic source contract contains two source-backed representative center anchors and one Gaia EDR3 JPEG whose runtime contract is `REFERENCE_ONLY` and `WCS_UNAVAILABLE_IN_DELIVERED_ASSET`.
- **【限制】** Gaia EDR3 documents J2016.0 astrometry and known crowding/systematic limits, but the admitted JPEG is not a calibrated sky product. Source catalog availability does not by itself create a reusable WCS raster or a correct Cesium celestial projection.

## Selected target

**HOLD — no Track A product target selected.**

### Reason

The smallest honest WCS completion would still require four coupled deliverables: a versioned Gaia query, a reproducible projection/binning transform, a redistribution contract for the derived product, and a renderer mapping that preserves frame/epoch/footprint. This is larger than a bounded Phase 3D increment and cannot be inferred from the reference JPEG.

## Preserved behavior

- LMC/SMC representative navigation anchors stay enabled.
- The reference image remains visible and explicitly non-WCS.
- Center distances are not propagated to individual stars or compact objects.
- No line-of-sight depth, disk shape, bridge volume, velocity field, or trajectory is created.
- Previously accepted Virgo, Laniakea, Local Cosmic Web, Cosmic Web and Observable Universe decisions remain unchanged.

## Source record

- Gaia EDR3 documentation: `https://gea.esac.esa.int/archive/documentation/GEDR3/`
- Phase 3C source contract: `assets/deep-space/magellanic-system/source-contract.json`


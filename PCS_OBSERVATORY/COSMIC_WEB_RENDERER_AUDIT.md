# COSMIC WEB RENDERER AUDIT

## What the Viewer draws

One existing Cesium Viewer and one canvas host five batched collections: density, galaxies, groups, filament polylines, and void-center billboards. Walls have no collection. Camera listeners update LOD/style only; they do not rewrite scientific positions. Unload removes both listeners and all collections.

The dominant pre-repair visual causes were combined survey footprint/radial selection, the nonlinear radial display transform, all layers enabled by default, and catalog/derived point overlap. Filament geometry itself is published Bisous reconstruction, not decorative nearest-neighbor lines. Void circles are reference symbols, not source boundary geometry.

## Repair policy applied

Only the display transform changed from nonlinear radial compression to one fixed linear scale. Point coordinates, source subset, layer classifications, opacity rules, primitive batching, and search identities were not changed. Catalog sparsity remains visible. No synthetic object, filament, wall, void boundary, interpolation, or per-layer normalization was introduced.

## Acceptance boundary

Automated acceptance checks Viewer=1, Cesium canvas=1, fixed primitive counts, listener cleanup, search/object-card semantics, responsive layouts, and errors. It does not establish human-readable morphology. Viewer human visual + scientific acceptance remains **PENDING**.

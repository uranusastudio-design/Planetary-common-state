# Deep Space Scientific Cartography Phase 2

## Canonical inputs

This iteration consumes the existing Deep Space normalized assets directly:

- `laniakea-watershed-voxels.json`: the complete accepted CF4 BoA label-1 master (4,079 voxels).
- `local-cosmic-web.json`: CF4 catalog/group/velocity context, six watershed boundary-sample structures, three repeller boundary-sample structures, and published reference anchors.

No display coordinate is written back to either input.

## Laniakea

- Frame: Supergalactic Cartesian.
- Units: Mpc/h.
- Grid: 128 × 128 × 128, spacing 7.8125 Mpc/h.
- Fidelity: reconstructed watershed membership; a voxel is not a galaxy.
- Sampling, smoothing, interpolation: none.
- Products: watershed plate, groups context, reconstructed peculiar-velocity context, composite, plus the existing accepted 8–64 watershed sequence.
- CF4 groups shown inside the display bounds are catalog context; basin membership is not asserted.
- CF4 reconstructed grid velocities remain distinct from CF2 radial peculiar velocities.

## Local Cosmic Web

The six watershed structures retain one shared physical Supergalactic frame, position, orientation, and relative scale. The five non-Laniakea structures currently use deterministic source-voxel boundary samples already present in the normalized Deep Space asset. They are not promoted to complete basin volumes.

Products are therefore explicitly partial/context products:

- watershed boundary-sample map;
- basin comparison;
- 32-view sequence;
- groups map;
- reconstructed velocity context;
- repeller boundary samples plus void reference anchors;
- mixed-fidelity composite.

No filament, wall, void boundary, closed surface, or missing region is synthesized. Reference anchors remain reference context. The Zone of Avoidance and weakly constrained regions remain unknown.

## Reproducibility

The same canonical geometry, fixed target, fixed physical scale, fixed bounds, and deterministic camera definitions are used for every frame. Only camera orientation changes. Every product has JSON, CSV, SVG, PNG, PDF, provenance, manifest, and checksums. The 32-view product additionally has a view manifest and contact sheet.

Status: local candidate; human visual and scientific Cartography acceptance pending. Not deployed and not frozen.

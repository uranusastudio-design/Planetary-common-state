# PCS S5 Renderer Audit

Baseline: `65a6cbdcdbb77f1b8e59f13d909f700cf22ba354` before the S5 completion patch.

## What the production label means

`PRODUCTION MATHEMATICAL PROFILE · RENDERER ADAPTER ACTIVE` is set only by `renderProductionMathematical(graph)` after all of these conditions hold:

1. `graph.mathematicalRendererProfile` exists;
2. `canRender3D(rendererProfile)` returns true;
3. `createRenderer(canvas, rendererProfile)` is called.

The label therefore means the existing Canvas 2D/perspective renderer has mounted. It does **not** mean every record in `graph.rendererCapabilities` has a concrete renderer. The `ROUTING` row displays capability records independently of the mount gate.

## Implemented renderer inventory

### Concrete graphics code

- Research graph/network: actual structure renderer outside S5 (`structure-space.js` / research workspace UI).
- Canonical sphere: `generateSpherePoints` + `drawSpherePoints` in `pcs-math-renderer-3d.js`.
- 3D coordinate/state/parameter axes and planar grid: `generateAxes`, `generateGrid`, `drawAxes`, `drawGrid`.
- Source/hypothetical waypoint trajectory: `drawTrajectory`; production adaptation currently never creates this object, and the built-in Kakeya profile contains the only fixed source example.
- nD controls: dimension selection and D4/D5 UI exist, but their callbacks do not transform the rendered composition. These are control infrastructure, not a complete nD scientific renderer.

### Registry/routing records without concrete output

`FIELD`, `VECTOR_FIELD`, `FLOW`, `WAVE_OSCILLATION`, `SURFACE_MANIFOLD`, `LAYER_CROSS_SECTION`, and `TRANSITION` are registered as `PROTOTYPE`; `DIFFUSION` and `DISTRIBUTION` are registered as `NOT_IMPLEMENTED`. Production routing produces records but does not instantiate adapters for them.

There is no S5 adapter for mathematical plane, curve, surface mesh, volume, manifold, scalar/vector field, flow, wave, orbit, particle system, probability plot, layer/shell, cross-section, deformation, diffusion, transition diagram, accumulation/dissipation, timeline, Earth mapping or Deep Space mapping.

## Exact blank-area root causes

The verified sphere path before correction is:

1. `buildMathematicalRepresentationProfile` detects `SPHERE` from literal source text and emits a candidate.
2. `adaptProductionMathematicalRepresentation` creates a `SPHERE` object with `sourceStatus: CANONICAL`, three canonical x/y/z descriptors, and renderer capability `CANONICAL`.
3. It nevertheless sets `geometry.dimensionality` to `explicitDimensionCount(math)`. A source saying “unit sphere” without an explicit `3D`/`three-dimensional` token yields `0`.
4. It sets `insufficientDataMessage` to `null` because three canonical dimensions were created.
5. `routeRendererCapabilities` emits a mathematical `SPHERE` route with status `CANONICAL`.
6. `renderProductionMathematical` displays that routing record, then calls `canRender3D(rendererProfile)`.
7. `canRender3D` requires both `profile.dimensions.length >= 3` and `profile.geometry.dimensionality >= 3`. The latter is false (`0`), so `createRenderer` is never called.
8. The canvas was cleared before the gate and remains blank. This is the first failure: a contradictory adapter/gate state.

Browser acceptance exposed a second independent failure after the gate was corrected: `.pcs-gms-production-math` used `position:absolute; inset:0 0 28px; z-index:2` with an opaque background. It covered the entire canvas even while `createRenderer` was drawing underneath. The final repair therefore also places the inspector and canvas in an explicit two-column production layout (stacked on mobile). There was no runtime exception or missing canvas element.

Exact files/functions:

- detection: `research-workspace.js` → `buildMathematicalRepresentationProfile`;
- adaptation: `pcs-production-unification.js` → `adaptProductionMathematicalRepresentation`;
- route: same file → `routeRendererCapabilities`;
- gate: `pcs-math-profile.js` → `canRender3D`;
- mount: `pcs-generic-model-space.js` → `renderProductionMathematical`;
- visible output: `pcs-math-renderer-3d.js` → `createRenderer` / `resolveComposition` / canvas draw helpers.

This mismatch also explains why unit tests passed: they separately prove the sphere is canonical and that a built-in renderer composition can draw a sphere, but no pre-existing test asserted that a production canonical-sphere profile passes the mount gate.

## Mathematical object routing audit

| Object detected by S1 | Semantic requirement | Production S5 route | Current output | Data/compute requirement |
|---|---|---|---|---|
| POINT / POINT_SET | explicit points and coordinate semantics | none | not implemented | coordinates required |
| LINE / LINE_SEGMENT | endpoints/line definition | none | not implemented | definition or coordinates required |
| PLANE / REAL_PLANE / COMPLEX_PLANE | explicit plane and variables | none | not implemented | canonical symbolic is possible but absent |
| CURVE | explicit function or samples | none | not implemented | function/samples; solver if only implicit unsolved equation |
| SURFACE | explicit parametrization/mesh/function | `SURFACE` object becomes not renderable from source | no adapter | data or defined geometry required |
| SPHERE | explicit sphere identity | canonical `SPHERE` | sphere adapter exists; production mount gate fails for dimension-unspecified unit sphere | canonical object identity only |
| BALL | explicit ball identity | canonical `BALL` | no `resolveComposition` branch | canonical object identity; adapter missing |
| MANIFOLD | explicit manifold semantics | not renderable from source | no adapter | chart/embedding/mesh or symbolic representation required |
| VOLUME | explicit volumetric domain | none | not implemented | volume samples/mesh required |
| GRAPH / NETWORK | nodes/edges | structure renderer, not S5 math adapter | S1 actual render | graph data required |
| MATRIX / VECTOR / TENSOR | identities/components | none | not implemented | components required for numeric render; symbolic possible but absent |
| FUNCTION / OPERATOR | explicit expression/domain | none | not implemented | expression supports symbolic view; sampled plot may need data/computation |
| SEQUENCE / SERIES | terms/rule | none | not implemented | terms/rule required |
| DISTRIBUTION / PROBABILITY_SPACE | probabilities/density | registry says `NOT_IMPLEMENTED` | none | values/function required; never invent probabilities |
| SCALAR_FIELD | scalar values over a supported domain | phenomenon route may be `FIELD` prototype | routing only | data required; solver if equation lacks solution |
| VECTOR_FIELD / TENSOR_FIELD | values/components over a supported domain | prototype route | routing only | data required; solver if equation lacks solution |
| TRAJECTORY | source waypoints/samples and coordinate semantics | production adapter does not add it | built-in-only Canvas line | data required; no interpolation |
| ORBIT | orbital/state definition and samples/solution | no concrete S5 route | not implemented | data or numerical computation required |
| STATE_SPACE / PARAMETER_SPACE | explicit dimensions and axis identities | only 3D form adapts | axes/grid if all three dimensions are explicit | dimension semantics required |
| PHASE_SPACE | state variables/conjugate axes | registry only | routing only | explicit axes/data required |
| HILBERT/FUNCTION/ABSTRACT space | abstract identities | no physical renderer | not implemented | symbolic/canonical only; no physical XYZ |

## Rendering versus solving

- **Direct render:** canonical sphere and source-defined 3D axes can be drawn deterministically. This does not require a solver and must remain labeled canonical/source-defined.
- **Data-driven render:** curve samples, scalar/vector fields, trajectories, distributions and numeric states require compatible source values, variable identities, domains and units. Current S5 lacks these adapters.
- **Numerical solver required:** a governing equation without solution data, initial/boundary conditions or a validated computation path cannot produce a field/trajectory. A Navier–Stokes mention may route to FLOW semantics, but S5 must return `COMPUTE_REQUIRED` or `DATA_REQUIRED`; it must not draw a velocity/pressure field.

## Acceptance implications

- Sphere: safe to repair by aligning canonical object dimensionality with its canonical renderer, without assigning source physical XYZ.
- Arthur Jaffe quantum paper: current S1 detects abstract spaces/operators/distributions, but there is no valid physical geometry. Symbolic/canonical relations may be shown only if implemented with evidence; no particles or trajectories.
- Navier–Stokes-type text: flow routing can exist while visible field output remains unavailable. Without numeric solution data it is compute/data required.
- Abstract mathematics: no Earth/Deep Space or physical-space interpretation occurs in S5.

## Audit conclusion

The minimum coherent change is to align the adapted canonical sphere geometry contract with the already-existing canonical renderer, expose rather than cover the mounted canvas, and add end-to-end production regression/browser tests. `BALL` is kept unavailable because no ball adapter exists. Broader symbolic/data/solver adapters are separate future work and remain explicitly unavailable in this task.

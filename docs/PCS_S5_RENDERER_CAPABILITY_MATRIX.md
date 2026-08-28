# PCS S5 Renderer Capability Matrix

Classification records actual repository capability at baseline `65a6cbd`. “Routing only” means a capability record may be produced but no S5 adapter mounts visible graphics.

| Renderer / visual language | Classification | Actual implementation / condition |
|---|---|---|
| Research network | ACTUAL_RENDER | S1 Structure renderer, not an S5 math adapter |
| Mathematical plane | NOT_IMPLEMENTED | detected semantics only |
| Curve | DATA_REQUIRED | detector exists; no plotting adapter; function/samples required |
| Sphere | ACTUAL_RENDER | Fibonacci-sphere Canvas adapter exists; production canonical route is blocked by the audited dimension mismatch |
| Ball | NOT_IMPLEMENTED | adapter creates canonical object but `resolveComposition` has no BALL branch |
| Coordinate space | ACTUAL_RENDER | Canvas axes/grid when a valid 3D profile mounts |
| State space | CANONICAL_SYMBOLIC | 3D axes/grid only when explicit axes exist; no state values are invented |
| Parameter space | CANONICAL_SYMBOLIC | 3D axes/grid only when explicit axes exist |
| Phase space | ROUTING_ONLY | registry entry exists; no adapted concrete object/adapter |
| Surface | DATA_REQUIRED | source surface is blocked without parametrization/mesh/function |
| Manifold | DATA_REQUIRED | no chart/embedding/mesh adapter |
| Volume | DATA_REQUIRED | no volumetric adapter or source samples |
| Scalar field | DATA_REQUIRED | no field renderer; source values/domain required |
| Vector field | DATA_REQUIRED | registry prototype only; vectors/domain required |
| Flow | COMPUTE_REQUIRED | routing prototype; numeric source field could make it data-driven, but equation alone requires solving |
| Wave | DATA_REQUIRED | routing prototype only; waveform/amplitude/phase samples required |
| Trajectory | DATA_REQUIRED | built-in Canvas line accepts waypoints; production adapter supplies none and never interpolates |
| Orbit | COMPUTE_REQUIRED | no S5 adapter; ephemeris/solution required |
| Particle system | NOT_IMPLEMENTED | absent; never inferred from quantum text |
| Probability distribution | DATA_REQUIRED | registry explicitly `NOT_IMPLEMENTED`; probability values/function required |
| Layer / shell | ROUTING_ONLY | `LAYER_CROSS_SECTION` prototype record only |
| Cross section | ROUTING_ONLY | same prototype record; no visible adapter |
| Deformation | NOT_IMPLEMENTED | transformation may be detected; no renderer |
| Diffusion | NOT_IMPLEMENTED | registry says `NOT_IMPLEMENTED` |
| Transition | ROUTING_ONLY | prototype capability record; no S5 diagram adapter |
| Accumulation / dissipation | NOT_IMPLEMENTED | no registry or adapter |
| Timeline | NOT_IMPLEMENTED | no S5 timeline adapter |
| nD projection controls | ROUTING_ONLY | dimension UI/controllers exist; callbacks do not alter composition/data |
| Earth mapping | NOT_IMPLEMENTED | intentionally outside S5 and never inferred from sphere |
| Deep Space mapping | NOT_IMPLEMENTED | intentionally outside S5 |

## Production registry status versus renderer classification

The production registry values (`AVAILABLE`, `CANONICAL`, `PROTOTYPE`, `NOT_RENDERABLE_FROM_SOURCE`, `NOT_IMPLEMENTED`) describe routing/capability records. They are not equivalent to the audit classifications above. In particular:

- `CANONICAL` can be scientifically eligible while a UI mount bug still prevents output.
- `PROTOTYPE` is routing metadata unless an adapter consumes the record.
- `NOT_RENDERABLE_FROM_SOURCE` is a safety result, not a software failure.
- `DATA_REQUIRED` and `COMPUTE_REQUIRED` are distinct: the former needs observations/values; the latter needs a justified numerical solution path.

## Safety invariants

- Canonical x/y/z belong to canonical geometry, not measured physical coordinates.
- Abstract, Hilbert, state and parameter spaces are never converted into physical XYZ.
- No renderer route authorizes invented field values, waveforms, probabilities, locations, trajectories or numerical solutions.
- Earth and Deep Space correspondences remain S8 perspectives, not S5 renderer fallbacks.

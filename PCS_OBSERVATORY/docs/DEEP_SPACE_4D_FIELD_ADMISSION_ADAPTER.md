# PCS 4D Semantic Field Admission Adapter

Status: **IMPLEMENTED / AUTOMATED TESTED / HUMAN ACCEPTED / FROZEN**

## Scope

`pcs-4d-semantic-field-adapter.js` is a consumer-independent scientific gate between
source/canonical temporal products and the frozen Entry 20 `fieldSample` / `field4D`
contract. It does not connect Deep Space, the Entry 21 renderer, Viewer Field Layer,
or Scientific Cartography.

The adapter classifies only explicit scientific semantics. Coordinate count, array
shape, and the simultaneous presence of position, velocity, and time never establish
fieldhood.

## Admission contract

A `SPATIOTEMPORAL_FIELD` is admitted only when the source/product establishes all of:

1. spatial domain;
2. temporal domain;
3. assignment semantics `F : D → V`;
4. frame;
5. units;
6. time standard, one preserved time mode, and its semantics;
7. provenance;
8. validated domain and an explicit statement that this evaluation is inside it.

Unknown or missing evidence is refused. `OBSERVED`, `SYNCHRONIZED`, and `EVOLVED`
remain distinct machine-readable values.

## Existing product audit

### Solar System Phase 2

`stateAt(T)` is entered through `objectStateProduct` and is classified
`OBJECT_STATE`; admission is refused as `OBJECT_STATE_NOT_FIELD`.

`trajectory(T0,T1)` is entered through `trajectoryProduct` and is classified
`TRAJECTORY`; admission is refused as `TRAJECTORY_NOT_FIELD`.

### Local Cosmic Web CF4 velocity render sample

The deployed bundle contains exactly 512 deterministic velocity samples. The current
`source-contract.json` establishes the Supergalactic/source frame, velocity-grid
transform statement, source checksums, coverage limitations, and reconstruction
provenance. It does not establish this runtime subset as an assignment over a
validated `Space × Time` domain.

Classification: `DISCRETE_VECTOR_SAMPLES`.

4D admission: `FIELD_REFUSED`.

Missing 4D requirements:

- temporal domain;
- source-established spatiotemporal assignment semantics;
- time coordinate/mode semantics for the assignment;
- validated 4D domain and explicit in-domain evaluation.

The 512 scientific values, source datasets, and canonical coordinates are unchanged.

### Static and past-light-cone products

Laniakea / Local Cosmic Web static reconstructions are refused as
`STATIC_RECONSTRUCTION_NOT_FIELD_EVOLUTION`. Cosmic Web, Planck, and Observable
Universe past-light-cone products are refused as
`PAST_LIGHT_CONE_NOT_FIELD_EVOLUTION`. No synthetic temporal assignment is created.

## Change control

Human acceptance was recorded on 2026-10-06. The adapter implementation and semantic
contract are **FROZEN**. Entry 20 and the Entry 21 renderer remain unchanged. Any
later consumer connection is a separate phase and must not alter this frozen gate.

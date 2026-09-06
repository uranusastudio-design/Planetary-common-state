# Deep Space Scale Acceptance Matrix

Audit date: 2026-09-05
Allowed vocabulary: PASS / PARTIAL / BLOCKED / FREEZE CANDIDATE / FROZEN.

No scale is automatically frozen by this audit.

| Scale | Data | Search | Renderer | Camera / frame | Object Card | Responsive / human | Status | Reason |
|---|---|---|---|---|---|---|---|---|
| Observable Universe | observer-centered model + sparse JADES landmarks | scale-local only | exists | model semantics preserved | exists | fresh human review required | PARTIAL | Not a freeze candidate until current Search, responsive and human review pass together. |
| Cosmic Web | SDSS/BOSS catalog + reconstructions | 54,262 object-like records searchable after load | exists with LOD | existing camera | exists | fresh human review required | PARTIAL | Prior deployment evidence is not sufficient for this re-audit's human gate. |
| Local Cosmic Web | CF4/2MRS/watersheds retained | deterministic deployed subset | exists | existing CF4 behavior unchanged | exists | human readability pending | PARTIAL | Full source rows exceed deployed Search/render sample; audit only, no redesign. |
| Laniakea | CF2 points + velocity context | 2,388 | exists | existing | exists | review pending | PARTIAL | Observed CF2 context and reconstructed basin remain separate; no rigid boundary. |
| Virgo Cluster | EVCC 1,589 | 1,590 | exists with LOD | existing | exists | review pending | PARTIAL | Search is meaningful beyond M87, but common-shell distance is representative. |
| Nearby Galaxy Groups | 77 + 456 | 533 | exists | existing | exists | review pending | PARTIAL | Catalog scope and group membership provenance exist; unified deduplication does not. |
| Local Group | 102 + Milky Way anchor | 103 | exists | existing | exists | review pending | PARTIAL | Foundation is not limited to MW/M31/M33, but canonical cross-catalog model is incomplete. |
| Magellanic System | LMC/SMC anchors | 2 | shares Milky Way renderer | frame repair applies | exists | review pending | PARTIAL | No dedicated member-object catalog beyond anchors. |
| Galactic Center | GC + Sgr A* anchors | 2 | shares Milky Way renderer | absolute display-frame repair implemented locally | exists | 0/90/180/270/360 review required | PARTIAL | Geometry repair is not human acceptance. |
| Milky Way | HMSFR/Gaia/Kepler + representative structure | no clusters; Kepler partial | exists | prior state BLOCKED; absolute frame repair implemented locally | exists | mandatory visual stress review pending | BLOCKED | Star-cluster foundation missing and reference-frame fix is not yet human accepted. |

## Freeze-candidate audit

- Observable Universe: **NOT READY**. Scientific semantics are retained, but this turn has not yet completed the fresh multi-viewport/human review gate and Search is scale-local.
- Cosmic Web: **NOT READY**. Data/renderer are substantial, but the re-audit requires fresh camera, responsive, performance and human review. Existing documentation describing an older phase as frozen is historical evidence, not an automatic result for this task.

## Milky Way frame graph

```text
immutable source observation / model coordinate
  → pcs-galactocentric-gravity2019-v2
  → pcs-milky-way-display-frame-v1 (absolute, non-cumulative)
  → Cesium world coordinate (identity collection/model frame)
  → camera view transform (view only; never scientific position)
```

Camera heading, pitch, direction and camera events are permitted for view, LOD, labels and sizing only. They do not feed astronomical world positions.

## Human-review stop conditions

- Inspect 0°, 90°, 180°, 270°, 360° anchor frames.
- Confirm Galactic Center, Sgr A*, bulge and bar remain visually coincident/coherent.
- Confirm Sun, one Gaia star, one HMSFR/arm tracer, LMC and SMC retain pairwise geometry during camera-only motion.
- Review Search result density and Object Card usability at 1920, 1440 and 390×844.
- Do not change status to FREEZE CANDIDATE until these are visibly accepted.

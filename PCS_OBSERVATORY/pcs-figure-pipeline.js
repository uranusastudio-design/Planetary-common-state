/**
 * pcs-figure-pipeline.js — trace a detected representation to the point where
 * it stops.
 *
 * The question "how far is this paper from a figure" had no answer that could
 * be computed. `renderer_status: NOT_IMPLEMENTED` was the only signal, and it
 * is a single bit reported from a hand-maintained table, so it could neither
 * say why nor be trusted to be current.
 *
 * There are four stages, and a representation can die at any of them:
 *
 *   DETECTED   the analyser found it in the source
 *   BOUND      a scene exists that means the same thing        (binding table)
 *   BUILT      the scene produced geometry                     (buildSketch)
 *   DRAWN      every geometry object had a drawing rule        (renderSketchSvg)
 *
 * Reporting the stage instead of a boolean is the point. "Not implemented" put
 * a missing renderer and a missing scene object behind the same word, and they
 * are different work: the renderer draws 15 of 25 geometry kinds already,
 * while the scene vocabulary was written for two phenomena and has nothing for
 * a critical line, a manifold or a complex plane.
 */

import { bindingFor } from "./pcs-representation-binding.js";
import { sceneSpec, buildSketch } from "./pcs-mathematical-sketch.js";
import { renderSketchSvg } from "./pcs-geometry-svg.js";
import { PROVENANCE, NOT_KNOWN } from "./pcs-source-classification.js";

export const STAGE = Object.freeze({
  DETECTED: "DETECTED",
  BOUND: "BOUND",
  BUILT: "BUILT",
  DRAWN: "DRAWN",
});

/** Ordered, so "how far did it get" is a comparison rather than a lookup. */
export const STAGE_ORDER = Object.freeze([STAGE.DETECTED, STAGE.BOUND, STAGE.BUILT, STAGE.DRAWN]);

/**
 * A trace carries the stage reached and why it stopped there. A figure is
 * produced only when the stage is DRAWN, and the limitation travels with it:
 * a trace never yields a picture that has lost its own caveat, because
 * `renderSketchSvg` refuses to build one.
 */
export function traceRepresentation(representation, { parameters = {}, sourceReference = null } = {}) {
  const name = String(representation || "UNKNOWN").toUpperCase();
  const binding = bindingFor(name);

  if (!binding) {
    return Object.freeze({
      representation: name, stage: STAGE.DETECTED, drawable: false,
      reason: "NOT_IN_BINDING_TABLE",
      note: "the analyser emitted a term this pipeline has never been told about",
      svg: null, refused: [],
    });
  }

  if (!binding.bound) {
    return Object.freeze({
      representation: name, stage: STAGE.DETECTED, drawable: false,
      reason: binding.reason, note: binding.note ?? null, svg: null, refused: [],
    });
  }

  const spec = sceneSpec({
    sketchId: `trace-${name.toLowerCase()}`,
    space: "R2",
    objects: binding.objects,
    // The binding's defaults, overridable by the caller.
    parameters: { ...(binding.parameters ?? {}), ...parameters },
    provenanceType: PROVENANCE.PCS_DERIVED_SKETCH,
    sourceReference,
    // A trace is a capability probe, not an authorised figure. It says the
    // machinery can draw this shape, and nothing about whether this source
    // licenses that drawing — which is the affordance question and is decided
    // elsewhere.
    supportLevel: NOT_KNOWN.UNSUPPORTED,
    limitation: `Pipeline trace for ${name}. Shape only: no source authorises this as a figure of anything.`,
  });

  const sketch = buildSketch(spec);
  const unsupported = sketch.geometry.filter((o) => o.kind === "UNSUPPORTED_OBJECT");
  if (unsupported.length) {
    return Object.freeze({
      representation: name, stage: STAGE.BOUND, drawable: false,
      reason: "SCENE_OBJECT_NOT_BUILDABLE",
      note: `buildSketch does not know: ${unsupported.map((o) => o.requested).join(", ")}`,
      svg: null, refused: [],
    });
  }

  const { svg, refused, complete } = renderSketchSvg(sketch);
  return Object.freeze({
    representation: name,
    stage: complete ? STAGE.DRAWN : STAGE.BUILT,
    drawable: complete,
    reason: complete ? null : "GEOMETRY_KIND_HAS_NO_DRAWING_RULE",
    note: complete ? null : `no rule for: ${[...new Set(refused)].join(", ")}`,
    svg: complete ? svg : null,
    refused: Object.freeze([...new Set(refused)]),
  });
}

/**
 * Traces every representation a paper's mathematical profile reported.
 *
 * Takes the profile the analyser already produces, so this runs against any
 * paper the workspace can read rather than against a fixture written to pass.
 */
export function tracePaper(mathematicalRepresentation) {
  const candidates = mathematicalRepresentation?.representation_candidates ?? [];
  const traces = candidates.map((candidate) => ({
    rank: candidate.rank ?? null,
    detectionStatus: candidate.status ?? null,
    ...traceRepresentation(candidate.representation ?? candidate.value),
  }));

  const at = (stage) => traces.filter((t) => t.stage === stage).length;
  return Object.freeze({
    total: traces.length,
    drawn: at(STAGE.DRAWN),
    stoppedAtDetected: at(STAGE.DETECTED),
    stoppedAtBound: at(STAGE.BOUND),
    stoppedAtBuilt: at(STAGE.BUILT),
    // Grouped by reason, because the reasons are different work items and a
    // single total hides which one is actually blocking.
    byReason: Object.freeze(traces.reduce((acc, t) => {
      if (!t.reason) return acc;
      acc[t.reason] = (acc[t.reason] ?? 0) + 1;
      return acc;
    }, {})),
    traces: Object.freeze(traces),
  });
}

/**
 * The figures a paper's profile can show, and the ones it cannot.
 *
 * This is the decision the page makes when it draws. It is here rather than
 * in the runtime so it can be tested without a DOM, and so that the page and
 * the CLI report cannot disagree about what a paper yields.
 *
 * `figures` is ordered by the analyser's rank and capped at `limit`, because a
 * panel that draws thirteen probes buries the first one. `withheld` lists
 * every representation that was detected and not drawn, with its reason, and
 * is never capped: what a figure panel leaves out is part of what it says.
 */
export function figuresForProfile(mathematicalRepresentation, { limit = 6 } = {}) {
  const report = tracePaper(mathematicalRepresentation);
  const drawn = report.traces
    .filter((t) => t.stage === STAGE.DRAWN)
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
  return Object.freeze({
    artifactId: mathematicalRepresentation?.artifact_id ?? null,
    figures: Object.freeze(drawn.slice(0, limit).map((t) => Object.freeze({
      representation: t.representation, rank: t.rank, svg: t.svg,
    }))),
    notShown: Object.freeze(drawn.slice(limit).map((t) => t.representation)),
    withheld: Object.freeze(report.traces
      .filter((t) => t.stage !== STAGE.DRAWN)
      .map((t) => Object.freeze({ representation: t.representation, rank: t.rank, reason: t.reason }))),
    total: report.total,
    drawnCount: report.drawn,
  });
}

/**
 * pcs-licensed-figure.js — turning an authorized decision into geometry.
 *
 * This is the last step of the chain and the one with the least room for
 * judgement. Everything upstream has already decided that a paper's claim
 * matches a catalogued formula and that the formula's source entitles a
 * particular kind of figure. What remains is to draw exactly that, and nothing
 * the sources did not supply.
 *
 * Two properties matter more than what the picture looks like.
 *
 * A figure is built only from an authorized decision. A refusal produces no
 * geometry at all, and a decision naming a figure kind nobody has implemented
 * is reported as unimplemented rather than skipped.
 *
 * And a picture asserts things a sentence does not. Two boxes of equal size
 * claim two spaces of equal dimension; an arrow between them claims a map
 * that was never stated. So every element carries what it stands for, and
 * anything the sources left open is drawn as open and listed as a limitation.
 */
import { point, region, segment, curve, PRIMITIVE } from "./pcs-geometry-primitives.js";
import { AUTHORIZATION } from "./pcs-formula-corpus.js";
import { DECISION } from "./pcs-figure-decision.js";

export const BUILD = Object.freeze({
  BUILT: "BUILT",
  NOT_AUTHORIZED: "NOT_AUTHORIZED",
  RENDERER_NOT_IMPLEMENTED: "RENDERER_NOT_IMPLEMENTED",
  BINDING_MISSING: "BINDING_MISSING",
});

/** What a quantity is, when the sources did not fix it. */
export const NOT_FIXED = "NOT_FIXED_BY_SOURCES";

/**
 * The renderers, keyed by the figure kind a corpus affordance names.
 *
 * Each states which bindings it needs, what it draws, and — the part that has
 * to be written down rather than remembered — what a reader might take from
 * the drawing that the sources do not support.
 */
const RENDERERS = {
  /**
   * An involution splits its space into the +1 and −1 eigenspaces.
   *
   * What is not known: how big either eigenspace is, whether either is empty
   * (T = I and T = −I are involutions with one empty part), whether they are
   * orthogonal, which requires an inner product nobody supplied, and what
   * basis either has. The two regions are therefore drawn the same size
   * precisely because no size is known, and that is said rather than implied.
   */
  EIGENSPACE_DECOMPOSITION: {
    requires: ["operator"],
    build({ operator }) {
      const plus = region([point(-0.9, 0.1), point(-0.1, 0.1), point(-0.1, 0.9), point(-0.9, 0.9)], {
        role: "eigenspace", eigenvalue: "+1", label: `${operator} = +1 eigenspace`,
        dimension: NOT_FIXED, may_be_empty: true,
      });
      const minus = region([point(0.1, 0.1), point(0.9, 0.1), point(0.9, 0.9), point(0.1, 0.9)], {
        role: "eigenspace", eigenvalue: "-1", label: `${operator} = -1 eigenspace`,
        dimension: NOT_FIXED, may_be_empty: true,
      });
      const whole = region([point(-1, -0.1), point(1, -0.1), point(1, -0.9), point(-1, -0.9)], {
        role: "ambient_space", label: "space acted on", dimension: NOT_FIXED,
      });
      const decomposes = segment(point(0, -0.1), point(0, 0.1), {
        role: "decomposition", label: "direct sum", oriented: "up",
      });
      return [whole, decomposes, plus, minus];
    },
    limitations: [
      "The two eigenspaces are drawn the same size because no dimension is fixed by the sources, not because they are equal.",
      "Either eigenspace may be empty; an involution equal to plus or minus the identity has only one.",
      "No orthogonality is shown or implied: that needs an inner product the sources did not supply.",
      "No basis is drawn, because none was extracted.",
    ],
    asserts: [
      "the space splits into a +1 part and a -1 part",
    ],
  },
};

export const IMPLEMENTED_FIGURE_KINDS = Object.freeze(Object.keys(RENDERERS));

/** The symbol a renderer needs, taken from the decision rather than guessed. */
function bindingsFor(decision, renderer) {
  const supplied = { operator: decision.entity ?? null };
  const missing = renderer.requires.filter((name) => !supplied[name]);
  return { supplied, missing };
}

/**
 * Builds one figure from one decision.
 *
 * Deterministic: the same decision always yields the same geometry, so a
 * picture can be checked against the decision that produced it.
 */
export function buildLicensedFigure(decision) {
  if (!decision || decision.decision !== DECISION.LICENSED) {
    return Object.freeze({
      status: BUILD.NOT_AUTHORIZED,
      figure_kind: decision?.figure_kind ?? null,
      geometry: Object.freeze([]),
      reason: decision?.authorization ?? AUTHORIZATION.REJECTED_EMPTY_CORPUS,
      detail: "A figure is built only from an authorized decision.",
    });
  }

  const renderer = RENDERERS[decision.figure_kind];
  if (!renderer) {
    // Reported, never skipped: a corpus can name a figure this build cannot
    // draw, and silence there would look like the paper failed to earn one.
    return Object.freeze({
      status: BUILD.RENDERER_NOT_IMPLEMENTED,
      figure_kind: decision.figure_kind,
      geometry: Object.freeze([]),
      reason: BUILD.RENDERER_NOT_IMPLEMENTED,
      detail: `No renderer is implemented for ${decision.figure_kind}.`,
      implemented: IMPLEMENTED_FIGURE_KINDS,
    });
  }

  const { supplied, missing } = bindingsFor(decision, renderer);
  if (missing.length) {
    return Object.freeze({
      status: BUILD.BINDING_MISSING,
      figure_kind: decision.figure_kind,
      geometry: Object.freeze([]),
      reason: BUILD.BINDING_MISSING,
      detail: `The decision bound no ${missing.join(", ")}.`,
    });
  }

  const geometry = renderer.build(supplied);

  return Object.freeze({
    status: BUILD.BUILT,
    figure_kind: decision.figure_kind,
    entity: decision.entity,
    geometry: Object.freeze(geometry),
    primitives_used: Object.freeze([...new Set(geometry.map((o) => o.kind))]),

    // Both chains, carried onto the picture. A figure that cannot say where it
    // came from is the thing this whole pipeline exists to prevent.
    paper_provenance: Object.freeze({
      relation_id: decision.paper_relation_id ?? null,
      expression: decision.paper_claim ?? null,
      page: decision.page ?? null,
      section: decision.section ?? null,
      scope: decision.paper_scope ?? decision.paper_context_scope ?? null,
      support_status: decision.paper_support_status ?? null,
    }),
    corpus_provenance: Object.freeze({
      formula_id: decision.formula_id ?? null,
      canonical_expression: decision.canonical_expression ?? null,
      locator: decision.corpus_locator ?? null,
      verification_status: decision.corpus_verification_status ?? null,
      source_quality: decision.corpus_source_quality ?? null,
      scope: decision.canonical_scope ?? null,
    }),

    authorization: decision.authorization,
    condition_match: decision.condition_match ?? null,
    // What the corpus says an involution affords, kept separate from what the
    // paper stated, so neither is read as the other.
    asserts: Object.freeze([...renderer.asserts]),
    limitations: Object.freeze([...(decision.limitations || []), ...renderer.limitations]),
    unverified_conditions: decision.unverified_conditions ?? Object.freeze([]),
  });
}

/**
 * Builds every figure a decision set authorizes.
 *
 * Refusals and unimplemented kinds are returned alongside, so a caller can
 * always account for the difference between the figures asked for and the
 * figures drawn.
 */
export function buildLicensedFigures(decisionResult) {
  const built = [];
  const notBuilt = [];
  for (const decision of decisionResult?.licensed || []) {
    const figure = buildLicensedFigure(decision);
    (figure.status === BUILD.BUILT ? built : notBuilt).push(figure);
  }
  return Object.freeze({
    built: Object.freeze(built),
    not_built: Object.freeze(notBuilt),
    authorized: decisionResult?.licensed?.length ?? 0,
    refused: decisionResult?.refused?.length ?? 0,
    // The number that matters: authorized figures that produced no picture.
    unrendered: notBuilt.length,
  });
}

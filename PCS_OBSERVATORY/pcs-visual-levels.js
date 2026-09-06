/**
 * pcs-visual-levels.js — what a pane is allowed to contain, and what a mode is
 * allowed to show.
 *
 * The ladder has four rungs: a reference image, a mathematical sketch, a
 * physical model, and an observation or simulation. They are not degrees of
 * polish. Blending two of them into one pane is the single easiest way for
 * this layer to lie, because a reader takes a composited picture as one claim
 * about one thing. So a pane holds exactly one level, and anything comparative
 * is laid out as separate labelled panes.
 */
import { VISUAL_LEVEL, PROVENANCE, NOT_KNOWN } from "./pcs-source-classification.js";

export const LEVEL_NAME = Object.freeze({
  [VISUAL_LEVEL.REFERENCE_IMAGE]: "REFERENCE_IMAGE",
  [VISUAL_LEVEL.MATHEMATICAL_SKETCH]: "MATHEMATICAL_SKETCH",
  [VISUAL_LEVEL.PHYSICAL_MODEL]: "PHYSICAL_MODEL",
  [VISUAL_LEVEL.OBSERVATION_OR_SIMULATION]: "OBSERVATION_OR_SIMULATION",
});

/** What each rung may and may not be read as. Shown with the pane, not buried. */
export const LEVEL_CAPTION = Object.freeze({
  [VISUAL_LEVEL.REFERENCE_IMAGE]:
    "A supplied picture. Shows how something is conventionally drawn. Establishes nothing.",
  [VISUAL_LEVEL.MATHEMATICAL_SKETCH]:
    "Drawn by PCS from primitives. Keeps structure and discards appearance. Not a measurement and not a proof.",
  [VISUAL_LEVEL.PHYSICAL_MODEL]:
    "A structural model of a phenomenon. No rate, size or duration is asserted.",
  [VISUAL_LEVEL.OBSERVATION_OR_SIMULATION]:
    "Measured or simulated values, with their own provenance and time semantics.",
});

const PROVENANCE_LEVEL = Object.freeze({
  [PROVENANCE.REFERENCE_GEOMETRY]: VISUAL_LEVEL.REFERENCE_IMAGE,
  [PROVENANCE.PHENOMENON_REFERENCE]: VISUAL_LEVEL.REFERENCE_IMAGE,
  [PROVENANCE.PAPER_EVIDENCE]: VISUAL_LEVEL.MATHEMATICAL_SKETCH,
  [PROVENANCE.PCS_DERIVED_SKETCH]: VISUAL_LEVEL.MATHEMATICAL_SKETCH,
  [PROVENANCE.PHYSICAL_MODEL_REFERENCE]: VISUAL_LEVEL.PHYSICAL_MODEL,
  [PROVENANCE.SIMULATION]: VISUAL_LEVEL.OBSERVATION_OR_SIMULATION,
  [PROVENANCE.OBSERVATION]: VISUAL_LEVEL.OBSERVATION_OR_SIMULATION,
});

/** The rung an object sits on, from its own provenance. Never guessed. */
export function levelOf(entity) {
  if (Number.isFinite(entity.visual_level)) return entity.visual_level;
  const level = PROVENANCE_LEVEL[entity.provenance_type];
  return level ?? null;
}

/**
 * One pane, one level.
 *
 * A pane that is handed objects from two rungs is refused rather than rendered
 * with the mismatch noted in small print, because by then the picture already
 * exists and the caption is the only thing standing between it and the reader.
 */
export function pane({ paneId, entities, caption = null }) {
  const levels = [...new Set(entities.map(levelOf))];
  if (levels.includes(null)) {
    return Object.freeze({
      pane_id: paneId, renderable: false,
      status: NOT_KNOWN.UNKNOWN,
      reason: "An object did not declare a visual level and none follows from its provenance.",
      offending: Object.freeze(entities.filter((e) => levelOf(e) === null).map((e) => e.sketch_id || e.entity_id || "UNIDENTIFIED")),
    });
  }
  if (levels.length > 1) {
    return Object.freeze({
      pane_id: paneId, renderable: false,
      status: "MIXED_VISUAL_LEVELS",
      reason: "A pane holds exactly one visual level. Show these as separate labelled panes instead.",
      levels: Object.freeze(levels.map((l) => LEVEL_NAME[l])),
    });
  }
  const level = levels[0];
  return Object.freeze({
    pane_id: paneId, renderable: true,
    visual_level: level,
    level_name: LEVEL_NAME[level],
    level_caption: LEVEL_CAPTION[level],
    caption,
    entities: Object.freeze([...entities]),
  });
}

export const VIEW_MODE = Object.freeze({
  MATHEMATICS: "MATHEMATICS",
  PHENOMENON: "PHENOMENON",
  COMPARISON: "COMPARISON",
  EVIDENCE: "EVIDENCE",
});

/**
 * A mode is a list of panes, not a canvas.
 *
 * COMPARISON is the reason this function exists: it is the mode a reader is
 * most likely to take as an assertion of sameness, so it is built as two panes
 * that each keep their own level and support, with the analogy stated between
 * them rather than drawn.
 */
export function viewMode(mode, { rows = [], comparison = null, provenance = null } = {}) {
  const isKakeya = (row) => row.spec.support_level === NOT_KNOWN.BLOCKED_MISSING_SOURCE;
  const specs = rows.map((row) => row.spec);

  switch (mode) {
    case VIEW_MODE.MATHEMATICS:
      return Object.freeze({
        mode, panes: Object.freeze([pane({
          paneId: "mathematics",
          entities: specs.filter((_, i) => isKakeya(rows[i])),
          caption: "Drawn from primitives. SOURCE A is absent, so nothing here carries theorem provenance.",
        })]),
      });

    case VIEW_MODE.PHENOMENON:
      return Object.freeze({
        mode, panes: Object.freeze([pane({
          paneId: "phenomenon",
          entities: specs.filter((_, i) => !isKakeya(rows[i])),
          caption: "Structural sketches of reviewed phenomena. Unvalidated, and asserting no rate or size.",
        })]),
      });

    case VIEW_MODE.COMPARISON: {
      if (!comparison) return Object.freeze({ mode, panes: Object.freeze([]), status: NOT_KNOWN.UNKNOWN, reason: "No comparison supplied." });
      const left = rows.find((r) => r.spec.sketch_id === comparison.left_sketch);
      const right = rows.find((r) => r.spec.sketch_id === comparison.right_sketch);
      return Object.freeze({
        mode,
        // Deliberately two panes. There is no single-canvas comparison mode.
        panes: Object.freeze([
          pane({ paneId: "comparison-left", entities: [left.spec], caption: `Support: ${left.spec.support_level}` }),
          pane({ paneId: "comparison-right", entities: [right.spec], caption: `Support: ${right.spec.support_level}` }),
        ]),
        relation: Object.freeze({
          mapping_class: comparison.mapping_class,
          is_equivalence: comparison.is_equivalence,
          is_proof_transfer: comparison.is_proof_transfer,
          shared: Object.freeze(comparison.shared_features.map((f) => f.feature)),
          not_equivalent_because: comparison.not_equivalent_because,
        }),
        overlay_allowed: false,
        overlay_reason: "Superimposing the two would present an analogy as a single object.",
      });
    }

    case VIEW_MODE.EVIDENCE:
      return Object.freeze({
        mode, panes: Object.freeze([]),
        // No geometry at all: evidence is text, and drawing it would give it a
        // visual authority the sources do not have.
        table: provenance,
        caption: "Where every object came from, and what that source is allowed to license.",
      });

    default:
      return Object.freeze({ mode, panes: Object.freeze([]), status: NOT_KNOWN.UNSUPPORTED, reason: `Unknown view mode: ${mode}` });
  }
}

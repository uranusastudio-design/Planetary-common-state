/**
 * Entry 24 — Time / Parameter Animation.
 *
 * Built from primitive-animation-text-spec.md and nothing else. No schematic
 * existed when this was written; the picture is asked for afterwards so the
 * two readings can disagree on their own evidence.
 *
 * The skeleton is not "animation":
 *
 *     DISPLAY EVOLUTION = FRAME STATE + ORDER + PLAYBACK MAPPING
 *     A(τ) = V(λ(τ))
 *
 * Entry 23 answers what is drawn when λ = a. This entry answers how λ changes
 * as τ advances, and V need not come from a slice:
 *
 *     ENTRY 24 DOES NOT REQUIRE ENTRY 23; IT REQUIRES ADMITTED FRAME STATES
 *
 * Every entry before this one had a way out: a refusal could be answered with
 * "that belongs to a later entry". There is no entry 25, so that answer is
 * gone. `attributionOf` has no roadmap boundary to throw for, and anything
 * this entry cannot do is either a source's silence, a source's gap, or the
 * dictionary's own limit.
 *
 * And the thing that makes this entry different in kind from 22 and 23: they
 * both discard. An animation discards nothing — it *adds* something nobody
 * supplied, a rhythm, and the eye reads that rhythm as a rate of change.
 *
 *     PERCEPTUAL CONTINUITY ≠ SOURCE CONTINUITY
 *     DISPLAY SMOOTHNESS MUST NOT OUTRUN EPISTEMIC CONTINUITY
 *
 * Draft v0.1 — nothing here is frozen until Alvin says so.
 */

import {
  PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL,
} from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  INTEGRITY, INTEGRITY_REASONS,
} from "./pcs-primitive-nd-projection.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL, INTEGRITY };

export const ANIMATION_SPEC = Object.freeze({
  id: "ANIMATION",
  ordinal: 24,
  stage: "ND_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-11",
  // Frozen by Alvin's words, and the record says what the freeze did and did
  // not cover. Entries 17 to 23 were each walked on a served page before he
  // froze them. This one was not: it has never been deployed, and the four
  // items in ENTRY_24_WALK_2026-10-11.md were not answered. He was told that
  // before he said it, and said it again.
  frozen_without_live_walk: true,
  identity: "PARAMETERIZED_DISPLAY_EVOLUTION",
  definition: "the order and the playback mapping by which admitted frame states are shown one after another",
  invariant: "an animation adds a rhythm nobody supplied · order is a claim · playback time is not source time",
  supports: Object.freeze([
    "ordered_and_unordered_frame_sets_kept_apart",
    "three_playback_mappings_with_their_own_provenance",
    "discrete_transitions_without_intermediate_states",
    "borrowed_reconstruction_for_intermediate_frames",
    "scrubbing_that_snaps_or_shows_a_gap",
    "ui_replay_distinguished_from_source_periodicity",
    "composite_provenance_with_six_owners",
    "an_animation_coverage_record_of_its_own",
  ]),
  does_not_imply: Object.freeze([
    "time", "physical_time", "equal_physical_intervals", "continuity",
    "interpolation", "smoothness", "differentiability", "velocity",
    "acceleration", "dynamics", "equation_of_motion", "causality",
    "periodicity", "reversibility", "source_orientation", "completeness",
    "uniform_sampling", "existence_of_missing_states",
    "source_supported_intermediate_states",
    "physical_speed_from_playback_speed", "global_source_coverage",
    "unique_state_per_parameter", "unique_parameter_per_visible_frame",
  ]),
  is_not: Object.freeze([
    "Slice", "an animated slice", "a dynamical law", "a recording of motion",
  ]),
});

export const ANIMATION_STATUS = Object.freeze({
  ANIMATION_VALID: "ANIMATION_VALID",
  ANIMATION_REFUSED: "ANIMATION_REFUSED",
});

/**
 * What λ is. TIME is one of eleven, and never the default.
 *
 *     ANIMATION PARAMETER ≠ TIME
 *     PLAYBACK UI ⇏ TIME SEMANTICS
 */
export const PARAMETER_ROLE = Object.freeze({
  TIME: "TIME",
  TEMPERATURE: "TEMPERATURE",
  PRESSURE: "PRESSURE",
  SLICE_POSITION: "SLICE_POSITION",
  EXPERIMENTAL_CONTROL: "EXPERIMENTAL_CONTROL",
  INDEX: "INDEX",
  PHASE: "PHASE",
  SCALE: "SCALE",
  MODEL_PARAMETER: "MODEL_PARAMETER",
  UNKNOWN: "UNKNOWN",
});

/** Where an order came from. A file's order is not on this list by accident. */
export const ORDER_SOURCE = Object.freeze({
  SOURCE_STATED: "SOURCE_STATED",
  SOURCE_PARAMETER_VALUES: "SOURCE_PARAMETER_VALUES",
  PCS_CHOSEN: "PCS_CHOSEN",
  NONE: "NONE",
});

export const MAPPING_KIND = Object.freeze({
  UNIFORM_FRAME: "UNIFORM_FRAME",
  PARAMETER_PROPORTIONAL: "PARAMETER_PROPORTIONAL",
  CUSTOM: "CUSTOM",
});

/** Each of the six records may have a different owner. */
export const OWNER = Object.freeze({
  SOURCE_EVIDENCE: "SOURCE_EVIDENCE",
  USER_SELECTED: "USER_SELECTED",
  PCS_REPRESENTATION: "PCS_REPRESENTATION",
  PCS_DERIVED: "PCS_DERIVED",
});

export const TRANSITION_KIND = Object.freeze({
  DISCRETE: "DISCRETE",
  RECONSTRUCTED: "RECONSTRUCTED",
  DISPLAY_EFFECT: "DISPLAY_EFFECT",
});

export const LOOP_KIND = Object.freeze({
  NONE: "NONE",
  UI_REPLAY: "UI_REPLAY",
  SOURCE_PERIODICITY: "SOURCE_PERIODICITY",
});

export const SCRUB_RESULT = Object.freeze({
  ON_A_SAMPLE: "ON_A_SAMPLE",
  SNAPPED: "SNAPPED",
  GAP: "GAP",
  RECONSTRUCTED: "RECONSTRUCTED",
});

export const ANIMATION_REASON = Object.freeze({
  NO_FRAMES: "NO_FRAMES",
  FRAME_STATES_NOT_ADMITTED: "FRAME_STATES_NOT_ADMITTED",
  ORDER_NOT_ESTABLISHED: "ORDER_NOT_ESTABLISHED",
  PARAMETER_ROLE_NOT_ESTABLISHED: "PARAMETER_ROLE_NOT_ESTABLISHED",
  PARAMETER_VALUES_MISSING: "PARAMETER_VALUES_MISSING",
  MAPPING_NOT_STATED: "MAPPING_NOT_STATED",
  ORDERING_CLAIMS_INCOMPATIBLE: "ORDERING_CLAIMS_INCOMPATIBLE",
  NO_RECONSTRUCTION_AUTHORITY: "NO_RECONSTRUCTION_AUTHORITY",
  PERIODICITY_NOT_STATED: "PERIODICITY_NOT_STATED",
  PHYSICAL_DURATION_NOT_ESTABLISHED: "PHYSICAL_DURATION_NOT_ESTABLISHED",
  DYNAMICS_NOT_ESTABLISHED: "DYNAMICS_NOT_ESTABLISHED",
  MAPPING_NOT_IMPLEMENTED: "MAPPING_NOT_IMPLEMENTED",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "ANIMATION", status: ANIMATION_STATUS.ANIMATION_REFUSED, reason, detail, ...extra,
});
const ok = (fields) => Object.freeze({
  kind: "ANIMATION", status: ANIMATION_STATUS.ANIMATION_VALID, reason: null, detail: null, ...fields,
});

// ---------------------------------------------------------------------------
// The parameter
// ---------------------------------------------------------------------------

/**
 * What λ is, and whether anyone said so.
 *
 * A sweep over temperature does not acquire a clock by being played. This is
 * entry 17's q₄ ≠ t, inherited onto the playback axis.
 */
export function animationParameter({ symbol = null, role = null, values = null, unit = null } = {}) {
  if (!role || !Object.hasOwn(PARAMETER_ROLE, role)) {
    return refuse(ANIMATION_REASON.PARAMETER_ROLE_NOT_ESTABLISHED,
      "the frames are parameterised and nobody says by what · a played parameter is not thereby time",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, assumedTime: false });
  }
  const vals = Array.isArray(values) ? values.filter((v) => Number.isFinite(v)) : null;
  return ok({
    kind: "ANIMATION_PARAMETER",
    symbol, role, unit,
    values: vals ? Object.freeze([...vals]) : null,
    isTime: role === PARAMETER_ROLE.TIME,
    // Named so a renderer cannot reach for a clock on its own.
    mayShowClock: role === PARAMETER_ROLE.TIME,
    parameterIsNotTime: role !== PARAMETER_ROLE.TIME,
    range: vals && vals.length > 0
      ? Object.freeze([Math.min(...vals), Math.max(...vals)]) : null,
  });
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

/**
 * Whether these frames are a sequence or a set someone played in a row.
 *
 *     FRAME SET ≠ ORDERED FRAME SEQUENCE
 *     STORAGE ORDER ≠ SOURCE ORDER ≠ TIME ORDER
 *
 * The file-order trap is the one that costs nothing to fall into: `frame_1`,
 * `frame_2`, `frame_3`, or a table's row order, establishes nothing. Entry
 * 19's reading-order scar, inherited.
 */
export function frameOrder({
  count = 0, stated = false, parameterValues = null,
  storageOrderOnly = false, conflictingClaims = null, pcsChose = false,
} = {}) {
  if (!Number.isInteger(count) || count < 1) {
    return refuse(ANIMATION_REASON.NO_FRAMES, "there are no frames to order",
      { gate: ADMISSION_GATE.DATA_PRESENCE, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (Array.isArray(conflictingClaims) && conflictingClaims.length > 1) {
    return refuse(ANIMATION_REASON.ORDERING_CLAIMS_INCOMPATIBLE,
      "the source gives two orderings that cannot both hold",
      {
        gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION,
        claims: Object.freeze([...conflictingClaims]),
      });
  }
  const byValues = Array.isArray(parameterValues) && parameterValues.length === count;
  const source = stated ? ORDER_SOURCE.SOURCE_STATED
    : byValues ? ORDER_SOURCE.SOURCE_PARAMETER_VALUES
      : pcsChose ? ORDER_SOURCE.PCS_CHOSEN : ORDER_SOURCE.NONE;
  if (source === ORDER_SOURCE.NONE) {
    return refuse(ANIMATION_REASON.ORDER_NOT_ESTABLISHED,
      storageOrderOnly
        ? "the frames arrive in a file order, and a file order is not a source order"
        : "the source gives a set of states and no order among them",
      {
        gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION,
        storageOrderOnly,
        storageOrderIsNotSourceOrder: true,
      });
  }
  // Monotonicity is observed, never imposed: a source that gave 0, 1, 0.5, 2
  // gave that, and sorting it would be a different representation.
  const monotonic = byValues
    ? parameterValues.every((v, i) => i === 0 || v >= parameterValues[i - 1])
    : null;
  return ok({
    kind: "FRAME_ORDER",
    count,
    orderSource: source,
    owner: source === ORDER_SOURCE.PCS_CHOSEN ? OWNER.PCS_REPRESENTATION : OWNER.SOURCE_EVIDENCE,
    monotonic,
    sortedByPcs: false,
    // The two things an order does not become by existing.
    isTimeOrder: false,
    isASet: false,
    frameSetIsNotASequence: true,
  });
}

// ---------------------------------------------------------------------------
// The playback mapping
// ---------------------------------------------------------------------------

/**
 * τ ↦ λ, and whose it is.
 *
 *     PLAYBACK RATE HAS ITS OWN PROVENANCE
 *
 * My own position — that playback speed is always PCS's — was too strong: a
 * source that is itself a timestamped recording, or that states its own
 * timing, establishes the mapping. What survives is that the three clocks
 * stay apart and that the two common mappings are two representations.
 */
export function playbackMapping({
  kind = null, owner = null, secondsPerFrame = null, secondsPerUnit = null,
  expression = null,
} = {}) {
  if (!kind || !Object.hasOwn(MAPPING_KIND, kind)) {
    return refuse(ANIMATION_REASON.MAPPING_NOT_STATED,
      "frames are to be played and nothing says how playback time maps onto the parameter",
      { gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION });
  }
  if (!owner || !Object.hasOwn(OWNER, owner)) {
    return refuse(ANIMATION_REASON.MAPPING_NOT_STATED,
      "a playback mapping exists and nobody is named as having chosen it",
      { gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION });
  }
  const proportional = kind === MAPPING_KIND.PARAMETER_PROPORTIONAL;
  return ok({
    kind: "PLAYBACK_MAPPING",
    mappingKind: kind, owner, expression,
    secondsPerFrame: kind === MAPPING_KIND.UNIFORM_FRAME ? secondsPerFrame : null,
    secondsPerUnit: proportional ? secondsPerUnit : null,
    // Both are legal, and they are not the same representation. Uniform
    // playback of unevenly spaced samples says the long gap took as long as
    // the short one.
    preservesParameterSpacing: proportional,
    rateIsEvidence: owner === OWNER.SOURCE_EVIDENCE,
    layerProvenance: owner === OWNER.SOURCE_EVIDENCE ? PROVENANCE.SOURCE_STATED
      : owner === OWNER.PCS_DERIVED ? PROVENANCE.PCS_DERIVED
        : PROVENANCE.PCS_REPRESENTATION,
    playbackTimeIsNotSourceTime: true,
  });
}

/**
 * Whether a playback duration may be spoken of as a physical one.
 *
 *     PLAYBACK SECOND = PHYSICAL SECOND   only when the mapping is 1:1
 */
export function physicalDuration(mapping, parameter, { oneToOne = false } = {}) {
  const timed = parameter && parameter.status === ANIMATION_STATUS.ANIMATION_VALID
    && parameter.isTime;
  if (!timed) {
    return refuse(ANIMATION_REASON.PHYSICAL_DURATION_NOT_ESTABLISHED,
      "the parameter is not established as time, so no physical duration follows from playing it",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION });
  }
  if (!oneToOne) {
    return refuse(ANIMATION_REASON.PHYSICAL_DURATION_NOT_ESTABLISHED,
      "the parameter is time and the playback mapping is not 1:1 · a playback second is not a physical second",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION });
  }
  return ok({
    kind: "PHYSICAL_DURATION",
    statable: true,
    mappingKind: mapping && mapping.mappingKind,
    note: "the mapping is 1:1 and the parameter is time, so a playback second is a physical second",
  });
}

// ---------------------------------------------------------------------------
// The animation
// ---------------------------------------------------------------------------

/**
 * (Λ, V, O, M), and the rule that a pile of legal frames is not one of these.
 *
 *     FRAME CONTENT ADMISSION ≠ ANIMATION ADMISSION
 */
export function animation({
  frames = null, parameter = null, order = null, mapping = null,
  loop = LOOP_KIND.NONE, periodicityStated = false,
  renderedFrameCount = null, reconstruction = null,
} = {}) {
  const list = Array.isArray(frames) ? frames : [];
  if (list.length === 0) {
    return refuse(ANIMATION_REASON.NO_FRAMES, "there are no frame states to play",
      { gate: ADMISSION_GATE.DATA_PRESENCE, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (!list.every((f) => f && f.admitted === true)) {
    return refuse(ANIMATION_REASON.FRAME_STATES_NOT_ADMITTED,
      "a frame in this sequence is not an admitted display state · 24 plays what other entries admitted and admits nothing itself",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  for (const part of [parameter, order, mapping]) {
    if (part && part.status === ANIMATION_STATUS.ANIMATION_REFUSED) return part;
  }
  if (!parameter || !order || !mapping) {
    return refuse(ANIMATION_REASON.MAPPING_NOT_STATED,
      "an animation needs a parameter, an order and a playback mapping · frames alone are not one",
      {
        gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION,
        frameContentAdmissionIsNotAnimationAdmission: true,
      });
  }
  if (loop === LOOP_KIND.SOURCE_PERIODICITY && !periodicityStated) {
    return refuse(ANIMATION_REASON.PERIODICITY_NOT_STATED,
      "the loop is presented as the source's periodicity and the source states none",
      { gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION });
  }
  return ok({
    kind: "ANIMATION",
    frames: Object.freeze(list.map((f) => Object.freeze({ ...f }))),
    frameCount: list.length,
    parameter, order, mapping,
    loop,
    // A replay restarts; it does not join the last frame to the first.
    loopIsAnAddedTransition: loop === LOOP_KIND.UI_REPLAY,
    replayIsNotPeriodicity: true,
    reconstruction,
    renderedFrameCount: Number.isInteger(renderedFrameCount) ? renderedFrameCount : list.length,
    // Every frame must still be able to say how it came to be.
    upstreamChainKept: true,
    animationDoesNotErase: true,
  });
}

// ---------------------------------------------------------------------------
// Three clocks
// ---------------------------------------------------------------------------

/**
 *     λ ≠ t ≠ τ
 *
 * Not that the numbers must differ — their identities may not be merged.
 */
export function clocks(a) {
  const valid = a && a.status === ANIMATION_STATUS.ANIMATION_VALID;
  return Object.freeze({
    kind: "ANIMATION_CLOCKS",
    parameter: valid ? a.parameter.symbol ?? "λ" : "λ",
    parameterRole: valid ? a.parameter.role : null,
    sourceTimeExists: Boolean(valid && a.parameter.isTime),
    playbackTime: "τ",
    merged: false,
    line: valid && a.parameter.isTime
      ? "the parameter is time · the playback clock is still a different clock"
      : "the parameter is not time · there is no source clock here at all",
  });
}

// ---------------------------------------------------------------------------
// Transitions
// ---------------------------------------------------------------------------

/**
 * What happens between two frames.
 *
 *     FRAME TRANSITION ≠ INTERMEDIATE STATE EXISTENCE
 *     ANIMATION ADMISSION ≠ INTERPOLATION ADMISSION
 *     DISPLAY TRANSITION EFFECT ≠ SOURCE INTERMEDIATE STATE
 *
 * A crossfade puts (1−α)A + αB on the screen. Calling it an effect does not
 * stop a reader reading it as a state, so it is marked as display-only and
 * the source-silent default is a hard cut.
 */
export function transition({ reconstructionAdmitted = false, crossfade = false } = {}) {
  if (crossfade) {
    return ok({
      kind: "FRAME_TRANSITION",
      transitionKind: TRANSITION_KIND.DISPLAY_EFFECT,
      producesIntermediateStates: false,
      // What is on the screen is a blend, and the record says so rather than
      // letting the blend pass for data.
      onScreenIsABlend: true,
      mayBeReadAsAState: true,
      line: "a crossfade is a display effect · what appears between the frames is not a source state",
    });
  }
  if (reconstructionAdmitted) {
    return ok({
      kind: "FRAME_TRANSITION",
      transitionKind: TRANSITION_KIND.RECONSTRUCTED,
      producesIntermediateStates: true,
      borrowedAuthority: true,
      line: "intermediate frames come from the reconstruction entry 20 already admitted, not from a rule 24 invented",
    });
  }
  return ok({
    kind: "FRAME_TRANSITION",
    transitionKind: TRANSITION_KIND.DISCRETE,
    producesIntermediateStates: false,
    // The safest thing a source-silent animation can do.
    isTheSourceSilentDefault: true,
    line: "a discrete change · nothing exists between these two frames",
  });
}

/**
 * Where the slider landed.
 *
 *     SCRUB POSITION ≠ AVAILABLE SOURCE STATE
 *     CONTINUOUS UI CONTROL ≠ CONTINUOUS DATA SUPPORT
 */
export function scrubTo(a, lambda, { reconstructionAdmitted = false, snap = true } = {}) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const values = a.parameter.values || [];
  const exact = values.some((v) => v === lambda);
  if (exact) {
    return Object.freeze({
      kind: "SCRUB", result: SCRUB_RESULT.ON_A_SAMPLE, lambda, synthetic: false,
      line: "a source state lies here",
    });
  }
  if (reconstructionAdmitted) {
    return Object.freeze({
      kind: "SCRUB", result: SCRUB_RESULT.RECONSTRUCTED, lambda, synthetic: true,
      borrowedAuthority: true,
      line: "reconstructed under the authority entry 20 admitted · this is not an observation",
    });
  }
  if (snap && values.length > 0) {
    const best = Math.min(...values.map((v) => Math.abs(v - lambda)));
    const nearest = values.filter((v) => Math.abs(v - lambda) === best);
    if (nearest.length > 1) {
      // Equidistant between two of the source's samples. Snapping would mean
      // choosing one, and choosing one is the thing entry 22 refused when a
      // click landed where two records share a position. The tie is reported
      // rather than resolved.
      return Object.freeze({
        kind: "SCRUB", result: SCRUB_RESULT.GAP, lambda, synthetic: false,
        equidistantBetween: Object.freeze([...nearest]),
        picksOne: false,
        line: `${lambda} lies exactly between ${nearest.join(" and ")} · neither is nearer, and PCS does not pick one`,
      });
    }
    return Object.freeze({
      kind: "SCRUB", result: SCRUB_RESULT.SNAPPED, lambda, snappedTo: nearest[0],
      synthetic: false, picksOne: false,
      line: `no state lies at ${lambda} · snapped to ${nearest[0]}, which is one the source gave`,
    });
  }
  return Object.freeze({
    kind: "SCRUB", result: SCRUB_RESULT.GAP, lambda, synthetic: false,
    line: `no state lies at ${lambda} · the slider runs through places the data does not`,
  });
}

// ---------------------------------------------------------------------------
// Coverage — its own record
// ---------------------------------------------------------------------------

/**
 * What the animation showed, and what it did not.
 *
 *     PLAYED RANGE ≠ SOURCE PARAMETER RANGE
 *     DISPLAY SUBSAMPLING ≠ SOURCE SAMPLING
 *
 * This is not 22's kernel nor 23's coverage, because an animation does not
 * discard. It adds a rhythm, so what has to be recorded is what the rhythm
 * was and which of the source's states it actually passed through.
 */
export function animationCoverageRecord(a, { playedRange = null, skippedSamples = null } = {}) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const sourceRange = a.parameter.range;
  const reconstructed = a.reconstruction ? Math.max(0, a.renderedFrameCount - a.frameCount) : 0;
  const subsampled = a.renderedFrameCount < a.frameCount;
  return Object.freeze({
    kind: "ANIMATION_COVERAGE_RECORD",
    parameterRole: a.parameter.role,
    sourceRange,
    playedRange: playedRange ? Object.freeze([...playedRange]) : sourceRange,
    playedWholeRange: !playedRange
      || (sourceRange && playedRange[0] === sourceRange[0] && playedRange[1] === sourceRange[1]),
    sourceSampleCount: a.frameCount,
    displayedSourceFrameCount: Math.min(a.renderedFrameCount, a.frameCount),
    reconstructedFrameCount: reconstructed,
    skippedSamples: Number.isInteger(skippedSamples)
      ? skippedSamples : Math.max(0, a.frameCount - a.renderedFrameCount),
    displaySubsampled: subsampled,
    // The sentence this record exists to prevent.
    renderedFramesAreNotObservations: true,
    mapping: a.mapping.mappingKind,
    mappingOwner: a.mapping.owner,
    interpolated: Boolean(a.reconstruction),
    loop: a.loop,
  });
}

// ---------------------------------------------------------------------------
// What playing does not establish
// ---------------------------------------------------------------------------

/** Pause is a fact about the player, not about the source. */
export function pauseState({ paused = false } = {}) {
  return Object.freeze({
    kind: "PAUSE_STATE",
    paused,
    playbackRateZero: paused,
    sourceStationary: null,
    line: paused
      ? "the player is stopped · nothing follows about whether the source was changing"
      : "playing",
  });
}

/** Reverse playback is a UI operation and reverses nothing else. */
export function reversePlayback(a, { reversed = false } = {}) {
  return Object.freeze({
    kind: "REVERSE_PLAYBACK",
    reversed,
    sourceOrderUnchanged: true,
    reversesSourceEvolution: false,
    line: reversed
      ? "played back to front · the source's order is unchanged, and a film run backwards is not time reversed"
      : "played in the source's order",
  });
}

/** A ▶ exists by construction and does not become an arrow of time. */
export function playbackDirection(a, { orientationEstablished = false } = {}) {
  const timed = a && a.status === ANIMATION_STATUS.ANIMATION_VALID && a.parameter.isTime;
  return Object.freeze({
    kind: "PLAYBACK_DIRECTION",
    hasDirection: true,
    isPhysicalTimeArrow: Boolean(timed && orientationEstablished),
    line: timed && orientationEstablished
      ? "the parameter is time and its orientation is established"
      : "a playback direction only · not an arrow of time",
  });
}

/** Playing X(λ) says nothing about dX/dt = F(X). */
export function dynamicsClaim({ lawStated = null } = {}) {
  if (!lawStated) {
    return refuse(ANIMATION_REASON.DYNAMICS_NOT_ESTABLISHED,
      "the frames change and nothing establishes a law by which they change",
      {
        gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION,
        sequenceIsNotDynamics: true, dynamicsIsNotCausation: true,
      });
  }
  return ok({ kind: "DYNAMICS_CLAIM", lawStated, claimable: true });
}

/** Two identical-looking frames are not one frame. */
export function duplicateFrames(a) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const seen = new Map();
  for (const f of a.frames) {
    const k = JSON.stringify(f.appearance ?? f.id);
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(f.id);
  }
  const groups = [...seen.values()].filter((g) => g.length > 1);
  return Object.freeze({
    kind: "DUPLICATE_FRAMES",
    groups: Object.freeze(groups.map((g) => Object.freeze([...g]))),
    deduplicated: false,
    sameVisibleFrameIsNotSameState: true,
    line: groups.length === 0
      ? "no two frames look alike"
      : `${groups.length} group(s) of frames look alike at different parameter values · none is removed`,
  });
}

/** The whole sequence collapsing on screen is a fact about the display. */
export function displayStationary({ distinctDisplayPositions = null, frameCount = null } = {}) {
  const collapsed = distinctDisplayPositions === 1 && frameCount > 1;
  return Object.freeze({
    kind: "DISPLAY_STATIONARY",
    displayStationary: collapsed,
    sourceStationary: null,
    line: collapsed
      ? "every frame lands in the same place on screen · nothing follows about whether the source was changing"
      : "the display moves",
  });
}

// ---------------------------------------------------------------------------
// Composite provenance
// ---------------------------------------------------------------------------

/**
 *     ANIMATION PROVENANCE IS COMPOSITE
 *
 * Six records that may have six owners: the frames may be the source's, the
 * order the source's, the interpolation PCS's, the speed the user's and the
 * loop a UI replay. `ANIMATION = PCS` is not an answer.
 */
export function animationProvenance(a, { frameContent = null, parameterRole = null, interpolation = null, loopOwner = null } = {}) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const parts = Object.freeze({
    frameContent: frameContent ?? OWNER.SOURCE_EVIDENCE,
    order: a.order.owner,
    parameterRole: parameterRole ?? OWNER.SOURCE_EVIDENCE,
    playbackMapping: a.mapping.owner,
    interpolation: a.reconstruction ? (interpolation ?? OWNER.PCS_DERIVED) : null,
    loop: a.loop === LOOP_KIND.NONE ? null : (loopOwner ?? OWNER.PCS_REPRESENTATION),
  });
  const owners = new Set(Object.values(parts).filter(Boolean));
  return Object.freeze({
    kind: "ANIMATION_PROVENANCE",
    parts,
    distinctOwners: owners.size,
    isComposite: true,
    // The single answer this record exists to refuse.
    collapsesToOneOwner: false,
  });
}

// ---------------------------------------------------------------------------
// The second axis, inherited from 22
// ---------------------------------------------------------------------------

export const ANIMATION_INTEGRITY_REASON = Object.freeze({
  ORDER_NOT_DISCLOSED: "ORDER_NOT_DISCLOSED",
  PLAYBACK_MAPPING_NOT_DISCLOSED: "PLAYBACK_MAPPING_NOT_DISCLOSED",
  PARAMETER_ROLE_MISREPRESENTED: "PARAMETER_ROLE_MISREPRESENTED",
  SOURCE_TIME_CONFLATED_WITH_PLAYBACK_TIME: "SOURCE_TIME_CONFLATED_WITH_PLAYBACK_TIME",
  UNADMITTED_INTERPOLATION: "UNADMITTED_INTERPOLATION",
  SYNTHETIC_FRAME_PRESENTED_AS_SOURCE: "SYNTHETIC_FRAME_PRESENTED_AS_SOURCE",
  DISPLAY_SUBSAMPLING_NOT_DISCLOSED: "DISPLAY_SUBSAMPLING_NOT_DISCLOSED",
  REPLAY_PRESENTED_AS_PERIODICITY: "REPLAY_PRESENTED_AS_PERIODICITY",
  REVERSE_PLAYBACK_PRESENTED_AS_SOURCE_REVERSAL: "REVERSE_PLAYBACK_PRESENTED_AS_SOURCE_REVERSAL",
  CONTINUITY_OVERCLAIM: "CONTINUITY_OVERCLAIM",
  DYNAMICS_OVERCLAIM: "DYNAMICS_OVERCLAIM",
  FRAME_PROVENANCE_LOST: "FRAME_PROVENANCE_LOST",
});

export const ANIMATION_INTEGRITY_REASONS = Object.freeze(Object.values(ANIMATION_INTEGRITY_REASON));

export function representationIntegrity(a, {
  orderShown = null, mappingShown = null, roleShown = null,
  physicalDurationClaimed = false, mappingIsOneToOne = false,
  interpolating = false, interpolationAdmitted = false,
  syntheticPresentedAsSource = false, subsamplingShown = null,
  replayPresentedAsPeriodicity = false,
  reversePresentedAsSourceReversal = false,
  continuityClaimed = false, sourceContinuityEstablished = false,
  dynamicsClaimed = false, dynamicsEstablished = false,
  framesCarryTheirChain = true,
} = {}) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) {
    return Object.freeze({
      kind: "REPRESENTATION_INTEGRITY",
      verdict: INTEGRITY.NOT_APPLICABLE, reasons: Object.freeze([]),
      note: "nothing has been played yet, so there is nothing to have described honestly",
    });
  }
  const reasons = [];
  const R = ANIMATION_INTEGRITY_REASON;
  if (orderShown !== true) reasons.push(R.ORDER_NOT_DISCLOSED);
  if (mappingShown !== true) reasons.push(R.PLAYBACK_MAPPING_NOT_DISCLOSED);
  if (roleShown !== true) reasons.push(R.PARAMETER_ROLE_MISREPRESENTED);
  if (physicalDurationClaimed && !(a.parameter.isTime && mappingIsOneToOne)) {
    reasons.push(R.SOURCE_TIME_CONFLATED_WITH_PLAYBACK_TIME);
  }
  if (interpolating && !interpolationAdmitted) reasons.push(R.UNADMITTED_INTERPOLATION);
  if (syntheticPresentedAsSource) reasons.push(R.SYNTHETIC_FRAME_PRESENTED_AS_SOURCE);
  if (a.renderedFrameCount < a.frameCount && subsamplingShown !== true) {
    reasons.push(R.DISPLAY_SUBSAMPLING_NOT_DISCLOSED);
  }
  if (replayPresentedAsPeriodicity) reasons.push(R.REPLAY_PRESENTED_AS_PERIODICITY);
  if (reversePresentedAsSourceReversal) reasons.push(R.REVERSE_PLAYBACK_PRESENTED_AS_SOURCE_REVERSAL);
  if (continuityClaimed && !sourceContinuityEstablished) reasons.push(R.CONTINUITY_OVERCLAIM);
  if (dynamicsClaimed && !dynamicsEstablished) reasons.push(R.DYNAMICS_OVERCLAIM);
  if (framesCarryTheirChain !== true) reasons.push(R.FRAME_PROVENANCE_LOST);
  const unique = [...new Set(reasons)];
  return Object.freeze({
    kind: "REPRESENTATION_INTEGRITY",
    verdict: unique.length === 0 ? INTEGRITY.PASS : INTEGRITY.FAIL,
    reasons: Object.freeze(unique),
    independentOfSourceAttribution: true,
    sourceAtFault: false,
  });
}

// ---------------------------------------------------------------------------
// Attribution — five classes, and no way out
// ---------------------------------------------------------------------------

const ATTRIBUTION = Object.freeze({
  [ANIMATION_REASON.NO_FRAMES]: "SOURCE_SILENT",
  [ANIMATION_REASON.ORDER_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [ANIMATION_REASON.PARAMETER_ROLE_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [ANIMATION_REASON.MAPPING_NOT_STATED]: "SOURCE_SILENT",
  [ANIMATION_REASON.NO_RECONSTRUCTION_AUTHORITY]: "SOURCE_SILENT",
  [ANIMATION_REASON.PERIODICITY_NOT_STATED]: "SOURCE_SILENT",
  [ANIMATION_REASON.PHYSICAL_DURATION_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [ANIMATION_REASON.DYNAMICS_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [ANIMATION_REASON.PARAMETER_VALUES_MISSING]: "SOURCE_INCOMPLETE",
  [ANIMATION_REASON.FRAME_STATES_NOT_ADMITTED]: "SOURCE_INCOMPLETE",
  [ANIMATION_REASON.ORDERING_CLAIMS_INCOMPATIBLE]: "SOURCE_CONTRADICTION",
  [ANIMATION_REASON.MAPPING_NOT_IMPLEMENTED]: "DICTIONARY_LIMIT",
});

export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/**
 * There is no entry 25.
 *
 * Every entry before this one could answer a refusal with "that belongs to a
 * later entry", and 21, 22 and 23 each had exactly one. This entry has none,
 * and the empty list is kept rather than the concept being deleted, so that a
 * reader can see the stage closing rather than infer it.
 */
export const ROADMAP_BOUNDARY_REASONS = Object.freeze([]);

export function isRoadmapBoundary() { return false; }

export function isIntegrityReason(reason) {
  return ANIMATION_INTEGRITY_REASONS.includes(reason) || INTEGRITY_REASONS.includes(reason);
}

export function attributionOf(reason) {
  if (isIntegrityReason(reason)) {
    throw new TypeError(`${reason} belongs to PCS REPRESENTATION INTEGRITY, which is orthogonal to source attribution; entry 22 established that axis`);
  }
  const a = ATTRIBUTION[reason];
  if (!a) {
    throw new TypeError(`${reason} has no attribution; this is the last entry, so there is no later one to hand it to`);
  }
  return a;
}

// ---------------------------------------------------------------------------
// Degenerations
// ---------------------------------------------------------------------------

export const ANIMATION_DEGENERATION = Object.freeze({
  SINGLE_FRAME: "SINGLE_FRAME",
  TWO_FRAMES: "TWO_FRAMES",
  IDENTICAL_FRAMES: "IDENTICAL_FRAMES",
  NON_MONOTONIC_PARAMETER: "NON_MONOTONIC_PARAMETER",
  REPEATED_PARAMETER_VALUE: "REPEATED_PARAMETER_VALUE",
  MISSING_INTERVAL: "MISSING_INTERVAL",
  DISPLAY_SUBSAMPLED: "DISPLAY_SUBSAMPLED",
  DISPLAY_COLLAPSED: "DISPLAY_COLLAPSED",
  UI_REPLAY: "UI_REPLAY",
  STORAGE_ORDER_ONLY: "STORAGE_ORDER_ONLY",
});

export function degenerationOf(a, { distinctDisplayPositions = null, gapThreshold = null } = {}) {
  const out = [];
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return Object.freeze(out);
  if (a.frameCount === 1) out.push(ANIMATION_DEGENERATION.SINGLE_FRAME);
  if (a.frameCount === 2) out.push(ANIMATION_DEGENERATION.TWO_FRAMES);
  const dup = duplicateFrames(a);
  if (dup && dup.groups.length > 0) out.push(ANIMATION_DEGENERATION.IDENTICAL_FRAMES);
  const v = a.parameter.values;
  if (v && v.length > 1) {
    if (a.order.monotonic === false) out.push(ANIMATION_DEGENERATION.NON_MONOTONIC_PARAMETER);
    if (new Set(v).size < v.length) out.push(ANIMATION_DEGENERATION.REPEATED_PARAMETER_VALUE);
    if (Number.isFinite(gapThreshold)) {
      const gaps = v.slice(1).map((x, i) => Math.abs(x - v[i]));
      if (gaps.some((g) => g > gapThreshold)) out.push(ANIMATION_DEGENERATION.MISSING_INTERVAL);
    }
  }
  if (a.renderedFrameCount < a.frameCount) out.push(ANIMATION_DEGENERATION.DISPLAY_SUBSAMPLED);
  if (distinctDisplayPositions === 1 && a.frameCount > 1) out.push(ANIMATION_DEGENERATION.DISPLAY_COLLAPSED);
  if (a.loop === LOOP_KIND.UI_REPLAY) out.push(ANIMATION_DEGENERATION.UI_REPLAY);
  return Object.freeze([...new Set(out)]);
}

// ---------------------------------------------------------------------------
// The five gates, and the five questions 24 asks through them
// ---------------------------------------------------------------------------

export const ANIMATION_QUESTION = Object.freeze({
  IS_IT_A_DISPLAY_EVOLUTION: "IS_IT_A_DISPLAY_EVOLUTION",
  ARE_THERE_ADMITTED_FRAMES: "ARE_THERE_ADMITTED_FRAMES",
  IS_THE_ORDER_AND_PARAMETER_THERE: "IS_THE_ORDER_AND_PARAMETER_THERE",
  IS_THE_PLAYBACK_LEGALLY_REPRESENTED: "IS_THE_PLAYBACK_LEGALLY_REPRESENTED",
  IS_ANYTHING_BEING_DERIVED: "IS_ANYTHING_BEING_DERIVED",
});

export function admissionTrace(result) {
  const order = [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ];
  const asks = Object.freeze([
    ANIMATION_QUESTION.IS_IT_A_DISPLAY_EVOLUTION,
    ANIMATION_QUESTION.ARE_THERE_ADMITTED_FRAMES,
    ANIMATION_QUESTION.IS_THE_ORDER_AND_PARAMETER_THERE,
    ANIMATION_QUESTION.IS_THE_PLAYBACK_LEGALLY_REPRESENTED,
    ANIMATION_QUESTION.IS_ANYTHING_BEING_DERIVED,
  ]);
  if (!result || result.status === ANIMATION_STATUS.ANIMATION_VALID) {
    const derived = Boolean(result && result.reconstruction);
    return Object.freeze({
      kind: "ADMISSION_TRACE_ANIMATION",
      stoppedAt: null, passed: Object.freeze([...order]), passedCount: order.length,
      steps: Object.freeze(order.map((g, i) => Object.freeze({
        gate: g, asks: asks[i],
        passed: g !== ADMISSION_GATE.DERIVED_OPERATION || derived,
        stoppedHere: false,
      }))),
      recordAdmitted: true, level: null, attribution: null,
    });
  }
  const gate = result.gate || ADMISSION_GATE.IDENTITY;
  const idx = order.indexOf(gate);
  return Object.freeze({
    kind: "ADMISSION_TRACE_ANIMATION",
    stoppedAt: gate,
    passed: Object.freeze(order.slice(0, Math.max(idx, 0))),
    passedCount: Math.max(idx, 0),
    steps: Object.freeze(order.map((g, i) => Object.freeze({
      gate: g, asks: asks[i], passed: i < idx, stoppedHere: g === gate,
    }))),
    recordAdmitted: result.level === REFUSAL_LEVEL.OPERATION,
    // A derived-operation refusal does not erase the admitted source frames.
    sourceFramesStand: result.level === REFUSAL_LEVEL.OPERATION,
    level: result.level || REFUSAL_LEVEL.IDENTITY,
    roadmapBoundary: false,
    attribution: attributionOf(result.reason),
  });
}

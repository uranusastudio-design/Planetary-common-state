/**
 * Entry 24 — Time / Parameter Animation.
 *
 * The last entry of the stage, and the first with no way out: there is no
 * entry 25, so no refusal can be handed to a later entry. The witnesses that
 * matter most are the ones about things an animation *adds* rather than
 * discards — an order, a rhythm, and an impression of continuity.
 *
 * Rule 8: every rule gets a witness that fires and one that does not.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL } from "./pcs-primitive-4d-vector.js";
import { INTEGRITY_REASON } from "./pcs-primitive-nd-projection.js";
import {
  ANIMATION_SPEC, ANIMATION_STATUS, ANIMATION_REASON, PARAMETER_ROLE,
  ORDER_SOURCE, MAPPING_KIND, OWNER, TRANSITION_KIND, LOOP_KIND, SCRUB_RESULT,
  ANIMATION_DEGENERATION, ANIMATION_QUESTION, ANIMATION_INTEGRITY_REASON,
  ATTRIBUTION_CLASSES, ROADMAP_BOUNDARY_REASONS, INTEGRITY,
  animationParameter, frameOrder, playbackMapping, physicalDuration,
  animation, clocks, transition, scrubTo, animationCoverageRecord,
  pauseState, reversePlayback, playbackDirection, dynamicsClaim,
  duplicateFrames, displayStationary, animationProvenance,
  representationIntegrity, attributionOf, isRoadmapBoundary, isIntegrityReason,
  degenerationOf, admissionTrace,
} from "./pcs-primitive-animation.js";

const frames = (n = 4) => Array.from({ length: n }, (_, i) => ({ id: `f${i}`, admitted: true }));
const times = [0, 1, 2, 10];
const param = (extra = {}) => animationParameter({
  symbol: "t", role: PARAMETER_ROLE.TIME, values: times, unit: "s", ...extra,
});
const ordered = (extra = {}) => frameOrder({ count: 4, parameterValues: times, ...extra });
const uniform = (extra = {}) => playbackMapping({
  kind: MAPPING_KIND.UNIFORM_FRAME, owner: OWNER.PCS_REPRESENTATION,
  secondsPerFrame: 1, ...extra,
});
const anim = (extra = {}) => animation({
  frames: frames(), parameter: param(), order: ordered(), mapping: uniform(), ...extra,
});

// ---------------------------------------------------------------------------
// 1 · Order is a claim, and a file's order is not one
// ---------------------------------------------------------------------------

test("a set of states is not a sequence", () => {
  const set = frameOrder({ count: 3 });
  assert.equal(set.reason, ANIMATION_REASON.ORDER_NOT_ESTABLISHED);
  assert.equal(attributionOf(set.reason), "SOURCE_SILENT");
  assert.equal(set.level, REFUSAL_LEVEL.OPERATION, "the states survive having no order");

  const seq = ordered();
  assert.equal(seq.status, ANIMATION_STATUS.ANIMATION_VALID);
  assert.equal(seq.frameSetIsNotASequence, true);
  assert.equal(seq.isASet, false);
});

test("a file's order establishes nothing", () => {
  // frame_1, frame_2, frame_3 — or a table's row order. Entry 19's
  // reading-order scar, and the one I had not named.
  const storage = frameOrder({ count: 3, storageOrderOnly: true });
  assert.equal(storage.reason, ANIMATION_REASON.ORDER_NOT_ESTABLISHED);
  assert.equal(storage.storageOrderIsNotSourceOrder, true);
  assert.match(storage.detail, /a file order is not a source order/);

  // And the witness that does not fire: a source that said so.
  assert.equal(frameOrder({ count: 3, stated: true }).orderSource, ORDER_SOURCE.SOURCE_STATED);
});

test("PCS may order an unordered set, and the order is then PCS's", () => {
  const chosen = frameOrder({ count: 3, pcsChose: true });
  assert.equal(chosen.orderSource, ORDER_SOURCE.PCS_CHOSEN);
  assert.equal(chosen.owner, OWNER.PCS_REPRESENTATION);
  // Legal. Calling it the source's is the thing that is not.
  assert.equal(chosen.status, ANIMATION_STATUS.ANIMATION_VALID);
});

test("an order is never a time order by being an order", () => {
  assert.equal(ordered().isTimeOrder, false);
  assert.equal(frameOrder({ count: 3, stated: true }).isTimeOrder, false);
});

test("two incompatible orderings are the source contradicting itself", () => {
  const c = frameOrder({ count: 3, stated: true, conflictingClaims: ["1≺2≺3", "3≺1≺2"] });
  assert.equal(c.reason, ANIMATION_REASON.ORDERING_CLAIMS_INCOMPATIBLE);
  assert.equal(attributionOf(c.reason), "SOURCE_CONTRADICTION");
});

// ---------------------------------------------------------------------------
// 2 · The playback mapping, and the position of mine that was corrected
// ---------------------------------------------------------------------------

test("the playback rate has its own provenance, and may be the source's", () => {
  // My claim that playback speed is always PCS's was too strong: a source
  // that states its own timing establishes the mapping.
  const pcs = uniform();
  assert.equal(pcs.owner, OWNER.PCS_REPRESENTATION);
  assert.equal(pcs.rateIsEvidence, false);
  assert.equal(pcs.layerProvenance, PROVENANCE.PCS_REPRESENTATION);

  const sourceTimed = playbackMapping({
    kind: MAPPING_KIND.CUSTOM, owner: OWNER.SOURCE_EVIDENCE,
    expression: "the recording's own timestamps",
  });
  assert.equal(sourceTimed.rateIsEvidence, true);
  assert.equal(sourceTimed.layerProvenance, PROVENANCE.SOURCE_STATED);

  const user = playbackMapping({ kind: MAPPING_KIND.UNIFORM_FRAME, owner: OWNER.USER_SELECTED, secondsPerFrame: 0.5 });
  assert.equal(user.owner, OWNER.USER_SELECTED);
});

test("uniform and parameter-proportional playback are two representations", () => {
  // t = 0, 1, 2, 10 has intervals 1, 1, 8. Uniform playback says the long
  // gap took as long as the short one; that is a choice, not an error.
  const u = uniform();
  const p = playbackMapping({
    kind: MAPPING_KIND.PARAMETER_PROPORTIONAL, owner: OWNER.PCS_REPRESENTATION, secondsPerUnit: 0.2,
  });
  assert.equal(u.preservesParameterSpacing, false);
  assert.equal(p.preservesParameterSpacing, true);
  assert.notEqual(u.mappingKind, p.mappingKind);
  // Both legal.
  assert.equal(u.status, ANIMATION_STATUS.ANIMATION_VALID);
  assert.equal(p.status, ANIMATION_STATUS.ANIMATION_VALID);
});

test("a mapping nobody owns is not a mapping", () => {
  const unowned = playbackMapping({ kind: MAPPING_KIND.UNIFORM_FRAME, secondsPerFrame: 1 });
  assert.equal(unowned.reason, ANIMATION_REASON.MAPPING_NOT_STATED);
  assert.equal(attributionOf(unowned.reason), "SOURCE_SILENT");
});

test("a playback second is a physical second only when the mapping is 1:1", () => {
  const notTimed = physicalDuration(uniform(), animationParameter({
    role: PARAMETER_ROLE.TEMPERATURE, values: times,
  }));
  assert.equal(notTimed.reason, ANIMATION_REASON.PHYSICAL_DURATION_NOT_ESTABLISHED);

  const timedButMapped = physicalDuration(uniform(), param());
  assert.equal(timedButMapped.status, ANIMATION_STATUS.ANIMATION_REFUSED);
  assert.match(timedButMapped.detail, /a playback second is not a physical second/);

  const oneToOne = physicalDuration(uniform(), param(), { oneToOne: true });
  assert.equal(oneToOne.statable, true);
});

// ---------------------------------------------------------------------------
// 3 · Three clocks
// ---------------------------------------------------------------------------

test("the parameter, source time and playback time are three identities", () => {
  const c = clocks(anim());
  assert.equal(c.merged, false);
  assert.equal(c.sourceTimeExists, true);
  assert.match(c.line, /the playback clock is still a different clock/);

  const temp = clocks(animation({
    frames: frames(), order: ordered(), mapping: uniform(),
    parameter: animationParameter({ role: PARAMETER_ROLE.TEMPERATURE, values: times }),
  }));
  assert.equal(temp.sourceTimeExists, false);
  assert.match(temp.line, /there is no source clock here at all/);
});

test("a played parameter does not become time, and gets no clock", () => {
  const t = param();
  assert.equal(t.isTime, true);
  assert.equal(t.mayShowClock, true);

  const temp = animationParameter({ role: PARAMETER_ROLE.TEMPERATURE, values: times });
  assert.equal(temp.isTime, false);
  assert.equal(temp.mayShowClock, false);
  assert.equal(temp.parameterIsNotTime, true);
});

test("a parameter nobody named is refused, and is not assumed to be time", () => {
  const none = animationParameter({ values: times });
  assert.equal(none.reason, ANIMATION_REASON.PARAMETER_ROLE_NOT_ESTABLISHED);
  assert.equal(none.assumedTime, false);
  assert.equal(attributionOf(none.reason), "SOURCE_SILENT");
});

// ---------------------------------------------------------------------------
// 4 · Transitions, and the crossfade that smuggles a state
// ---------------------------------------------------------------------------

test("a discrete transition produces nothing between the frames", () => {
  const d = transition({});
  assert.equal(d.transitionKind, TRANSITION_KIND.DISCRETE);
  assert.equal(d.producesIntermediateStates, false);
  assert.equal(d.isTheSourceSilentDefault, true);
});

test("intermediate frames are borrowed from entry 20, never invented here", () => {
  const r = transition({ reconstructionAdmitted: true });
  assert.equal(r.transitionKind, TRANSITION_KIND.RECONSTRUCTED);
  assert.equal(r.producesIntermediateStates, true);
  assert.equal(r.borrowedAuthority, true);
  assert.match(r.line, /not from a rule 24 invented/);
});

test("a crossfade is a display effect and says that what it shows is a blend", () => {
  // The one a renderer does without being asked. (1−α)A + αB is on the
  // screen, and calling it an effect does not stop a reader reading it as a
  // state — so the record says both things.
  const x = transition({ crossfade: true });
  assert.equal(x.transitionKind, TRANSITION_KIND.DISPLAY_EFFECT);
  assert.equal(x.producesIntermediateStates, false);
  assert.equal(x.onScreenIsABlend, true);
  assert.equal(x.mayBeReadAsAState, true);
  // And it is not what a source-silent animation does by default.
  assert.notEqual(x.isTheSourceSilentDefault, true);
});

// ---------------------------------------------------------------------------
// 5 · Scrubbing, and a slider that runs through places the data does not
// ---------------------------------------------------------------------------

test("the slider between two samples does not produce a state", () => {
  const a = anim();
  const on = scrubTo(a, 2);
  assert.equal(on.result, SCRUB_RESULT.ON_A_SAMPLE);
  assert.equal(on.synthetic, false);

  const snapped = scrubTo(a, 8);
  assert.equal(snapped.result, SCRUB_RESULT.SNAPPED);
  assert.equal(snapped.synthetic, false);
  assert.equal(snapped.snappedTo, 10);

  const gap = scrubTo(a, 6, { snap: false });
  assert.equal(gap.result, SCRUB_RESULT.GAP);
  assert.match(gap.line, /the slider runs through places the data does not/);

  const built = scrubTo(a, 6, { reconstructionAdmitted: true });
  assert.equal(built.result, SCRUB_RESULT.RECONSTRUCTED);
  assert.equal(built.synthetic, true);
  assert.equal(built.borrowedAuthority, true);
});

test("a slider exactly between two samples is not resolved by picking one", () => {
  // Found by a test expectation of mine that was arbitrary, and worth
  // keeping: 6 is equidistant from 2 and 10, and the first version silently
  // took whichever came first in the array. Entry 22 refused exactly this
  // when a click landed where two records shared a position.
  const tie = scrubTo(anim(), 6);
  assert.equal(tie.result, SCRUB_RESULT.GAP);
  assert.deepEqual([...tie.equidistantBetween], [2, 10]);
  assert.equal(tie.picksOne, false);
  assert.match(tie.line, /neither is nearer, and PCS does not pick one/);

  // And where one sample really is nearer, snapping is not a choice.
  assert.equal(scrubTo(anim(), 8).snappedTo, 10);
});

// ---------------------------------------------------------------------------
// 6 · Loop, pause, reverse, direction
// ---------------------------------------------------------------------------

test("a replay restarts and does not claim the source repeats", () => {
  const replay = anim({ loop: LOOP_KIND.UI_REPLAY });
  assert.equal(replay.loop, LOOP_KIND.UI_REPLAY);
  assert.equal(replay.loopIsAnAddedTransition, true);
  assert.equal(replay.replayIsNotPeriodicity, true);
  assert.ok(degenerationOf(replay).includes(ANIMATION_DEGENERATION.UI_REPLAY));

  const claimed = anim({ loop: LOOP_KIND.SOURCE_PERIODICITY });
  assert.equal(claimed.reason, ANIMATION_REASON.PERIODICITY_NOT_STATED);
  assert.equal(attributionOf(claimed.reason), "SOURCE_SILENT");

  const established = anim({ loop: LOOP_KIND.SOURCE_PERIODICITY, periodicityStated: true });
  assert.equal(established.status, ANIMATION_STATUS.ANIMATION_VALID);
});

test("pause is a fact about the player", () => {
  const p = pauseState({ paused: true });
  assert.equal(p.playbackRateZero, true);
  assert.equal(p.sourceStationary, null);
  assert.match(p.line, /nothing follows about whether the source was changing/);
  assert.equal(pauseState({}).paused, false);
});

test("reverse playback reverses the player and nothing else", () => {
  const r = reversePlayback(anim(), { reversed: true });
  assert.equal(r.sourceOrderUnchanged, true);
  assert.equal(r.reversesSourceEvolution, false);
  assert.match(r.line, /a film run backwards is not time reversed/);
  assert.equal(reversePlayback(anim(), {}).reversed, false);
});

test("a play button is not an arrow of time", () => {
  const plain = playbackDirection(anim());
  assert.equal(plain.hasDirection, true);
  assert.equal(plain.isPhysicalTimeArrow, false);

  const oriented = playbackDirection(anim(), { orientationEstablished: true });
  assert.equal(oriented.isPhysicalTimeArrow, true);

  // Temperature with an orientation is still not a time arrow.
  const temp = playbackDirection(animation({
    frames: frames(), order: ordered(), mapping: uniform(),
    parameter: animationParameter({ role: PARAMETER_ROLE.TEMPERATURE, values: times }),
  }), { orientationEstablished: true });
  assert.equal(temp.isPhysicalTimeArrow, false);
});

// ---------------------------------------------------------------------------
// 7 · What playing does not establish
// ---------------------------------------------------------------------------

test("frames changing is not a law by which they change", () => {
  const none = dynamicsClaim({});
  assert.equal(none.reason, ANIMATION_REASON.DYNAMICS_NOT_ESTABLISHED);
  assert.equal(none.sequenceIsNotDynamics, true);
  assert.equal(none.dynamicsIsNotCausation, true);
  assert.equal(attributionOf(none.reason), "SOURCE_SILENT");

  assert.equal(dynamicsClaim({ lawStated: "dX/dt = −kX" }).claimable, true);
});

test("two frames that look alike are not one frame", () => {
  const a = animation({
    frames: [
      { id: "f0", admitted: true, appearance: "A" },
      { id: "f1", admitted: true, appearance: "A" },
      { id: "f2", admitted: true, appearance: "B" },
    ],
    parameter: animationParameter({ role: PARAMETER_ROLE.INDEX, values: [0, 1, 2] }),
    order: frameOrder({ count: 3, parameterValues: [0, 1, 2] }),
    mapping: uniform(),
  });
  const d = duplicateFrames(a);
  assert.equal(d.groups.length, 1);
  assert.deepEqual([...d.groups[0]], ["f0", "f1"]);
  assert.equal(d.deduplicated, false);
  assert.equal(d.sameVisibleFrameIsNotSameState, true);
  assert.ok(degenerationOf(a).includes(ANIMATION_DEGENERATION.IDENTICAL_FRAMES));
});

test("the whole animation landing on one spot says nothing about the source", () => {
  const s = displayStationary({ distinctDisplayPositions: 1, frameCount: 4 });
  assert.equal(s.displayStationary, true);
  assert.equal(s.sourceStationary, null);
  assert.ok(degenerationOf(anim(), { distinctDisplayPositions: 1 })
    .includes(ANIMATION_DEGENERATION.DISPLAY_COLLAPSED));

  assert.equal(displayStationary({ distinctDisplayPositions: 4, frameCount: 4 }).displayStationary, false);
});

// ---------------------------------------------------------------------------
// 8 · Coverage — a record of what was added, not of what was lost
// ---------------------------------------------------------------------------

test("the coverage record says what was played and what was only rendered", () => {
  const a = anim({ renderedFrameCount: 2 });
  const c = animationCoverageRecord(a);
  assert.equal(c.sourceSampleCount, 4);
  assert.equal(c.displayedSourceFrameCount, 2);
  assert.equal(c.skippedSamples, 2);
  assert.equal(c.displaySubsampled, true);
  // The sentence this record exists to prevent.
  assert.equal(c.renderedFramesAreNotObservations, true);
  assert.ok(degenerationOf(a).includes(ANIMATION_DEGENERATION.DISPLAY_SUBSAMPLED));

  const whole = animationCoverageRecord(anim());
  assert.equal(whole.displaySubsampled, false);
  assert.equal(whole.skippedSamples, 0);
});

test("a played range is not the source's range", () => {
  const c = animationCoverageRecord(anim(), { playedRange: [1, 2] });
  assert.deepEqual([...c.sourceRange], [0, 10]);
  assert.deepEqual([...c.playedRange], [1, 2]);
  assert.equal(c.playedWholeRange, false);

  assert.equal(animationCoverageRecord(anim()).playedWholeRange, true);
});

// ---------------------------------------------------------------------------
// 9 · Composite provenance
// ---------------------------------------------------------------------------

test("an animation's provenance has six parts and may have six owners", () => {
  const a = anim({ reconstruction: { from: "entry 20" }, loop: LOOP_KIND.UI_REPLAY });
  const p = animationProvenance(a, {
    frameContent: OWNER.SOURCE_EVIDENCE,
    parameterRole: OWNER.SOURCE_EVIDENCE,
    interpolation: OWNER.PCS_DERIVED,
    loopOwner: OWNER.USER_SELECTED,
  });
  assert.equal(p.isComposite, true);
  assert.equal(p.collapsesToOneOwner, false);
  assert.equal(p.parts.frameContent, OWNER.SOURCE_EVIDENCE);
  assert.equal(p.parts.interpolation, OWNER.PCS_DERIVED);
  assert.equal(p.parts.loop, OWNER.USER_SELECTED);
  assert.ok(p.distinctOwners >= 3, "the parts do not collapse to one owner");

  // And with nothing derived and no loop, those two parts are simply absent.
  const plain = animationProvenance(anim());
  assert.equal(plain.parts.interpolation, null);
  assert.equal(plain.parts.loop, null);
});

// ---------------------------------------------------------------------------
// 10 · The second axis
// ---------------------------------------------------------------------------

const disclosed = { orderShown: true, mappingShown: true, roleShown: true };

test("a fully disclosed animation passes the second axis", () => {
  const i = representationIntegrity(anim(), disclosed);
  assert.equal(i.verdict, INTEGRITY.PASS);
  assert.equal(i.reasons.length, 0);
});

test("an undisclosed order is PCS's failing, not the source's", () => {
  const i = representationIntegrity(anim(), { ...disclosed, orderShown: false });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(ANIMATION_INTEGRITY_REASON.ORDER_NOT_DISCLOSED));
  assert.equal(i.sourceAtFault, false);
});

test("claiming a physical duration from playback is an integrity failure", () => {
  const bad = representationIntegrity(anim(), { ...disclosed, physicalDurationClaimed: true });
  assert.ok(bad.reasons.includes(ANIMATION_INTEGRITY_REASON.SOURCE_TIME_CONFLATED_WITH_PLAYBACK_TIME));

  const fine = representationIntegrity(anim(), {
    ...disclosed, physicalDurationClaimed: true, mappingIsOneToOne: true,
  });
  assert.equal(fine.verdict, INTEGRITY.PASS);
});

test("interpolating without authority, and subsampling in silence, both fail", () => {
  const interp = representationIntegrity(anim(), { ...disclosed, interpolating: true });
  assert.ok(interp.reasons.includes(ANIMATION_INTEGRITY_REASON.UNADMITTED_INTERPOLATION));
  assert.equal(representationIntegrity(anim(), {
    ...disclosed, interpolating: true, interpolationAdmitted: true,
  }).verdict, INTEGRITY.PASS);

  const sub = representationIntegrity(anim({ renderedFrameCount: 2 }), disclosed);
  assert.ok(sub.reasons.includes(ANIMATION_INTEGRITY_REASON.DISPLAY_SUBSAMPLING_NOT_DISCLOSED));
  assert.equal(representationIntegrity(anim({ renderedFrameCount: 2 }), {
    ...disclosed, subsamplingShown: true,
  }).verdict, INTEGRITY.PASS);
});

test("overclaiming continuity or dynamics fails on the second axis", () => {
  const c = representationIntegrity(anim(), { ...disclosed, continuityClaimed: true });
  assert.ok(c.reasons.includes(ANIMATION_INTEGRITY_REASON.CONTINUITY_OVERCLAIM));
  const d = representationIntegrity(anim(), { ...disclosed, dynamicsClaimed: true });
  assert.ok(d.reasons.includes(ANIMATION_INTEGRITY_REASON.DYNAMICS_OVERCLAIM));
  const chain = representationIntegrity(anim(), { ...disclosed, framesCarryTheirChain: false });
  assert.ok(chain.reasons.includes(ANIMATION_INTEGRITY_REASON.FRAME_PROVENANCE_LOST));
});

test("integrity does not apply before anything has been played", () => {
  assert.equal(representationIntegrity(animation({ frames: [] }), disclosed).verdict,
    INTEGRITY.NOT_APPLICABLE);
});

// ---------------------------------------------------------------------------
// 11 · No entry 25
// ---------------------------------------------------------------------------

test("there is no later entry to hand a refusal to", () => {
  // Every entry before this one could answer a refusal with "that belongs to
  // a later entry", and 21, 22 and 23 each had exactly one. This one has
  // none, and the empty list is kept so a reader sees the stage closing.
  assert.deepEqual([...ROADMAP_BOUNDARY_REASONS], []);
  assert.equal(isRoadmapBoundary("ANYTHING"), false);
  assert.throws(() => attributionOf("SOMETHING_UNCLASSIFIED"),
    /this is the last entry, so there is no later one to hand it to/);
});

test("every reason is classified, or is on the other axis", () => {
  for (const r of Object.values(ANIMATION_REASON)) {
    assert.ok(ATTRIBUTION_CLASSES.includes(attributionOf(r)), r);
  }
  for (const r of [...Object.values(ANIMATION_INTEGRITY_REASON), ...Object.values(INTEGRITY_REASON)]) {
    assert.equal(isIntegrityReason(r), true);
    assert.throws(() => attributionOf(r), /orthogonal to source attribution/);
  }
  assert.equal(ATTRIBUTION_CLASSES.length, 5);
});

// ---------------------------------------------------------------------------
// 12 · Admission, degenerations and the gates
// ---------------------------------------------------------------------------

test("a pile of admitted frames is not an animation", () => {
  const bare = animation({ frames: frames() });
  assert.equal(bare.reason, ANIMATION_REASON.MAPPING_NOT_STATED);
  assert.equal(bare.frameContentAdmissionIsNotAnimationAdmission, true);
  assert.equal(anim().status, ANIMATION_STATUS.ANIMATION_VALID);
});

test("24 plays what other entries admitted and admits nothing itself", () => {
  const unadmitted = animation({
    frames: [{ id: "f0", admitted: true }, { id: "f1", admitted: false }],
    parameter: param(), order: ordered(), mapping: uniform(),
  });
  assert.equal(unadmitted.reason, ANIMATION_REASON.FRAME_STATES_NOT_ADMITTED);
  assert.equal(attributionOf(unadmitted.reason), "SOURCE_INCOMPLETE");
});

test("24 does not require 23 — a trajectory animates with no slice at all", () => {
  const trajectory = animation({
    frames: [
      { id: "p0", admitted: true, from: "TRAJECTORY_4D" },
      { id: "p1", admitted: true, from: "TRAJECTORY_4D" },
      { id: "p2", admitted: true, from: "TRAJECTORY_4D" },
    ],
    parameter: animationParameter({ role: PARAMETER_ROLE.INDEX, values: [0, 1, 2] }),
    order: frameOrder({ count: 3, parameterValues: [0, 1, 2] }),
    mapping: uniform(),
  });
  assert.equal(trajectory.status, ANIMATION_STATUS.ANIMATION_VALID);
  assert.ok(ANIMATION_SPEC.is_not.includes("an animated slice"));
  assert.equal(trajectory.upstreamChainKept, true);
  assert.equal(trajectory.animationDoesNotErase, true);
});

test("a non-monotonic parameter is kept as the source gave it", () => {
  const values = [0, 1, 0.5, 2];
  const o = frameOrder({ count: 4, parameterValues: values });
  assert.equal(o.monotonic, false);
  assert.equal(o.sortedByPcs, false);
  const a = animation({
    frames: frames(), mapping: uniform(), order: o,
    parameter: animationParameter({ role: PARAMETER_ROLE.INDEX, values }),
  });
  assert.ok(degenerationOf(a).includes(ANIMATION_DEGENERATION.NON_MONOTONIC_PARAMETER));
  assert.ok(!degenerationOf(anim()).includes(ANIMATION_DEGENERATION.NON_MONOTONIC_PARAMETER));
});

test("a repeated parameter value is not a key, and a missing interval is seen", () => {
  const repeated = animation({
    frames: frames(3), mapping: uniform(),
    order: frameOrder({ count: 3, parameterValues: [1, 1, 2] }),
    parameter: animationParameter({ role: PARAMETER_ROLE.TIME, values: [1, 1, 2] }),
  });
  assert.ok(degenerationOf(repeated).includes(ANIMATION_DEGENERATION.REPEATED_PARAMETER_VALUE));

  assert.ok(degenerationOf(anim(), { gapThreshold: 4 })
    .includes(ANIMATION_DEGENERATION.MISSING_INTERVAL));
  assert.ok(!degenerationOf(anim(), { gapThreshold: 20 })
    .includes(ANIMATION_DEGENERATION.MISSING_INTERVAL));
});

test("one frame and two frames are both legal and both degenerate", () => {
  const one = animation({
    frames: frames(1), mapping: uniform(),
    order: frameOrder({ count: 1, parameterValues: [0] }),
    parameter: animationParameter({ role: PARAMETER_ROLE.INDEX, values: [0] }),
  });
  assert.equal(one.status, ANIMATION_STATUS.ANIMATION_VALID);
  assert.ok(degenerationOf(one).includes(ANIMATION_DEGENERATION.SINGLE_FRAME));
  assert.ok(!degenerationOf(anim()).includes(ANIMATION_DEGENERATION.SINGLE_FRAME));
});

test("the five gates are unchanged, and 24 names what each one asks", () => {
  const t = admissionTrace(anim());
  assert.equal(t.stoppedAt, null);
  assert.equal(t.steps.length, 5);
  assert.equal(t.steps[0].asks, ANIMATION_QUESTION.IS_IT_A_DISPLAY_EVOLUTION);
  assert.equal(t.steps.at(-1).asks, ANIMATION_QUESTION.IS_ANYTHING_BEING_DERIVED);
  assert.equal(t.steps.at(-1).passed, false, "nothing was derived");
  assert.equal(admissionTrace(anim({ reconstruction: { from: "20" } })).steps.at(-1).passed, true);
});

test("a refused derived operation leaves the admitted frames standing", () => {
  const d = dynamicsClaim({});
  const t = admissionTrace(d);
  assert.equal(t.sourceFramesStand, true);
  assert.equal(t.roadmapBoundary, false);

  const identity = animation({ frames: [] });
  assert.equal(admissionTrace(identity).sourceFramesStand, false);
});

test("the spec declares what it is not, and carries how it was frozen", () => {
  assert.ok(ANIMATION_SPEC.is_not.includes("a dynamical law"));
  assert.ok(ANIMATION_SPEC.does_not_imply.includes("causality"));
  assert.ok(ANIMATION_SPEC.does_not_imply.includes("physical_speed_from_playback_speed"));

  // Frozen 2026-10-11 by Alvin's words, which are the only thing that freezes
  // anything here. The assertion that used to stand in this place — that
  // nothing is frozen until he says so — did its job and is replaced by the
  // record of him saying it.
  assert.equal(ANIMATION_SPEC.version, "1.0-FROZEN");
  assert.equal(ANIMATION_SPEC.frozen_on, "2026-10-11");

  // And the part of the freeze that is unlike every entry before it. 17 to 23
  // were each walked on a served page first; this one has never been served,
  // and the walk's four items were not answered. The flag is on the spec so
  // that a reader of the frozen record cannot miss it, and so that nobody
  // later infers a live walk from the freeze.
  assert.equal(ANIMATION_SPEC.frozen_without_live_walk, true);
});

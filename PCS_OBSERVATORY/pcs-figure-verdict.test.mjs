/**
 * PA-09E · the figure verdict data contract.
 *
 * GPT named three things to check first, and they are the first three tests:
 * can the two axes exist independently, does a refusal leave the source
 * object standing, and is no row filled merely because the display gained one.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  FIGURE_VERDICT_SPEC, STANDING, STANDING_TEXT, ATTRIBUTION_TEXT,
  INTEGRITY_STATE, BUILDABILITY, CONTENT_ORIGIN, REPRESENTATION_MODE, SUPPORT_STATUS,
  presentationIdentity, figureVerdict, verdictAudit,
} from "./pcs-figure-verdict.js";
import { ATTRIBUTION, UNBOUND_REASON } from "./pcs-primitive-source-binding.js";

const refused = (reason, attribution, over = {}) => ({
  id: `f:${reason}`, primitive: "SPHERE", status: "UNBOUND",
  reason, attribution, detail: null, mentions: 1,
  evidence: { excerpt: "a sphere is mentioned" }, ...over,
});

const built = (over = {}) => ({
  id: "f:built", primitive: "SPHERE", status: "BOUND",
  reason: null, attribution: null, mentions: 1,
  evidence: { excerpt: "a sphere of radius 2 at (10, 0, 3)" }, ...over,
});

const integrity = (verdict, reasons = []) => ({
  kind: "REPRESENTATION_INTEGRITY", verdict, reasons,
  independentOfSourceAttribution: true, sourceAtFault: false,
});

// ---------------------------------------------------------------------------
// 1 · the two axes exist independently
// ---------------------------------------------------------------------------

test("an integrity failure does not manufacture an attribution", () => {
  // The PCA card. PCS projected and the projection does not say what it
  // discarded. The source did nothing wrong, so no row accuses it.
  const v = figureVerdict(built({ id: "f:pca", primitive: "ND_PROJECTION" }), {
    integrity: integrity("FAIL", ["PARAMETERS_MISSING", "LOSS_NOT_DISCLOSED"]),
  });

  assert.equal(v.representationIntegrity, INTEGRITY_STATE.FAIL);
  // Fires: the attribution is absent, not UNATTRIBUTED and not guessed.
  assert.equal(v.attribution, null);
  assert.equal(v.attributionText, null);
  assert.equal(v.sourceAtFault, false);
  assert.equal(v.attributionDerivedFromIntegrity, false);
  // And the row simply is not there, so a renderer cannot draw it blank.
  assert.equal(v.rows.some((r) => r.label === "ATTRIBUTION"), false);
  assert.match(v.rows.find((r) => r.label === "REPRESENTATION INTEGRITY").text, /PCS's own failing, not the source's/);
});

test("a source refusal does not manufacture an integrity failure", () => {
  // The 3×7 matrix. The source declares it and gives no entries. PCS has
  // drawn nothing, so there is nothing for integrity to have judged.
  const v = figureVerdict(refused(UNBOUND_REASON.INCOMPLETE_PARAMETERS, ATTRIBUTION.SOURCE_INCOMPLETE, {
    id: "f:3x7", primitive: "MATRIX",
    detail: "a 3 × 7 matrix is declared and no entries are written for it",
  }));

  assert.equal(v.attribution, ATTRIBUTION.SOURCE_INCOMPLETE);
  // Fires: N/A, not FAIL and not PASS.
  assert.equal(v.representationIntegrity, INTEGRITY_STATE.NOT_APPLICABLE);
  assert.equal(v.integrityReasons.length, 0);
  assert.equal(v.integrityDerivedFromAttribution, false);
  assert.match(v.rows.find((r) => r.label === "REPRESENTATION INTEGRITY").text, /nothing has been represented/);
});

test("a picture nobody judged is NOT_ASSESSED, and its row is absent", () => {
  // Does not fire: a built figure with no integrity record. PASS would be a
  // judgement nobody made.
  const v = figureVerdict(built());
  assert.equal(v.representationIntegrity, INTEGRITY_STATE.NOT_ASSESSED);
  assert.notEqual(v.representationIntegrity, INTEGRITY_STATE.PASS);
  assert.equal(v.rows.some((r) => r.label === "REPRESENTATION INTEGRITY"), false);
});

// ---------------------------------------------------------------------------
// 2 · a refusal does not erase the source's object
// ---------------------------------------------------------------------------

test("STANDS is derived from the reason, because one attribution covers two situations", () => {
  // Both are SOURCE_INCOMPLETE. Only one leaves an object standing.
  const named = figureVerdict(refused(UNBOUND_REASON.INCOMPLETE_PARAMETERS, ATTRIBUTION.SOURCE_INCOMPLETE));
  const dangling = figureVerdict(refused(UNBOUND_REASON.UNRESOLVED_REFERENCE, ATTRIBUTION.SOURCE_INCOMPLETE));

  assert.equal(named.attribution, dangling.attribution);
  assert.equal(named.sourceObject, STANDING.STANDS);
  // Fires: "a streamline of U" where U resolves to nothing. There is no
  // object yet to stand.
  assert.equal(dangling.sourceObject, STANDING.NOT_ESTABLISHED);
  assert.match(dangling.rows[0].text, /what it is defined by was never found/);
});

test("the refusal is about the operation, and the object outlives it", () => {
  // The dictionary cannot carry it. The paper is fine.
  const v = figureVerdict(refused(UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY, ATTRIBUTION.DICTIONARY_LIMIT));
  assert.equal(v.buildability, BUILDABILITY.NOT_BUILDABLE);
  assert.equal(v.sourceObject, STANDING.STANDS);
  assert.equal(v.sourceAtFault, false);
  assert.equal(v.objectErasedByRefusal, false);
  assert.match(v.attributionText, /OURS TO FIX/);

  // Prose names a cylindrical domain and gives no numbers. Not a defect.
  const silent = figureVerdict(refused(UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, ATTRIBUTION.SOURCE_SILENT));
  assert.equal(silent.sourceObject, STANDING.STANDS);
  assert.match(silent.attributionText, /NOT A DEFECT/);
  assert.equal(silent.sourceAtFault, true, "SOURCE_SILENT is attributed to the source — and the words say it is not a defect");
});

test("a reading that may be short grants no standing either way", () => {
  // Fires: PCS cannot show it consumed the whole statement, so it has
  // nothing to say about the object — and does not say STANDS to fill a row.
  const v = figureVerdict(refused(UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED, ATTRIBUTION.UNATTRIBUTED));
  assert.equal(v.sourceObject, STANDING.NOT_ASSESSED);
  assert.notEqual(v.sourceObject, STANDING.STANDS);
  assert.equal(v.sourceAtFault, false);
  assert.match(v.rows[0].text, /PCS cannot show it read the whole statement/);

  // An unrecognised reason gets the same treatment rather than a guess.
  const unknown = figureVerdict(refused("SOMETHING_NEW", ATTRIBUTION.SOURCE_INCOMPLETE));
  assert.equal(unknown.sourceObject, STANDING.NOT_ASSESSED);
});

test("a contradiction leaves the declaration real and the object impossible", () => {
  const v = figureVerdict(refused(UNBOUND_REASON.CONFLICTING_PARAMETERS, ATTRIBUTION.SOURCE_CONTRADICTION));
  assert.equal(v.sourceObject, STANDING.AS_STATED_CANNOT_EXIST);
  assert.notEqual(v.sourceObject, STANDING.STANDS);
  assert.notEqual(v.sourceObject, STANDING.NOT_ESTABLISHED);
  assert.match(v.rows[0].text, /the declaration is real, the object as written is not/);
});

// ---------------------------------------------------------------------------
// 3 · no row is filled because the display gained one
// ---------------------------------------------------------------------------

test("the rows come in the contract's order and carry only judgements that were made", () => {
  const full = figureVerdict(
    refused(UNBOUND_REASON.INCOMPLETE_PARAMETERS, ATTRIBUTION.SOURCE_INCOMPLETE, { detail: "no entries are written" }),
    { trace: "p4 §2.1" },
  );
  assert.deepEqual(full.rows.map((r) => r.label),
    ["SOURCE OBJECT", "ATTRIBUTION", "REPRESENTATION INTEGRITY", "BUILDABILITY", "REASON", "SOURCE"]);

  // A built figure with nothing else judged: three rows, and no empty ones.
  const bare = figureVerdict(built());
  assert.deepEqual(bare.rows.map((r) => r.label), ["SOURCE OBJECT", "BUILDABILITY"]);
  assert.equal(bare.rows.every((r) => r.text && r.text.length > 0), true);
});

test("the audit counts the two collapses rather than asserting they did not happen", () => {
  const ok = verdictAudit([
    figureVerdict(built({ id: "a" }), { integrity: integrity("FAIL", ["LOSS_NOT_DISCLOSED"]) }),
    figureVerdict(refused(UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, ATTRIBUTION.SOURCE_SILENT, { id: "b" })),
  ]);
  assert.equal(ok.axesKeptApart, true);
  assert.equal(ok.closureMet, true);
  assert.equal(ok.withAttribution, 1);
  assert.equal(ok.withIntegrityVerdict, 2);
  assert.match(ok.line, /the two counts are about different things/);

  // Fires: a verdict hand-built with an integrity failure that also carries
  // an attribution on a figure that was drawn — the collapse this guards.
  const forged = Object.freeze({
    kind: "FIGURE_VERDICT", figureId: "forged",
    sourceObject: STANDING.STANDS, attribution: ATTRIBUTION.SOURCE_INCOMPLETE,
    representationIntegrity: INTEGRITY_STATE.FAIL, integrityReasons: Object.freeze([]),
    buildability: BUILDABILITY.BUILT, rows: Object.freeze([]),
  });
  const bad = verdictAudit([forged]);
  assert.equal(bad.axesKeptApart, false);
  assert.deepEqual([...bad.manufacturedAttribution], ["forged"]);
  assert.deepEqual([...bad.manufacturedIntegrity], ["forged"]);
});

// ---------------------------------------------------------------------------
// 4 · the presentation identity is four questions, not one choice
// ---------------------------------------------------------------------------

test("UNVERIFIED is not wrong and UNSUPPORTED is not a dictionary limit", () => {
  const p = presentationIdentity({
    contentOrigin: CONTENT_ORIGIN.SOURCE_EXTRACTED,
    representationMode: REPRESENTATION_MODE.MATHEMATICAL_REPRESENTATION,
    supportStatus: SUPPORT_STATUS.UNSUPPORTED,
    capability: "rank-2 tensor field over a 4-manifold",
    operation: "draw",
  });
  assert.equal(p.verificationStatus, "UNVERIFIED");
  assert.equal(p.unverifiedMeansWrong, false);
  assert.equal(p.unsupportedIsNotDictionaryLimit, true);
  // UNSUPPORTED has to say what is not supported, or it is a shrug.
  assert.equal(p.capability, "rank-2 tensor field over a 4-manifold");
  assert.match(p.line, /UNSUPPORTED: rank-2 tensor field/);

  // Four orthogonal answers, so a checked figure is not thereby supported,
  // and a supported one is not thereby checked.
  const checked = presentationIdentity({
    contentOrigin: CONTENT_ORIGIN.MODEL_OUTPUT,
    representationMode: REPRESENTATION_MODE.CONCEPTUAL_ILLUSTRATION,
    checksCompleted: ["dimensional consistency of eq (2.1)"],
    supportStatus: SUPPORT_STATUS.SUPPORTED,
  });
  assert.equal(checked.verificationStatus, "CHECKED_IN_SCOPE");
  assert.equal(checked.verifiedMeansCorrect, false);
  assert.deepEqual([...checked.checksCompleted], ["dimensional consistency of eq (2.1)"]);
  assert.equal(checked.contentOrigin, CONTENT_ORIGIN.MODEL_OUTPUT);
  assert.notEqual(checked.contentOrigin, CONTENT_ORIGIN.SOURCE_EXTRACTED);
});

test("the contract claims nothing about the paper or the picture", () => {
  const v = figureVerdict(built());
  assert.equal(v.sourceClaimTrue, false);
  assert.equal(v.figureCorrect, false);
  assert.equal(FIGURE_VERDICT_SPEC.spec_status, "PROPOSED");
  assert.equal(FIGURE_VERDICT_SPEC.frozen_on, null);
  assert.throws(() => figureVerdict(null), /no figure to judge/);
});

test("REASON carries the detail, not the attribution repeated", () => {
  // Fires: with a detail, REASON is the detail alone. The attribution has its
  // own row, and repeating it reads as two findings about one refusal.
  const withDetail = figureVerdict(refused(UNBOUND_REASON.CONFLICTING_PARAMETERS, ATTRIBUTION.SOURCE_CONTRADICTION, {
    detail: "radius 2 and diameter 5 disagree",
  }));
  assert.equal(withDetail.reasonText, "radius 2 and diameter 5 disagree");
  assert.doesNotMatch(withDetail.reasonText, /THE SOURCE CONTRADICTS ITSELF/);
  assert.equal(withDetail.rows.find((r) => r.label === "ATTRIBUTION").text, "THE SOURCE CONTRADICTS ITSELF");

  // Does not fire: no detail, so the attribution sentence is the whole reason
  // and stands in for it rather than leaving the row blank.
  const bare = figureVerdict(refused(UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, ATTRIBUTION.SOURCE_SILENT));
  assert.equal(bare.reasonText, ATTRIBUTION_TEXT.SOURCE_SILENT);
});

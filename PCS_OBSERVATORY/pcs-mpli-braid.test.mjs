import test from "node:test";
import assert from "node:assert/strict";
import {
  twoStringBraid, verifyTwoStringBraid, compose, operatorEqual,
  identityOperator, adjacentBraid, gaussOmegaNumeric, adjoint, BRAID_FIGURE_VERIFICATION,
} from "./pcs-mpli-braid.js";

test("§3.8 action is exact: b_m|k,l> = q^(mkl)|l,k>", () => {
  const b = twoStringBraid(3, 1);
  // |1,2> is basis index 1*3+2 = 5; maps to |2,1> = 7 with phase q^2.
  assert.equal(b.perm[5], 7);
  assert.equal(b.exp[5], 2);
  assert.equal(twoStringBraid(3, -1).role, "positive braid b_{-1} (§3.8)");
  assert.equal(twoStringBraid(3, 1).role, "negative braid b_1 (§3.8)");
});

test("Reidemeister II, unitarity, Yang–Baxter hold exactly for d=2..6, all m", () => {
  for (let d = 2; d <= 6; d += 1) {
    for (let m = 0; m < d; m += 1) {
      const v = verifyTwoStringBraid(d, m);
      assert.equal(v.reidemeisterII, true, `RII d=${d} m=${m}`);
      assert.equal(v.unitary, true, `unitary d=${d} m=${m}`);
      assert.equal(v.yangBaxter, true, `YB d=${d} m=${m}`);
      assert.equal(v.isJaffeLiuVerified, false);
      assert.match(v.figureVerification, /FIGURE_VERIFIED/);
    }
  }
});

test("b_0 is the swap symmetry; b_m^2 is not identity in general", () => {
  const b0 = twoStringBraid(4, 0);
  assert.ok(operatorEqual(compose(b0, b0), identityOperator(4, 2)));
  assert.equal(verifyTwoStringBraid(3, 1).squareIsIdentity, false);
  // d=2, m=1: 2mkl = 0 mod 2 always, so the square IS identity there.
  assert.equal(verifyTwoStringBraid(2, 1).squareIsIdentity, true);
});

test("negative control: Yang–Baxter alone is weak; adjoint symmetry detects a wrong law", () => {
  // For ANY phase law f(k,l), the swap-braid Yang–Baxter phases are
  // f(a,b)+f(a,c)+f(b,c) on both sides, so YB cannot distinguish the
  // §3.8 law from a planted asymmetric one. Recorded honestly:
  const d = 3;
  const w12 = adjacentBraid(d, 3, 0, (k, l) => k * l * l);
  const w23 = adjacentBraid(d, 3, 1, (k, l) => k * l * l);
  assert.equal(operatorEqual(
    compose(w12, compose(w23, w12)), compose(w23, compose(w12, w23))), true);
  // What does detect it: adjoint must equal the negated-law braid.
  // That needs f(k,l) = f(l,k), true for m*k*l, false for k*l^2.
  const w = adjacentBraid(d, 2, 0, (k, l) => k * l * l);
  const wNeg = adjacentBraid(d, 2, 0, (k, l) => -k * l * l);
  assert.equal(operatorEqual(adjoint(w), wNeg), false);
  // And a wrong-sign inverse fails Reidemeister II:
  const b = twoStringBraid(3, 1);
  assert.equal(operatorEqual(compose(b, b), identityOperator(3, 2)), false);
});

test("omega Gauss sum: |omega| = 1 numerically, labelled not exact", () => {
  for (let d = 2; d <= 8; d += 1) {
    const w = gaussOmegaNumeric(d);
    assert.ok(Math.abs(w.abs - 1) < 1e-12, `d=${d} |omega|=${w.abs}`);
    assert.equal(w.exact, false);
  }
});

test("invalid inputs are refused, not rounded", () => {
  assert.throws(() => twoStringBraid(1, 0));
  assert.throws(() => twoStringBraid(3, 0.5));
  assert.throws(() => twoStringBraid(3, 1, { n: 3, strand: 2 }));
});

test("figure verification: crossings, labels, Reidemeister I sign (2026-12-16)", () => {
  const f = BRAID_FIGURE_VERIFICATION;
  assert.equal(f.status, "FIGURE_VERIFIED");
  assert.equal(f.crossings.length, 7);
  const byEq = Object.fromEntries(f.crossings.map((c) => [c.eq, c]));
  assert.equal(byEq["3.48 b_+ (holographic p.20)"].overStrand, "SLASH_OVER_BACKSLASH");
  assert.equal(byEq["3.49 b_- (holographic p.20)"].overStrand, "BACKSLASH_OVER_SLASH");
  assert.equal(byEq["VIII.1/VIII.2 (ppa p.33)"].strandLabels, "left i, right -i");
  // Reidemeister I: backslash-over kink = omega^{+1/2}, slash-over = omega^{-1/2}, both papers.
  assert.deepEqual(f.reidemeisterI.map((r) => [r.kinkOverStrand, r.factor]),
    [["BACKSLASH_OVER_SLASH", "omega^{+1/2}"], ["SLASH_OVER_BACKSLASH", "omega^{-1/2}"]]);
  // Coefficient discrepancy recorded, not hidden; no overclaim.
  assert.match(f.discrepancy, /VIII\.4/);
  assert.equal(f.isJaffeLiuVerified, false);
});

import {
  braidToken, braidWord, evaluateBraidWord, applyBraidRule,
  braidMatchPositions, renderBraidSvg, BRAID_RULE,
} from "./pcs-mpli-braid.js";
import { applyRule, matchPositions, ruleById, RULE_STATUS } from "./pcs-mpli-rules.js";
import { diagram, node, provenance, ORIGIN, NODE_KIND, WIRE_TYPE, port, operatorWord } from "./pcs-mpli-diagram.js";
import { renderDiagramSvg } from "./pcs-mpli-renderer.js";

test("token layer: RII cancels inverse pair to identity, exact, d=2..6", () => {
  for (let d = 2; d <= 6; d += 1) {
    for (let m = 0; m < d; m += 1) {
      const w = braidWord([braidToken(d, m), braidToken(d, -m)]);
      const a = applyBraidRule(w, BRAID_RULE.RII);
      assert.equal(a.operationStatus, "ACCEPTED", `d=${d} m=${m}`);
      assert.deepEqual([...a.afterLabels], []);
      assert.ok(operatorEqual(evaluateBraidWord(w), identityOperator(d, 2)));
    }
  }
  // wrong pair refused, original untouched
  const bad = applyBraidRule([braidToken(3, 1), braidToken(3, 1)], BRAID_RULE.RII);
  assert.equal(bad.operationStatus, "REJECTED");
  assert.equal(bad.changedOriginal, false);
});

test("token layer: RIII rewrites adjacent triple, exact; registry dispatch works", () => {
  const w = [braidToken(3, -1, { n: 3, strand: 0 }), braidToken(3, -1, { n: 3, strand: 1 }), braidToken(3, -1, { n: 3, strand: 0 })];
  assert.deepEqual([...braidMatchPositions(w, BRAID_RULE.RIII)], [0]);
  const a = applyRule(w, "JAFFE_LIU.BRAID_RIII");
  assert.equal(a.operationStatus, "ACCEPTED");
  assert.deepEqual([...a.after], ["b_-1@1", "b_-1@0", "b_-1@1"]);
  assert.deepEqual([...matchPositions(w, "JAFFE_LIU.BRAID_RIII").positions], [0]);
  // Pauli word cannot take a braid rule
  assert.equal(applyRule(["Z", "X"], "JAFFE_LIU.BRAID_RII").reasonCode, "PATTERN_DOES_NOT_MATCH");
  assert.equal(ruleById("JAFFE_LIU.BRAID_RII").status, RULE_STATUS.ALGEBRA_VERIFIED);
  assert.equal(ruleById("JAFFE_LIU.BRAID_1STRING").status, RULE_STATUS.BLOCKED);
});

test("drawing: over strand continuous, under broken, per figure verification", () => {
  const pos = renderBraidSvg([braidToken(3, -1)]); // b_-1 positive, 3.49 backslash over
  assert.match(pos, /mpli-braid-over/);
  assert.match(pos, /stroke-dasharray/);
  assert.match(pos, /NOT THE FULL JAFFE–LIU PICTURE LANGUAGE/);
  assert.equal(braidToken(3, -1).overStrand, "BACKSLASH_OVER_SLASH");
  assert.equal(braidToken(3, 1).overStrand, "SLASH_OVER_BACKSLASH");
  assert.equal(braidToken(3, 0).overStrand, "PLAIN_CROSSING_ALGEBRAIC");
  // diagram node + renderer integration
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  const dgr = diagram({ id: "braid-demo", prov, nodes: [
    node({ id: "b1", nodeKind: NODE_KIND.BRAID, braid: braidToken(3, -1), prov,
      ports: [port({ id: "in0", direction: "IN", type: WIRE_TYPE.QUDIT }),
              port({ id: "out0", direction: "OUT", type: WIRE_TYPE.QUDIT })] }),
  ], edges: [] });
  assert.equal(dgr.wellTyped, true);
  assert.deepEqual([...operatorWord(dgr)], ["b_-1@0"]);
  assert.match(renderDiagramSvg(dgr), /mpli-braid-over/);
});

import { verifyQuditIsotopyValues } from "./pcs-mpli-braid.js";

test("Qudit Isotopy paper values exact, d=2..8 (arXiv:1602.02671)", () => {
  // omega^2 = xi^t, xi=exp(pi*i/d), pinned by exact cyclotomic arithmetic.
  const omega2 = { 2: 1, 3: 3, 4: 2, 5: 0, 6: 3, 7: 7, 8: 4 };
  for (let d = 2; d <= 8; d += 1) {
    const v = verifyQuditIsotopyValues(d);
    assert.equal(v.allExactChecksPass, true, `d=${d} ${JSON.stringify(v.checks)}`);
    assert.equal(v.omegaSquaredXiExponent, omega2[d], `omega^2 d=${d}`);
    assert.equal(v.checks.gaussNormEqualsD, true); // |omega|=1 exact, not numeric
    assert.equal(v.checks.pauliRelations13to15, true);
    assert.equal(v.checks.eq19MaximalEntanglement, true);
    assert.equal(v.checks.twoStringBraidAllM, true);
    assert.equal(v.isJaffeLiuVerified, false);
    assert.match(v.partial[0], /diagram basis/);
  }
  // d=2 fermionic case: zeta=i chosen sign recorded, omega^2=i.
  assert.match(verifyQuditIsotopyValues(2).zetaChoice, /chosen/);
  assert.throws(() => verifyQuditIsotopyValues(1));
});

/**
 * The binding between what the analyser detects and what can be drawn.
 *
 * The assertion that carries this file is totality: every representation the
 * analyser can emit has an entry, so a term nobody has thought about fails
 * here instead of falling through `mathematicalRendererCapability`'s
 * `|| "NOT_IMPLEMENTED"` and looking like a considered answer. That default is
 * how `SET` went unnoticed — the capability table only ever held
 * `SET_GEOMETRY`, and the analyser emits `SET`.
 *
 * Totality is checked twice, against two different definitions of "can emit":
 * the declared capability vocabulary, and whatever the analyser actually
 * produces when run over the author's own papers. The second is the one that
 * catches a detector learning a new word.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { BINDING, bindingFor, BOUND_REPRESENTATIONS, UNBOUND_REASON } from "./pcs-representation-binding.js";
import { traceRepresentation, tracePaper, STAGE } from "./pcs-figure-pipeline.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");

const REASONS = new Set(Object.values(UNBOUND_REASON));

test("every term in the declared capability vocabulary has a binding entry", () => {
  const missing = Object.keys(Core.MATHEMATICAL_RENDERER_CAPABILITIES).filter((term) => !bindingFor(term));
  assert.deepEqual(missing, [],
    "these representations can be reported by the analyser and the pipeline has no entry for them");
});

test("every binding entry is either bound to scene objects or gives a reason", () => {
  for (const [term, entry] of Object.entries(BINDING)) {
    if (entry.bound) {
      assert.ok(entry.objects.length > 0, `${term} is bound to nothing`);
      continue;
    }
    assert.ok(REASONS.has(entry.reason), `${term} is unbound with an unrecognised reason ${entry.reason}`);
    assert.equal(entry.objects.length, 0, `${term} is unbound but carries scene objects`);
  }
});

test("a bound representation builds and draws; an unbound one stops at detection", () => {
  for (const term of BOUND_REPRESENTATIONS) {
    const trace = traceRepresentation(term);
    assert.notEqual(trace.stage, STAGE.DETECTED,
      `${term} claims a binding but did not get past detection: ${trace.reason}`);
  }
  const trace = traceRepresentation("HILBERT_SPACE");
  assert.equal(trace.stage, STAGE.DETECTED);
  assert.equal(trace.drawable, false);
  assert.equal(trace.svg, null, "an unbound representation must not yield a picture");
});

test("a term the pipeline has never been told about is named, not defaulted", () => {
  const trace = traceRepresentation("SOMETHING_NOBODY_DECLARED");
  assert.equal(trace.reason, "NOT_IN_BINDING_TABLE");
  assert.equal(trace.drawable, false);
  // The existing capability lookup answers this same term with a plausible
  // status instead, which is the behaviour this pipeline exists to replace.
  assert.equal(Core.mathematicalRendererCapability("SOMETHING_NOBODY_DECLARED"), "NOT_IMPLEMENTED");
});

test("a produced figure still carries the sentence saying it authorises nothing", () => {
  const trace = traceRepresentation("VECTOR_FIELD");
  assert.equal(trace.stage, STAGE.DRAWN);
  // The caption wraps, so the sentence is not one contiguous string in the
  // markup; every word of it must survive rather than the sentence as a whole.
  for (const word of "no source authorises this as a figure of anything".split(" ")) {
    assert.ok(trace.svg.includes(word),
      `a pipeline trace produced a picture whose disclaimer lost "${word}"`);
  }
  assert.ok(trace.svg.includes("Pipeline trace for VECTOR_FIELD"),
    "the figure does not say it is a capability probe");
});

test("tracePaper counts what stopped where, per reason", () => {
  const profile = {
    representation_candidates: [
      { rank: 1, representation: "VECTOR_FIELD", status: "EXPLICIT" },
      { rank: 2, representation: "HILBERT_SPACE", status: "EXPLICIT" },
      { rank: 3, representation: "TOPOLOGY", status: "MIXED" },
    ],
  };
  const report = tracePaper(profile);
  assert.equal(report.total, 3);
  assert.equal(report.drawn, 1);
  assert.equal(report.byReason[UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT], 1);
  assert.equal(report.byReason[UNBOUND_REASON.NOT_A_GEOMETRIC_OBJECT], 1);
});

test("a paper detecting nothing draws nothing and withholds nothing", () => {
  const report = tracePaper({ representation_candidates: [] });
  assert.equal(report.total, 0);
  assert.equal(report.drawn, 0);
  assert.deepEqual(report.traces, []);
});

/**
 * The general harness. Runs the real analyser over the author's own papers and
 * requires that every representation they produce is one the pipeline has an
 * answer for. It is skipped rather than faked when the tooling to read a PDF
 * is not on the machine, because a test that quietly stops checking is worse
 * than one that says it did not run.
 */
const AUTHOR_PAPERS = ["millennium-v1.0", "millennium-v2.0", "millennium-v3.0"]
  .map((name) => path.join(here, "../PCS_CONTINUITY/01_AUTHOR_ORIGINALS", `${name}.pdf`))
  .filter((file) => existsSync(file));

function pdfText(file) {
  const out = path.join(process.env.TMPDIR ?? "/tmp", `${path.basename(file, ".pdf")}.pipeline.txt`);
  execFileSync("pdftotext", [file, out], { stdio: "ignore" });
  return readFileSync(out, "utf8");
}

const haveTooling = (() => {
  if (!AUTHOR_PAPERS.length) return "the author originals are not in this checkout";
  try { execFileSync("pdftotext", ["-v"], { stdio: "ignore" }); } catch { return "pdftotext is not installed"; }
  return false;
})();

test("every representation the analyser finds in the author's papers has a binding", { skip: haveTooling }, () => {
  const seen = new Set();
  for (const file of AUTHOR_PAPERS) {
    const profile = Core.buildMathematicalRepresentationProfile({ artifactId: path.basename(file), text: pdfText(file) });
    for (const candidate of profile.representation_candidates) seen.add(candidate.representation);
  }
  assert.ok(seen.size > 0, "the analyser detected nothing at all in three papers");

  const unbindable = [...seen].filter((term) => !bindingFor(term));
  assert.deepEqual(unbindable, [],
    "the analyser emits these and the pipeline has never been told about them");
});

test("the author's papers are traced end to end, and at least one figure is producible", { skip: haveTooling }, () => {
  const reports = AUTHOR_PAPERS.map((file) => tracePaper(
    Core.buildMathematicalRepresentationProfile({ artifactId: path.basename(file), text: pdfText(file) }),
  ));
  const drawn = reports.reduce((sum, r) => sum + r.drawn, 0);
  const total = reports.reduce((sum, r) => sum + r.total, 0);

  assert.ok(total > 0, "nothing was detected to trace");
  // Not a threshold to be tuned upward silently: the point is that the number
  // is measured per run, and that it is currently small.
  assert.ok(drawn >= 1, `no representation in any author paper reaches a figure (${drawn} of ${total})`);
  assert.ok(drawn < total, "every representation now draws; the binding table's gaps should have closed with it");
});

// ── the figures that carry an open question ────────────────────────────────

test("the critical-line figure draws the line and marks no zero on it", () => {
  const trace = traceRepresentation("CRITICAL_LINE");
  assert.equal(trace.stage, STAGE.DRAWN);

  // Where the zeros lie is the open question. A figure that marks them has
  // answered it, so the drawing must contain no point at all.
  assert.equal((trace.svg.match(/<circle /g) || []).length, 0,
    "the critical-line figure marked a zero, which is the claim it exists to withhold");

  const objects = BINDING.CRITICAL_LINE.objects;
  assert.ok(objects.includes("CRITICAL_STRIP"), "the strip the question lives in is not drawn");
  assert.ok(objects.includes("CRITICAL_LINE"));
  assert.ok(!objects.some((o) => /ZERO/.test(o)), "the critical-line scene includes a zero set");
});

test("a zero set claims that zeros exist, and no line for them", () => {
  const trace = traceRepresentation("ZERO_SET");
  assert.equal(trace.stage, STAGE.DRAWN);
  assert.ok((trace.svg.match(/<circle /g) || []).length > 0, "no zero was marked at all");
  // No critical line, no curve: the source said a zero set exists, not where.
  assert.ok(!BINDING.ZERO_SET.objects.includes("CRITICAL_LINE"));
  assert.ok(!BINDING.ZERO_SET.objects.includes("GENERAL_CURVE"));
});

test("the manifold figure illustrates simple connectedness and says it is not a proof", () => {
  const trace = traceRepresentation("MANIFOLD");
  assert.equal(trace.stage, STAGE.DRAWN);
  assert.match(BINDING.MANIFOLD.note, /does not establish it/,
    "the manifold binding claims more than one contracting loop can show");
});

/**
 * The capability table the page reads must agree with what the pipeline draws.
 *
 * It was hand-maintained, and a hand-maintained capability claim can be wrong
 * in both directions without anyone noticing: it reported NOT_IMPLEMENTED for
 * six representations the pipeline already drew, and nothing would have
 * caught it reporting AVAILABLE for one that had stopped.
 *
 * The table is generated and committed, because Core is a plain script in the
 * page and the pipeline is ESM. This file is the guard that makes the
 * generated copy trustworthy: it recomputes and compares.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { computeCapabilities } from "./scripts/generate-renderer-capabilities.mjs";
import { BINDING, UNBOUND_REASON } from "./pcs-representation-binding.js";
import { traceRepresentation, STAGE } from "./pcs-figure-pipeline.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");

test("the committed table matches what the pipeline draws right now", () => {
  const { capabilities } = computeCapabilities();
  assert.deepEqual(
    Core.MATHEMATICAL_RENDERER_CAPABILITIES,
    Object.freeze({ ...capabilities }),
    "run scripts/generate-renderer-capabilities.mjs — the page is claiming capabilities the pipeline does not have, or hiding ones it does",
  );
});

test("the committed reasons match too", () => {
  const { reasons } = computeCapabilities();
  assert.deepEqual(Core.MATHEMATICAL_RENDERER_REASONS, Object.freeze({ ...reasons }));
});

test("every AVAILABLE term really produces a figure, or is drawn by another renderer", () => {
  for (const [term, status] of Object.entries(Core.MATHEMATICAL_RENDERER_CAPABILITIES)) {
    if (status !== "AVAILABLE") continue;
    const trace = traceRepresentation(term);
    if (trace.stage === STAGE.DRAWN) {
      assert.ok(trace.svg, `${term} is AVAILABLE and produced no picture`);
      continue;
    }
    assert.equal(
      BINDING[term].reason, UNBOUND_REASON.DRAWN_BY_ANOTHER_RENDERER,
      `${term} is AVAILABLE, does not draw, and does not say which renderer draws it`,
    );
  }
});

test("no term is NOT_IMPLEMENTED without a reason", () => {
  for (const [term, status] of Object.entries(Core.MATHEMATICAL_RENDERER_CAPABILITIES)) {
    if (status === "AVAILABLE") continue;
    assert.ok(Core.MATHEMATICAL_RENDERER_REASONS[term],
      `${term} is unimplemented and does not say why, which is the single word this work replaced`);
  }
});

test("an unknown term is distinguishable from a considered one", () => {
  // The defect this prevents: the table held SET_GEOMETRY, the analyser emits
  // SET, and the lookup answered a term it had never heard of with the same
  // word it uses for terms it has weighed.
  assert.equal(Core.mathematicalRendererCapability("NOT_A_REAL_TERM"), "NOT_IMPLEMENTED");
  assert.equal(Core.mathematicalRendererReason("NOT_A_REAL_TERM"), "NOT_IN_BINDING_TABLE");

  assert.equal(Core.mathematicalRendererCapability("HILBERT_SPACE"), "NOT_IMPLEMENTED");
  assert.equal(Core.mathematicalRendererReason("HILBERT_SPACE"), UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT);

  assert.notEqual(
    Core.mathematicalRendererReason("NOT_A_REAL_TERM"),
    Core.mathematicalRendererReason("HILBERT_SPACE"),
  );
});

test("a drawable term reports no reason", () => {
  assert.equal(Core.mathematicalRendererCapability("CRITICAL_LINE"), "AVAILABLE");
  assert.equal(Core.mathematicalRendererReason("CRITICAL_LINE"), null);
});

test("the table is no longer the two entries it was", () => {
  const available = Object.entries(Core.MATHEMATICAL_RENDERER_CAPABILITIES)
    .filter(([, v]) => v === "AVAILABLE").map(([k]) => k);
  // GRAPH and NETWORK were the only two before the pipeline existed. This is
  // not a threshold to tune upward: it fails if the count returns to those
  // two, which would mean the generated table lost its source.
  assert.ok(available.length > 2, `only ${available.join(", ")} are available`);
  for (const term of ["VECTOR_FIELD", "CRITICAL_LINE", "MANIFOLD", "ORBIT", "CURVE", "ZERO_SET"]) {
    assert.ok(available.includes(term), `${term} draws and the page still says it does not`);
  }
});

test("the page's runtime asks for the reason", () => {
  // The runtime is not executed by any test here, so this is a source
  // assertion pinned to the call rather than to wording around it.
  const runtime = require("node:fs").readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "research-workspace-runtime.js"), "utf8",
  );
  assert.match(runtime, /Core\.mathematicalRendererReason\(/,
    "the profile panel shows a status without the reason behind it");
});

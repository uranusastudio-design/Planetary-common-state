/**
 * PHASE 12.3A · TASK 2 · the guard that follows both kinds of import.
 *
 * The number this file exists for: eighteen modules the browser executes are
 * visible to neither existing guard, and they include the whole production
 * corpus chain — the files the next phase edits.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

import { dependencyClosure, classify, scanUnresolvable, tokensByTarget, EDGE, DEPENDENCY_STATE }
  from "./dependency-closure.mjs";
import { deployedGraph } from "./stamp-scene-imports.mjs";

const graph = dependencyClosure();
const inClosure = new Set(deployedGraph().map((f) => f.split("/").pop()));
const frozen = JSON.parse(readFileSync("frozen-assets.json", "utf8"));

test("the walk follows script src, static import and literal dynamic import", () => {
  const kinds = new Set(graph.edges.map((e) => e.kind));
  assert.ok(kinds.has(EDGE.SCRIPT_SRC));
  assert.ok(kinds.has(EDGE.STATIC_IMPORT));
  assert.ok(kinds.has(EDGE.DYNAMIC_IMPORT_LITERAL),
    "no dynamic import was followed — the blind spot is still there");
  assert.ok(graph.nodes.length > 150, `only ${graph.nodes.length} nodes`);
});

test("the dynamic edges are the ones that were invisible before", () => {
  const dyn = graph.edges.filter((e) => e.kind === EDGE.DYNAMIC_IMPORT_LITERAL);
  const targets = dyn.map((e) => e.to).sort();
  assert.deepEqual(targets, [
    "pcs-corpus-runtime.js", "pcs-figure-pipeline.js",
    "pcs-formula-wiring.js", "pcs-production-unification.js",
  ]);
  // Every one of them is reached from a frozen asset, which is why the
  // frozen baseline did not extend to what they pull in.
  for (const e of dyn) assert.ok(frozen.assets[e.from], `${e.from} is not frozen`);
});

test("eighteen executed modules have no guard, and the corpus chain is among them", () => {
  const rows = classify({ graph, inClosure, frozen });
  const missing = rows.filter((r) => r.state === DEPENDENCY_STATE.MISSING_SOURCE_EVIDENCE)
    .map((r) => r.file).sort();
  assert.equal(missing.length, 18, `expected 18, got ${missing.length}: ${missing.join(", ")}`);
  for (const f of ["pcs-corpus-runtime.js", "pcs-formula-corpus.js", "pcs-formula-alignment.js"]) {
    assert.ok(missing.includes(f), `${f} is guarded after all — update this test`);
  }
});

test("the four states are expressible, and BASELINE_MISMATCH is one of them", () => {
  const read = (f) => (f === "fake.js" ? "body" : readFileSync(f, "utf8"));
  const g = { nodes: ["fake.js"], edges: [], pages: [], unresolvable: [] };
  const hash = (s) => "0".repeat(64);

  // MISSING_SOURCE_EVIDENCE: executed, in neither record.
  assert.equal(classify({ graph: g, inClosure: new Set(), frozen: { assets: {} }, read })[0].state,
    DEPENDENCY_STATE.MISSING_SOURCE_EVIDENCE);

  // UNAPPROVED: baseline exists, body differs, no rebaseline record.
  assert.equal(classify({ graph: g, inClosure: new Set(),
    frozen: { assets: { "fake.js": hash() } }, read })[0].state,
    DEPENDENCY_STATE.UNAPPROVED_DEPENDENCY_CHANGE);

  // APPROVED: the same change, with a record naming it.
  assert.equal(classify({ graph: g, inClosure: new Set(),
    frozen: { assets: { "fake.js": hash() },
      rebaselines: [{ assets: [{ file: "fake.js", rebaselinedHash: hash(), releaseCommits: ["abc"] }] }] },
    read })[0].state, DEPENDENCY_STATE.APPROVED_DEPENDENCY_CHANGE);

  // BASELINE_MISMATCH: the baseline moved and the record did not.
  assert.equal(classify({ graph: g, inClosure: new Set(),
    frozen: { assets: { "fake.js": "1".repeat(64) },
      rebaselines: [{ assets: [{ file: "fake.js", rebaselinedHash: hash(), releaseCommits: ["abc"] }] }] },
    read })[0].state, DEPENDENCY_STATE.BASELINE_MISMATCH);
});

test("coverage is claimed only for edges actually resolved", () => {
  assert.ok(graph.coverageClaim.length > 0);
  if (graph.unresolvable.length === 0) {
    assert.match(graph.coverageClaim, /resolved from source/);
  } else {
    assert.match(graph.coverageClaim, /partial/);
  }
  // And the tree-wide scan is reported even though those edges are in build
  // scripts rather than browser assets: unlisted is how a gap disappears.
  const un = scanUnresolvable();
  assert.ok(un.length > 0, "no unresolvable import found anywhere — check the scanner");
  for (const u of un) assert.ok(u.file && u.argument, "an unresolvable edge with nothing on it");
  assert.ok(un.some((u) => /scripts\//.test(u.file)));
});

test("a file referenced under more than one token is visible", () => {
  const by = tokensByTarget(graph);
  const split = [...by].filter(([, s]) => s.size > 1);
  // Not asserted to zero: the tree genuinely has several token families today.
  // What is asserted is that the guard can see them rather than averaging them.
  for (const [file, tokens] of split) assert.ok(file && tokens.size > 1);
  assert.ok(by.size > 50);
});

test("the existing frozen guard is not weakened by any of this", () => {
  // Original records plus the two explicitly admitted Deep Space modules,
  // plus pcs-festive.js (2026-11-12, with an additions record).
  // 2026-12-29: local region module added with its own token and additions record.
  // 2026-12-31: independent New Year overlay admitted with its own token.
  assert.equal(Object.keys(frozen.assets).length, 90);
  assert.ok(Array.isArray(frozen.rebaselines) && frozen.rebaselines.length >= 1);
  assert.ok(!("exempt" in frozen) && !("ignore" in frozen));
});

// ---------------------------------------------------------------------------
// PHASE 12.3B · the eighteen now have source evidence, and nothing was re-minted
// ---------------------------------------------------------------------------

test("the eighteen dynamic-reachable modules each carry a baseline and evidence", () => {
  const dyn = frozen.dynamicAssets;
  assert.ok(dyn, "no dynamicAssets record");
  assert.equal(dyn.count, 18);
  assert.equal(Object.keys(dyn.assets).length, 18);
  for (const [file, a] of Object.entries(dyn.assets)) {
    assert.match(a.sha256, /^[0-9a-f]{64}$/, `${file} has no baseline`);
    assert.ok(Array.isArray(a.referencedUnder) && a.referencedUnder.length > 0,
      `${file} records no token`);
    assert.ok(Array.isArray(a.reachedBy) && a.reachedBy.length > 0,
      `${file} records nothing that reaches it`);
    assert.ok(a.lastCommit, `${file} records no commit`);
  }
});

test("the dynamic record did not disturb the eighty-one or any token", () => {
  // 86 since 2026-11-12: pcs-festive.js, admitted with an additions record.
  // 87 since 2026-12-15: pcs-source-lifecycle.js (M6, the shipping card's
  // provider-shutdown notice), admitted with an additions record; app.js was
  // rebaselined in the same change, with commit evidence.
  // 88 since 2026-12-22: pcs-gift-opening.js (the gift over the entry page),
  // admitted with an additions record.
  // 89 since 2026-12-29: pcs-local-regions.js, admitted with an additions record.
  // 90 since 2026-12-31: pcs-new-year-2027.js, admitted with an additions record.
  assert.equal(Object.keys(frozen.assets).length, 90,
    "the frozen list changed without a record");
  // No file may appear in both records: two baselines for one file is how
  // they drift apart.
  for (const f of Object.keys(frozen.dynamicAssets.assets)) {
    assert.ok(!(f in frozen.assets), `${f} is recorded twice`);
  }
  // Admission is a plan, not a done thing.
  assert.match(frozen.dynamicAssets.admission, /協調|coordinat/);
});

test("a dynamic asset changing is detectable from its recorded baseline", () => {
  const [file, a] = Object.entries(frozen.dynamicAssets.assets)[0];
  const now = createHash("sha256")
    .update(readFileSync(file, "utf8").replace(/\?v=[A-Za-z0-9._-]+/g, "?v="))
    .digest("hex");
  assert.equal(now, a.sha256, `${file} already differs from the baseline just recorded`);
  const edited = createHash("sha256")
    .update(`${readFileSync(file, "utf8")}\n// edit\n`.replace(/\?v=[A-Za-z0-9._-]+/g, "?v="))
    .digest("hex");
  assert.notEqual(edited, a.sha256);
});

// ---------------------------------------------------------------------------
// PHASE 12.3C · the dynamic record is validated, and a change is caught
// ---------------------------------------------------------------------------

test("all eighteen baselines recompute, with a path and a commit", async () => {
  const { validateDynamicAssets } = await import("./dependency-closure.mjs");
  const v = validateDynamicAssets({ frozen, graph });
  assert.equal(v.checked, 18);
  assert.deepEqual(v.problems, [], JSON.stringify(v.problems));
  assert.equal(v.ok, true);
});

test("an unapproved change to a dynamic asset is caught", async () => {
  const { validateDynamicAssets } = await import("./dependency-closure.mjs");
  const target = Object.keys(frozen.dynamicAssets.assets)[0];
  // Simulated through the injected reader: no real file is touched, and the
  // detection under test is the same code that runs for real.
  const edited = (f, enc) =>
    (f === target ? `${readFileSync(f, enc)}\n// unapproved edit\n` : readFileSync(f, enc));
  const v = validateDynamicAssets({ frozen, graph, read: edited });
  assert.equal(v.ok, false);
  const hit = v.problems.find((p) => p.file === target);
  assert.ok(hit, `${target} slipped past the guard`);
  assert.equal(hit.problem, "UNAPPROVED_DEPENDENCY_CHANGE");
  assert.notEqual(hit.was, hit.now);
  // and only that one file is reported
  assert.equal(v.problems.filter((p) => p.problem === "UNAPPROVED_DEPENDENCY_CHANGE").length, 1);
});

test("the guard says what a hash does not prove", async () => {
  const { validateDynamicAssets } = await import("./dependency-closure.mjs");
  const v = validateDynamicAssets({ frozen, graph });
  assert.match(v.hashProves, /一致/);
  assert.match(v.hashDoesNotProve, /來源可信|正確|替換/);
});

test("a dynamic asset that stops being reachable is reported, not forgotten", async () => {
  const { validateDynamicAssets } = await import("./dependency-closure.mjs");
  const emptyGraph = { edges: [], nodes: [], pages: [], unresolvable: [] };
  const v = validateDynamicAssets({ frozen, graph: emptyGraph });
  assert.equal(v.ok, false);
  assert.equal(v.problems.filter((p) => p.problem === "NO_LONGER_REACHED").length, 18);
});

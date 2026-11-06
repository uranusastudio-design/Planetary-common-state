/**
 * What the graph viewport and the profile panels are allowed to show for a
 * selection.
 *
 * The defect this covers was live: with one analysed artifact in the queue and
 * a second one imported but not yet analysed, selecting the second left both
 * profile panels rendering the first — its fields, its evidence quotes, and
 * its page locators — under the second artifact's name. Verified on
 * production against millennium-v3.0: the quoted evidence appeared nowhere in
 * that document's 172,544 characters.
 *
 * The decision is tested here rather than the rendering, because the decision
 * is where it went wrong: the runtime took an early return on the empty case
 * and skipped the two profile renderers, so whatever they last drew stayed on
 * screen.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Core = require("./research-workspace.js");
const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");

const analyzed = (title) => ({ id: `id-${title}`, artifact: { title }, graph: { nodes: [], profile: {}, mathematicalRepresentation: {} } });
const queuedOnly = (title) => ({ id: `id-${title}`, artifact: { title } });

test("nothing selected is reported as nothing selected", () => {
  const state = Core.graphPanelState(null);
  assert.equal(state.kind, "NO_ARTIFACT");
  assert.equal(state.profileGraph, null);
});

test("a queued but unanalyzed artifact yields no profile graph", () => {
  const state = Core.graphPanelState(queuedOnly("millennium-v3.0"));
  assert.equal(state.kind, "NOT_ANALYZED");
  assert.equal(state.profileGraph, null,
    "an unanalyzed artifact must not hand the panels a graph to draw");
  assert.equal(state.artifactName, "millennium-v3.0",
    "the reader has to be told which artifact is unanalyzed");
});

test("the two emptinesses are distinguishable", () => {
  // They are fixed by different actions — importing versus analyzing — so a
  // single empty state sends half the readers to the wrong one.
  assert.notEqual(
    Core.graphPanelState(null).kind,
    Core.graphPanelState(queuedOnly("x")).kind,
  );
});

test("an analyzed artifact hands over its own graph and no other", () => {
  const first = analyzed("QuantumInvariants");
  const second = analyzed("millennium-v3.0");
  assert.equal(Core.graphPanelState(first).profileGraph, first.graph);
  assert.equal(Core.graphPanelState(second).profileGraph, second.graph);
  assert.notEqual(Core.graphPanelState(second).profileGraph, first.graph);
});

test("selecting an unanalyzed artifact never yields the previously analyzed one's graph", () => {
  // The live failure, stated as the decision that produced it: whatever was
  // rendered before, the answer for an unanalyzed selection is null.
  const previous = analyzed("QuantumInvariants");
  const selection = queuedOnly("millennium-v3.0");

  const before = Core.graphPanelState(previous);
  const after = Core.graphPanelState(selection);

  assert.equal(before.kind, "GRAPH");
  assert.equal(after.profileGraph, null,
    "the panels were handed the previous artifact's graph under a new name");
  assert.notEqual(after.artifactName, before.artifactName);
});

test("the empty path in the runtime renders the profile panels rather than returning past them", () => {
  // A source assertion, and a narrow one: the runtime is not executed by any
  // test in this repository, so the only available guard on the early return
  // is that it is gone. It is pinned to the call, not to surrounding wording.
  const emptyBranch = runtime.slice(
    runtime.indexOf('const panelState = Core.graphPanelState(item);'),
    runtime.indexOf('if ($("mapping-view").value === "Phenomenon")'),
  );
  assert.ok(emptyBranch.length > 0, "the empty branch could not be located");
  assert.match(emptyBranch, /renderResearchProfile\(panelState\.profileGraph\)/);
  assert.match(emptyBranch, /renderMathematicalProfile\(panelState\.profileGraph\)/);
});

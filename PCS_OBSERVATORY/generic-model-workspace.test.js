const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Workspace = require("./generic-model-workspace.js");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
const secondary = fs.readFileSync(path.join(__dirname, "pcs-generic-model-space.js"), "utf8");

test("PIN and UNPIN transition without changing scientific state", () => {
  assert.equal(Workspace.transitionWorkspace("EMBEDDED", "PIN"), "PINNED");
  assert.equal(Workspace.transitionWorkspace("PINNED", "PIN"), "EMBEDDED");
});

test("MAXIMIZE and RESTORE return to embedded or pinned origin", () => {
  assert.equal(Workspace.transitionWorkspace("EMBEDDED", "MAXIMIZE"), "MAXIMIZED");
  assert.equal(Workspace.transitionWorkspace("MAXIMIZED", "RESTORE", "EMBEDDED"), "EMBEDDED");
  assert.equal(Workspace.transitionWorkspace("MAXIMIZED", "RESTORE", "PINNED"), "PINNED");
  assert.equal(Workspace.transitionWorkspace("POPOUT", "MAXIMIZE"), "MAXIMIZED");
  assert.equal(Workspace.transitionWorkspace("MAXIMIZED", "RESTORE", "POPOUT"), "POPOUT");
});

test("canvas bounds reflow to the actual viewport instead of CSS scaling an old canvas", () => {
  assert.deepEqual(Workspace.calculateCanvasBounds(1920, 900), { width: 1920, height: 900 });
  assert.deepEqual(Workspace.calculateCanvasBounds(390, 520), { width: 390, height: 520 });
  assert.notDeepEqual(Workspace.calculateCanvasBounds(900, 600), Workspace.calculateCanvasBounds(1440, 900));
});

test("comparison allocates two independent enlarged regions", () => {
  const desktop = Workspace.comparisonRegions(1600, 800);
  assert.equal(desktop.length, 2);
  assert.ok(desktop[0].width > 700 && desktop[1].width > 700);
  assert.ok(desktop[1].x > desktop[0].x + desktop[0].width);
  assert.equal(desktop[0].height, 800);
});

test("workspace snapshot preserves artifact, comparison, view, layout, node and evidence", () => {
  const state = { selectedId: "a", compareTargetId: "b", comparison: {}, selectedPhenomena: { a: "p" }, selectedNodes: { a: "n" }, linkedEvidenceKeys: ["e"], workspaceMode: "PINNED" };
  const snapshot = Workspace.snapshot(state, { view: "Comparison", layout: "FLOW", layer: "equation" });
  assert.equal(snapshot.selectedId, "a"); assert.equal(snapshot.compareTargetId, "b"); assert.equal(snapshot.view, "Comparison"); assert.equal(snapshot.layout, "FLOW");
  assert.equal(snapshot.selectedNodes.a, "n"); assert.deepEqual(snapshot.linkedEvidenceKeys, ["e"]); assert.equal(snapshot.comparisonActive, true);
});

test("incoming synchronized state cannot select an unknown artifact", () => {
  const current = { selectedId: "a", compareTargetId: "b", selectedNodes: {}, selectedPhenomena: {}, linkedEvidenceKeys: [] };
  const incoming = { schema_version: Workspace.WORKSPACE_SCHEMA, selectedId: "missing", compareTargetId: "b", selectedNodes: { b: "node-b" }, linkedEvidenceKeys: ["ev"] };
  const merged = Workspace.mergeSnapshot(current, incoming, ["a", "b"]);
  assert.equal(merged.selectedId, "a"); assert.equal(merged.compareTargetId, "b"); assert.equal(merged.selectedNodes.b, "node-b"); assert.deepEqual(merged.linkedEvidenceKeys, ["ev"]);
});

test("viewport transitions leave profile, graph, phenomenon, and evidence fingerprints identical", () => {
  const item = { artifact: { id: "a" }, graph: { profile: { object: "x" }, mathematicalRepresentation: { primary: "PLANE" }, phenomena: [{ id: "p" }], nodes: [{ id: "n" }], edges: [{ id: "e" }], evidence: [{ id: "v" }] } };
  const before = Workspace.scientificFingerprint(item);
  for (const action of ["PIN", "MAXIMIZE", "RESTORE", "PIN"]) Workspace.transitionWorkspace("EMBEDDED", action, "EMBEDDED");
  assert.equal(Workspace.scientificFingerprint(item), before);
});

test("real popout, BroadcastChannel, resize observer, FIT, and Escape are production-wired", () => {
  for (const id of ["mapping-pin", "mapping-popout", "mapping-maximize", "mapping-fit"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(runtime, /new URL\("\.\/generic-model-space\.html", window\.location\.href\)/);
  assert.match(runtime, /window\.open\(url\.href, "pcs-generic-model-space"/);
  assert.match(runtime, /new BroadcastChannel\(WORKSPACE_CHANNEL\)/);
  assert.match(runtime, /new ResizeObserver/);
  assert.match(runtime, /event\.key === "Escape" && state\.workspaceMode === "MAXIMIZED"/);
  assert.match(runtime, /function fitWorkspace\(render\)/);
});

test("popout close and reopen preserve the main queue rather than clearing it", () => {
  assert.match(runtime, /popoutWindow = null; setStatus\("POPOUT CLOSED — main workspace preserved\."\)/);
  assert.match(runtime, /if \(popoutWindow && !popoutWindow\.closed\)/);
  assert.doesNotMatch(runtime, /openPopoutWorkspace[\s\S]{0,1200}(?:store\.clear|state\.items\s*=\s*\[\])/);
});

test("listener and observer ownership is singular and cleanup is explicit", () => {
  assert.equal((runtime.match(/new ResizeObserver/g) || []).length, 1);
  assert.equal((runtime.match(/new BroadcastChannel/g) || []).length, 1);
  assert.match(runtime, /viewportObserver\?\.disconnect\(\)/);
  assert.match(runtime, /workspaceChannel\?\.close\(\)/);
});

test("mobile dedicated workspace avoids a tiny draggable desktop window", () => {
  assert.match(css, /@media \(max-width: 620px\)[\s\S]*\.panel\.model-mapping-panel\.is-pinned,[\s\S]*inset:\s*0/s);
  assert.match(css, /#mapping-popout\s*\{\s*display:\s*none/);
  assert.match(css, /touch-action:\s*none/);
});

test("dedicated popout shows Model Space as a direct workspace instead of the dashboard", () => {
  const popout = fs.readFileSync(path.join(__dirname, "generic-model-space.html"), "utf8");
  assert.doesNotMatch(popout, /Cesium|app\.js|deep-space\.js/);
  assert.match(popout, /research-workspace-runtime\.js/);
  assert.match(runtime, /document\.body\.append\(panel\)/);
  assert.match(css, /body\.generic-model-space-popout\s*>\s*:not\(\.model-mapping-panel\)\s*\{\s*display:\s*none\s*!important/);
});

test("secondary production mode uses the authoritative artifact and never demo fallback", () => {
  assert.equal(Workspace.deriveSecondaryMode({ hasProductionArtifact: true, artifactId: "paper-1" }), "PRODUCTION");
  assert.equal(Workspace.deriveSecondaryMode(null), "DEMO");
  assert.match(secondary, /if \(productionMode\) \{[\s\S]*renderProductionView\(\)/);
  assert.match(secondary, /NO DEMO FALLBACK · NO SECOND ANALYSIS/);
});

test("production view availability consumes unified S3 and S4 shapes", () => {
  const graph = { nodes: [{ id: "n" }], edges: [], phenomena: [{ phenomenon_id: "p", schema_version: "pcs-phenomenon-profile-v2" }], behaviors: [{ behavior_id: "b", schema_version: "pcs-dynamic-behavior-profile-v1" }], mathematicalRepresentation: { primary_representation: { value: "NETWORK" }, representation_candidates: [] } };
  assert.equal(Workspace.secondaryViewAvailability("STRUCTURE", graph).available, true);
  assert.equal(Workspace.secondaryViewAvailability("MATHEMATICAL", graph).available, true);
  assert.equal(Workspace.secondaryViewAvailability("PHENOMENON", graph).available, true);
  assert.deepEqual(Workspace.secondaryViewAvailability("PHENOMENON", graph), { available: true, reason: null, schema: "pcs-phenomenon-profile-v2" });
  assert.deepEqual(Workspace.secondaryViewAvailability("BEHAVIOR", graph), { available: true, reason: null, schema: "pcs-dynamic-behavior-profile-v1" });
});

test("secondary integrated view consumes the same production model", () => {
  const graph={integratedVisualModel:{schema_version:"pcs-integrated-visual-model-v1",status:"PARTIAL"}};
  assert.deepEqual(Workspace.secondaryViewAvailability("INTEGRATED",graph),{available:true,reason:null,schema:"pcs-integrated-visual-model-v1",status:"PARTIAL"});
  assert.match(secondary,/SELECT_S6_COMPONENT/);
  assert.match(runtime,/SELECT_S6_COMPONENT/);
  assert.match(runtime,/VISUAL SOURCE/);
  assert.match(runtime,/if\(!node&&!evidence\)return/);
});

test("secondary signature view consumes S7 without rerunning scientific analysis", () => {
  const graph={phenomenonSignature:{schema_version:"pcs-phenomenon-signature-v1",status:"PARTIAL"}};
  assert.deepEqual(Workspace.secondaryViewAvailability("SIGNATURE",graph),{available:true,reason:null,schema:"pcs-phenomenon-signature-v1",status:"PARTIAL"});
  assert.match(secondary,/createPhenomenonSignatureView/);
  assert.match(secondary,/SELECT_S7_EVIDENCE/);
  assert.doesNotMatch(secondary,/renderProductionSignature[\s\S]{0,500}buildPhenomenonProfilesV2/);
});

test("secondary FIND view consumes S8 candidates without validation", () => {
  const graph={findInPcs:{schema_version:"pcs-find-in-pcs-v1",status:"NO_CANDIDATES"}};
  assert.deepEqual(Workspace.secondaryViewAvailability("FIND",graph),{available:true,reason:null,schema:"pcs-find-in-pcs-v1",status:"NO_CANDIDATES"});
  assert.match(secondary,/createFindInPcsView/);
  assert.match(secondary,/SELECT_S8_CANDIDATE/);
  assert.match(runtime,/VALIDATION":"NOT PERFORMED"/);
  assert.doesNotMatch(secondary,/renderProductionFind[\s\S]{0,500}(?:buildPhenomenon|buildDynamic|buildIntegrated|buildPhenomenonSignature|findInPcsV1)/);
});
test("secondary MATCHING view consumes S9 without recomputing upstream stages", () => {
  const graph={observationMatching:{schema_version:"pcs-observation-matching-v1",status:"NO_CANDIDATE"}};
  assert.deepEqual(Workspace.secondaryViewAvailability("MATCHING",graph),{available:true,reason:null,schema:"pcs-observation-matching-v1",status:"NO_CANDIDATE"});
  assert.match(secondary,/createObservationMatchingView/);
  assert.doesNotMatch(secondary,/renderProductionMatching[\s\S]{0,500}(?:buildPhenomenon|buildDynamic|buildIntegrated|buildPhenomenonSignature|findInPcsV1|buildObservationMatchingV1)/);
});

test("secondary behavior map selection shares evidence context without recomputing S4", () => {
  assert.match(secondary,/createBehaviorMapView/);
  assert.match(secondary,/SELECT_S4_BEHAVIOR/);
  assert.match(runtime,/SELECT_S4_BEHAVIOR/);
  assert.doesNotMatch(secondary,/renderProductionBehaviors[\s\S]{0,500}buildDynamicBehaviorProfilesV1/);
});

test("shared artifact and selection bridge reuses one channel without parsing", () => {
  assert.match(runtime, /availableArtifacts: state\.items\.map/);
  assert.match(runtime, /message\.type === "SELECT_ARTIFACT"/);
  assert.match(runtime, /message\.type === "SELECT_NODE"/);
  assert.match(secondary, /const SYNC_CHANNEL = "pcs-generic-model-space-v1"/);
  assert.doesNotMatch(secondary, /readPaperFile|buildResearchGraph|pdfjsLib/);
});

test("secondary placement and local presentation state are independent", () => {
  assert.match(secondary, /primaryPanel\.after\(section\)/);
  assert.match(secondary, /SYNCHRONIZED ANALYSIS VIEW/);
  assert.match(secondary, /SAME ARTIFACT · INDEPENDENT VIEW/);
  assert.match(secondary, /restoreShellMode/);
  assert.doesNotMatch(secondary, /productionState\.(?:camera|zoom|pan|orbit)\s*=/);
});

test("secondary popout remains a scientific-state consumer", () => {
  assert.match(runtime, /IS_SCIENTIFIC_AUTHORITY = !IS_POPOUT && !IS_SECONDARY_POPOUT/);
  assert.match(secondary, /workspace", "secondary-model-space"/);
  assert.match(secondary, /REQUEST_SCIENTIFIC_STATE/);
});

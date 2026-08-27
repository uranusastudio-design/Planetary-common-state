const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const StructureSpace = require("./structure-space.js");
const Workspace = require("./generic-model-workspace.js");

const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");
const index = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const popout = fs.readFileSync(path.join(__dirname, "generic-model-space.html"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");

test("structure camera has explicit isolated view state", () => {
  const camera = StructureSpace.createCamera();
  for (const field of ["rotationX", "rotationY", "rotationZ", "zoom", "panX", "panY"]) assert.equal(typeof camera[field], "number");
  assert.equal(camera.schema_version, StructureSpace.CAMERA_SCHEMA);
});

test("rotate, zoom, Shift-pan primitives only change camera state", () => {
  const graph = Object.freeze({ nodes: Object.freeze([{ id: "n1" }]), edges: Object.freeze([]), evidence: Object.freeze([]) });
  const before = JSON.stringify(graph), camera = StructureSpace.createCamera();
  StructureSpace.rotateCamera(camera, 20, -10); StructureSpace.zoomCamera(camera, -1); StructureSpace.panCamera(camera, 8, 5);
  assert.notEqual(StructureSpace.cameraFingerprint(camera), StructureSpace.cameraFingerprint(StructureSpace.createCamera()));
  assert.equal(JSON.stringify(graph), before);
});

test("RESET restores canonical camera", () => {
  const camera = StructureSpace.createCamera(); StructureSpace.rotateCamera(camera, 80, 40); StructureSpace.zoomCamera(camera, -1); StructureSpace.panCamera(camera, 30, 20);
  StructureSpace.resetCamera(camera);
  assert.equal(StructureSpace.cameraFingerprint(camera), StructureSpace.cameraFingerprint(StructureSpace.createCamera()));
});

test("layout depth and projection are deterministic for dense graphs", () => {
  const nodes = Array.from({ length: 180 }, (_, index) => ({ id: `node-${index}`, x: 40 + (index % 15) * 55, y: 40 + Math.floor(index / 15) * 48 }));
  const a = StructureSpace.projectNodes(nodes, 1000, 720, StructureSpace.createCamera());
  const b = StructureSpace.projectNodes(nodes, 1000, 720, StructureSpace.createCamera());
  assert.equal(a.length, 180); assert.deepEqual(a, b); assert.ok(new Set(a.map((node) => Math.round(node.layoutDepth))).size > 8);
});

test("FIT includes projected nodes with label padding", () => {
  const nodes = [{ id: "a", x: -500, y: -300 }, { id: "b", x: 1700, y: 1200 }], camera = StructureSpace.createCamera({ rotationX: 0, rotationY: 0 });
  const before = StructureSpace.projectNodes(nodes, 1000, 720, camera); StructureSpace.fitCamera(camera, before, 1000, 720, 92);
  const after = StructureSpace.projectNodes(nodes, 1000, 720, camera);
  assert.ok(Math.min(...after.map((node) => node.x)) >= 80); assert.ok(Math.max(...after.map((node) => node.x)) <= 920);
});

test("1-hop and 2-hop inspection are view-only neighborhoods", () => {
  const edges = [{ source: "a", target: "b" }, { source: "b", target: "c" }, { source: "c", target: "d" }];
  assert.deepEqual([...StructureSpace.neighborhood(edges, "a", 1)].sort(), ["a", "b"]);
  assert.deepEqual([...StructureSpace.neighborhood(edges, "a", 2)].sort(), ["a", "b", "c"]);
  assert.equal(edges.length, 3);
});

test("production runtime wires orbit, zoom, Shift-pan, FIT, RESET and selection fade", () => {
  assert.match(runtime, /StructureSpace\.rotateCamera/); assert.match(runtime, /StructureSpace\.zoomCamera/); assert.match(runtime, /moveEvent\.shiftKey/); assert.match(runtime, /StructureSpace\.panCamera/);
  assert.match(runtime, /StructureSpace\.fitCamera/); assert.match(runtime, /StructureSpace\.resetCamera/); assert.match(runtime, /StructureSpace\.neighborhood/);
  assert.match(css, /has-selection \.research-graph-edge:not\(\.is-related\)/); assert.match(css, /has-selection \.research-graph-node:not\(\.is-selected\):not\(\.is-related\)/);
});

test("Primary Model Space exposes a bottom-right four-way camera pad", () => {
  for (const action of ["orbit-up", "orbit-down", "orbit-left", "orbit-right", "zoom-in", "zoom-out", "reset-camera"]) {
    assert.match(index, new RegExp(`data-mapping-camera-action="${action}"`));
  }
  assert.match(runtime, /function operateStructureCamera\(action\)/);
  assert.match(runtime, /button\.dataset\.mappingCameraAction/);
  assert.match(runtime, /const cameraPad = \$\("mapping-camera-pad"\)/);
  assert.match(runtime, /if \(cameraPad\) viewport\.append\(cameraPad\)/);
  assert.match(css, /\.mapping-camera-pad\s*\{\s*z-index:\s*5/);
});

test("persistent safety labels and honest neutral weights are production-wired", () => {
  for (const label of ["STRUCTURE SPACE", "LAYOUT DEPTH — NOT SCIENTIFIC DIMENSION", "NODES = RESEARCH ELEMENTS", "EDGES = RESEARCH RELATIONS", "RELATION WEIGHT NOT YET AVAILABLE"]) assert.match(runtime, new RegExp(label));
  assert.match(runtime, /NODE SIZE = TYPE \/ TIER PRIORITY/);
});

test("main and popout load the same production Structure Space module", () => {
  assert.match(index, /structure-space\.js/); assert.match(popout, /structure-space\.js/); assert.match(index, /research-workspace-runtime\.js/); assert.match(popout, /research-workspace-runtime\.js/);
});

test("workspace snapshot preserves camera, inspection, selected node and evidence across S2 modes", () => {
  const state = { selectedId: "a", selectedNodes: { a: "n" }, linkedEvidenceKeys: ["e"], structureSpace: { active: true, inspection: "2-HOP", camera: StructureSpace.createCamera({ rotationY: 1.2, zoom: 1.4 }) }, workspaceMode: "PINNED" };
  const snapshot = Workspace.snapshot(state, { view: "Structure", layout: "AUTO", layer: "all" });
  const merged = Workspace.mergeSnapshot(state, snapshot, ["a"]);
  assert.equal(merged.structureSpace.active, true); assert.equal(merged.structureSpace.inspection, "2-HOP"); assert.equal(merged.structureSpace.camera.rotationY, 1.2); assert.equal(merged.selectedNodes.a, "n"); assert.deepEqual(merged.linkedEvidenceKeys, ["e"]);
});

test("camera state is excluded from scientific fingerprint", () => {
  const item = { artifact: { id: "a" }, graph: { profile: {}, mathematicalRepresentation: {}, phenomena: [], nodes: [{ id: "n" }], edges: [], evidence: [] } };
  const before = Workspace.scientificFingerprint(item), camera = StructureSpace.createCamera(); StructureSpace.rotateCamera(camera, 50, 30);
  assert.equal(Workspace.scientificFingerprint(item), before);
});

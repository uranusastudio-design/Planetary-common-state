const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = name => fs.readFileSync(path.join(__dirname, name), "utf8");
const manager = read("deep-space.js");

test("focus uses measured usable viewport bounds and camera-scale fit", () => {
  assert.match(manager, /function usableViewportBounds\(\)/);
  assert.match(manager, /getBoundingClientRect\(\)/);
  assert.match(manager, /function viewportAdjustedCamera\(/);
  assert.match(manager, /CameraScale\.fitDistance\(\{radius,fovY,aspectRatio,margin\}\)/);
  assert.doesNotMatch(manager, /(?:focus|viewport)[\s\S]{0,80}(?:1920|390|\b320px\b)/i);
});

test("camera history is transactional and contains complete restore state", () => {
  for (const token of [
    "positionWC", "directionWC", "upWC", "rightWC", "transform",
    "frustum:frustumSnapshot()", "scaleName", "scaleIntent", "focusMode",
    "nearbySelected", "phase3Selected", "phase4Selected",
  ]) assert.ok(manager.includes(token), token);
  assert.match(manager, /const snapshot=cameraHistory\.at\(-1\)/);
  assert.match(manager, /if\(cameraHistory\.at\(-1\)\?\.id===snapshot\.id\)cameraHistory\.pop\(\)/);
  assert.match(manager, /cancel:\(\)=>\{if\(cameraFlight\?\.token===token\)cameraFlight=null/);
  assert.doesNotMatch(manager, /const snapshot=cameraHistory\.pop\(\)/);
});

test("blank-space clicks are non-destructive and gestures use device-aware movement tolerance", () => {
  assert.match(manager, /scene\.drillPick\(position,12,3,3\)/);
  assert.match(manager, /function selectablePick\(picked\)/);
  assert.match(manager, /if\(!selection\)\{cameraPerformance\.blankNoActions\+=1/);
  assert.doesNotMatch(manager, /if\(!selection\)\{const restored=restoreCameraHistory\(\)/);
  assert.match(manager, /moved\|\|pinchState\|\|performance\.now\(\)<suppressBlankUntil/);
  assert.match(manager, /PointerNavigation\.pointerMovementThreshold\(pointerType\)/);
  assert.match(manager, /event\.isPrimary===false\|\|event\.button!==0/);
  assert.match(manager, /handleSceneClick\(\{position:new Cesium\.Cartesian2\(event\.clientX-rect\.left,event\.clientY-rect\.top\)\}\)/);
  assert.match(manager, /data-ds-viewport-back/);
  assert.doesNotMatch(manager, /new Cesium\.ScreenSpaceEventHandler/);
});

test("mouse wheel, trackpad scroll, and pinch avoid GPU picking and interrupt flights cleanly", () => {
  assert.match(manager, /PointerNavigation\.viewPlaneAnchor/);
  assert.match(manager, /PointerNavigation\.wheelGesture\(wheelGestureState,event\)/);
  assert.match(manager, /mouseWheelEvents/);
  assert.match(manager, /trackpadScrollEvents/);
  assert.match(manager, /trackpadPinchEvents/);
  assert.match(manager, /interruptCameraFlight\("mobile-pinch"\)/);
  assert.match(manager, /viewer\.camera\.cancelFlight\(\)/);
  const navigation = manager.match(/function navigationAnchor\([\s\S]*?\n  \}/)?.[0] || "";
  assert.doesNotMatch(navigation, /scene\.pick|pickPosition|drillPick/);
});

test("camera hot path and lifecycle remain bounded", () => {
  const cosmicWeb = read("cosmic-web-layer.js");
  assert.match(cosmicWeb, /camera\.changed\.addEventListener\(\(\) => this\.updateLod\(false\)\)/);
  assert.match(cosmicWeb, /camera\.moveEnd\.addEventListener\(\(\) => this\.updateLod\(true\)\)/);
  assert.match(cosmicWeb, /this\.cameraMoveEndRemover\?\.\(\)/);
  assert.match(manager, /new ResizeObserver\(scheduleViewportResize\)/);
  assert.match(manager, /stopViewportResize\(\)/);
  assert.doesNotMatch(manager, /new Cesium\.Viewer|createElement\(["']canvas/);
});

test("human-facing controls expose visible guidance, grab feedback, and 44 px Back targets", () => {
  const css = read("deep-space.css");
  assert.match(manager, /data-ds-input-hint/);
  assert.match(manager, /data-ds-viewport-back/);
  assert.match(manager, /announcePointerHint\("blank",true\)/);
  assert.match(css, /deep-space-viewport-back\{[\s\S]*?min-height:2\.75rem/);
  assert.match(css, /deep-space-viewport canvas\{cursor:grab\}/);
  assert.match(css, /is-pointer-dragging canvas\{cursor:grabbing\}/);
  assert.match(css, /deep-space-input-hint/);
});

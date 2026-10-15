const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

const source=fs.readFileSync(`${__dirname}/pointer-anchored-navigation.js`,"utf8");
const manager=fs.readFileSync(`${__dirname}/deep-space.js`,"utf8");
const html=fs.readFileSync(`${__dirname}/index.html`,"utf8");
const window={};vm.runInNewContext(source,{window,Math,Number,Object});const navigation=window.PCSPointerAnchoredNavigation;

test("wheel and pinch input are bounded against uncontrolled scale jumps",()=>{
  assert.equal(navigation.wheelScale(-100000,"mouse-wheel"),navigation.WHEEL_PROFILES["mouse-wheel"].min);
  assert.equal(navigation.wheelScale(100000,"mouse-wheel"),navigation.WHEEL_PROFILES["mouse-wheel"].max);
  assert.equal(navigation.wheelScale(-100000,"trackpad-scroll"),navigation.WHEEL_PROFILES["trackpad-scroll"].min);
  assert.equal(navigation.wheelScale(100000,"trackpad-scroll"),navigation.WHEEL_PROFILES["trackpad-scroll"].max);
  assert.equal(navigation.pinchScale(100,100),1);
  assert.equal(navigation.pinchScale(100,1000),navigation.MIN_SCALE);
  assert.equal(navigation.pinchScale(1000,100),navigation.MAX_SCALE);
});

test("wheel input distinguishes mouse notches, trackpad scroll, and trackpad pinch",()=>{
  assert.equal(navigation.classifyWheelInput({deltaY:120,deltaMode:0,ctrlKey:false}),"mouse-wheel");
  assert.equal(navigation.classifyWheelInput({deltaY:3.25,deltaMode:0,ctrlKey:false}),"trackpad-scroll");
  assert.equal(navigation.classifyWheelInput({deltaY:1,deltaMode:0,ctrlKey:true}),"trackpad-pinch");
  assert.equal(navigation.classifyWheelInput({deltaY:3,deltaMode:1,ctrlKey:false}),"mouse-wheel");
});

test("trackpad momentum is attenuated while deliberate direction changes stay responsive",()=>{
  const first=navigation.wheelGesture(null,{deltaY:18,deltaMode:0,timeStamp:100});
  const inertia=navigation.wheelGesture(first.state,{deltaY:8,deltaMode:0,timeStamp:135});
  const reversal=navigation.wheelGesture(inertia.state,{deltaY:-8,deltaMode:0,timeStamp:160});
  assert.equal(first.inputType,"trackpad-scroll");
  assert.equal(inertia.attenuation,.55);
  assert.equal(reversal.attenuation,1);
  assert.ok(Math.abs(inertia.scale-1)<Math.abs(navigation.wheelScale(8,"trackpad-scroll")-1));
});

test("movement tolerance reflects pointer precision and gesture cooldown reflects momentum",()=>{
  assert.equal(navigation.pointerMovementThreshold("mouse"),5);
  assert.equal(navigation.pointerMovementThreshold("pen"),7);
  assert.equal(navigation.pointerMovementThreshold("touch"),10);
  assert.equal(navigation.gestureCooldown("mouse-wheel"),180);
  assert.equal(navigation.gestureCooldown("trackpad-scroll"),320);
  assert.equal(navigation.gestureCooldown("trackpad-pinch"),320);
});

test("anchored motion stays on the camera-anchor ray and respects surface clearance",()=>{
  const toward=navigation.anchoredPosition([0,0,10],[0,0,0],.5,3,100);
  const away=navigation.anchoredPosition([0,0,10],[0,0,0],2,3,12);
  assert.ok(Math.abs(toward.position[2]-7.8)<1e-12);
  assert.ok(Math.abs(toward.targetDistance-7.8)<1e-12);
  assert.deepEqual([...away.position],[0,0,12]);
  assert.equal(away.targetDistance,12);
  assert.equal(navigation.anchoredPosition([0,0,0],[0,0,0],1),null);
});

test("pointer ray intersects a stable camera-facing focus plane without a GPU pick",()=>{
  const center=navigation.viewPlaneAnchor([0,0,10],[0,0,-1],[0,0,0],[0,0,-1]);
  const pointer=navigation.viewPlaneAnchor([0,0,10],[.2,.1,-1],[0,0,0],[0,0,-1]);
  assert.deepEqual([...center],[0,0,0]);
  assert.deepEqual([...pointer],[2,1,0]);
  assert.equal(navigation.viewPlaneAnchor([0,0,10],[1,0,0],[0,0,0],[0,0,-1]),null);
});

test("touch metrics use the gesture center and separation",()=>{
  const metrics=navigation.touchMetrics([{clientX:20,clientY:30},{clientX:80,clientY:110}],{left:10,top:10});
  assert.deepEqual([...metrics.center],[40,60]);
  assert.equal(metrics.distance,100);
});

test("Deep Space installs one abortable pointer lifecycle and keeps GPU picking off the zoom hot path",()=>{
  assert.match(html,/pointer-anchored-navigation\.js/);
  assert.match(manager,/navigationAbort=new AbortController\(\)/);
  assert.match(manager,/navigationAbort\?\.abort\(\)/);
  assert.match(manager,/PointerNavigation\.viewPlaneAnchor/);
  const navigationBody=manager.match(/function navigationAnchor\([\s\S]*?\n  \}/)?.[0]||"";
  assert.doesNotMatch(navigationBody,/scene\.pick|scene\.drillPick|pickPosition/);
  assert.match(manager,/PointerNavigation\.wheelGesture/);
  assert.match(manager,/event\.touches\.length!==2/);
  assert.match(manager,/viewer\.scene\.screenSpaceCameraController\.enableZoom=false/);
  assert.match(manager,/enableZoom=saved\.zoomEnabled/);
  assert.match(manager,/function scheduleAnchoredZoom\(/);
  assert.match(manager,/cameraPerformance\.zoomSchedules\+=1/);
  assert.match(manager,/wheelZoomFrame=requestAnimationFrame\(/);
  assert.match(manager,/cancelAnimationFrame\(wheelZoomFrame\)/);
  assert.doesNotMatch(manager,/setInterval/);
});

test("pointer zoom never mutates the selected-object state",()=>{
  const functionBody=manager.match(/function applyAnchoredZoom\([\s\S]*?\n  \}/)?.[0]||"";
  assert.ok(functionBody);
  assert.doesNotMatch(functionBody,/selected\s*=|selectBody\(|selectPhase3\(|renderNearbyInfo\(/);
  assert.match(functionBody,/camera\.setView/);
});

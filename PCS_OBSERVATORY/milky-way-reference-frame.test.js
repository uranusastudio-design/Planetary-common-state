import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFile} from "node:fs/promises";

const coordinatesSource=await readFile(new URL("./phase3-coordinates.js",import.meta.url),"utf8");
const frameSource=await readFile(new URL("./milky-way-reference-frame.js",import.meta.url),"utf8");
const managerSource=await readFile(new URL("./deep-space.js",import.meta.url),"utf8");
const context={globalThis:{}};
vm.runInNewContext(coordinatesSource,context);
vm.runInNewContext(frameSource,context);
const Frame=context.globalThis.PCSMilkyWayReferenceFrame;

test("Milky Way display frame preserves immutable Galactocentric coordinates",()=>{
  const source={id:"sun",galactocentricCartesianKpc:[-8.178,0,.0208]};
  const scientific=Frame.scientificPosition(source),world=Frame.worldPosition(scientific);
  assert.deepEqual([...scientific],source.galactocentricCartesianKpc);
  assert.ok(Object.isFrozen(scientific)&&Object.isFrozen(world));
  assert.equal(Frame.SCIENTIFIC_FRAME_ID,"pcs-galactocentric-gravity2019-v2");
  assert.equal(Frame.FRAME_ID,"pcs-milky-way-display-frame-v1");
});

test("pairwise scientific geometry is camera-independent",()=>{
  const anchors=[
    {id:"gc",galactocentricCartesianKpc:[0,0,0]},
    {id:"sun",galactocentricCartesianKpc:[-8.178,0,.0208]},
    {id:"gaia",galactocentricCartesianKpc:[-8.17,.004,.019]},
    {id:"arm",galactocentricCartesianKpc:[-7.9,.6,.01]},
    {id:"cluster",galactocentricCartesianKpc:[-4,6,5]},
    {id:"lmc",galactocentricCartesianKpc:[-1,-40,-30]},
    {id:"smc",galactocentricCartesianKpc:[2,-38,-42]},
  ];
  const before=Frame.pairwiseDistances(anchors),after=Frame.pairwiseDistances(structuredClone(anchors));
  assert.deepEqual({...after},{...before});
  assert.equal(Object.keys(before).length,21);
});

test("Milky Way camera presets and focus reset Cesium to the absolute world frame",()=>{
  assert.match(managerSource,/function setMilkyWayCamera[\s\S]*?PCSMilkyWayReferenceFrame\?\.resetCameraTransform\(viewer\)/);
  assert.match(managerSource,/if\(scaleContext==="milky-way"\)\{\s*global\.PCSMilkyWayReferenceFrame\?\.resetCameraTransform\(viewer\)/);
  assert.doesNotMatch(frameSource,/camera\.(?:position|heading|pitch|direction)|camera\.changed|preRender|previousWorldPosition|rotationDelta/);
});

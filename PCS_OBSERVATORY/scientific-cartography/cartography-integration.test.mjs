import test from "node:test";
import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {PUBLIC_VIEW_COUNTS,deterministicViews,validateViewCount} from "./product-spec.mjs";

const here=dirname(fileURLToPath(import.meta.url)),app=resolve(here,"..");
const text=path=>readFile(resolve(here,path),"utf8");

test("public multi-view range is deterministic from 8 through 64",()=>{
  assert.deepEqual(PUBLIC_VIEW_COUNTS,[8,12,16,20,24,28,32,36,40,44,48,52,56,60,64]);
  for(const count of [8,16,32,64]){const first=deterministicViews(count);assert.equal(first.length,count);assert.deepEqual(first,deterministicViews(count));assert.equal(new Set(first.map(view=>view.direction.join(","))).size,count);assert(first.some(view=>view.pitchDeg>0));assert(first.some(view=>view.pitchDeg<0));}
  for(const invalid of [1,7,10,65,68])assert.throws(()=>validateViewCount(invalid),RangeError);
});

test("Phase 1 emits PDF SVG PNG JSON and scientific CSV",async()=>{
  const manifest=JSON.parse(await text("output/phase-1/manifest.json"));
  assert.deepEqual(manifest.outputFormats,["PDF","SVG","PNG","JSON","CSV"]);
  assert.equal(manifest.products.length,3);
  for(const file of ["halley-orbit-analysis-full.pdf","halley-orbit-analysis-full.svg","halley-orbit-analysis-full.png","halley-orbit-analysis-full.json","orbit-samples.csv","meteor-radiants.csv","comet-orbital-elements.csv"])assert(manifest.checksums[file],file);
  assert.equal((await readFile(resolve(here,"output/phase-1/halley-orbit-analysis-full.pdf"))).subarray(0,5).toString(),"%PDF-");
  assert.match(await text("output/phase-1/orbit-samples.csv"),/^pcs_object_id,sample_index,x_au,y_au,z_au,coordinate_frame,epoch/m);
  assert.doesNotMatch(await text("output/phase-1/orbit-samples.csv"),/screen|pixel/i);
});

test("Laniakea diagnostic sequence keeps one dataset and fixed view definition",async()=>{
  const manifest=JSON.parse(await text("output/laniakea-diagnostic-8/manifest.json"));
  const views=JSON.parse(await text("output/laniakea-diagnostic-8/view-manifest.json"));
  assert.equal(manifest.voxelCount,4079);
  assert.equal(views.viewCount,8);
  assert.equal(views.publicationStatus,"DIAGNOSTIC_SUPPORT_ONLY / HUMAN_ACCEPTANCE_PENDING");
  assert.equal(new Set(views.views.map(view=>JSON.stringify(view.cameraTarget))).size,1);
  assert.equal(new Set(views.views.map(view=>JSON.stringify(view.dataBounds))).size,1);
  assert.equal(new Set(views.views.map(view=>view.sourceDataset)).size,1);
  assert(views.views.every(view=>Array.isArray(view.cameraPosition)&&view.cameraPosition.length===3&&/^[a-f0-9]{64}$/.test(view.renderChecksum)));
  assert.equal((await readdir(resolve(here,"output/laniakea-diagnostic-8/views"))).filter(file=>file.endsWith(".png")).length,8);
  assert.equal((await readFile(resolve(here,"output/laniakea-diagnostic-8/product.pdf"))).subarray(0,5).toString(),"%PDF-");
  assert.match(await text("output/laniakea-diagnostic-8/data.csv"),/^voxel_i,voxel_j,voxel_k,sgx_mpc_h,sgy_mpc_h,sgz_mpc_h,watershed_label/m);
});

test("PCS navigation and supported Object Cards expose the independent route",async()=>{
  const [index,deepSpace,gallery,player,workspace]=await Promise.all([readFile(resolve(app,"index.html"),"utf8"),readFile(resolve(app,"deep-space.js"),"utf8"),text("index.html"),text("sequence-viewer.js"),text("workspace-ui.mjs")]);
  assert.match(index,/data-scientific-cartography-entry/);
  assert.match(deepSpace,/data-object-card-cartography/);
  assert.match(deepSpace,/sbdb:1000036/);
  assert.match(deepSpace,/pcs:watershed:laniakea/);
  assert.match(deepSpace,/HELIOCENTRIC_ECLIPTIC_J2000/);
  assert.match(deepSpace,/restoreCartographyReturn/);
  assert.match(gallery,/data-view-count aria-label="Number of scientific views"/);
  assert.match(gallery,/data-physical-scale/);assert.match(gallery,/data-object-class/);assert.match(gallery,/data-product-type/);
  assert.match(gallery,/data-overlay-layer="orbits"/);
  assert.match(gallery,/data-overlay-layer="relationships"/);
  assert.match(gallery,/PAPER ANALYSIS → COLLECT → VALIDATE → OVERLAY \/ COMPARE → COMPOSE → EXPORT/);
  assert.match(gallery,/data-paper-layer="paper"/);assert.match(gallery,/data-paper-layer="cartography"/);
  assert.match(deepSpace,/sbdb:1000132/);
  assert.match(workspace,/paper-analysis-reid2019-hmsfr-v1/);
  assert.match(workspace,/NO_COMPATIBLE_LAYER/);
  assert.match(workspace,/sourceDatasets/);
  assert.match(player,/NO CESIUM/);
  assert.doesNotMatch(player,/new Cesium\.Viewer|initializeCesium/i);
});

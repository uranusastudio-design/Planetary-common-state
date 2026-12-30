import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
import {execFileSync} from "node:child_process";
const read = name => readFileSync(new URL(name, import.meta.url), "utf8");
const rel = "assets/deep-space/compact-transient/";
const file = "frb-askap-craft-ics-2025.json";
const raw = "raw/askap-craft-ics-2025-subset.tsv";
const bundle = JSON.parse(read(rel + file));
const chime = JSON.parse(read(rel + "frb-chime-catalog1.json"));
const code = read("deep-space.js");
const slice = (a,b) => {
  const start=code.indexOf(a),end=code.indexOf(b,start+1);
  assert.ok(start>=0&&end>start, a);
  return code.slice(start,end);
};
const ctx = vm.createContext({});ctx.window=ctx;
for (const name of ["phase3-coordinates.js","compact-object-spatial.js","deep-space-routing.js","unified-object-card.js"]) vm.runInContext(read(name),ctx);
const S=ctx.PCSCompactObjectSpatial, R=ctx.PCSDeepSpaceRouting, P=ctx.PCSPhase3Coordinates;
test("fixed published sample has reproducible source checksum and distinct observation IDs", () => {
  assert.equal(bundle.records.length,12);
  assert.equal(bundle.sources.surveyReportedCount,43);
  assert.equal(bundle.sources.license,"CC BY 4.0");
  assert.equal(createHash("sha256").update(read(rel+raw)).digest("hex"),bundle.sources.transcribedSourceSha256);
  assert.equal(new Set(bundle.records.map(r=>r.id)).size,12);
  assert.equal(new Set(bundle.records.map(r=>r.canonicalName)).size,12);
  assert.equal(chime.records.length,600);
  const existing=new Set(chime.records.map(r=>r.canonicalName));
  assert.ok(bundle.records.every(r=>!existing.has(r.canonicalName)), "no exact TNS name overlap with pinned CHIME Catalog 1");
});
test("rebuilding the normalized dataset is byte-identical", () => {
  const before=read(rel+file);
  execFileSync("python3",[new URL("scripts/deep-space/build-askap-craft-ics.py",import.meta.url).pathname]);
  assert.equal(read(rel+file),before);
});
test("astrometric conversion, time, uncertainty and null rules", () => {
  assert.equal(bundle.counts.interferometric,11);
  assert.equal(bundle.counts.multiBeamOnly,1);
  const first=bundle.records[0];
  assert.ok(Math.abs(first.raDeg-326.10525)<1e-8);
  assert.ok(Math.abs(first.decDeg-(-40.9000277778))<1e-8);
  assert.equal(first.dispersionMeasure,362.4);
  assert.equal(first.dispersionMeasureError,0.2);
  assert.equal(first.fluenceErrorJyMs,0.9);
  for (const r of bundle.records) {
    assert.ok(r.raDeg>=0&&r.raDeg<360&&r.decDeg>=-90&&r.decDeg<=90);
    assert.ok(Number.isFinite(r.detectionMJD)&&r.detectionMJD>58000);
    assert.ok(r.dispersionMeasure>0&&r.dispersionMeasureError>0);
    assert.equal(r.distanceKpc,null);
    assert.equal(r.distanceMpc,null);
    assert.equal(r.provenance.sourceUrl,"https://doi.org/10.1017/pasa.2025.8");
    assert.equal(r.observatoryHemisphere,"SOUTH");
  }
  assert.equal(bundle.records.filter(r=>r.decDeg>0).length,1,"site hemisphere is independent of declination");
  const coarse=bundle.records.find(r=>r.canonicalName==="FRB20200627A");
  assert.equal(coarse.astrometry.interferometric,null);
  assert.equal(coarse.astrometry.multiBeam.sigmaUnit,"arcmin");
  assert.equal(coarse.redshift,null);
  const conflict=bundle.records.find(r=>r.canonicalName==="FRB20220610A");
  assert.equal(conflict.redshift,null);assert.equal(conflict.redshiftTableA1,1.015);assert.equal(conflict.redshiftTableA2,1.016);
  const disputed=bundle.records.find(r=>r.canonicalName==="FRB20190611B");
  assert.equal(disputed.redshift,null);assert.equal(disputed.redshiftStatus,"HOST_ASSOCIATION_DISPUTED");
  assert.equal(bundle.records.filter(r=>r.sourceClass==="REPEATER").length,1);
  assert.equal(bundle.records.filter(r=>r.sourceClass==="UNKNOWN").length,11);
});
test("ASKAP is an independent observation source, angular only; existing CHIME remains available", () => {
  assert.equal(R.DATASETS.FRB.count,612);
  assert.ok(R.OBSERVATION_SOURCE_IDS.includes("ASKAP"));
  assert.equal(R.observationAvailability("ASKAP","OBSERVABLE_UNIVERSE","ANGULAR_SKY"),"PARTIAL");
  assert.equal(R.observationAvailability("ASKAP","OBSERVABLE_UNIVERSE","PHYSICAL_3D"),"NO MATCHING OBJECTS");
  assert.equal(R.observationAvailability("CHIME","OBSERVABLE_UNIVERSE","ANGULAR_SKY"),"AVAILABLE");
  assert.equal(R.observationAvailability("ASKAP","MILKY_WAY","ANGULAR_SKY"),"NOT APPLICABLE AT THIS SCALE");
  assert.match(code,/input\.checked=!nearbyAcceptanceScale&&input\.value!=="ASKAP"/);
});
test("actual manager source-routing fetches independent assets, isolates CHIME-only from ASKAP failure", async () => {
  const calls=[];
  let fail=false;
  const local=vm.createContext({fetch:async url=>{calls.push(url);const name=url.split("/").at(-1);if(name===file&&fail)return {ok:false,status:503};return {ok:true,json:async()=>JSON.parse(read(rel+name))};}});
  vm.runInContext("const routingBundles=new Map();"+slice("  const COMPACT_ASSETS=","  function routingObjectCard(")+";globalThis.loadRecords=compactRecords",local);
  fail=true;
  assert.equal((await local.loadRecords("FRB",new Set(["CHIME"]))).length,600);
  assert.ok(calls.every(u=>!u.endsWith(file)));
  await assert.rejects(()=>local.loadRecords("FRB",new Set(["ASKAP"])),/503/);
  fail=false;
  const records=await local.loadRecords("FRB",new Set(["ASKAP"]));
  assert.equal(records.length,12); assert.ok(records.every(r=>r._pcsObservationSource==="ASKAP"));
  assert.equal((await local.loadRecords("FRB",new Set(["CHIME","ASKAP"]))).length,612);
});
test("existing compact spatial path renders 12 angular positions and refuses all physical Focus", () => {
  const entries=bundle.records.map(record=>({classId:"FRB",record}));
  const canonical=S.canonicalize(entries);
  assert.equal(canonical.entries.length,12);
  const angular=S.select(canonical.entries,{scaleId:"OBSERVABLE_UNIVERSE",positionMode:"ANGULAR_SKY"});
  assert.equal(angular.length,12);
  assert.equal(S.select(canonical.entries,{scaleId:"OBSERVABLE_UNIVERSE",positionMode:"PHYSICAL_3D"}).length,0);
  for(const entry of angular){
    const r=entry.record;
    assert.equal(r._pcsSpatial.distanceApplied,false);
    assert.equal(R.placement(r).exactPointAllowed,false);
    assert.equal(S.physicalPosition(r,P),null);
    assert.ok(S.angularPosition(r,P).displayCartesian.every(Number.isFinite));
  }
});
test("manager card exposes ASKAP measurements, provenance, conflict and unavailable distance",()=>{
  const local=vm.createContext({Routing:R,CompactSpatial:S,ObjectCard:ctx.PCSUnifiedObjectCard,routingScaleId:"OBSERVABLE_UNIVERSE",routingSelected:null,q:()=>({}),showObjectCard:model=>model});
  vm.runInContext(slice("  function routingObjectCard(","  function canonicalPoint(")+";globalThis.show=routingObjectCard",local);
  const r=S.enrich(bundle.records.at(-1),"ASKAP");
  const m=local.show(r);
  assert.match(m.eventData,/DM 1458\.1 ± 0\.2 pc cm⁻³/);
  assert.match(m.eventData,/1271\.5 MHz/);
  assert.ok(m.knownLimitations.some(x=>x.includes("A1=1.015; A2=1.016")));
  assert.match(m.distance,/UNKNOWN/);
  assert.ok(m.references.includes("https://doi.org/10.1017/pasa.2025.8"));
  assert.equal(m.redshift,null);
});
test("ASKAP exact source-ID search bypasses the old canonical catalog and rejects missing source IDs",async()=>{
  const status={classList:{add(){}},textContent:""};
  let hits=0;
  const local=vm.createContext({q:()=>status,CompactSpatial:S,compactRecords:async(id,sources)=>{assert.equal(id,"FRB");assert.ok(sources.has("ASKAP"));return bundle.records;},routingObjectCard:()=>hits++});
  vm.runInContext(slice("  async function searchRoutingRecords(","  async function renderRoutingCatalogs(")+";globalThis.search=searchRoutingRecords",local);
  assert.equal((await local.search("ASKAP:FRB20180924B")).length,1);
  assert.equal(hits,1);
  assert.equal((await local.search("ASKAP:FRB19990101A")).length,0);
  assert.equal(hits,1);
});
test("real compact layer logic submits all 12 markers and removes both collections on unload (mock Cesium boundary)",()=>{
  class Collection{constructor(){this.items=[];}add(x){this.items.push(x);return x;}isDestroyed(){return false;}}
  class Cartesian3{constructor(...xyz){this.xyz=xyz;}}
  const color={withAlpha(){return this;}};
  const Cesium={PointPrimitiveCollection:Collection,PolylineCollection:Collection,Cartesian3,Color:{WHITE:color,BLACK:color,fromCssColorString:()=>color},Material:{fromType:()=>({})}};
  const local=vm.createContext({PCSCompactObjectSpatial:S,PCSPhase3Coordinates:P,Cesium});
  vm.runInContext(read("compact-transient-layer.js"),local);
  const collections=new Set(),scene={primitives:{add(x){collections.add(x);return x;},remove(x){collections.delete(x);}},requestRender(){}};
  const entries=bundle.records.map(record=>({classId:"FRB",record:{...record,_pcsObservationSource:"ASKAP"}}));
  const layer=new local.PCSCompactTransientLayer.CompactTransientLayer({scene},P);
  const stats=layer.load(entries,{scaleId:"OBSERVABLE_UNIVERSE",positionMode:"ANGULAR_SKY"});
  assert.equal(stats.renderedRecords,12);assert.equal(stats.distanceApplied,false);
  assert.equal(layer.points.items.length,12);assert.equal(collections.size,2);
  assert.ok(layer.points.items.every(p=>p.id.routingObject._pcsSpatial.distanceApplied===false));
  layer.unload();assert.equal(collections.size,0);
});

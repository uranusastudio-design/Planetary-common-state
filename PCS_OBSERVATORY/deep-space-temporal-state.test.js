const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),"utf8");

function runtime(){
  const window={};
  const context=vm.createContext({window,Date,Math,RangeError,Object,Number,String,Boolean,Infinity});
  ["deep-space-registry.js","solar-system-core.js","data/solar-system/normalized/major-bodies-horizons-de441.js","deep-space-ephemeris-cache.js","deep-space-ephemeris.js","deep-space-temporal-state.js","deep-space-temporal-audit.js"].forEach(name=>vm.runInContext(read(name),context));
  return window;
}

test("temporal audit covers every supported Solar System body and all larger-scale product families",()=>{
  const w=runtime(), records=w.PCSDeepSpaceTemporalAudit.records;
  assert.equal(records.filter(record=>record.readiness==="4D_READY").length>=22,true);
  for(const body of Object.values(w.PCSDeepSpaceRegistry.BODY_REGISTRY)) assert.ok(records.some(record=>record.objectProduct===body.name),body.name);
  for(const value of ["4D_READY","POSITION_ONLY","ANGULAR_ONLY","STATIC_RECONSTRUCTION","EPOCH_UNKNOWN","TIME_NOT_APPLICABLE"]) assert.ok(records.some(record=>record.readiness===value),value);
});

test("common-epoch Solar System states are authoritative, deterministic, and epoch-sensitive",()=>{
  const w=runtime(), temporal=w.PCSDeepSpaceTemporalState;
  const t1="2026-04-01T00:00:00.000Z",t2="2026-05-01T00:00:00.000Z";
  const a=temporal.synchronizedSolarState("earth",t1),b=temporal.synchronizedSolarState("earth",t2),a2=temporal.synchronizedSolarState("earth",t1);
  assert.equal(a.available,true);assert.equal(a.timeMode,"SYNCHRONIZED");assert.match(a.provenance.solutionId,/horizons-de441/);
  assert.notDeepEqual([...a.positionAu],[...b.positionAu]);
  assert.deepEqual([...a.positionAu],[...a2.positionAu]);
  assert.deepEqual([...a.velocityAuPerDay],[...a2.velocityAuPerDay]);
});

test("T1 to T2 to T1 linear synchronization returns to source within numerical tolerance",()=>{
  const temporal=runtime().PCSDeepSpaceTemporalState, source={position:[1,-2,3],velocity:[0.01,0.02,-0.03],frame:"test-frame",referenceEpoch:"2026-01-01T00:00:00Z"};
  const t2=temporal.transformLinear(source,"2026-01-11T00:00:00Z");
  const returned=temporal.transformLinear({position:[...t2.position],velocity:[...t2.velocity],frame:t2.frame,referenceEpoch:t2.referenceEpoch},source.referenceEpoch);
  returned.position.forEach((value,index)=>assert.ok(Math.abs(value-source.position[index])<1e-12));
});

test("observed arrival state preserves past-light-cone semantics and calculated delay",()=>{
  const temporal=runtime().PCSDeepSpaceTemporalState,arrival="2026-06-01T00:00:00Z";
  const state=temporal.observedArrivalState("sun","earth",arrival);
  assert.equal(state.available,true);assert.equal(state.timeMode,"OBSERVED");
  assert.ok(state.lightTravelTimeSeconds>450&&state.lightTravelTimeSeconds<550);
  assert.ok(Date.parse(state.sourceEpoch)<Date.parse(state.arrivalEpoch));
  assert.match(state.synchronizationStatus,/PAST-LIGHT-CONE/);
});

test("missing temporal data and future prediction fail closed",()=>{
  const temporal=runtime().PCSDeepSpaceTemporalState;
  assert.equal(temporal.transformLinear({position:[1,2,3],frame:"x"},"2026-01-01").available,false);
  assert.equal(temporal.derive({mode:"FUTURE",objectId:"earth",epoch:"2026-01-01"}).available,false);
  assert.match(temporal.derive({mode:"FUTURE"}).synchronizationStatus,/UNAVAILABLE/);
});

test("epoch switching never mutates authoritative source records",()=>{
  const w=runtime(),before=JSON.stringify(w.PCSSolarSystemMajorBodyDataset);
  w.PCSDeepSpaceTemporalState.synchronizedSolarState("mars","2026-03-01T00:00:00Z");
  w.PCSDeepSpaceTemporalState.observedArrivalState("mars","earth","2026-07-01T00:00:00Z");
  assert.equal(JSON.stringify(w.PCSSolarSystemMajorBodyDataset),before);
});

test("page loads the temporal contract before the Deep Space manager",()=>{
  const html=read("index.html");
  assert.ok(html.indexOf("deep-space-temporal-state.js")>0);
  assert.ok(html.indexOf("deep-space-temporal-state.js")<html.indexOf("deep-space.js"));
  assert.ok(html.indexOf("deep-space-temporal-audit.js")<html.indexOf("deep-space.js"));
});

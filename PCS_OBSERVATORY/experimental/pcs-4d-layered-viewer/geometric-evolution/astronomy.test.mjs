import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {admitProduct,stableStringify} from '../science.mjs';
import {loadAstronomy,listCommonEpochs,buildAstronomyEvolution,isAstronomyEvolution} from './astronomy.mjs';

const epochs=[0,1,2,3,4].map(day=>`2026-06-${String(day+1).padStart(2,'0')}T00:00:00.000Z`);
const localFetch=async url=>new Response(await fs.readFile(url));
const fixture=(id,positions=[[0,0,0],[0,0,0],[0,0,0]],overrides={})=>{
  const data={productId:'fixture:'+id,canonicalObjectId:id,name:'Test '+id,frame:'ICRF_TEST_ECLIPTIC',origin:'Sun (10)',timeScale:'UTC',timeRepresentation:'ISO_8601',positionUnits:'AU',velocityUnits:'AU/day',velocityTimeScale:'TDB',
    dataLevel:'MODEL_DERIVED',source:{url:'https://example.test/model',version:'TEST_ONLY_MODEL',retrievedAt:'2026-06-01T00:00:00.000Z',license:'Test-only fixture'},
    provenanceHash:'a'.repeat(64),sourceHash:'a'.repeat(64),velocitySourceHash:'b'.repeat(64),quality:'TEST_ONLY_NOT_OBSERVATIONAL',uncertainty:'Fixture uncertainty unavailable',limitations:['Synthetic test fixture only; never shipped as a source.'],
    provenance:{test:true,nested:{preserved:'complete'}},validity:{start:epochs[0],end:epochs[positions.length-1]},samples:positions.map((position,index)=>({epoch:epochs[index],position,velocity:null})),...overrides};
  return admitProduct(data,{verifiedSourceHash:data.provenanceHash});
};
const build=(products,options={})=>buildAstronomyEvolution(products,{selectedIds:products.map(product=>product.canonicalObjectId),...options});

test('ordered stored celestial positions reproduce analytic distance, area and tetrahedron volume',()=>{
  const products=[fixture('a'),fixture('b',[[3,0,0],[3,0,0],[3,0,0]]),fixture('c',[[0,4,0],[0,4,0],[0,4,0]]),fixture('d',[[0,0,5],[0,0,5],[0,0,5]])];
  const result=build(products),frame=result.frames[0];
  assert.equal(result.dataMode,'EPHEMERIS_MODEL');assert.equal(result.status,'COMPLETE');assert.equal(frame.metrics.distance.value,'3');assert.equal(frame.metrics.distance.unit,'AU');
  assert.equal(frame.metrics.area.value,'6');assert.equal(frame.metrics.area.unit,'AU^2');assert.equal(frame.metrics.volume.value,'10');assert.equal(frame.metrics.volume.unit,'AU^3');
  assert.deepEqual(frame.metrics.centroid.value,['0.75','1','1.25']);assert.equal(frame.objects.length,5);
  assert.deepEqual(frame.objects[4].vertexObjectIds,['a','b','c','d']);assert.equal(frame.objects[4].derived,true);assert.equal(frame.objects[4].edges.length,6);assert.equal(frame.objects[4].faces.length,4);
  assert.deepEqual(build(products,{selectedIds:['b','d','c','a']}).selectionSemantics.orderedObjectIds,['b','d','c','a']);
  assert.match(result.selectionSemantics.centroid,/not center of mass/);
});

test('source byte-equivalent numeric values, metadata and original contracts remain unchanged',()=>{
  const products=[fixture('a',[[1.2345678901234567,0,-1e-12],[2,0,0],[3,0,0]])],before=stableStringify(products),result=build(products,{precision:120});
  assert.deepEqual(result.frames[0].objects[0].vertices,[products[0].samples[0].position.map(String)]);
  assert.deepEqual(result.sources,products);assert.equal(stableStringify(products),before);
  assert.equal(result.sources[0].source.license,'Test-only fixture');assert.equal(result.sources[0].uncertainty,'Fixture uncertainty unavailable');assert.equal(result.sources[0].provenance.nested.preserved,'complete');
  assert.equal(result.provenance.observation,false);assert.match(result.precision.source,/without adding source precision/);
  assert(Object.isFrozen(result));assert(Object.isFrozen(result.frames[0].objects[0].vertices[0]));assert(Object.isFrozen(result.sources[0].samples[0]));
  assert(isAstronomyEvolution(result));assert(!isAstronomyEvolution(structuredClone(result)));assert(!isAstronomyEvolution({dataMode:'EPHEMERIS_MODEL'}));
  assert.throws(()=>{result.frames[0].objects[0].vertices[0][0]='0';},TypeError);
});

test('only common exact stored epochs are used and skipped source samples break connections',()=>{
  const a=fixture('a',Array.from({length:5},(_,i)=>[i,0,0]));
  const b=fixture('b',[[0,1,0],[0,2,0],[0,3,0]],{samples:[0,2,4].map(i=>({epoch:epochs[i],position:[0,i,0],velocity:null})),validity:{start:epochs[0],end:epochs[4]}});
  const result=build([a,b]);assert.deepEqual(listCommonEpochs([a,b],['a','b']),[epochs[0],epochs[2],epochs[4]]);
  assert.deepEqual(result.time.epochs,[epochs[0],epochs[2],epochs[4]]);assert.deepEqual(result.time.times,['0','2','4']);assert.deepEqual(result.time.breakBefore,[1,2]);
  assert.equal(result.analysis.evolution.segmentCount,3);assert(result.analysis.evolution.samples.every(sample=>sample.distanceRate.value===null));
  assert.equal(result.time.interpolation,'NOT_PERFORMED');assert.equal(result.time.extrapolation,'NOT_PERFORMED');assert.equal(result.time.resampling,'NOT_PERFORMED');
});

test('a missing position remains an explicit undefined epoch and cannot become the origin',()=>{
  const result=build([fixture('a'),fixture('b',[[1,0,0],null,[3,0,0]])]);
  assert.equal(result.status,'PARTIAL');assert.equal(result.frames.length,3);assert.equal(result.frames[1].epoch,epochs[1]);assert.equal(result.frames[1].status,'UNDEFINED');
  assert.equal(result.frames[1].objects[1].status,'UNDEFINED');assert.deepEqual(result.frames[1].objects[1].vertices,[]);assert.deepEqual(result.frames[1].objects[2].vertices,[]);
  assert.equal(result.frames[1].metrics.distance.value,null);assert.deepEqual(result.time.breakBefore,[1,2]);assert.equal(result.diagnostics.missingPositionSamples,1);
  assert(result.analysis.evolution.samples.every(sample=>sample.distanceRate.value===null));
});

test('explicit source segment changes break temporal geometry even with matching epochs',()=>{
  const product=fixture('a',[[0,0,0],[1,0,0],[2,0,0]],{samples:[0,1,2].map(i=>({epoch:epochs[i],position:[i,0,0],velocity:null,segmentId:i===0?'left':'right'}))});
  assert.deepEqual(build([product]).time.breakBefore,[1]);
});

test('range and recurrence bounds must be exact stored epochs within admitted selection',()=>{
  const products=[fixture('a'),fixture('b',[[1,0,0],[2,0,0],[3,0,0]])];
  for(const options of [{startEpoch:'1e100'},{startEpoch:'2026-05-31T00:00:00.000Z'},{endEpoch:'2026-06-04T00:00:00.000Z'},{startEpoch:'2026-06-01T12:00:00.000Z'},{timeB:'Infinity'},{timeA:'2026-06-02T12:00:00.000Z'}])assert.throws(()=>build(products,options),e=>e.code==='EPOCH_NOT_STORED');
  assert.throws(()=>build(products,{startEpoch:epochs[2],endEpoch:epochs[0]}),e=>e.code==='INVALID_TIME_RANGE');
  assert.throws(()=>build(products,{startEpoch:epochs[1],timeA:epochs[0]}),e=>e.code==='EPOCH_NOT_STORED');
  const result=build(products,{startEpoch:epochs[1],endEpoch:epochs[2],timeA:epochs[1],timeB:epochs[2]});
  assert.equal(result.time.referenceEpoch,epochs[0]);assert.deepEqual(result.time.times,['1','2']);assert.equal(result.frames.length,2);
  assert.equal(result.analysis.recurrence.timeA,epochs[1]);assert.equal(result.analysis.recurrence.exactPeriod,'INCONCLUSIVE');assert.equal(result.analysis.recurrence.physicalPeriod,'INCONCLUSIVE');
});

test('unadmitted objects, cloned contracts and unavailable selections fail admission',()=>{
  const product=fixture('a');
  assert.throws(()=>buildAstronomyEvolution([structuredClone(product)],{selectedIds:['a']}),e=>e.code==='NOT_COMPARABLE'&&/PRODUCT_NOT_ADMITTED/.test(e.message));
  assert.throws(()=>buildAstronomyEvolution([product],{selectedIds:['missing']}),e=>e.code==='SOURCE_UNAVAILABLE');
  assert.throws(()=>buildAstronomyEvolution([product],{selectedIds:['a','a']}),e=>e.code==='DUPLICATE_ID');
  assert.throws(()=>buildAstronomyEvolution([product],{selectedIds:[]}),e=>e.code==='INVALID_SELECTION');
  assert.throws(()=>buildAstronomyEvolution([product,product],{selectedIds:['a']}),e=>e.code==='AMBIGUOUS_SOURCE');
  assert.throws(()=>buildAstronomyEvolution([]),e=>e.code==='SOURCE_UNAVAILABLE');
});

test('coordinate frame, origin and time-scale mismatches cannot be compared',()=>{
  const a=fixture('a');
  assert.throws(()=>build([a,fixture('b',undefined,{frame:'UNRELATED_FRAME'})]),e=>e.code==='NOT_COMPARABLE'&&/INCOMPATIBLE_frame/.test(e.message));
  assert.throws(()=>build([a,fixture('b',undefined,{origin:'Earth (399)'})]),e=>e.code==='NOT_COMPARABLE'&&/INCOMPATIBLE_origin/.test(e.message));
  const tdb=fixture('tdb',undefined,{timeScale:'TDB',timeRepresentation:'JD',validity:{start:2461192.5,end:2461194.5},samples:[0,1,2].map(i=>({epoch:2461192.5+i,position:[i,0,0],velocity:null}))});
  assert.throws(()=>build([a,tdb]),e=>e.code==='NOT_COMPARABLE');
  assert.throws(()=>build([tdb]),e=>e.code==='UNSUPPORTED_TIME_SCALE');
});

test('measurement and synthetic categories cannot masquerade as ephemeris models',()=>{
  for(const dataLevel of ['SOURCE_MEASUREMENT','TEST_SYNTHETIC'])assert.throws(()=>build([fixture('a',undefined,{dataLevel})]),e=>e.code==='UNSUPPORTED_DATA_LEVEL');
  const result=build([fixture('a',undefined,{dataLevel:'EPHEMERIS_DERIVED'})]);assert.equal(result.dataMode,'EPHEMERIS_MODEL');assert.equal(result.sources[0].dataLevel,'EPHEMERIS_DERIVED');
});

test('no common epoch is explicit, and mathematical source transforms are forbidden',()=>{
  const a=fixture('a'),b=fixture('b',[[1,0,0]],{samples:[{epoch:epochs[4],position:[1,0,0],velocity:null}],validity:{start:epochs[4],end:epochs[4]}});
  assert.deepEqual(listCommonEpochs([a,b],['a','b']),[]);assert.throws(()=>build([a,b]),e=>e.code==='NO_COMMON_EPOCHS');
  for(const options of [{transforms:[]},{objects:[]},{parameters:{}},{coordinates:['t','0','0']},{mode:'PURE_MATHEMATICS'}])assert.throws(()=>build([a],options),e=>e.code==='UNSUPPORTED_OPERATION');
});

test('geometric rates use nominal UTC calendar days and never replace source TDB velocities',()=>{
  const a=fixture('a'),b=fixture('b',undefined,{samples:[0,1,2].map(i=>({epoch:epochs[i],position:[1+i,0,0],velocity:[900,0,0]}))});
  const result=build([a,b]),rate=result.analysis.evolution.samples[1].distanceRate;
  assert.equal(rate.value,'1');assert.equal(rate.status,'APPROXIMATE');assert.equal(rate.unit,'AU/UTC calendar day');
  assert.equal(result.analysis.evolution.sourceVelocityUsed,false);assert.equal(result.analysis.evolution.derivativeTimeBasis,'NOMINAL_UTC_CALENDAR_DAY_OFFSET');
  assert.deepEqual(result.frames[1].objects[1].velocity,['900','0','0']);assert.equal(result.frames[1].objects[1].velocityTimeScale,'TDB');
  assert.match(result.limitations.join(' '),/not measured velocities/);assert(result.analysis.evolution.samples.every((row,i)=>row.epoch===epochs[i]));
});

test('nonzero tolerance underflow cannot silently manufacture exact matching',()=>{
  assert.throws(()=>build([fixture('a')],{tolerance:'1e-9000000000000001'}),error=>error.code==='REPRESENTATION_LIMIT');
  assert.throws(()=>build([fixture('a')],{tolerance:'Infinity'}),error=>error.code==='INVALID_TIME');
  assert.throws(()=>build([fixture('a')],{tolerance:'-1'}),error=>error.code==='INVALID_TOLERANCE');
});

test('real pinned sources expose 17 bodies including Halley and preserve explicit pending bodies',async()=>{
  const {products,pending}=await loadAstronomy({fetchImpl:localFetch});assert.equal(products.length,17);
  assert(products.some(p=>p.canonicalObjectId==='sbdb:1000036'&&p.name==='1P/Halley'));
  assert.equal(pending.find(p=>p.canonicalObjectId==='moon').status,'FRAME_CONFLICT');assert.equal(pending.find(p=>p.name==='2026 ED138').status,'SOURCE_PENDING');
  const before=stableStringify(products),result=buildAstronomyEvolution(products,{selectedIds:['sun','earth','mars','sbdb:1000036']});
  assert.equal(result.status,'COMPLETE');assert.equal(result.frames.length,64);assert.equal(result.sources.length,4);assert.equal(stableStringify(products),before);
  for(const frame of result.frames)for(const object of frame.objects.filter(object=>!object.derived)){
    const source=products.find(p=>p.canonicalObjectId===object.id),sample=source.samples.find(s=>s.epoch===frame.epoch);
    assert.deepEqual(object.vertices,[sample.position.map(String)]);assert.equal(object.sourceReference.provenanceHash,source.provenanceHash);
  }
  assert.throws(()=>buildAstronomyEvolution(products,{selectedIds:['earth','moon']}),e=>e.code==='SOURCE_UNAVAILABLE');
});

test('unknown acquisition dates and original interstellar limitations survive into the laboratory',async()=>{
  const {products}=await loadAstronomy({fetchImpl:localFetch});
  const result=buildAstronomyEvolution(products,{selectedIds:['earth','interstellar:2I','interstellar:3I']});
  assert.equal(result.frames.length,64);assert(result.frames.every(frame=>frame.status==='VALID'));
  if(result.analysis.recurrence.status==='INCONCLUSIVE')assert.equal(result.analysis.recurrence.reason.code,'PRECISION_LOSS');
  for(const source of result.sources.filter(p=>p.canonicalObjectId.startsWith('interstellar:'))){
    assert.equal(source.source.retrievedAt,null);assert.equal(source.source.retrievalStatus,'NOT_DECLARED_IN_FROZEN_METADATA');
    assert(source.provenance.originalSourceRecord.elementUncertainty.e>0);assert.equal(source.provenance.observationArc.sampleStatus,'EPHEMERIS_DERIVED_OUTSIDE_OBSERVATION_ARC');
    assert.match(result.sourceLimitations.join(' '),/Generation time/);
  }
});

test('tampered pinned source cannot enter celestial geometry while independent sources survive',async()=>{
  const {products,pending}=await loadAstronomy({fetchImpl:async url=>{
    const bytes=await fs.readFile(url);return new Response(url.pathname.endsWith('/earth/trajectory/scientific.json')?Buffer.concat([bytes,Buffer.from(' ')]):bytes);
  }});
  assert.equal(products.length,16);assert.match(pending.find(p=>p.name==='Earth').reasons.join(' '),/SOURCE_HASH_MISMATCH/);
  assert.throws(()=>buildAstronomyEvolution(products,{selectedIds:['earth','mars']}),e=>e.code==='SOURCE_UNAVAILABLE');
  assert.equal(buildAstronomyEvolution(products,{selectedIds:['mars','sbdb:1000036']}).status,'COMPLETE');
});

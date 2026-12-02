import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {admitProduct,stableStringify} from '../science.mjs';
import {loadAstronomy,buildAstronomyEvolution} from './astronomy.mjs';
import {createCelestialSeedExperiment,CELESTIAL_SEED_SCHEMA} from './celestial-seed.mjs';
import {runExperiment,parseExperiment,RESOURCE_BUDGET} from './engine.mjs';
import {buildExport,toJSON} from './export.mjs';
import {createContext} from './expression.mjs';

const localFetch=async url=>new Response(await fs.readFile(url));
const realProducts=loadAstronomy({fetchImpl:localFetch}).then(({products})=>products);
const epochs=['2026-06-01T00:00:00.000Z','2026-06-02T00:00:00.000Z','2026-06-03T00:00:00.000Z'];
const fixture=(id,position,missing=false)=>admitProduct({
  productId:'test-only:'+id,canonicalObjectId:id,name:'Test '+id,frame:'TEST_CARTESIAN',origin:'Test origin',timeScale:'UTC',timeRepresentation:'ISO_8601',positionUnits:'AU',velocityUnits:'AU/day',velocityTimeScale:'TDB',dataLevel:'MODEL_DERIVED',
  source:{url:'https://example.test/seed-fixture',version:'TEST_ONLY',retrievedAt:epochs[0],license:'Test fixture only'},provenanceHash:'a'.repeat(64),sourceHash:'a'.repeat(64),velocitySourceHash:'b'.repeat(64),quality:'TEST_ONLY',uncertainty:'Test fixture, not measured',limitations:['Synthetic software-test fixture; never shipped as a celestial source.'],validity:{start:epochs[0],end:epochs[2]},
  samples:epochs.map((epoch,index)=>({epoch,position:missing&&index===1?null:position,velocity:missing&&index===1?null:[90,80,70]}))
},{verifiedSourceHash:'a'.repeat(64)});
const tetrahedron=()=>buildAstronomyEvolution([fixture('a',[0,0,0]),fixture('b',[3,0,0]),fixture('c',[0,4,0]),fixture('d',[0,0,5])]);

test('real celestial snapshot creates independent ordered body points and complete initial source metadata',async()=>{
  const result=buildAstronomyEvolution(await realProducts,{selectedIds:['sun','earth','mars','sbdb:1000036']}),before=stableStringify(result),index=10;
  const seed=createCelestialSeedExperiment(result,{index}),initial=seed.initialConditions;
  assert.equal(seed.mode,'PURE_MATHEMATICS');assert.equal(seed.unit,'AU');assert.equal(seed.precision,50);assert.equal(seed.objects.length,4);
  assert.equal(initial.schemaVersion,CELESTIAL_SEED_SCHEMA);assert.equal(initial.modelSemantics,'USER_DEFINED_FREE_GEOMETRY');assert.equal(initial.sourceMode,'EPHEMERIS_MODEL');assert.equal(initial.observation,false);
  assert.equal(initial.sourceEpoch,result.frames[index].epoch);assert.equal(initial.sourceCoordinateFrame,result.coordinateFrame);assert.equal(initial.sourceOrigin,result.origin);assert.equal(initial.sourceTimeScale,'UTC');assert.equal(initial.mathematicalTime.physicalTimeMapping,'NONE');
  assert.deepEqual(seed.analysis.points,seed.objects.map(object=>({objectId:object.id,index:0})));
  for(const [i,object]of seed.objects.entries()){
    const source=result.sources[i],record=initial.sources[i],sample=source.samples.find(sample=>sample.epoch===initial.sourceEpoch);
    assert.notEqual(object.id,source.canonicalObjectId);assert.equal(object.name,source.name);assert.deepEqual(object.coordinates,sample.position.map(String));assert.deepEqual(object.transforms,[]);
    assert.equal(record.geometryObjectId,object.id);assert.equal(record.canonicalObjectId,source.canonicalObjectId);assert.equal(record.provenanceHash,source.provenanceHash);assert.deepEqual(record.source,source.source);assert.deepEqual(record.provenance,source.provenance??null);assert.deepEqual(record.uncertainty,source.uncertainty);assert.deepEqual(record.quality,source.quality);assert.deepEqual(record.sourceSample,sample);assert.equal(record.velocityUse,'NOT_USED');
  }
  assert.equal(stableStringify(result),before);assert(Object.isFrozen(result.frames[index].objects[0]));
});

test('default signed mathematical time preserves initial geometry and never treats source velocities as motion',()=>{
  const seed=createCelestialSeedExperiment(tetrahedron()),result=runExperiment(seed);
  assert.deepEqual(seed.time,{start:'-15000',end:'15000',samples:81,method:'LINEAR',unit:'year'});
  assert.equal(seed.analysis.timeA,'-15000');assert.equal(seed.analysis.timeB,'15000');
  assert.equal(seed.initialConditions.mathematicalTime.unit,'year');assert.match(seed.initialConditions.mathematicalTime.unitDefinition,/365\.25/);
  assert.equal(result.time.unit,'year');assert.equal(result.frames[0].t,'-15000');assert.equal(result.frames.at(-1).t,'15000');
  assert.equal(result.frames.length,81);assert.equal(result.time.fixedTimeLimit,null);assert.equal(result.dataMode,'PURE_MATHEMATICS');
  for(const frame of result.frames){
    assert.deepEqual(frame.objects.map(object=>object.vertices[0]),seed.objects.map(object=>object.coordinates));
    assert.equal(frame.metrics.distance.value,'3');assert.equal(frame.metrics.area.value,'6');assert.equal(frame.metrics.volume.value,'10');
  }
  assert.equal(seed.initialConditions.sources[0].sourceSample.velocity[0],90);assert.deepEqual(seed.objects[0].parameters,{});
});

test('free transformations evaluate at negative and positive t without modifying source or seed coordinates',()=>{
  const source=tetrahedron(),sourceBefore=stableStringify(source),seed=createCelestialSeedExperiment(source),initialBefore=stableStringify(seed.initialConditions);
  const original=seed.objects.map(object=>[...object.coordinates]);seed.time={start:'-2',end:'2',samples:5,unit:'dimensionless'};
  seed.objects.forEach(object=>{object.transforms=[{type:'translation',vector:['t','2*t','-t']}];});
  const calculated=runExperiment(seed),D=createContext({precision:50}).D;
  for(const frame of calculated.frames){
    for(const [i,object]of frame.objects.entries())assert.deepEqual(object.vertices[0],original[i].map((value,axis)=>new D(value).plus(new D(frame.t).times([1,2,-1][axis])).toString()));
    assert.equal(frame.metrics.distance.value,'3');assert.equal(frame.metrics.area.value,'6');assert.equal(frame.metrics.volume.value,'10');
  }
  assert.deepEqual(seed.objects.map(object=>object.coordinates),original);assert.equal(stableStringify(seed.initialConditions),initialBefore);assert.equal(stableStringify(source),sourceBefore);
});

test('huge signed time is independent of astronomical validity and sampling density',()=>{
  const seed=createCelestialSeedExperiment(tetrahedron());seed.time={start:'-1e100',end:'1e100',samples:5,method:'LINEAR',unit:'dimensionless'};seed.analysis={...seed.analysis,timeA:'-1e100',timeB:'1e100'};
  const result=runExperiment(seed);assert.equal(result.status,'COMPLETE');assert.equal(result.frames.length,5);assert.equal(result.frames[0].t,'-1e+100');assert.equal(result.frames.at(-1).t,'1e+100');assert.equal(result.time.fixedTimeLimit,null);
  assert(result.frames.every(frame=>frame.metrics.distance.value==='3'&&frame.metrics.volume.value==='10'));
  assert.equal(result.experiment.initialConditions.sourceEpoch,epochs[0]);assert.equal(result.experiment.initialConditions.mathematicalTime.physicalTimeMapping,'NONE');
});

test('high-precision moving geometry retains small separations at a very large finite time',()=>{
  const seed=createCelestialSeedExperiment(tetrahedron());seed.precision=140;
  const D=createContext({precision:140}).D,start=new D('1e100'),end=start.plus(2);
  seed.time={start:start.toString(),end:end.toString(),samples:3,method:'LINEAR',unit:'year'};
  seed.analysis={...seed.analysis,timeA:start.toString(),timeB:end.toString()};
  seed.objects.forEach(object=>{object.transforms=[{type:'translation',vector:['t','0','0']}];});
  const result=runExperiment(seed);
  assert.equal(result.status,'COMPLETE');assert.equal(result.frames.length,3);
  for(const [index,frame]of result.frames.entries()){
    assert(new D(frame.t).eq(start.plus(index)));
    assert(new D(frame.objects[0].vertices[0][0]).eq(start.plus(index)));
    assert.equal(frame.metrics.distance.value,'3');assert.equal(frame.metrics.area.value,'6');assert.equal(frame.metrics.volume.value,'10');
  }
  assert.deepEqual(seed.objects[0].coordinates,['0','0','0']);assert.equal(result.time.fixedTimeLimit,null);
});

test('composed rotation and scaling preserve source records and produce the expected geometric quantities',()=>{
  const seed=createCelestialSeedExperiment(tetrahedron()),record=stableStringify(seed.initialConditions);
  seed.time={start:'-1',end:'1',samples:3,method:'LINEAR',unit:'year'};
  seed.analysis={...seed.analysis,timeA:'-1',timeB:'1'};
  seed.objects.forEach(object=>{object.transforms=[{type:'rotation',axis:['0','0','1'],center:['0','0','0'],angle:'pi*t/2'},{type:'scaling',factors:['2','2','2'],center:['0','0','0']}];});
  const result=runExperiment(seed),D=createContext({precision:50}).D;
  for(const frame of result.frames){
    assert(new D(frame.metrics.distance.value).minus(6).abs().lt('1e-40'));
    assert(new D(frame.metrics.area.value).minus(24).abs().lt('1e-40'));
    assert(new D(frame.metrics.volume.value).minus(80).abs().lt('1e-40'));
  }
  assert.equal(stableStringify(result.experiment.initialConditions),record);
});

test('forged or serialized celestial results and invalid frame indices cannot establish seed provenance',()=>{
  const source=tetrahedron();
  for(const value of [null,{},structuredClone(source),JSON.parse(JSON.stringify(source))])assert.throws(()=>createCelestialSeedExperiment(value),error=>error.code==='UNVERIFIED_CELESTIAL_SEED');
  for(const index of [-1,3,1.5,'1',NaN,Infinity])assert.throws(()=>createCelestialSeedExperiment(source,{index}),error=>error.code==='INVALID_SEED_INDEX');
});

test('missing selected source positions are rejected without dropping a body or substituting the origin',()=>{
  const source=buildAstronomyEvolution([fixture('a',[0,0,0]),fixture('b',[3,0,0],true)]),before=stableStringify(source);
  assert.equal(source.status,'PARTIAL');assert.throws(()=>createCelestialSeedExperiment(source,{index:1}),error=>error.code==='SEED_SOURCE_POSITION_UNAVAILABLE');
  assert.equal(createCelestialSeedExperiment(source,{index:0}).objects.length,2);assert.equal(stableStringify(source),before);
});

test('all 17 real bodies fit the experiment budget while preserving missing retrieval metadata and Halley provenance',async()=>{
  const products=await realProducts,result=buildAstronomyEvolution(products),seed=createCelestialSeedExperiment(result,{index:63}),serialized=JSON.stringify(seed);
  assert.equal(seed.objects.length,17);assert.equal(seed.initialConditions.sources.length,17);assert(serialized.length<RESOURCE_BUDGET.inputBytes);assert(Buffer.byteLength(serialized)<RESOURCE_BUDGET.inputBytes);
  assert.equal(seed.objects.filter(object=>object.name==='1P/Halley').length,1);assert.equal(new Set(seed.objects.map(object=>object.id)).size,17);
  for(const source of products){const record=seed.initialConditions.sources.find(record=>record.canonicalObjectId===source.canonicalObjectId);assert.deepEqual(record.source,source.source);assert.equal(record.source.license,source.source.license);assert.equal(record.velocitySourceHash,source.velocitySourceHash);}
  const copy=parseExperiment(serialized);copy.time.samples=3;assert.equal(runExperiment(copy).frames[0].objects.length,17);
});

test('new epochs and editable copies remain independent of previously created seeds',async()=>{
  const result=buildAstronomyEvolution(await realProducts,{selectedIds:['earth','mars']}),first=createCelestialSeedExperiment(result),before=stableStringify(first),second=createCelestialSeedExperiment(result,{index:63});
  assert.notEqual(first.initialConditions.sourceEpoch,second.initialConditions.sourceEpoch);assert.notDeepEqual(first.objects[0].coordinates,second.objects[0].coordinates);
  second.objects[0].coordinates[0]='999';second.initialConditions.sources[0].source.license='Edited user metadata';
  assert.equal(stableStringify(first),before);assert.notEqual(result.sources[0].source.license,'Edited user metadata');assert.notEqual(result.frames[63].objects[0].vertices[0][0],'999');
});

test('JSON export and reproduction retain celestial initial conditions without promoting imported metadata to source admission',async()=>{
  const experiment=createCelestialSeedExperiment(tetrahedron());experiment.time.samples=5;experiment.objects[1].transforms=[{type:'scaling',factors:['1+t/100','1','1']}];
  const calculated=runExperiment(experiment),bundle=await buildExport(calculated),decoded=JSON.parse(toJSON(bundle));
  assert.deepEqual(decoded.scientific.experiment.initialConditions,experiment.initialConditions);assert.equal(bundle.provenance.observation,false);assert.equal(bundle.provenance.kind,'USER_DEFINED_MATHEMATICS');
  assert.deepEqual(runExperiment(decoded.scientific.experiment),calculated);assert.throws(()=>createCelestialSeedExperiment(decoded.scientific),error=>error.code==='UNVERIFIED_CELESTIAL_SEED');
});

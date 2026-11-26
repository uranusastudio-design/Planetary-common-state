import test from 'node:test';
import assert from 'node:assert/strict';
import {AdmissionError,admitProduct,verifyArtifact,sha256,stableStringify,selectStoredRange,comparisonContract,geometricMinimum,temporalEncounters,projectedCrossings,velocityAt,orbitalGeometry} from './science.mjs';

// Analytic test fixtures only. Never exposed as observed or production data.
const sourceBytes = 'TEST_SYNTHETIC analytical geometry fixture';
const fixtureHash = await sha256(sourceBytes);
const verifiedSourceHash = await verifyArtifact(sourceBytes,fixtureHash);
const epoch = index => 2461000.5+index;
const sample = (position,index,velocity=null,segmentId='one') => ({position,epoch:epoch(index),velocity,segmentId});
const contract = (name,rows,extra={}) => ({productId:`test:${name}`,canonicalObjectId:`TEST_SYNTHETIC:${name}`,name,
  frame:'TEST_INERTIAL',origin:'TEST_ORIGIN',timeScale:'TDB',timeRepresentation:'JD',positionUnits:'AU',velocityUnits:'AU/day',velocityTimeScale:'TDB',
  source:{url:'https://example.invalid/test-fixture',version:'analytical-v1',retrievedAt:'2026-11-18T00:00:00.000Z',license:'TEST_FIXTURE_ONLY'},
  provenanceHash:fixtureHash,dataLevel:'TEST_SYNTHETIC',validity:{start:epoch(0),end:epoch(20)},uncertainty:'Exact test inputs; floating-point calculations',
  quality:'TEST_ONLY',limitations:['Synthetic test fixture, not observational data'],samples:rows,...extra});
const admit = input => admitProduct(input,{verifiedSourceHash});

test('hash validation checks bytes and recursive stable export preserves nested provenance',async()=>{
  assert.equal(await verifyArtifact(sourceBytes,fixtureHash),fixtureHash);
  await assert.rejects(verifyArtifact(sourceBytes+'x',fixtureHash),AdmissionError);
  const nested={z:{retained:'yes',a:{retainedAgain:42}},a:[{b:2,a:1}]};
  assert.deepEqual(JSON.parse(stableStringify(nested)),nested);
  assert.equal(stableStringify({z:2,a:1}),stableStringify({a:1,z:2}));
  assert.throws(()=>stableStringify({bad:NaN}),/Non-finite/);
});

test('admission fails closed on identity, source, hash, temporal, units, and finite data',()=>{
  const valid=contract('A',[sample([1,0,0],0)]);
  for(const field of ['canonicalObjectId','frame','origin','provenanceHash','uncertainty','quality','limitations']){
    const input=structuredClone(valid);delete input[field];assert.throws(()=>admit(input),AdmissionError,field);
  }
  assert.throws(()=>admitProduct(valid),/HASH_NOT_VERIFIED/);
  for(const extra of [{timeScale:'TAI'},{positionUnits:'Mpc'},{velocityUnits:'km/s'},{dataLevel:'OBSERVED'},
    {samples:[sample([NaN,0,0],0)]},{samples:[sample([1,0,0],0),sample([2,0,0],0)]},
    {samples:[sample([1,0,0],21)]},{source:{...valid.source,license:''}},{validity:{start:epoch(5),end:epoch(0)}}]){
    assert.throws(()=>admit({...valid,...extra}),AdmissionError);
  }
});

test('admitted source is deeply immutable and detached from mutable input',()=>{
  const input=contract('A',[sample([1,2,3],0)]),before=stableStringify(input),product=admit(input);
  assert.throws(()=>product.samples[0].position[0]=9,TypeError);
  assert.throws(()=>product.source.version='rewritten',TypeError);
  input.samples[0].position[0]=44;
  assert.equal(product.samples[0].position[0],1);
  assert.equal(stableStringify(product),before);
});

test('unknown acquisition time must be explicit null with matching pinned provenance, never a substituted generation time',()=>{
  const valid=contract('A',[sample([1,0,0],0)]);
  const reason='Frozen source declares generation time only; upstream acquisition time was not recorded.';
  const source={...valid.source,retrievedAt:null,generatedAt:'2026-11-18T00:00:00.000Z',retrievalStatus:'NOT_DECLARED_IN_FROZEN_METADATA',retrievalReason:reason};
  const provenance={retrievalMetadata:{status:source.retrievalStatus,reason,sourceHash:fixtureHash}};
  const unknown=admit({...valid,source,provenance});
  assert.equal(unknown.source.retrievedAt,null);
  assert.equal(unknown.source.generatedAt,source.generatedAt);
  assert.deepEqual(JSON.parse(stableStringify(unknown)).provenance,provenance);
  assert.throws(()=>admit({...valid,source:{...source,retrievedAt:source.generatedAt},provenance}),/CONTRADICTORY_RETRIEVAL_METADATA/);
  for(const changed of [{...source,retrievalReason:''},{...source,retrievalStatus:'UNKNOWN'},{...source,retrievedAt:undefined},
    {...source,retrievedAt:'not a timestamp'},{...source,retrievedAt:undefined,retrievalStatus:undefined,retrievalReason:undefined}]){
    assert.throws(()=>admit({...valid,source:changed,provenance}),/RETRIEVAL_TIME|MISSING_SOURCE_retrievedAt/);
  }
  assert.throws(()=>admit({...valid,source}),/RETRIEVAL_TIME/);
  assert.throws(()=>admit({...valid,source,provenance:{retrievalMetadata:{...provenance.retrievalMetadata,sourceHash:'unverified'}}}),/RETRIEVAL_TIME/);
  assert.throws(()=>admit({...valid,source,provenance:{retrievalMetadata:{...provenance.retrievalMetadata,reason:'different reason'}}}),/RETRIEVAL_TIME/);
});

test('TEST-05 incompatible frames, origins, timescales and time representations refuse comparisons',()=>{
  const a=admit(contract('A',[sample([0,0,0],0)]));
  for(const extra of [{frame:'OTHER_FRAME'},{origin:'OTHER_ORIGIN'},{timeScale:'TT'}]){
    const b=admit(contract('B',[sample([0,0,0],0)],extra));
    assert.equal(comparisonContract(a,b).status,'NOT_COMPARABLE');
    assert.throws(()=>geometricMinimum(a,b),AdmissionError);
    assert.throws(()=>temporalEncounters(a,b),AdmissionError);
  }
  const utc='2026-11-18T00:00:00.000Z';
  const iso={timeScale:'UTC',timeRepresentation:'ISO_8601',validity:{start:utc,end:utc},samples:[{epoch:utc,position:[0,0,0],velocity:null}]};
  const b=admit(contract('B',[],iso));
  assert.equal(comparisonContract(a,b).status,'NOT_COMPARABLE');
  assert.throws(()=>admit(contract('B',[],{...iso,timeScale:'TDB'})),/TIME_REPRESENTATION/);
  assert.throws(()=>admit(contract('B',[],{...iso,samples:[{epoch:'2026-02-30T00:00:00.000Z',position:[0,0,0]}]})),AdmissionError);
  assert.equal(comparisonContract(a,structuredClone(a)).status,'NOT_COMPARABLE');
});

test('TEST-03 projected crossing with separated Z is not a 3D intersection',()=>{
  const a=admit(contract('A',[sample([-1,0,0],0),sample([1,0,0],1)]));
  const b=admit(contract('B',[sample([0,-1,4],0),sample([0,1,4],1)]));
  const result=projectedCrossings(a,b);
  assert.equal(result.candidates.length,1);
  assert.equal(result.candidates[0].status,'PROJECTED_CROSSING');
  assert.equal(result.candidates[0].semantics,'DISPLAY_POLYLINE_CANDIDATE');
  assert.deepEqual(result.candidates[0].point,[0,0]);
  assert.equal(result.candidates[0].displayDepthDifference,4);
  assert.equal(geometricMinimum(a,b).minimum.distance,Math.sqrt(18));
  assert.equal(a.samples.length,2,'Crossing does not create a source state');
});

test('projected crossing handles parallel, collinear and zero-length segments explicitly',()=>{
  const a=admit(contract('A',[sample([0,0,0],0),sample([2,0,0],1)]));
  const parallel=admit(contract('B',[sample([0,1,0],0),sample([2,1,0],1)]));
  assert.equal(projectedCrossings(a,parallel).candidates.length,0);
  const overlap=admit(contract('C',[sample([1,0,2],0),sample([3,0,2],1)]));
  const c=projectedCrossings(a,overlap).candidates[0];
  assert.equal(c.kind,'COLLINEAR_OR_DEGENERATE_OVERLAP');assert.equal(c.point,null);
  const point=admit(contract('D',[sample([1,0,3],0),sample([1,0,3],1)]));
  assert.equal(projectedCrossings(a,point).candidates.length,1);
  assert.throws(()=>projectedCrossings(a,point,{plane:'FOO'}),RangeError);
});

test('TEST-04 independent-time geometric minimum differs from simultaneous minimum',()=>{
  const a=admit(contract('A',[sample([0,0,0],0),sample([1,0,0],1),sample([2,0,0],2)]));
  const b=admit(contract('B',[sample([2,0,0],0),sample([3,0,0],1),sample([4,0,0],2)]));
  const geom=geometricMinimum(a,b),temporal=temporalEncounters(a,b);
  assert.equal(geom.minimum.distance,0);
  assert.equal(geom.minimum.epochA,epoch(2));assert.equal(geom.minimum.epochB,epoch(0));
  assert.equal(temporal.minimum.distance,2);
  assert.equal(geom.status,'SAMPLED_GEOMETRIC_MINIMUM');
  assert.equal(temporal.commonSampleCount,3);
  assert(geom.limitations.join(' ').includes('not continuous minimum or MOID'));
});

test('temporal local minima are candidates with explicit boundary semantics',()=>{
  const a=admit(contract('A',[sample([0,0,0],0),sample([0,0,0],1),sample([0,0,0],2)]));
  const b=admit(contract('B',[sample([2,0,0],0),sample([1,0,0],1),sample([3,0,0],2)]));
  const temporal=temporalEncounters(a,b);
  assert.equal(temporal.events.length,1);assert.equal(temporal.events[0].status,'SAMPLED_TEMPORAL_MINIMUM_CANDIDATE');
  assert.deepEqual(temporal.events[0].bracket,[epoch(0),epoch(2)]);
});

test('TEST-07 missing positions, unmatched epochs and explicit segment gaps are never filled',()=>{
  const a=admit(contract('A',[sample([0,0,0],0),sample(null,1),sample([0,0,0],2)]));
  const b=admit(contract('B',[sample([3,0,0],0),sample([1,0,0],1),sample([2,0,0],2)]));
  const result=temporalEncounters(a,b);
  assert.equal(result.commonSampleCount,2);assert(result.events.every(e=>e.isolated&&e.status==='BOUNDARY_MINIMUM'));
  assert.equal(projectedCrossings(a,b).candidates.length,0);
  const c=admit(contract('C',[sample([3,0,0],5)]));
  assert.equal(temporalEncounters(a,c).status,'NO_COMMON_VALID_SAMPLES');
  const segmented=admit(contract('D',[sample([0,0,0],0,null,'one'),sample([0,0,0],1,null,'two')]));
  assert(temporalEncounters(segmented,b).events.every(e=>e.status==='BOUNDARY_MINIMUM'));
  assert.equal(velocityAt(a,epoch(1)).status,'VELOCITY_UNAVAILABLE');
});

test('TEST-06 source velocity, relative direction, inclination and named-plane nodes are consistent',()=>{
  const a=admit(contract('A',[sample([1,0,0],0,[0,1,1])]));
  const b=admit(contract('B',[sample([2,0,0],0,[0,3,1])]));
  assert.deepEqual(velocityAt(a,epoch(0)).vector,[0,1,1]);
  assert.equal(velocityAt(a,epoch(0)).speed,Math.sqrt(2));
  assert.deepEqual(temporalEncounters(a,b).samples[0].relativeVelocity.vector,[0,2,0]);
  const geometry=orbitalGeometry(a,epoch(0),{normal:[0,0,1],name:'Test XY'});
  assert.equal(geometry.node,'ASCENDING_NODE_AT_SAMPLE');
  assert(Math.abs(geometry.inclinationDeg-45)<1e-12);
  assert.equal(geometry.plane.name,'Test XY');
  assert.throws(()=>orbitalGeometry(a,epoch(0),{normal:[0,0,0]}),RangeError);
  const zero=admit(contract('Z',[sample([1,0,0],0,[0,0,0])]));
  assert.equal(velocityAt(zero,epoch(0)).speed,0);
  assert.equal(orbitalGeometry(zero,epoch(0)).status,'DEGENERATE_ANGULAR_MOMENTUM');
});

test('TEST-08 analysis results retain traceability and round-trip without loss or source mutation',()=>{
  const a=admit(contract('A',[sample([1,0,0],0,[0,1,0])]));
  const b=admit(contract('B',[sample([2,0,0],0,[0,1,0])]));
  const before=stableStringify([a,b]);
  for(const result of [geometricMinimum(a,b),temporalEncounters(a,b),projectedCrossings(a,b)]){
    const restored=JSON.parse(stableStringify(result));
    assert.deepEqual(restored,result);
    assert.deepEqual(restored.sourceHashes,[fixtureHash,fixtureHash]);
    assert.equal(restored.sources[0].license,'TEST_FIXTURE_ONLY');
  }
  assert.equal(stableStringify([a,b]),before);
});

test('velocity derivative timescale is explicit and cannot be mixed across products',()=>{
  const base=contract('A',[sample([1,0,0],0,[0,1,0])]);
  const missing=structuredClone(base);delete missing.velocityTimeScale;
  assert.throws(()=>admit(missing),/UNVERIFIED_VELOCITY_TIME_SCALE/);
  assert.throws(()=>admit({...base,velocityTimeScale:'UTC'}),/UNVERIFIED_VELOCITY_TIME_SCALE/);
  const a=admit(base),b=admit(contract('B',[sample([2,0,0],0,[0,2,0])],{velocityTimeScale:'TT'}));
  const result=temporalEncounters(a,b);
  assert.equal(result.samples[0].distance,1,'Position comparison remains supported');
  assert.equal(result.samples[0].relativeVelocity,null);
  assert.equal(result.samples[0].relativeVelocityStatus,'INCOMPATIBLE_VELOCITY_TIME_SCALE');
  const c=admit(contract('C',[sample([3,0,0],0,[0,3,0])]));
  assert.equal(temporalEncounters(a,c).samples[0].relativeVelocity.velocityTimeScale,'TDB');
  assert.equal(velocityAt(a,epoch(0)).velocityTimeScale,'TDB');
  assert.equal(orbitalGeometry(a,epoch(0)).velocityTimeScale,'TDB');
});

test('selected exact-sample ranges are traceable and cannot claim an out-of-domain interval',()=>{
  const a=admit(contract('A',[sample([0,0,0],0),sample([1,0,0],1),sample([2,0,0],2)]));
  const selected=selectStoredRange(a,epoch(1),epoch(2));
  assert.deepEqual(selected.samples.map(row=>row.epoch),[epoch(1),epoch(2)]);
  assert.equal(selected.provenanceHash,a.provenanceHash);
  assert.equal(a.samples.length,3);
  assert.equal(geometricMinimum(selected,a).selections[0].start,epoch(1));
  assert.throws(()=>selectStoredRange(a,epoch(-1),epoch(2)),/SELECTION_OUTSIDE_VALIDITY/);
});

test('shared endpoint projected crossings are counted once with every segment reference retained',()=>{
  const a=admit(contract('A',[sample([-1,0,0],0),sample([0,0,0],1),sample([1,0,0],2)]));
  const b=admit(contract('B',[sample([0,-1,4],0),sample([0,1,4],1)]));
  const result=projectedCrossings(a,b);
  assert.equal(result.candidates.length,1);
  assert.equal(result.candidates[0].supportingSegments.length,2);
  assert.deepEqual(result.candidates[0].point,[0,0]);
});

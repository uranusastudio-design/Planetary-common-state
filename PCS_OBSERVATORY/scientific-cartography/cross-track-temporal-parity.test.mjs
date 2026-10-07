import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {
  DEFAULT_EPOCHS,
  createEpochState,
  createMultiEpochState,
  createTrajectory,
  createStateVector,
  addDisplayCoordinates,
} from './temporal-product-engine.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here,'..');
const objectIds=['earth','moon','mars','jupiter','mercury','venus','saturn','uranus','neptune'];
const runtimeFiles=[
  'deep-space-registry.js',
  'solar-system-core.js',
  'data/solar-system/normalized/major-bodies-horizons-de441.js',
  'data/solar-system/normalized/small-bodies-sbdb.js',
  'data/solar-system/normalized/interstellar-objects-horizons.js',
  'deep-space-ephemeris-cache.js',
  'deep-space-ephemeris.js',
  'deep-space-temporal-state.js',
  'small-body-catalog.js',
  'interstellar-objects.js',
  'deep-space-temporal-evolution.js',
];
const window={};
const context=vm.createContext({window,Date,Math,RangeError,Object,Number,String,Boolean,Infinity,Set});
for(const file of runtimeFiles)vm.runInContext(await readFile(resolve(root,file),'utf8'),context,{filename:file});
const phase1=window.PCSDeepSpaceTemporalState;
const trackA=window.PCSDeepSpaceTemporalEvolution;
const maxResidual=(a,b)=>Math.max(...a.map((value,index)=>Math.abs(value-b[index])));
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

const summary={
  reference_epochs:DEFAULT_EPOCHS,
  objects:objectIds,
  state_comparisons:0,
  trajectory_samples:0,
  state_vector_comparisons:0,
  max_position_residual_au:0,
  max_velocity_residual_au_per_day:0,
  max_trajectory_residual_au:0,
  max_reversibility_residual_au:0,
};

test('Track A and Track B expose identical canonical state components and metadata',()=>{
  for(const objectId of objectIds){
    const multi=createMultiEpochState(trackA,{objectId,epochs:DEFAULT_EPOCHS});
    for(const [index,epoch] of DEFAULT_EPOCHS.entries()){
      const a=trackA.stateAt({objectId,epoch});
      const b=createEpochState(trackA,{objectId,epoch}).scientific_coordinates;
      const bm=multi.scientific_coordinates.states[index];
      assert.equal(a.available,true,`${objectId} ${epoch}`);
      for(const candidate of [b,bm]){
        summary.max_position_residual_au=Math.max(summary.max_position_residual_au,maxResidual(a.positionAu,candidate.position));
        summary.max_velocity_residual_au_per_day=Math.max(summary.max_velocity_residual_au_per_day,maxResidual(a.velocityAuPerDay,candidate.velocity));
        assert.deepEqual(candidate.position,[...a.positionAu]);
        assert.deepEqual(candidate.velocity,[...a.velocityAuPerDay]);
        assert.equal(candidate.epoch,a.epoch);
        assert.equal(candidate.time_standard,a.timeStandard);
        assert.equal(candidate.time_mode,a.timeMode);
        assert.equal(candidate.reference_frame,a.frame);
        assert.equal(candidate.position_units,'AU');
        assert.equal(candidate.velocity_units,'AU/day');
        assert.equal(candidate.source_model,a.provenance.solutionId||a.provenance.source);
        assert.deepEqual(candidate.provenance,JSON.parse(JSON.stringify(a.provenance)));
      }
      summary.state_comparisons+=1;
    }
  }
});

test('Track A and Track B trajectories preserve all 64 scientific samples',()=>{
  for(const objectId of objectIds){
    const a=trackA.trajectory({objectId,startEpoch:DEFAULT_EPOCHS[0],endEpoch:DEFAULT_EPOCHS[2],samples:64});
    const b=createTrajectory(trackA,{objectId,startEpoch:DEFAULT_EPOCHS[0],endEpoch:DEFAULT_EPOCHS[2],sampleCount:64}).scientific_coordinates;
    assert.equal(a.available,true,objectId);
    assert.equal(b.sample_count,a.sampleCount);
    assert.deepEqual(b.sample_epochs,Array.from(a.samples,state=>state.epoch));
    assert.equal(b.reference_frame,a.frame);
    assert.equal(b.position_units,'AU');
    assert.equal(b.source_model,a.provenance.solutionId||a.provenance.source);
    assert.deepEqual(b.provenance,JSON.parse(JSON.stringify(a.provenance)));
    for(const [index,sample] of a.samples.entries()){
      summary.max_trajectory_residual_au=Math.max(summary.max_trajectory_residual_au,maxResidual(sample.positionAu,b.samples[index].position));
      assert.equal(b.samples[index].epoch,sample.epoch);
      assert.deepEqual(b.samples[index].position,[...sample.positionAu]);
      summary.trajectory_samples+=1;
    }
  }
});

test('Track A and Track B state vectors have component-level r/v parity',()=>{
  for(const objectId of objectIds){
    for(const epoch of DEFAULT_EPOCHS){
      const a=trackA.stateAt({objectId,epoch});
      const b=createStateVector(trackA,{objectId,epoch}).scientific_coordinates;
      const r=[b.r_x,b.r_y,b.r_z],v=[b.v_x,b.v_y,b.v_z];
      summary.max_position_residual_au=Math.max(summary.max_position_residual_au,maxResidual(a.positionAu,r));
      summary.max_velocity_residual_au_per_day=Math.max(summary.max_velocity_residual_au_per_day,maxResidual(a.velocityAuPerDay,v));
      assert.deepEqual(r,[...a.positionAu]);
      assert.deepEqual(v,[...a.velocityAuPerDay]);
      assert.equal(b.time_mode,'EVOLVED');
      assert.equal(b.time_standard,a.timeStandard);
      assert.equal(b.frame,a.frame);
      summary.state_vector_comparisons+=1;
    }
  }
});

test('OBSERVED, SYNCHRONIZED, and EVOLVED remain distinct without alias or fallback',()=>{
  const epoch=DEFAULT_EPOCHS[0];
  const observed=phase1.derive({mode:'OBSERVED',objectId:'mars',observerId:'earth',arrivalEpoch:epoch});
  const synchronized=phase1.derive({mode:'SYNCHRONIZED',objectId:'mars',referenceEpoch:epoch});
  const evolved=trackA.stateAt({objectId:'mars',epoch});
  const cartography=createEpochState(trackA,{objectId:'mars',epoch}).scientific_coordinates;
  assert.equal(observed.timeMode,'OBSERVED');
  assert.equal(synchronized.timeMode,'SYNCHRONIZED');
  assert.equal(evolved.timeMode,'EVOLVED');
  assert.equal(cartography.time_mode,'EVOLVED');
  assert.notEqual(observed.sourceEpoch,observed.arrivalEpoch);
  assert.deepEqual([...synchronized.positionAu],[...evolved.positionAu]);
  assert.notDeepEqual([...observed.positionAu],[...synchronized.positionAu]);
});

test('T0 to T1 to T0 is reversible independently and across tracks',()=>{
  for(const objectId of objectIds){
    const a0=trackA.stateAt({objectId,epoch:DEFAULT_EPOCHS[0]});
    trackA.stateAt({objectId,epoch:DEFAULT_EPOCHS[1]});
    const aReturn=trackA.stateAt({objectId,epoch:DEFAULT_EPOCHS[0]});
    const b0=createEpochState(trackA,{objectId,epoch:DEFAULT_EPOCHS[0]}).scientific_coordinates;
    createEpochState(trackA,{objectId,epoch:DEFAULT_EPOCHS[1]});
    const bReturn=createEpochState(trackA,{objectId,epoch:DEFAULT_EPOCHS[0]}).scientific_coordinates;
    for(const residual of [maxResidual(a0.positionAu,aReturn.positionAu),maxResidual(b0.position,bReturn.position),maxResidual(a0.positionAu,b0.position)]){
      summary.max_reversibility_residual_au=Math.max(summary.max_reversibility_residual_au,residual);
      assert.equal(residual,0,objectId);
    }
  }
});

test('1I and unsupported large-scale families fail closed with no synthetic motion',()=>{
  const oneA=trackA.stateAt({objectId:'interstellar:1I',epoch:DEFAULT_EPOCHS[0]});
  assert.equal(oneA.available,false);
  assert.equal(oneA.status,'OUTSIDE VALIDATED TEMPORAL DOMAIN');
  assert.throws(()=>createEpochState(trackA,{objectId:'interstellar:1I',epoch:DEFAULT_EPOCHS[0]}),/OUTSIDE VALIDATED TEMPORAL DOMAIN/);
  for(const [family,classification,status] of [
    ['LANIAKEA','STATIC_REFERENCE','TEMPORAL EVOLUTION UNAVAILABLE'],
    ['LOCAL_COSMIC_WEB','STATIC_REFERENCE','TEMPORAL EVOLUTION UNAVAILABLE'],
    ['COSMIC_WEB','PAST_LIGHT_CONE_ONLY','PAST LIGHT CONE ONLY'],
    ['PLANCK','PAST_LIGHT_CONE_ONLY','PAST LIGHT CONE ONLY'],
    ['OBSERVABLE_UNIVERSE','PAST_LIGHT_CONE_ONLY','PAST LIGHT CONE ONLY'],
    ['VIRGO_CLUSTER','INSUFFICIENT_TEMPORAL_DATA','INSUFFICIENT TEMPORAL DATA'],
  ]){
    const result=trackA.stateAt({family,epoch:DEFAULT_EPOCHS[0]});
    assert.equal(result.available,false,family);
    assert.equal(result.classification,classification,family);
    assert.equal(result.status,status,family);
    assert.equal(result.geometryMotion,false,family);
  }
});

test('all 68 temporal product identities and scientific hashes are exact',async()=>{
  const registry=JSON.parse(await readFile(resolve(here,'output/temporal-4d-v1/registry.json'),'utf8'));
  assert.equal(registry.products.length,68);
  for(const entry of registry.products){
    const product=JSON.parse(await readFile(resolve(here,entry.files.JSON.replace('output/temporal-4d-v1/','output/temporal-4d-v1/')),'utf8'));
    assert.equal(product.object_id,entry.canonicalObjectId);
    assert.equal(product.product_type,entry.productType);
    assert.equal(product.scientific_hash,entry.scientificHash);
    assert.equal(hash(product.scientific_coordinates),entry.scientificHash);
    assert.equal(product.field_admission,'NOT_REQUESTED');
    assert.equal(product.display_coordinates.points.every(point=>Array.isArray(point.source)&&point.source.length===3),true);
  }
});

test('deterministic products and display projections reproduce exactly',()=>{
  for(const objectId of objectIds){
    const factories=[
      ()=>createEpochState(trackA,{objectId,epoch:DEFAULT_EPOCHS[0]}),
      ()=>createMultiEpochState(trackA,{objectId,epochs:DEFAULT_EPOCHS}),
      ()=>createTrajectory(trackA,{objectId,startEpoch:DEFAULT_EPOCHS[0],endEpoch:DEFAULT_EPOCHS[2],sampleCount:64}),
      ()=>createStateVector(trackA,{objectId,epoch:DEFAULT_EPOCHS[0]}),
    ];
    for(const factory of factories){
      const first=addDisplayCoordinates(factory());
      const second=addDisplayCoordinates(factory());
      assert.deepEqual(first,second);
      assert.equal(first.scientific_hash,second.scientific_hash);
    }
  }
});

test('emit machine-readable parity summary',()=>{
  assert.equal(summary.state_comparisons,27);
  assert.equal(summary.trajectory_samples,576);
  assert.equal(summary.state_vector_comparisons,27);
  console.log(`PCS_CROSS_TRACK_PARITY ${JSON.stringify(summary)}`);
});

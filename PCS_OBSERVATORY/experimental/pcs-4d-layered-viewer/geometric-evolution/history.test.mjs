import test from 'node:test';
import assert from 'node:assert/strict';
import Decimal from './vendor/decimal.mjs';
import {DEFAULT_LAYERS,buildHistory,normalizeLayers} from './history.mjs';
import {computeNormalization,normalizePosition} from './renderer.mjs';

const layers=(visible)=>DEFAULT_LAYERS.map(layer=>({...layer,visible:visible.includes(layer.id)}));
const fixture=(count=100)=>({dataMode:'PURE_MATHEMATICS',precision:{digits:50},positionUnit:'u',time:{breakBefore:[]},frames:Array.from({length:count},(_,i)=>({t:String(i),objects:[{id:'p',status:'VALID',vertices:[[String(i),'0','0']],edges:[],faces:[],unit:'u'}]}))});

test('history LOD leaves the complete computation unchanged and fits display budgets',()=>{
  const source=fixture(200),before=JSON.stringify(source),result=buildHistory(source,{index:199,layers:layers(['CURRENT','HISTORICAL','ACCUMULATED']),maxHistoryFrames:8,maxVertices:16});
  assert.equal(JSON.stringify(source),before);
  assert(result.renderedVertexCount<=16);
  assert.equal(result.chosenFrames.HISTORICAL.length,8);
  assert.equal(result.sourceFrameCount,200);
  assert(result.items.some(item=>item.layerId==='CURRENT'&&item.t==='199'));
  assert(result.omittedItems>0);
});

test('trails never bridge a declared time break or an invalid omitted sample',()=>{
  const source=fixture(6);source.time.breakBefore=[3];
  let result=buildHistory(source,{index:5,layers:layers(['TRAILS']),maxHistoryFrames:2});
  assert.equal(result.items.length,0);
  source.time.breakBefore=[];source.frames[2].objects[0]={id:'p',status:'UNDEFINED',vertices:[],edges:[],faces:[]};
  result=buildHistory(source,{index:5,layers:layers(['TRAILS']),maxHistoryFrames:2});
  assert.equal(result.items.length,0);
  source.frames[2].objects[0]={id:'p',status:'VALID',vertices:[['2','0','0']],edges:[],faces:[]};
  assert.equal(buildHistory(source,{index:5,layers:layers(['TRAILS']),maxHistoryFrames:2}).items.length,1);
});

test('each history layer applies its own finite time interval',()=>{
  const settings=layers(['HISTORICAL','PERIODIC_COMPARISON']);
  settings.find(x=>x.id==='HISTORICAL').timeStart='20';settings.find(x=>x.id==='HISTORICAL').timeEnd='22';
  settings.find(x=>x.id==='PERIODIC_COMPARISON').timeStart='40';settings.find(x=>x.id==='PERIODIC_COMPARISON').timeEnd='45';
  const result=buildHistory(fixture(),{index:50,layers:settings});
  assert.deepEqual(result.chosenFrames.HISTORICAL,[20,21,22]);
  assert.deepEqual(result.chosenFrames.PERIODIC_COMPARISON,[40,45]);
  assert(result.limitations.some(x=>x.includes('does not establish periodicity')));
});

test('envelope is a sampled AABB with explicit approximate semantics',()=>{
  const result=buildHistory(fixture(5),{index:4,layers:layers(['ENVELOPE'])});
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].status,'APPROXIMATE');
  assert.equal(result.items[0].method,'AABB_OF_COMPUTED_SAMPLES');
  assert.deepEqual(result.items[0].vertices[7],['4','0','0']);
  assert(result.limitations.some(x=>x.includes('not a continuous geometry envelope')));
});

test('layer and resource validation does not accept Infinity as a finite bound',()=>{
  const settings=layers(['CURRENT']);settings[0].timeEnd='Infinity';
  assert.throws(()=>normalizeLayers(settings),{code:'INVALID_LAYER_TIME_RANGE'});
  assert.throws(()=>buildHistory(fixture(),{maxVertices:12001}),{code:'RESOURCE_LIMIT'});
  assert.throws(()=>normalizeLayers(DEFAULT_LAYERS.slice(1)),{code:'INVALID_LAYERS'});
});

test('decimal normalization displays huge coordinates without Number overflow',()=>{
  const source=fixture(2);source.frames[0].objects[0].vertices=[['0','0','0']];source.frames[1].objects[0].vertices=[['1e400','0','0']];
  const norm=computeNormalization(source);
  assert.equal(norm.span,'1e+400');
  assert.deepEqual(normalizePosition(['0','0','0'],norm).position,[-.5,0,0]);
  assert.deepEqual(normalizePosition(['1e400','0','0'],norm).position,[.5,0,0]);
});

test('large offsets retain a small representable span at the declared precision',()=>{
  const D=Decimal.clone({precision:150}),offset=new D('1e100'),source=fixture(2);source.precision.digits=150;
  source.frames[0].objects[0].vertices=[[offset.toString(),'0','0']];source.frames[1].objects[0].vertices=[[offset.plus(1).toString(),'0','0']];
  const norm=computeNormalization(source);assert.equal(norm.span,'1');
  assert.deepEqual(normalizePosition(source.frames[1].objects[0].vertices[0],norm).position,[.5,0,0]);
});

test('display underflow and missing coordinates remain explicit, never zero-filled',()=>{
  const norm={minimum:['0','0','0'],extent:['1','1e-1000','0'],span:'1',precision:74};
  assert.equal(normalizePosition(['0','1e-1000','0'],norm).status,'DISPLAY_RANGE_EXCEEDED');
  assert.equal(normalizePosition(['NaN','0','0'],norm).status,'UNDEFINED');
  assert.equal(normalizePosition(['NaN','0','0'],norm).position,null);
});

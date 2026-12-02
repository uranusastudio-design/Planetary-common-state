import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRelationDisplay,DISPLAY_RELATION_ID,RELATION_DISPLAY_BUDGET} from './relation-display.mjs';
import {runExperiment,EXPERIMENT_SCHEMA} from './engine.mjs';
import {buildHistory,DEFAULT_LAYERS} from './history.mjs';
import {buildExport,toJSON} from './export.mjs';

const triangle=()=>({schemaVersion:EXPERIMENT_SCHEMA,mode:'PURE_MATHEMATICS',unit:'AU',precision:50,parameters:{},
  time:{start:'-1',end:'1',samples:3,method:'LINEAR',unit:'year'},
  objects:[['a',['0','0','0']],['b',['3','0','0']],['c',['0','4','0']]].map(([id,coordinates])=>({id,type:'point',coordinates,unit:'AU',transforms:[]})),
  analysis:{mode:'FINITE_DOMAIN',points:[{objectId:'b',index:0},{objectId:'c',index:0},{objectId:'a',index:0}]}
});
const relation=frame=>frame.objects.find(object=>object.id===DISPLAY_RELATION_ID);
const onlyLayers=ids=>DEFAULT_LAYERS.map(layer=>({...layer,visible:ids.includes(layer.id)}));
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};

test('closed triangles connect the exact selected same-time coordinates without changing scientific objects',()=>{
  const scientific=freeze(runExperiment(triangle())),before=JSON.stringify(scientific),view=buildRelationDisplay(scientific);
  assert.equal(JSON.stringify(scientific),before);assert.notEqual(view.result,scientific);
  assert.equal(view.result.analysis,scientific.analysis);assert.equal(view.result.time,scientific.time);
  for(const [index,frame]of view.result.frames.entries()){
    const line=relation(frame);assert.equal(line.status,'VALID');assert.equal(line.displayOnly,true);assert.equal(line.type,'DISPLAY_RELATION');
    assert.deepEqual(line.vertices,[['3','0','0'],['0','4','0'],['0','0','0']]);
    assert.deepEqual(line.edges,[[0,1],[1,2],[2,0]]);assert.deepEqual(line.faces,[]);assert.equal(line.unit,'AU');
    assert.equal(line.sourceTime,scientific.frames[index].t);assert.equal(frame.metrics,scientific.frames[index].metrics);
    scientific.frames[index].objects.forEach((object,i)=>assert.equal(frame.objects[i],object));
  }
});

test('NONE keeps the original result and two points create a single segment',()=>{
  const scientific=runExperiment(triangle());assert.equal(buildRelationDisplay(scientific,{mode:'NONE'}).result,scientific);
  scientific.experiment.analysis.points=[{objectId:'a',index:0},{objectId:'b',index:0}];
  const line=relation(buildRelationDisplay(scientific).result.frames[0]);assert.deepEqual(line.edges,[[0,1]]);assert.equal(line.vertices.length,2);
});

test('default selection preserves point order and repeated explicit references are not silently removed',()=>{
  const definition=triangle();delete definition.analysis.points;const scientific=runExperiment(definition);
  assert.deepEqual(relation(buildRelationDisplay(scientific).result.frames[0]).vertices,[['0','0','0'],['3','0','0'],['0','4','0']]);
  scientific.experiment.analysis.points=[{objectId:'b',index:0},{objectId:'a',index:0},{objectId:'b',index:0}];
  assert.deepEqual(relation(buildRelationDisplay(scientific).result.frames[0]).vertices,[['3','0','0'],['0','0','0'],['3','0','0']]);
});

test('relations follow arbitrary computed transformations at each sample, not initial coordinates',()=>{
  const definition=triangle();definition.objects[1].transforms=[{type:'translation',vector:['t','2*t','-t']}];
  definition.objects[2].transforms=[{type:'deformation',coordinates:['x','y+t*t','t']}];
  const scientific=runExperiment(definition),before=JSON.stringify(scientific),view=buildRelationDisplay(scientific);
  for(const [index,frame]of view.result.frames.entries()){
    const line=relation(frame),source=scientific.frames[index];
    assert.deepEqual(line.vertices,[source.objects[1].vertices[0],source.objects[2].vertices[0],source.objects[0].vertices[0]]);
    assert.notEqual(line.vertices[0],source.objects[1].vertices[0]);
  }
  assert.notDeepEqual(relation(view.result.frames[0]).vertices,relation(view.result.frames.at(-1)).vertices);
  assert.equal(JSON.stringify(scientific),before);
});

test('display connections preserve decimal strings beyond binary64 range without conversion or zero substitution',()=>{
  const scientific=runExperiment(triangle());
  scientific.frames[0].objects[1].vertices=[['1e400','-0.000','1e-400']];
  const line=relation(buildRelationDisplay(scientific).result.frames[0]);
  assert.equal(line.status,'VALID');assert.deepEqual(line.vertices[0],['1e400','-0.000','1e-400']);
});

test('missing or invalid selected points remain undefined and history never bridges the gap',()=>{
  const scientific=runExperiment(triangle());scientific.frames[1].objects[1]={...scientific.frames[1].objects[1],status:'UNDEFINED',vertices:[]};
  const view=buildRelationDisplay(scientific);assert.equal(relation(view.result.frames[1]).status,'UNDEFINED');assert.deepEqual(relation(view.result.frames[1]).vertices,[]);
  assert(view.limitations.some(text=>text.includes('1 frame(s)')));
  const history=buildHistory(view.result,{index:2,layers:onlyLayers(['TRAILS']),maxHistoryFrames:2});
  assert.equal(history.items.filter(item=>item.objectId===DISPLAY_RELATION_ID).length,0);
  scientific.frames[1].objects[1]={...scientific.frames[0].objects[1]};scientific.time.breakBefore=[1];
  const declaredGap=buildRelationDisplay(scientific);
  assert.equal(declaredGap.result.time,scientific.time);
  assert.equal(buildHistory(declaredGap.result,{index:2,layers:onlyLayers(['TRAILS']),maxHistoryFrames:2}).items.filter(item=>item.objectId===DISPLAY_RELATION_ID).length,0);
});

test('invalid selection and ambiguous or nonfinite points cannot be silently substituted',()=>{
  const scientific=runExperiment(triangle());scientific.experiment.analysis.points=[{objectId:'missing',index:0},{objectId:'a',index:0}];
  assert(buildRelationDisplay(scientific).result.frames.every(frame=>relation(frame).status==='UNDEFINED'));
  scientific.experiment.analysis.points=[{objectId:'a',index:-1}];assert.throws(()=>buildRelationDisplay(scientific),{code:'INVALID_RELATION_SELECTION'});
  scientific.experiment.analysis.points=[{objectId:'a',index:0},{objectId:'b',index:0}];
  scientific.frames[0].objects.push(scientific.frames[0].objects[0]);
  assert.equal(relation(buildRelationDisplay(scientific).result.frames[0]).status,'UNDEFINED');
  scientific.frames[1].objects[1].vertices=[['Infinity','0','0']];
  assert.equal(relation(buildRelationDisplay(scientific).result.frames[1]).status,'UNDEFINED');
  scientific.experiment.analysis.points=[];
  assert(buildRelationDisplay(scientific).result.frames.every(frame=>relation(frame).status==='UNDEFINED'));
});

test('all-pairs topology has an explicit display budget without reducing scientific samples',()=>{
  const definition=triangle();definition.objects=Array.from({length:65},(_,i)=>({id:`p${i}`,type:'point',coordinates:[String(i),'0','0'],unit:'AU'}));delete definition.analysis.points;
  const scientific=runExperiment(definition),before=JSON.stringify(scientific);
  assert.throws(()=>buildRelationDisplay(scientific,{mode:'ALL_PAIRS'}),{code:'DISPLAY_RELATION_RESOURCE_LIMIT'});
  assert.equal(JSON.stringify(scientific),before);assert.equal(relation(buildRelationDisplay(scientific).result.frames[0]).edges.length,65);
  scientific.experiment.analysis.points=scientific.frames[0].objects.slice(0,64).map(object=>({objectId:object.id,index:0}));
  const all=relation(buildRelationDisplay(scientific,{mode:'ALL_PAIRS'}).result.frames[0]);assert.equal(all.vertices.length,64);assert.equal(all.edges.length,2016);
  assert.equal(RELATION_DISPLAY_BUDGET.allPairsPoints,64);
  assert.deepEqual(all.edges[0],[0,1]);assert.deepEqual(all.edges.at(-1),[62,63]);
});

test('repeated display augmentation and invalid modes are rejected without overwriting an object',()=>{
  const scientific=runExperiment(triangle()),view=buildRelationDisplay(scientific);
  assert.throws(()=>buildRelationDisplay(view.result),{code:'DISPLAY_RELATION_ID_COLLISION'});
  assert.throws(()=>buildRelationDisplay(scientific,{mode:'ORBIT'}),{code:'INVALID_RELATION_MODE'});
});

test('display augmentation leaves original analysis and reproducible scientific export hashes unchanged',async()=>{
  const scientific=runExperiment(triangle()),first=await buildExport(scientific),before=toJSON(first);
  const view=buildRelationDisplay(scientific);buildHistory(view.result,{index:2,layers:onlyLayers(['CURRENT','ACCUMULATED'])});
  const after=await buildExport(scientific);
  assert.equal(first.scientificHash,after.scientificHash);assert.equal(toJSON(first),before);
  assert.equal(after.scientific.frames[0].objects.some(object=>object.displayOnly),false);
  assert.deepEqual(after.scientific.analysis,scientific.analysis);
  assert.equal(view.result.frames[0].objects.length,scientific.frames[0].objects.length+1);
});

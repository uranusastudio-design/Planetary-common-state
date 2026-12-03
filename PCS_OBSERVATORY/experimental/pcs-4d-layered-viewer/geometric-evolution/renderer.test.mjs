import test from 'node:test';import assert from 'node:assert/strict';import {rotateDisplayPoint,createRenderer,normalizeDisplayOptions} from './renderer.mjs';
import {DEFAULT_LAYERS} from './history.mjs';
const close=(a,b)=>assert(Math.abs(a-b)<1e-12,`${a} != ${b}`);
test('display rotation preserves 3D norms, distances, and right-handed quarter turns',()=>{
 const h=Math.SQRT1_2;
 for(const [q,p,expected]of [[[0,0,h,h],[1,0,0],[0,1,0]],[[h,0,0,h],[0,1,0],[0,0,1]],[[0,h,0,h],[0,0,1],[1,0,0]]])rotateDisplayPoint(p,q).forEach((v,i)=>close(v,expected[i]));
 const a=[.3,-.4,.5],b=[-.1,.7,-.8];
 for(let i=0;i<100;i++){const q=[Math.sin(i),Math.cos(i*.5),Math.sin(i*.3),Math.cos(i*.2)],ra=rotateDisplayPoint(a,q),rb=rotateDisplayPoint(b,q);close(Math.hypot(...ra),Math.hypot(...a));close(Math.hypot(...ra.map((v,j)=>v-rb[j])),Math.hypot(...a.map((v,j)=>v-b[j])));}
});

test('celestial-seeded history draws same-time closed outlines and separate reference guides without changing calculated frames',()=>{
 const ctx=new Proxy({}, {get:(target,key)=>target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
 const canvas={getContext:()=>ctx,addEventListener(){},clientWidth:800,clientHeight:600};
 const object=(id,p)=>({id,type:'point',status:'VALID',vertices:[p],edges:[],faces:[],unit:'AU',layer:{visible:true,opacity:1}});
 const frames=Array.from({length:5},(_,i)=>({t:String(i-2),objects:[object('a',[String(i),'0','0']),object('b',[String(i+1),'0','0']),object('c',[String(i),'1','0'])],metrics:{area:{value:'0.5',unit:'AU^2'}}}));
 const result={dataMode:'PURE_MATHEMATICS',frames,precision:{digits:50},positionUnit:'AU',time:{unit:'year',breakBefore:[]},experiment:{initialConditions:{kind:'CELESTIAL_SNAPSHOT',sources:[{geometryObjectId:'a',name:'A'},{geometryObjectId:'b',name:'B'},{geometryObjectId:'c',name:'C'}]},analysis:{points:['a','b','c'].map(objectId=>({objectId,index:0}))}}};
 const original=JSON.stringify(result),renderer=createRenderer(canvas),layers=DEFAULT_LAYERS.map(layer=>({...layer,visible:['CURRENT','TIME_GRADIENT'].includes(layer.id)}));
 try{
  renderer.setData(result,{index:4,layers});renderer.setView('xy');renderer.draw();let view=renderer.snapshot();
  assert.equal(view.render.commands.filter(command=>command.objectId==='pcs:display:geometric-relations'&&command.kind==='line'&&command.layerId==='CURRENT').length,3);
  assert.equal(view.render.commands.filter(command=>command.objectId==='pcs:display:geometric-relations'&&command.kind==='line'&&command.layerId==='TIME_GRADIENT').length,15);
  assert(view.render.commands.some(command=>command.layerId==='DISPLAY_REFERENCE_GRID'&&command.kind==='point'));
  assert.equal(view.render.sourceFrameCount,5);assert.equal(view.render.epoch,null);
  renderer.setDisplayOptions({maxHistoryFrames:2,referenceGrid:false});renderer.draw();view=renderer.snapshot();
  assert.equal(view.render.commands.filter(command=>command.objectId==='pcs:display:geometric-relations'&&command.kind==='line'&&command.layerId==='TIME_GRADIENT').length,6);
  assert(!view.render.commands.some(command=>command.layerId==='DISPLAY_REFERENCE_GRID'));
  renderer.setDisplayOptions({relationMode:'NONE'});renderer.draw();assert(!renderer.snapshot().render.commands.some(command=>command.objectId==='pcs:display:geometric-relations'));
  assert.equal(JSON.stringify(result),original);
  const valid=renderer.snapshot().displayOptions;assert.throws(()=>renderer.setDisplayOptions({maxHistoryFrames:1000}),/2–64/);assert.deepEqual(renderer.snapshot().displayOptions,valid);
 }finally{renderer.destroy();}
});

test('display density and connection options have explicit resource bounds',()=>{
 assert.deepEqual(normalizeDisplayOptions(),{relationMode:'CLOSED_CHAIN',maxHistoryFrames:64,referenceGrid:true});
 assert.throws(()=>normalizeDisplayOptions({relationMode:'invented'}),/connection/);
 assert.throws(()=>normalizeDisplayOptions({referenceGrid:'true'}),/visible/);
 for(const maxHistoryFrames of [0,1,65,3.5,Infinity])assert.throws(()=>normalizeDisplayOptions({maxHistoryFrames}),/density/);
});

import test from 'node:test';import assert from 'node:assert/strict';
import {runExperiment,parseExperiment} from './engine.mjs';import {EXPERIMENTS,getExperiment} from './experiments.mjs';import {createContext} from './expression.mjs';
const simple=(coordinates=['t','0','0'])=>({schemaVersion:'pcs-geometric-experiment-v0.1',mode:'PURE_MATHEMATICS',name:'Test',unit:'m',precision:50,parameters:{},objects:[{id:'p',type:'point',coordinates}],time:{start:'-1',end:'1',samples:3},analysis:{mode:'FINITE_DOMAIN',timeA:'-1',timeB:'1'}});
test('ten editable experiments compute independently of DOM and leave definitions unchanged',()=>{
 for(const entry of EXPERIMENTS){const experiment=getExperiment(entry.id),before=JSON.stringify(experiment);experiment.time.samples=9;const r=runExperiment(experiment);assert.equal(r.status,'COMPLETE',entry.id+': '+JSON.stringify(r.diagnostics.issues));assert.equal(r.dataMode,'PURE_MATHEMATICS');assert.equal(r.frames.length,9);assert.equal(JSON.stringify(getExperiment(entry.id)),before);assert(r.analysis.recurrence.exactPeriod==='INCONCLUSIVE');}
});
test('1e100 finite time is independent of sample count and astronomy epochs',()=>{
 const exp=simple(['cospi(2*t)','sinpi(2*t)','t']);exp.time={start:'-1e100',end:'1e100',samples:5};const r=runExperiment(exp);assert.equal(r.frames.length,5);assert.equal(r.frames[0].objects[0].vertices[0][0],'1');assert.equal(r.frames[4].objects[0].vertices[0][2],'1e+100');assert.equal(r.diagnostics.invalidSamples,0);assert.equal(r.time.fixedTimeLimit,null);
});
test('insufficient trigonometric phase precision is reported, not fabricated',()=>{
 const exp=simple(['sin(t)','0','0']);exp.time={start:'1e100',end:'1e100',samples:2};exp.analysis={};const r=runExperiment(exp);assert.equal(r.status,'PARTIAL');assert.equal(r.frames[0].objects[0].status,'UNDEFINED');assert.deepEqual(r.frames[0].objects[0].vertices,[]);assert.match(JSON.stringify(r.diagnostics.issues),/PRECISION/);
});
test('singular and unresolved discontinuous intervals produce explicit gaps',()=>{
 const r=runExperiment(simple(['1/t','0','0']));assert.equal(r.frames[1].status,'UNDEFINED');assert.equal(r.frames[1].metrics.distance.value,null);assert.deepEqual(r.time.breakBefore,[1,2]);assert.equal(r.time.discontinuityStatus,'UNRESOLVED_BETWEEN_SAMPLES');
 const jump=runExperiment(simple(['t < 0 ? -1 : 1','0','0']));assert.equal(jump.status,'COMPLETE');assert.deepEqual(jump.time.breakBefore,[1,2]);assert(jump.analysis.evolution.samples.every(s=>s.curvature.value===null));
});
test('adaptive error refinement is bounded and honestly uncertified',()=>{
 const exp=simple(['t','t^2','0']);exp.time={start:'-1',end:'1',samples:65,method:'ADAPTIVE',tolerance:'.001'};const r=runExperiment(exp);assert(r.frames.length>9&&r.frames.length<=65);assert(r.diagnostics.adaptiveEvaluations>0);assert(r.limitations.some(x=>/not a certified error bound/.test(x)));assert.equal(r.time.times.length,r.frames.length);
});
test('true 3D and explicit projection measurements keep separate unit-bearing outputs',()=>{
 const exp=simple();exp.objects=[{id:'shape',type:'triangle',vertices:[[0,0,0],[3,0,4],[0,2,0]]}];exp.analysis.projection='XY';const r=runExperiment(exp),m=r.frames[0].metrics,p=r.frames[0].projectedMetrics;assert.equal(m.distance.value,'5');assert.equal(p.distance.value,'3');assert.equal(m.area.value,'5');assert.equal(p.area.value,'3');assert.equal(m.space,'TRUE_3D');assert.equal(p.space,'PROJECTED_2D');assert.equal(m.area.unit,'m^2');
});
test('finite recurrence cannot prove an infinite period; symbolic infinity is separate',()=>{
 const exp=simple(['t','0','0']);exp.analysis.mode='ASYMPTOTIC_ANALYSIS';exp.analysis.direction='NEGATIVE';const r=runExperiment(exp);assert.equal(r.analysis.asymptotic[0].sampledTime,null);assert.equal(r.analysis.asymptotic[0].status,'ANALYTICALLY_VERIFIED');assert.equal(r.frames.length,3);assert.equal(r.analysis.recurrence.exactPeriod,'INCONCLUSIVE');assert(!r.time.times.some(t=>t.includes('Infinity')));
 const unresolved=simple(['a*t','0','0']);unresolved.parameters.a='sqrt(2)';unresolved.analysis.mode='ASYMPTOTIC_ANALYSIS';assert.equal(runExperiment(unresolved).analysis.asymptotic[0].status,'INCONCLUSIVE');
});
test('sequence prefix uses explicit recurrence initial conditions and remains reproducible',()=>{
 const exp=getExperiment('discrete-sequence');exp.time.samples=2;const r=runExperiment(exp),terms=r.frames[0].objects[0].recurrence.terms;assert.deepEqual(terms.slice(0,10),['0','1','1','2','3','5','8','13','21','34']);assert.deepEqual(runExperiment(r.experiment),r);
});
test('wrong modes, mixed units, duplicate IDs and unsafe JSON fail admission',()=>{
 const exp=simple();assert.throws(()=>parseExperiment({...exp,mode:'OBSERVED_ASTRONOMY'}),e=>e.code==='UNSUPPORTED_MODE');assert.throws(()=>parseExperiment({...exp,objects:[...exp.objects,...exp.objects]}),e=>e.code==='DUPLICATE_ID');assert.throws(()=>parseExperiment({...exp,objects:[{...exp.objects[0],unit:'AU'}]}),e=>e.code==='INCOMPATIBLE_UNITS');assert.throws(()=>parseExperiment('{"__proto__":{}}'),e=>e.code==='UNSAFE_INPUT');
});
test('many simultaneous objects and high precision retain independent IDs and exact geometry',()=>{
 const exp=simple();exp.precision=120;exp.time={start:'1e100',end:'1e100',samples:2};exp.analysis={};exp.objects=Array.from({length:128},(_,i)=>({id:'point-'+i,type:'point',coordinates:['t+'+i,String(i),'0']}));const r=runExperiment(exp);assert.equal(r.frames[0].objects.length,128);assert.equal(r.status,'COMPLETE');const D=createContext({precision:120}).D;assert(new D(r.frames[0].objects[127].vertices[0][0]).minus('1e100').eq(127));assert.equal(r.analysis.recurrence.status,'INCONCLUSIVE');
});

test('coarse sampling exposes aliasing; refinement is evidence, not a periodicity proof',()=>{
 const exp=simple(['cospi(32*t)','sinpi(32*t)','0']);exp.time={start:'0',end:'1',samples:17};const coarse=runExperiment(exp);
 assert(coarse.frames.every(f=>f.objects[0].vertices[0][0]==='1'));
 exp.time.samples=65;const fine=runExperiment(exp);assert(fine.frames.some(f=>f.objects[0].vertices[0][0]==='-1'));
 assert(coarse.limitations.some(x=>/alias/.test(x)));assert.equal(coarse.analysis.recurrence.exactPeriod,'INCONCLUSIVE');
});
test('finite-difference curvature converges toward the analytic circle value',()=>{
 const exp=simple(['2*cospi(2*t)','2*sinpi(2*t)','0']);exp.time={start:'0',end:'1',samples:17};const D=createContext({precision:50}).D;
 const errors=[];for(const samples of [17,65]){exp.time.samples=samples;const r=runExperiment(exp),metric=r.analysis.evolution.samples[(samples-1)/2].curvature;assert.equal(metric.status,'APPROXIMATE');errors.push(new D(metric.value).minus('.5').abs());}
 assert(errors[1].lt(errors[0].div(10)));assert(errors[1].lt('.002'));
});

test('frequency ratios remain declared-model approximations, not period proofs',()=>{
 const exp=getExperiment('frequency-overlay');exp.time.samples=3;const ratios=runExperiment(exp).analysis.frequencyRatios;
 assert.equal(ratios.status,'APPROXIMATE');assert.equal(ratios.ratios.find(x=>x.numerator==='B'&&x.denominator==='C').value,'0.6');assert.equal(ratios.periodicity,'INCONCLUSIVE');
 exp.analysis.frequencies={good:'f1',zero:'0'};assert.equal(runExperiment(exp).analysis.frequencyRatios.ratios[0].status,'UNDEFINED');
});

for(const [name,transform,expected]of [
 ['expansion',{type:'expansion',rate:'1'},(t,D)=>[new D(t).exp(),'0','0']],
 ['contraction',{type:'contraction',rate:'1'},(t,D)=>[new D(t).neg().exp(),'0','0']],
 ['oscillation',{type:'oscillation',amplitude:['1','0','0'],frequency:'0.25'},(t,D)=>[new D(t).times(D.acos(-1)).div(2).sin().plus(1),'0','0']],
 ['default rotation',{type:'rotation'},(t,D)=>[new D(t).cos(),new D(t).sin(),'0']],
 ['null-angle rotation',{type:'rotation',angle:null},(t,D)=>[new D(t).cos(),new D(t).sin(),'0']],
 ['nested composition',{type:'composition',operations:[{type:'composition',operations:[{type:'expansion',rate:'1'}]},{type:'translation',vector:['2','0','0']}]},(t,D)=>[new D(t).exp().plus(2),'0','0']],
])test(`${name} evaluates implicit time at every sample instead of reusing static geometry`,()=>{
 const exp=simple(['1','0','0']);exp.time={start:'0',end:'1',samples:3};exp.analysis={};
 exp.objects[0].transforms=[transform];exp.objects[0].timeDependency='STATIC';
 const result=runExperiment(exp),D=createContext({precision:50}).D;
 assert.equal(result.status,'COMPLETE');assert.equal(result.diagnostics.geometryEvaluations,3);assert.equal(result.diagnostics.staticReuses,0);
 for(const frame of result.frames){
  const object=frame.objects[0];assert.equal(object.timeDependency,'PARAMETRIC_TIME');
  expected(frame.t,D).forEach((value,axis)=>assert(new D(object.vertices[0][axis]).minus(value).abs().lte('1e-45'),`${name}: wrong coordinate at t=${frame.t}, axis=${axis}`));
 }
 assert.equal(result.analysis.recurrence.absoluteCoordinates.matches,false,'finite comparison must see the motion too');
});

test('constant nested transforms still safely reuse static geometry',()=>{
 const exp=simple(['1','0','0']);exp.time={start:'0',end:'1',samples:3};exp.analysis={};
 exp.objects[0].timeDependency='STATIC';exp.objects[0].transforms=[{type:'composition',operations:[{type:'rotation',angle:'0'},{type:'translation',vector:['2','0','0']}]}];
 const result=runExperiment(exp);assert.equal(result.diagnostics.geometryEvaluations,1);assert.equal(result.diagnostics.staticReuses,2);
 for(const frame of result.frames){assert.equal(frame.objects[0].timeDependency,'STATIC');assert.deepEqual(frame.objects[0].vertices,[['3','0','0']]);}
});

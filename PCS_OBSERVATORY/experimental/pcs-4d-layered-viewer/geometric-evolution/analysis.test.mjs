import test from 'node:test';
import assert from 'node:assert/strict';
import {createContext} from './expression.mjs';
import {analyzeGeometry,compareGeometry,analyzeEvolution,asymptoticAnalysis} from './analysis.mjs';
const ctx=createContext({precision:80});
const near=(actual,expected,tolerance='1e-65')=>assert(new ctx.D(actual).minus(expected).abs().lt(tolerance),`${actual} ≉ ${expected}`);
const tetra=[['0','0','0'],['1','0','0'],['0','2','0'],['0','0','3']];

test('distance, angle, area, normal and centroid agree with analytic geometry',()=>{
  const p=[['0','0','0'],['3','0','0'],['3','4','0']];
  const copy=JSON.stringify(p),r=analyzeGeometry(p,ctx,{unit:'m'});
  assert.equal(r.distance.value,'3');near(r.angle.value,'90');assert.equal(r.area.value,'6');
  assert.deepEqual(r.normal.value,['0','0','1']);assert.deepEqual(r.relativeDirection.value,['1','0','0']);
  assert.equal(r.centroid.value[0],'2');near(r.centroid.value[1],new ctx.D(4).div(3));
  assert.equal(r.area.unit,'m^2');assert.equal(r.volume.status,'UNDEFINED');assert.equal(r.space,'TRUE_3D');
  assert.equal(JSON.stringify(p),copy);
});
test('3-4-5 distance and tetrahedron analytic volume',()=>{
  assert.equal(analyzeGeometry([['0','0'],['3','4']],ctx).distance.value,'5');
  const r=analyzeGeometry(tetra,ctx,{unit:'km'});assert.equal(r.volume.value,'1');assert.equal(r.volume.unit,'km^3');
  const unit=analyzeGeometry([['0','0','0'],['1','0','0'],['0','1','0'],['0','0','1']],ctx);
  near(unit.volume.value,new ctx.D(1).div(6));assert.equal(unit.volume.degenerate,false);
});
test('degenerate triangle and coplanar tetrahedron have zero measure, undefined normals only when needed',()=>{
  const line=analyzeGeometry([[0,0,0],[1,0,0],[2,0,0]],ctx);
  assert.equal(line.area.value,'0');assert.equal(line.area.degenerate,true);assert.equal(line.normal.status,'UNDEFINED');
  assert.equal(line.angle.value,'180');
  const flat=analyzeGeometry([[0,0,0],[1,0,0],[0,1,0],[1,1,0]],ctx);
  assert.equal(flat.volume.value,'0');assert.equal(flat.volume.degenerate,true);assert.deepEqual(flat.normal.value,['0','0','1']);
  const coincident=analyzeGeometry([[0,0,0],[0,0,0],[1,0,0]],ctx);
  assert.equal(coincident.distance.value,'0');assert.equal(coincident.relativeDirection.status,'UNDEFINED');assert.equal(coincident.angle.status,'UNDEFINED');
});
test('missing, nonfinite or implicit projection coordinates are not coerced to zero',()=>{
  for(const points of [[[null,0,0]],[[Infinity,0,0]],[[undefined,0,0]],[['',0,0]]]){
    const r=analyzeGeometry(points,ctx);assert.equal(r.status,'UNDEFINED');assert.equal(r.centroid.value,null);
  }
  const projected=analyzeGeometry([[0,0,0],[3,4,0]],ctx,{space:'PROJECTED_2D'});
  assert.equal(projected.space,'PROJECTED_2D');assert.equal(projected.distance.value,'5');
  assert.equal(analyzeGeometry([[0,0,1]],ctx,{space:'PROJECTED_2D'}).status,'UNDEFINED');
});
test('large exact coordinate offsets remain distinct with sufficient precision',()=>{
  const c=createContext({precision:160}),base=new c.D('1e100');
  const r=analyzeGeometry([[base.toString(),'0','0'],[base.plus(3).toString(),'4','0']],c);
  assert.equal(r.distance.value,'5');
});
test('finite recurrence distinguishes absolute coordinates and translation',()=>{
  const shifted=tetra.map(p=>p.map(v=>new ctx.D(v).plus(8).toString()));
  const same=compareGeometry(tetra,tetra,ctx),r=compareGeometry(tetra,shifted,ctx);
  assert.equal(same.absoluteCoordinates.exactRepresentedCoordinates,true);
  assert.equal(r.absoluteCoordinates.matches,false);assert.equal(r.translationEquivalence.matches,true);
  assert.equal(r.rotationEquivalence.matches,true);assert.equal(r.status,'NUMERICALLY_OBSERVED');assert.equal(r.exactPeriod,'INCONCLUSIVE');
});
test('full-rank reflection has identical distances but opposite chirality',()=>{
  const reflected=tetra.map(([x,y,z])=>[new ctx.D(x).neg().toString(),y,z]);
  const r=compareGeometry(tetra,reflected,ctx);
  assert.equal(r.pairDistanceError,'0');assert.equal(r.orientation.preserving,false);
  assert.equal(r.rotationEquivalence.matches,false);assert.equal(r.reflectionEquivalence.matches,true);
  assert.equal(r.scaleSimilarity.matches,true);
});
test('proper rotation, uniform scaling and anisotropic stretch are distinct',()=>{
  const rotated=tetra.map(([x,y,z])=>[new ctx.D(y).neg().toString(),x,z]);
  const doubled=tetra.map(p=>p.map(v=>new ctx.D(v).times(2).toString()));
  const stretched=tetra.map(([x,y,z])=>[new ctx.D(x).times(2).toString(),y,z]);
  const r=compareGeometry(tetra,rotated,ctx);assert.equal(r.rotationEquivalence.matches,true);assert.equal(r.reflectionEquivalence.matches,false);assert.equal(r.translationEquivalence.matches,false);
  const s=compareGeometry(tetra,doubled,ctx);assert.equal(s.rotationEquivalence.matches,false);assert.equal(s.scaleSimilarity.matches,true);assert.equal(s.scaleSimilarity.scale,'2');
  assert.equal(compareGeometry(tetra,stretched,ctx).scaleSimilarity.matches,false);
});
test('planar mirror can be a proper 3D rotation while chirality remains underdetermined',()=>{
  const a=[[0,0,0],[1,0,0],[0,2,0]],b=[[0,0,0],[-1,0,0],[0,2,0]],r=compareGeometry(a,b,ctx);
  assert.equal(r.rotationEquivalence.matches,true);assert.equal(r.orientation.status,'INCONCLUSIVE');assert.equal(r.reflectionEquivalence.matches,null);
  const coincident=compareGeometry([[1,1,1],[1,1,1]],[[2,2,2],[2,2,2]],ctx);
  assert.equal(coincident.translationEquivalence.matches,true);assert.equal(coincident.scaleSimilarity.status,'UNDEFINED');
});
test('near-degenerate orientation and correspondence/resource failures stay explicit',()=>{
  const a=[[0,0,0],[1,0,0],[0,1,0],[0,0,'1e-12']],b=a.map(([x,y,z])=>[-Number(x),y,z]);
  assert.equal(compareGeometry(a,b,ctx,{tolerance:'1e-8'}).orientation.status,'INCONCLUSIVE');
  assert.equal(compareGeometry(tetra,tetra.slice(1),ctx).status,'UNDEFINED');
  assert.equal(compareGeometry(tetra,tetra,ctx,{tolerance:'-1'}).status,'UNDEFINED');
  const tooMany=Array.from({length:65},(_,i)=>[i,0,0]);assert.equal(compareGeometry(tooMany,tooMany,ctx).reason,'RESOURCE_LIMIT');
});
test('nonuniform rates match quadratic analytic derivatives and retain units',()=>{
  const frames=[-2,1,5].map(t=>({t:String(t),vertices:[[0,0,0],[t*t+10,0,0],[0,2,0],[0,0,3]]}));
  const r=analyzeEvolution(frames,ctx,{unit:'m',timeUnit:'s'}),middle=r.samples[1];
  assert.equal(middle.distanceRate.value,'2');assert.equal(middle.areaRate.value,'2');assert.equal(middle.volumeRate.value,'2');
  assert.equal(middle.distanceRate.unit,'m/s');assert.equal(middle.areaRate.unit,'m^2/s');assert.equal(middle.volumeRate.unit,'m^3/s');
  assert.equal(middle.distanceRate.status,'APPROXIMATE');assert.equal(middle.curvature.reason,'ZERO_ESTIMATED_SPEED');
  assert.equal(r.samples[0].distanceRate.status,'UNDEFINED');
  assert.equal(analyzeEvolution([...frames].reverse(),ctx).samples[1].distanceRate.value,'2');
});
test('curvature from nonuniform derivatives matches a quadratic trajectory',()=>{
  const frames=[-2,1,5].map(t=>({t:String(t),vertices:[[t,t*t,0]]}));
  const r=analyzeEvolution(frames,ctx,{unit:'m'}).samples[1].curvature;
  near(r.value,new ctx.D(2).div(new ctx.D(5).sqrt().pow(3)));assert.equal(r.unit,'1/m');assert.equal(r.status,'APPROXIMATE');
});
test('finite stencil is not labeled analytic even when it fits samples exactly',()=>{
  const frames=[-1,0,2].map(t=>({t:String(t),vertices:[[0,0,0],[10+t*t*t,0,0]]}));
  const rate=analyzeEvolution(frames,ctx).samples[1].distanceRate;
  assert.equal(rate.value,'2');assert.equal(rate.status,'APPROXIMATE'); // true derivative at zero is zero
});
test('rates do not bridge invalid gaps, duplicate times or topology changes',()=>{
  const frames=[0,1,2].map(t=>({t:String(t),vertices:[[t,0,0],[t+1,0,0]]}));
  frames[1].status='UNDEFINED';const r=analyzeEvolution(frames,ctx);
  assert.equal(r.samples[1].status,'UNDEFINED');assert(r.samples.every(x=>x.distanceRate.value===null));
  const repeated=[{t:'0',vertices:[[0,0,0]]},{t:'0',vertices:[[1,0,0]]},{t:'1',vertices:[[2,0,0]]}];
  assert.equal(analyzeEvolution(repeated,ctx).samples[1].curvature.reason,'DUPLICATE_OR_NONMONOTONE_TIME');
});
test('asymptotic polynomial and rational limits are verified symbolically without sample time',()=>{
  const plus=asymptoticAnalysis({coordinates:['2*t^3+4','(t^2+1)/(2*t^2-3)','1/(t^2+1)']},ctx);
  assert.equal(plus.status,'ANALYTICALLY_VERIFIED');assert.equal(plus.sampledTime,null);
  assert.deepEqual(plus.coordinates.map(x=>x.value),['+INFINITY','0.5','0']);
  assert.equal(plus.coordinates[1].exactRationalValue,'1/2');
  const minus=asymptoticAnalysis({coordinates:['2*t^3+4','-t^2','5']},ctx,{direction:'NEGATIVE'});
  assert.deepEqual(minus.coordinates.map(x=>x.value),['-INFINITY','-INFINITY','5']);
});
test('proof coefficient algebra cannot round away a leading term',()=>{
  const low=createContext({precision:20});
  const result=asymptoticAnalysis({coordinates:['((1e100+1)-1e100)*t','(1/3)*3*t-t','1/3']},low);
  assert.equal(result.status,'ANALYTICALLY_VERIFIED');assert.equal(result.coordinates[0].value,'+INFINITY');assert.equal(result.coordinates[1].value,'0');
  assert.equal(result.coordinates[2].exactRationalValue,'1/3');
});
test('simple exponential and sinusoidal limits distinguish decay, divergence and no limit',()=>{
  const r=asymptoticAnalysis({coordinates:['exp(-2*t)','0.5^t','sinpi(2*t+1)','exp(t)']},ctx);
  assert.equal(r.status,'ANALYTICALLY_VERIFIED');assert.deepEqual(r.coordinates.map(x=>x.value),['0','0',null,'+INFINITY']);
  assert.equal(r.coordinates[2].classification,'BOUNDED_OSCILLATION_NO_LIMIT');assert.equal(r.coordinates[2].bounded,true);
  assert.equal(asymptoticAnalysis({coordinates:['0.5^t']},ctx,{direction:'NEGATIVE'}).coordinates[0].value,'+INFINITY');
});
test('unsupported or transformed expressions stay inconclusive; undefined domains remain undefined',()=>{
  const r=asymptoticAnalysis({id:'circle',coordinates:['sin(t*t)','t<0?1:2','exp(sin(t))']},ctx);
  assert.equal(r.status,'INCONCLUSIVE');assert(r.coordinates.every(x=>x.status==='INCONCLUSIVE'));
  assert.equal(asymptoticAnalysis({coordinates:['t'],transforms:[{type:'scaling',factors:[0,0,0]}]},ctx).status,'INCONCLUSIVE');
  assert.equal(asymptoticAnalysis({coordinates:['1/0']},ctx).status,'UNDEFINED');
  assert.equal(asymptoticAnalysis({coordinates:['process.exit()']},ctx).status,'UNDEFINED');
  assert.equal(asymptoticAnalysis({coordinates:['1e10000*t']},ctx).status,'INCONCLUSIVE');
  assert.equal(asymptoticAnalysis({coordinates:['t']},ctx,{direction:'BOTH'}).status,'UNDEFINED');
  assert.doesNotThrow(()=>JSON.stringify(r));
});

test('comparison declares tolerance units and never promotes a 2D projection to 3D equivalence',()=>{
  const r=compareGeometry([[0,0],[1,0],[0,1]],[[0,0],[-1,0],[0,1]],ctx,{unit:'m',space:'PROJECTED_2D'});
  assert.equal(r.space,'PROJECTED_2D');assert.equal(r.toleranceUnit,'m');assert.equal(r.pairDistanceErrorUnit,'m');
  assert.equal(r.orientation.determinantUnit,'m^3');assert.equal(r.rotationEquivalence.status,'INCONCLUSIVE');
});

test('raw nonliteral parameter definitions are not silently treated as exact rounded constants',()=>{
  const r=asymptoticAnalysis({coordinates:['(q^2-2)*t'],parameters:{q:'sqrt(2)'}},ctx);
  assert.equal(r.status,'INCONCLUSIVE');assert.equal(r.coordinates[0].status,'INCONCLUSIVE');
  const literal=asymptoticAnalysis({coordinates:['q*t'],parameters:{q:'-0.5'}},ctx);
  assert.equal(literal.coordinates[0].value,'-INFINITY');
});
test('numerical range and cancellation cannot manufacture zero geometry or a zero exponential constant',()=>{
  const low=createContext({precision:20});
  const limit=asymptoticAnalysis({coordinates:['exp(-1e100)']},low);assert.equal(limit.status,'INCONCLUSIVE');assert.equal(limit.coordinates[0].value,null);
  const huge=analyzeGeometry([['0','0','0'],['1e9000000000000000','0','0'],['0','1e9000000000000000','0']],low);
  assert.equal(huge.status,'UNDEFINED');assert.equal(huge.area.value,null);
  const small=analyzeGeometry([['0','0','0'],['1e-9000000000000000','0','0'],['0','1e-9000000000000000','0']],low);
  assert.equal(small.status,'UNDEFINED');assert.equal(small.area.value,null);
  const nearlyParallel=analyzeGeometry([['0','0','0'],['1.0000000000000000001','1','0'],['1.0000000000000000002','1.0000000000000000001','0']],low);
  assert.equal(nearlyParallel.status,'UNDEFINED');assert.equal(nearlyParallel.area.value,null);
});

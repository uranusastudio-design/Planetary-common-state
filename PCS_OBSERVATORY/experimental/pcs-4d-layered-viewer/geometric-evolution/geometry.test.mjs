import test from 'node:test';
import assert from 'node:assert/strict';
import {createContext} from './expression.mjs';
import {buildGeometry,applyTransforms,classifyTimeDependency,PRIMITIVE_TYPES,MAX_VERTICES} from './geometry.mjs';
const ctx=createContext({precision:60});
const close=(actual,expected,tolerance='1e-50')=>assert(new ctx.D(actual).minus(expected).abs().lte(tolerance),`${actual} differs from ${expected}`);
const absDet=vertices=>{
 const D=ctx.D,sub=(a,b)=>a.map((x,i)=>new D(x).minus(b[i])),[o,a,b,c]=vertices,ab=sub(a,o),ac=sub(b,o),ad=sub(c,o);
 return ab[0].times(ac[1].times(ad[2]).minus(ac[2].times(ad[1]))).minus(ab[1].times(ac[0].times(ad[2]).minus(ac[2].times(ad[0])))).plus(ab[2].times(ac[0].times(ad[1]).minus(ac[1].times(ad[0])))).abs().div(6);
};
const base={id:'unit-tetra',type:'tetrahedron',unit:'m'};

test('two-dimensional fixed and parameterized moving points preserve declared units and inputs',()=>{
 const definition={id:'point:a',type:'point',dimension:2,coordinates:['a*t','t^2'],parameters:{a:'3'},unit:'cm',layer:{id:'math:point',opacity:0.7}};
 const before=JSON.stringify(definition),geometry=buildGeometry(definition,ctx,{t:'-2'});
 assert.deepEqual(geometry.vertices,[['-6','4','0']]);assert.equal(geometry.unit,'cm');assert.equal(geometry.coordinateFrame,'MATH_CARTESIAN_RIGHT_HANDED');assert.equal(geometry.timeDependency,'PARAMETRIC_TIME');assert.deepEqual(geometry.layer,definition.layer);assert.equal(JSON.stringify(definition),before);
});

test('all required primitive families build finite topology without viewing state',()=>{
 const definitions=[
 {type:'point',coordinates:[1,2,3]},
 {type:'points',vertices:[[0,0],[1,1],[2,0]]},
 {type:'line',vertices:[[0,0,0],[1,0,0]],domain:[-2,3]},
 {type:'segment',vertices:[[0,0,0],[1,2,3]]},
 {type:'vector',origin:[1,0,0],direction:[2,1,0]},
 {type:'curve',coordinates:['u','u^2','t'],domain:[-1,1],resolution:5},
 {type:'closed_curve',coordinates:['cospi(u)','sinpi(u)',0],domain:[0,2],resolution:9},
 {type:'triangle'},
 {type:'polygon',vertices:[[0,0],[2,0],[2,1],[0,1]]},
 {type:'plane',normal:[0,0,1],resolution:[2,2]},
 {type:'orbit_plane',basis:[[1,0,0],[0,0,1]],resolution:[2,2]},
 {type:'surface',coordinates:['u','v','u*v'],resolution:[2,2]},
 {type:'parametric_surface',coordinates:['u','v','u^2+v^2'],resolution:[2,2]},
 {type:'tetrahedron'},
 {type:'polyhedron',vertices:[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],faces:[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]},
 {type:'sphere',radius:2,segments:8,rings:4},
 {type:'ellipsoid',radii:[1,2,3],segments:8,rings:4}
 ];
 assert.deepEqual(definitions.map(d=>d.type).sort(),[...PRIMITIVE_TYPES].sort());
 for(const definition of definitions){const g=buildGeometry({id:definition.type,...definition},ctx,{t:'2'});assert.equal(g.status,'VALID');assert(g.vertices.length<=MAX_VERTICES);assert(g.vertices.every(v=>v.length===3&&v.every(x=>new ctx.D(x).isFinite())));for(const face of g.faces)assert(face.every(i=>i>=0&&i<g.vertices.length));}
 assert.match(buildGeometry({id:'line',...definitions[2]},ctx).limitations.join(' '),/finite parameter window/);
 assert.match(buildGeometry({id:'plane',type:'plane'},ctx).limitations.join(' '),/finite parameter patch/);
});

test('translation, rotation about a center and reflection match analytic coordinates',()=>{
 assert.deepEqual(applyTransforms([[1,2,3]],[{type:'translation',vector:[2,-3,1]}],ctx),[['3','-1','4']]);
 const rotated=applyTransforms([[2,1,0]],[{type:'rotation',axis:[0,0,2],angle:'pi/2',center:[1,1,0]}],ctx)[0];rotated.forEach((x,i)=>close(x,[1,2,0][i]));
 assert.deepEqual(applyTransforms([[3,2,1]],[{type:'reflection',normal:[2,0,0],center:[1,0,0]}],ctx),[['-1','2','1']]);
});

test('shear, matrix and ordered composition preserve the definition and obey analytic transforms',()=>{
 const vertices=[[1,2,3]],ops=[{type:'composition',operations:[{type:'scaling',factors:[2,3,4]},{type:'shearing',matrix:[[1,1,0],[0,1,0],[0,0,1]]},{type:'translation',vector:[1,0,0]}]}],before=JSON.stringify({vertices,ops});
 assert.deepEqual(applyTransforms(vertices,ops,ctx),[['9','6','12']]);
 assert.equal(JSON.stringify({vertices,ops}),before);
 assert.deepEqual(applyTransforms([[1,2,3]],[{type:'matrix',matrix:[[0,1,0],[1,0,0],[0,0,-1]]}],ctx),[['2','1','-3']]);
 assert.deepEqual(applyTransforms([[1,2,3]],[{type:'scaling',factors:[2,3]}],ctx),[['2','6','3']]);
});

test('rotation/reflection preserve tetrahedron volume; scaling multiplies by determinant',()=>{
 const initial=buildGeometry(base,ctx);close(absDet(initial.vertices),new ctx.D(1).div(6));
 const transformed=buildGeometry({...base,transforms:[{type:'rotation',axis:[1,2,3],angle:'0.713'},{type:'translation',vector:[10,-7,9]},{type:'reflection',normal:[1,2,0]}]},ctx);
 close(absDet(transformed.vertices),new ctx.D(1).div(6),'1e-48');
 const scaled=buildGeometry({...base,transforms:[{type:'scaling',factors:[2,3,4]}]},ctx);close(absDet(scaled.vertices),4);
});

test('deformation, expansion, contraction and oscillation evaluate scientific model coordinates',()=>{
 assert.deepEqual(applyTransforms([[1,2,3]],[{type:'deformation',coordinates:['x+t','y*(1+t)','z-t']}],ctx,{t:'2'}),[['3','6','1']]);
 const expanded=applyTransforms([[1,0,0]],[{type:'expansion',rate:2}],ctx,{t:'3'});close(expanded[0][0],new ctx.D(6).exp());
 const contracted=applyTransforms(expanded,[{type:'contraction',rate:2}],ctx,{t:'3'});close(contracted[0][0],1);
 assert.deepEqual(applyTransforms([[1,2,3]],[{type:'oscillation',amplitude:[2,0,0],frequency:1,phase:0}],ctx,{t:'0.25'}),[['3','2','3']]);
});

test('implicit transform time dependencies are exported even when an object declares STATIC',()=>{
 const definition={id:'moving',type:'point',coordinates:[1,0,0],timeDependency:'STATIC'};
 for(const transform of [{type:'expansion'},{type:'contraction'},{type:'oscillation'},{type:'rotation'},{type:'rotation',angle:null},{type:'composition',operations:[{type:'composition',operations:[{type:'oscillation'}]}]}]){
  const object={...definition,transforms:[transform]};
  assert.equal(classifyTimeDependency(object),'PARAMETRIC_TIME');
  assert.equal(buildGeometry(object,ctx,{t:'0.25'}).timeDependency,'PARAMETRIC_TIME');
 }
 assert.equal(classifyTimeDependency({...definition,coordinates:['t',0,0]}),'PARAMETRIC_TIME');
});

test('explicitly constant transforms remain static while unknown dependencies stay conservative',()=>{
 const definition={id:'fixed',type:'point',coordinates:[1,0,0],timeDependency:'STATIC',transforms:[{type:'composition',operations:[{type:'rotation',angle:'0.5'},{type:'translation',vector:[1,0,0]},{type:'scaling',factor:2}]}]};
 assert.equal(classifyTimeDependency(definition),'STATIC');
 assert.equal(buildGeometry(definition,ctx).timeDependency,'STATIC');
 assert.equal(classifyTimeDependency({...definition,transforms:[{type:'composition',operations:[{type:'future-transform'}]}]}),'PARAMETRIC_TIME');
 assert.equal(classifyTimeDependency({...definition,transforms:[{type:'composition'}]}),'PARAMETRIC_TIME');
 assert.equal(classifyTimeDependency({...definition,transforms:[{type:'expansion',rate:0}]}),'PARAMETRIC_TIME','a zero rate is not a general symbolic proof of independence');
});

test('sphere and ellipsoid sampled vertices satisfy analytic implicit equations',()=>{
 for(const [type,radii]of [['sphere',[2,2,2]],['ellipsoid',[2,3,4]]]){
  const g=buildGeometry({id:type,type,radius:2,radii,center:[3,-2,1],segments:12,rings:8},ctx);
  for(const v of g.vertices){const value=v.reduce((sum,x,i)=>sum.plus(new ctx.D(x).minus([3,-2,1][i]).div(radii[i]).pow(2)),new ctx.D(0));close(value,1,'1e-48');}
 }
});

test('degenerate triangles and coplanar tetrahedra retain zero quantities and explicit limitations',()=>{
 const triangle=buildGeometry({id:'flat',type:'triangle',vertices:[[0,0],[1,0],[2,0]]},ctx);assert.equal(triangle.degeneracy.zeroAreaFaces,1);assert.match(triangle.limitations.join(' '),/Undefined directions\/normals/);
 const tetra=buildGeometry({...base,vertices:[[0,0,0],[1,0,0],[0,1,0],[1,1,0]]},ctx);assert(absDet(tetra.vertices).isZero());
 const zero=buildGeometry({id:'zero',type:'segment',vertices:[[1,1],[1,1]]},ctx);assert.equal(zero.degeneracy.zeroLengthEdges,1);
});

test('a fixed scientific time upper bound is absent; large finite point coordinates remain decimal strings',()=>{
 const point=buildGeometry({id:'long',type:'point',coordinates:['t','-t',0]},ctx,{t:'1e100'});
 assert.deepEqual(point.vertices,[['1e+100','-1e+100','0']]);
 const phase=buildGeometry({id:'phase',type:'point',coordinates:['cospi(2*t)','sinpi(2*t)',0]},ctx,{t:'1e100'});
 assert.deepEqual(phase.vertices,[['1','0','0']]);
 assert.throws(()=>applyTransforms([['1e100',0,0]],[{type:'translation',vector:[1,0,0]}],ctx),error=>error.code==='PRECISION_LOSS');
 const high=createContext({precision:120});const shifted=applyTransforms([['1e100',0,0]],[{type:'translation',vector:[1,0,0]}],high);assert(new high.D(shifted[0][0]).minus('1e100').eq(1));
});

test('invalid coordinates, singularities, malformed topology and resource limits fail explicitly',()=>{
 for(const [definition,code]of [
  [{id:'',type:'point'},'INVALID_ID'],
  [{id:'bad',type:'point',coordinates:['1/0',0,0]},null],
  [{id:'bad',type:'point',coordinates:[NaN,0,0]},'NON_FINITE'],
  [{id:'bad',type:'point',coordinates:['',0,0]},'INVALID_COORDINATE'],
  [{id:'bad',type:'point',coordinates:[null,0,0]},'INVALID_COORDINATE'],
  [{id:'bad',type:'sphere',radius:-1},'INVALID_RADIUS'],
  [{id:'bad',type:'curve',coordinates:['u',0,0],resolution:MAX_VERTICES+1},'RESOURCE_LIMIT'],
  [{id:'bad',type:'surface',coordinates:['u','v',0],resolution:[100,100]},'RESOURCE_LIMIT'],
  [{id:'bad',type:'triangle',faces:[[0,1,8]]},'INVALID_TOPOLOGY'],
  [{id:'bad',type:'triangle',faces:[null]},'INVALID_TOPOLOGY'],
  [{id:'bad',type:'point',dimension:2,coordinates:[1,2,3]},'DIMENSION_MISMATCH'],
  [{id:'bad',type:'plane',basis:[[1,0,0],[2,0,0]]},'DEGENERATE_BASIS']
 ])assert.throws(()=>buildGeometry(definition,ctx),error=>code?error.code===code:Boolean(error.code));
 assert.throws(()=>applyTransforms([[1,0,0]],[{type:'rotation',axis:[0,0,0]}],ctx),error=>error.code==='DEGENERATE_AXIS');
 assert.throws(()=>applyTransforms([[1,0,0]],[{type:'shearing',matrix:[[1,2]]}],ctx),error=>error.code==='INVALID_MATRIX');
});

test('finite parametric samples never bridge unresolved jumps or missed poles',()=>{
 const expressions=['floor(u)','ceil(u)','if(u<0,-1,1)','u<0 ? -1 : 1','u%0.3','tan(u)','1/(u-0.1)','u^-1'];
 for(const expression of expressions){
  const geometry=buildGeometry({id:'unresolved',type:'curve',coordinates:['u',expression,0],domain:[-2,2],resolution:6},ctx);
  assert.equal(geometry.vertices.length,6,expression+' retains all finite computed points');
  assert(geometry.vertices.every(point=>point.every(value=>new ctx.D(value).isFinite())));
  assert.deepEqual(geometry.edges,[],expression+' must not create a false continuous line');
  assert.deepEqual(geometry.faces,[]);
  assert.equal(geometry.connectivity.status,'DISCONTINUITY_NOT_RESOLVED');
  assert.equal(geometry.connectivity.suppressedEdges,5);
  assert.match(geometry.limitations.join(' '),/does not establish that a discontinuity actually occurs/);
 }
 const closed=buildGeometry({id:'closed-jump',type:'closed_curve',coordinates:['u','floor(u)',0],resolution:6},ctx);
 assert.deepEqual(closed.edges,[]);assert.equal(closed.connectivity.suppressedEdges,6);
});

test('unresolved spatial surface branches suppress faces as well as edges',()=>{
 const geometry=buildGeometry({id:'surface-jump',type:'parametric_surface',coordinates:['u','v','if(v<0,-1,1)'],resolution:[2,2]},ctx);
 assert.equal(geometry.vertices.length,9);assert.deepEqual(geometry.edges,[]);assert.deepEqual(geometry.faces,[]);
 assert.equal(geometry.connectivity.status,'DISCONTINUITY_NOT_RESOLVED');assert.equal(geometry.connectivity.suppressedFaces,4);
 const rational=buildGeometry({id:'surface-pole',type:'surface',coordinates:['u','v','1/(u+v-0.1)'],resolution:[2,2]},ctx);
 assert.equal(rational.vertices.length,9);assert.equal(rational.connectivity.status,'DISCONTINUITY_NOT_RESOLVED');assert.deepEqual(rational.faces,[]);
});

test('continuous sampled curves retain topology while discontinuous spatial deformations are flagged',()=>{
 const definition={id:'smooth',type:'curve',coordinates:['u','u^2','sin(u)/2'],domain:[-1,1],resolution:5};
 const smooth=buildGeometry(definition,ctx);assert.equal(smooth.edges.length,4);assert.equal(smooth.connectivity.status,'FINITE_SAMPLED_TOPOLOGY');
 const timeBranch=buildGeometry({...definition,coordinates:['u','if(t<0,u,-u)',0]},ctx,{t:'-1'});
 assert.equal(timeBranch.edges.length,4,'a branch only in fixed t is not a spatial discontinuity claim');
 const deformed=buildGeometry({...definition,transforms:[{type:'composition',operations:[{type:'deformation',coordinates:['x','floor(x)','z']}]}]},ctx);
 assert.equal(deformed.vertices.length,5);assert.deepEqual(deformed.edges,[]);assert.equal(deformed.connectivity.status,'DISCONTINUITY_NOT_RESOLVED');
});

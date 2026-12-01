/** Pure mathematical geometry. No DOM, camera, astronomy source or display transform. */
import {MathError,parseExpression} from './expression.mjs';

export const GEOMETRY_VERSION = 'pcs-geometric-primitives-0.1.0';
export const MAX_VERTICES = 2048;
export const PRIMITIVE_TYPES = Object.freeze(['point','points','line','segment','vector','curve','closed_curve','triangle','polygon','plane','orbit_plane','surface','parametric_surface','tetrahedron','polyhedron','sphere','ellipsoid']);
const failure = (code, message) => { throw new MathError(code, message); };
const allowedId = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const copy = value => structuredClone(value);

/** Conservative computation dependency, shared by result metadata and caching.
 * A declared STATIC label cannot override expressions or implicit transform time.
 * Potential references (including metadata) and unknown transforms remain dynamic;
 * this does not claim that a particular object actually moves over an interval.
 */
export function classifyTimeDependency(definition) {
  if(!definition||typeof definition!=='object'||Array.isArray(definition))return 'PARAMETRIC_TIME';
  const referencesTime=value=>typeof value==='string'?/\bt\b/.test(value):Boolean(value&&typeof value==='object'&&Object.values(value).some(referencesTime));
  const implicitTime=(operations,depth=0)=>{
    if(operations===undefined)return false;
    if(!Array.isArray(operations)||depth>8)return true;
    return operations.some(operation=>{
      if(!operation||typeof operation!=='object'||Array.isArray(operation))return true;
      switch(operation.type){
        case 'expansion':case 'contraction':case 'oscillation':return true;
        case 'rotation':return operation.angle===undefined||operation.angle===null;
        case 'composition':return operation.operations===undefined||implicitTime(operation.operations,depth+1);
        case 'translation':case 'scaling':case 'reflection':case 'matrix':case 'shearing':case 'deformation':return false;
        default:return true;
      }
    });
  };
  return referencesTime(definition)||implicitTime(definition.transforms)?'PARAMETRIC_TIME':'STATIC';
}

// Finite values at the tessellation nodes do not prove continuity between them.
// Suppress edges/faces conservatively when the expression contains an unresolved
// branch or domain boundary in a spatial parameter; retain every computed point.
function parametricContinuityRisks(def) {
  if(!['curve','closed_curve','surface','parametric_surface'].includes(def.type))return [];
  const reasons=new Set();
  const children=node=>Object.values(node).flatMap(value=>Array.isArray(value)?value:value&&typeof value==='object'?[value]:[]);
  const depends=(node,names)=>node?.type==='identifier'?names.has(node.name):Boolean(node&&children(node).some(child=>depends(child,names)));
  function visit(node,names) {
    if(!node||typeof node!=='object')return;
    if(node.type==='conditional'&&depends(node.condition,names))reasons.add('PARAMETRIC_CONDITIONAL');
    if(node.type==='call') {
      if(node.name==='if'&&depends(node.args[0],names))reasons.add('PARAMETRIC_CONDITIONAL');
      if(['floor','ceil','tan','ln','log','log10','sqrt','asin','acos','atan2'].includes(node.name)&&node.args.some(arg=>depends(arg,names)))reasons.add(`PARAMETRIC_${node.name.toUpperCase()}_BOUNDARY`);
      if(node.name==='pow'&&depends(node.args[0],names)) {
        const exponent=node.args[1];
        if(exponent.type!=='number'||!/^\d+$/.test(exponent.value))reasons.add('PARAMETRIC_POWER_DOMAIN');
      }
    }
    if(node.type==='binary') {
      if(node.operator==='/'&&depends(node.right,names))reasons.add('PARAMETRIC_DENOMINATOR');
      if(['%','<','<=','>','>=','==','!=','&&','||'].includes(node.operator)&&depends(node,names))reasons.add('PARAMETRIC_DISCRETE_BRANCH');
      if(node.operator==='^'&&depends(node.left,names)&&(node.right.type!=='number'||!/^\d+$/.test(node.right.value)))reasons.add('PARAMETRIC_POWER_DOMAIN');
    }
    if(node.type==='unary'&&node.operator==='!'&&depends(node.argument,names))reasons.add('PARAMETRIC_DISCRETE_BRANCH');
    for(const child of children(node))visit(child,names);
  }
  const inspect=(expressions,names)=>{for(const expression of expressions??[])visit(parseExpression(expression),names);};
  inspect(def.coordinates,new Set(['u','v','n']));
  function inspectTransforms(operations) {
    for(const operation of operations??[]) {
      if(operation.type==='deformation')inspect(operation.coordinates,new Set(['x','y','z','u','v','n']));
      if(operation.type==='composition')inspectTransforms(operation.operations);
    }
  }
  inspectTransforms(def.transforms);
  return [...reasons];
}

function evaluator(context, variables) {
  if (!context?.D || typeof context.evaluate !== 'function') failure('INVALID_CONTEXT','A mathematical decimal context is required.');
  const cache = new Map(), D = context.D;
  const finite = value => {
    const result = new D(value);
    if (!result.isFinite()) failure('NON_FINITE','Geometry contains a non-finite coordinate.');
    return result;
  };
  const value = (input, extra={}) => {
    if (D.isDecimal?.(input)) return finite(input);
    if (typeof input !== 'string' && typeof input !== 'number') failure('INVALID_COORDINATE','A coordinate or parameter must be a finite number or mathematical expression.');
    if (typeof input === 'number' && !Number.isFinite(input)) failure('NON_FINITE','A coordinate cannot be NaN or Infinity.');
    const expression=String(input);
    if (!expression.trim()) failure('INVALID_COORDINATE','An empty expression is not zero.');
    let result;
    if (context.compile) {
      if (!cache.has(expression)) cache.set(expression,context.compile(expression));
      result=cache.get(expression).evaluate({...variables,...extra});
    } else result=context.evaluate(expression,{...variables,...extra});
    return finite(result);
  };
  const vector = (input, extra={}) => {
    if (!Array.isArray(input) || ![2,3].includes(input.length)) failure('INVALID_COORDINATE','A point/vector must contain two or three coordinates.');
    return [...input,...(input.length===2?[0]:[])].map(item=>value(item,extra));
  };
  return {D,value,vector,finite};
}
const plus = (a,b) => a.map((x,i)=>x.plus(b[i]));
const minus = (a,b) => a.map((x,i)=>x.minus(b[i]));
const scale = (a,s) => a.map(x=>x.times(s));
const dot = (a,b) => a.reduce((sum,x,i)=>sum.plus(x.times(b[i])),new a[0].constructor(0));
const cross = (a,b) => [a[1].times(b[2]).minus(a[2].times(b[1])),a[2].times(b[0]).minus(a[0].times(b[2])),a[0].times(b[1]).minus(a[1].times(b[0]))];
const norm = a => dot(a,a).sqrt();
function normalized(a,name='axis') { const length=norm(a);if(length.isZero())failure('DEGENERATE_AXIS',`${name} must not be zero.`);return a.map(x=>x.div(length)); }
function resolution(value,minimum,maximum,name) {
  if (!Number.isInteger(value) || value<minimum || value>maximum) failure('RESOURCE_LIMIT',`${name} must be an integer from ${minimum} to ${maximum}; this is a mesh budget, not a time bound.`);
  return value;
}
function domain(value,e,name) {
  if (!Array.isArray(value)||value.length!==2) failure('INVALID_DOMAIN',`${name} must have two finite endpoints.`);
  const [a,b]=value.map(x=>e.value(x));
  if (a.eq(b)) failure('DEGENERATE_DOMAIN',`${name} endpoints must differ.`);
  return [a,b];
}
function sampleParameter(bounds,index,intervals) {
  if(index===0)return bounds[0];if(index===intervals)return bounds[1];
  return bounds[0].plus(bounds[1].minus(bounds[0]).times(index).div(intervals));
}
function edgeList(faces) {
  const found=new Set(),edges=[];
  for(const face of faces){if(!Array.isArray(face)||face.length<3)failure('INVALID_TOPOLOGY','A face requires at least three vertex indices.');}
  for(const face of faces)for(let i=0;i<face.length;i++){
    const a=face[i],b=face[(i+1)%face.length],key=a<b?`${a}:${b}`:`${b}:${a}`;
    if(a!==b&&!found.has(key)){found.add(key);edges.push([a,b]);}
  }
  return edges;
}
function validateTopology(vertices,edges,faces) {
  if(vertices.length<1||vertices.length>MAX_VERTICES) failure('RESOURCE_LIMIT',`Geometry requires 1–${MAX_VERTICES} vertices.`);
  if(edges.length>MAX_VERTICES*8||faces.length>MAX_VERTICES*4) failure('RESOURCE_LIMIT','Topology exceeds the per-object budget.');
  const validIndex=i=>Number.isInteger(i)&&i>=0&&i<vertices.length;
  for(const edge of edges)if(!Array.isArray(edge)||edge.length!==2||!edge.every(validIndex))failure('INVALID_TOPOLOGY','An edge must contain two valid vertex indices.');
  for(const face of faces)if(!Array.isArray(face)||face.length<3||face.length>MAX_VERTICES||!face.every(validIndex))failure('INVALID_TOPOLOGY','A face must contain at least three valid vertex indices.');
}
function transformFactory(operation,e,variables,depth=0) {
  if(depth>8)failure('RESOURCE_LIMIT','Transform composition exceeds eight levels.');
  if(!operation||typeof operation!=='object'||Array.isArray(operation))failure('INVALID_TRANSFORM','A transform must be an object.');
  const {D}=e,center=e.vector(operation.center??[0,0,0]);
  const centered=fn=>point=>plus(center,fn(minus(point,center)));
  switch(operation.type){
    case 'translation': {
      const vector=e.vector(operation.vector??[0,0,0]);
      return point=>point.map((value,i)=>{
        const shifted=value.plus(vector[i]);
        if(!vector[i].isZero()&&shifted.eq(value))failure('PRECISION_LOSS','A nonzero translation is below the configured coordinate precision; increase precision.');
        return shifted;
      });
    }
    case 'rotation': {
      const axis=normalized(e.vector(operation.axis??[0,0,1]),'rotation axis'),angle=e.value(operation.angle??'t');
      // The expression context owns trigonometric phase/precision checks.
      const cosine=e.value('cos(theta)',{theta:angle.toString()}),sine=e.value('sin(theta)',{theta:angle.toString()});
      return centered(point=>plus(plus(scale(point,cosine),scale(cross(axis,point),sine)),scale(axis,dot(axis,point).times(new D(1).minus(cosine)))));
    }
    case 'scaling': {
      const raw=operation.factors??operation.factor??1;
      const factors=Array.isArray(raw)?e.vector(raw.length===2?[...raw,1]:raw):[e.value(raw),e.value(raw),e.value(raw)];
      return centered(point=>point.map((x,i)=>x.times(factors[i])));
    }
    case 'reflection': {const normal=normalized(e.vector(operation.normal??[1,0,0]),'reflection normal');return centered(point=>minus(point,scale(normal,dot(normal,point).times(2))));}
    case 'matrix':
    case 'shearing': {
      const input=operation.matrix??[[1,0,0],[0,1,0],[0,0,1]];
      if(!Array.isArray(input)||input.length!==3||input.some(row=>!Array.isArray(row)||row.length!==3))failure('INVALID_MATRIX','A matrix transform must be 3 × 3.');
      const matrix=input.map(row=>row.map(x=>e.value(x)));
      return centered(point=>matrix.map(row=>dot(row,point)));
    }
    case 'deformation': {
      if(!Array.isArray(operation.coordinates)||operation.coordinates.length!==3)failure('INVALID_TRANSFORM','Deformation requires x, y and z coordinate expressions.');
      return centered(point=>e.vector(operation.coordinates,{x:point[0].toString(),y:point[1].toString(),z:point[2].toString()}));
    }
    case 'expansion':
    case 'contraction': {
      const rate=e.value(operation.rate??1),time=e.value(variables.t??0),sign=operation.type==='contraction'?-1:1;
      const factor=e.value('exp(exponent)',{exponent:rate.times(time).times(sign).toString()});
      return centered(point=>scale(point,factor));
    }
    case 'oscillation': {
      const amplitude=e.vector(operation.amplitude??[1,0,0]),frequency=e.value(operation.frequency??1),phase=e.value(operation.phase??0),time=e.value(variables.t??0);
      // Frequency is cycles per unit t; phase is measured in cycles.
      const wave=e.value('sinpi(2*(frequency*time+phase))',{frequency:frequency.toString(),time:time.toString(),phase:phase.toString()});
      return point=>plus(point,scale(amplitude,wave));
    }
    case 'composition': {
      const operations=operation.operations;
      if(!Array.isArray(operations)||operations.length>32)failure('RESOURCE_LIMIT','Composition requires an array of at most 32 transforms.');
      const functions=operations.map(item=>transformFactory(item,e,variables,depth+1));
      return point=>functions.reduce((current,fn)=>fn(current),point);
    }
    default: failure('UNSUPPORTED_TRANSFORM',`Unsupported transform: ${String(operation.type)}`);
  }
}

/** Ordered model-space transforms. The input definition/coordinates are never mutated. */
export function applyTransforms(vertices,transforms=[],context,variables={t:'0'}) {
  if(!Array.isArray(vertices)||vertices.length>MAX_VERTICES)failure('RESOURCE_LIMIT',`At most ${MAX_VERTICES} vertices are accepted per object.`);
  if(!Array.isArray(transforms)||transforms.length>32)failure('RESOURCE_LIMIT','At most 32 top-level transforms are accepted.');
  const e=evaluator(context,variables),functions=transforms.map(op=>transformFactory(op,e,variables));
  return vertices.map(vertex=>functions.reduce((current,fn)=>fn(current).map(e.finite),e.vector(vertex)).map(value=>e.finite(value).toString()));
}

/** Build a finite tessellation of one independently identified mathematical object. */
export function buildGeometry(definition,context,variables={t:'0'}) {
  const def=definition;
  if(!def||typeof def!=='object'||Array.isArray(def))failure('INVALID_GEOMETRY','A geometry definition must be an object.');
  if(typeof def.id!=='string'||!allowedId.test(def.id))failure('INVALID_ID','Geometry needs a stable ID of 1–128 letters, digits, hyphens, dots, colons or underscores.');
  if(!PRIMITIVE_TYPES.includes(def.type))failure('UNSUPPORTED_PRIMITIVE',`Unsupported primitive: ${String(def.type)}`);
  const vars={...(def.parameters??{}),t:'0',...variables},e=evaluator(context,vars),{D}=e;
  let vertices=[],edges=[],faces=[];
  const limitations=[`Geometry arithmetic uses ${context.precision} significant decimal digits; rendered tessellation is not an exact symbolic construction.`],dimension=def.dimension??3;
  if(typeof (def.unit??'u')!=='string'||!(def.unit??'u').trim()||(def.unit??'u').length>128)failure('INVALID_UNIT','A geometry unit must be a nonempty label of at most 128 characters.');
  if(![2,3].includes(dimension))failure('INVALID_DIMENSION','Geometry dimension is 2 or 3.');
  const points=input=>{
    if(!Array.isArray(input)||input.length>MAX_VERTICES)failure('RESOURCE_LIMIT',`Vertex input must be an array of at most ${MAX_VERTICES} points.`);
    return input.map(point=>e.vector(point));
  };
  switch(def.type){
    case 'point': vertices=[e.vector(def.coordinates??def.position??[0,0,0])];break;
    case 'points': vertices=points(def.vertices??[]);break;
    case 'segment':
    case 'vector':
    case 'line': {
      if(def.vertices)vertices=points(def.vertices);
      else {const origin=e.vector(def.origin??[0,0,0]),direction=e.vector(def.direction??[1,0,0]);vertices=[origin,plus(origin,direction)];}
      if(vertices.length!==2)failure('INVALID_TOPOLOGY',`${def.type} requires two endpoints.`);
      if(def.type==='line'){
        const bounds=domain(def.domain??[-1,1],e,'line display parameter domain'),origin=vertices[0],direction=minus(vertices[1],origin);
        vertices=bounds.map(u=>plus(origin,scale(direction,u)));
        limitations.push('An unbounded mathematical line is shown only over the declared finite parameter window.');
      }
      edges=[[0,1]];break;
    }
    case 'triangle':
    case 'polygon':
    case 'tetrahedron':
    case 'polyhedron': {
      const defaults={triangle:[[0,0,0],[1,0,0],[0,1,0]],tetrahedron:[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]};
      vertices=points(def.vertices??defaults[def.type]??[]);
      if(def.type==='triangle'&&vertices.length!==3)failure('INVALID_TOPOLOGY','A triangle requires three vertices.');
      if(def.type==='tetrahedron'&&vertices.length!==4)failure('INVALID_TOPOLOGY','A tetrahedron requires four vertices.');
      if(def.type==='polygon'&&vertices.length<3)failure('INVALID_TOPOLOGY','A polygon requires at least three vertices.');
      if(def.type==='polyhedron'&&vertices.length<4)failure('INVALID_TOPOLOGY','A polyhedron requires at least four vertices.');
      faces=def.faces?copy(def.faces):def.type==='tetrahedron'?[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]:def.type==='polyhedron'?[]:[vertices.map((_,i)=>i)];
      if(def.type==='polyhedron'&&!faces.length)failure('INVALID_TOPOLOGY','A polyhedron requires explicit faces.');
      edges=def.edges?copy(def.edges):edgeList(faces);break;
    }
    case 'curve':
    case 'closed_curve': {
      const count=resolution(def.resolution??64,2,MAX_VERTICES,'Curve samples'),bounds=domain(def.domain??[-1,1],e,'curve parameter domain');
      if(!Array.isArray(def.coordinates))failure('INVALID_COORDINATE','A curve requires coordinate expressions in parameter u.');
      for(let i=0;i<count;i++)vertices.push(e.vector(def.coordinates,{u:sampleParameter(bounds,i,count-1).toString(),n:String(i)}));
      edges=vertices.slice(1).map((_,i)=>[i,i+1]);
      if(def.type==='closed_curve')edges.push([count-1,0]);
      limitations.push('A finite parameter tessellation; segments connect sampled geometry and do not certify continuity between samples.');
      break;
    }
    case 'surface':
    case 'parametric_surface':
    case 'plane':
    case 'orbit_plane': {
      const grid=def.resolution??[12,8];
      if(!Array.isArray(grid)||grid.length!==2)failure('INVALID_RESOLUTION','Surface resolution requires [uIntervals,vIntervals].');
      const nu=resolution(grid[0],1,MAX_VERTICES,'Surface u intervals'),nv=resolution(grid[1],1,MAX_VERTICES,'Surface v intervals');
      if((nu+1)*(nv+1)>MAX_VERTICES)failure('RESOURCE_LIMIT',`Surface tessellation exceeds ${MAX_VERTICES} vertices.`);
      const ud=domain(def.uDomain??[-1,1],e,'surface u domain'),vd=domain(def.vDomain??[-1,1],e,'surface v domain');
      const isPlane=['plane','orbit_plane'].includes(def.type),center=e.vector(def.center??[0,0,0]);
      let basis;
      if(isPlane){
        if(def.basis){if(!Array.isArray(def.basis)||def.basis.length!==2)failure('INVALID_BASIS','A plane basis requires two vectors.');basis=def.basis.map(v=>e.vector(v));}
        else if(def.normal){const normal=normalized(e.vector(def.normal),'plane normal'),seed=normal[0].abs().lt('0.9')?e.vector([1,0,0]):e.vector([0,1,0]),first=normalized(cross(normal,seed),'plane basis');basis=[first,cross(normal,first)];}
        else basis=[e.vector([1,0,0]),e.vector([0,1,0])];
        if(norm(cross(...basis)).isZero())failure('DEGENERATE_BASIS','Plane basis vectors must be independent.');
        limitations.push('A mathematical plane is shown as a finite parameter patch, not an infinite surface.');
        if(def.type==='orbit_plane')limitations.push('PURE_MATHEMATICS reference plane; it is not inferred from observed orbital data.');
      } else if(!Array.isArray(def.coordinates))failure('INVALID_COORDINATE','A parametric surface requires coordinate expressions in u and v.');
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
        const u=sampleParameter(ud,i,nu),v=sampleParameter(vd,j,nv);
        vertices.push(isPlane?plus(center,plus(scale(basis[0],u),scale(basis[1],v))):e.vector(def.coordinates,{u:u.toString(),v:v.toString()}));
      }
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;faces.push([a,a+1,a+nu+2,a+nu+1]);}
      edges=edgeList(faces);limitations.push('Finite surface tessellation; rendering resolution does not alter the defining equations.');break;
    }
    case 'sphere':
    case 'ellipsoid': {
      const segments=resolution(def.segments??12,3,256,'Longitude segments'),rings=resolution(def.rings??8,2,256,'Latitude intervals');
      if(2+(rings-1)*segments>MAX_VERTICES)failure('RESOURCE_LIMIT',`Ellipsoid tessellation exceeds ${MAX_VERTICES} vertices.`);
      const center=e.vector(def.center??[0,0,0]),radii=def.type==='sphere'?[e.value(def.radius??1),e.value(def.radius??1),e.value(def.radius??1)]:e.vector(def.radii??[1,1,1]);
      if(radii.some(r=>r.lte(0)))failure('INVALID_RADIUS','Sphere and ellipsoid radii must be strictly positive.');
      vertices.push(plus(center,[new D(0),new D(0),radii[2]]));
      for(let j=1;j<rings;j++)for(let i=0;i<segments;i++){
        const polar=new D(j).div(rings).toString(),azimuth=new D(2).times(i).div(segments).toString();
        const sp=e.value('sinpi(polar)',{polar}),cp=e.value('cospi(polar)',{polar}),sa=e.value('sinpi(azimuth)',{azimuth}),ca=e.value('cospi(azimuth)',{azimuth});
        vertices.push(plus(center,[radii[0].times(sp).times(ca),radii[1].times(sp).times(sa),radii[2].times(cp)]));
      }
      const south=vertices.length;vertices.push(plus(center,[new D(0),new D(0),radii[2].negated()]));
      for(let i=0;i<segments;i++)faces.push([0,1+i,1+(i+1)%segments]);
      for(let j=0;j<rings-2;j++)for(let i=0;i<segments;i++){const a=1+j*segments+i,b=1+j*segments+(i+1)%segments;faces.push([a,a+segments,b+segments,b]);}
      for(let i=0;i<segments;i++){const a=1+(rings-2)*segments+i,b=1+(rings-2)*segments+(i+1)%segments;faces.push([a,south,b]);}
      edges=edgeList(faces);limitations.push('Finite tessellation of an analytic sphere/ellipsoid; mesh volume is not the exact analytic volume.');break;
    }
  }
  validateTopology(vertices,edges,faces);
  vertices=applyTransforms(vertices.map(v=>v.map(x=>e.finite(x).toString())),def.transforms??[],context,vars);
  const continuityRisks=parametricContinuityRisks(def),connectivity={status:continuityRisks.length?'DISCONTINUITY_NOT_RESOLVED':edges.length||faces.length?'FINITE_SAMPLED_TOPOLOGY':'NO_CONNECTIVITY',reasons:continuityRisks,suppressedEdges:0,suppressedFaces:0};
  if(continuityRisks.length){
    connectivity.suppressedEdges=edges.length;connectivity.suppressedFaces=faces.length;
    edges=[];faces=[];
    limitations.push('DISCONTINUITY_NOT_RESOLVED: spatial parameter branches or domain boundaries have not been verified between samples. All computed points are retained; edges and surface faces are suppressed to avoid bridging a possible discontinuity. This conservative flag does not establish that a discontinuity actually occurs in the selected interval.');
  }
  const degenerateEdges=edges.filter(([a,b])=>vertices[a].every((x,i)=>new D(x).eq(vertices[b][i]))).length;
  const degenerateFaces=faces.filter(face=>{
    const a=vertices[face[0]].map(x=>new D(x));
    return face.slice(2).every((_,i)=>norm(cross(minus(vertices[face[i+1]].map(x=>new D(x)),a),minus(vertices[face[i+2]].map(x=>new D(x)),a))).isZero());
  }).length;
  if(degenerateEdges||degenerateFaces)limitations.push(`Degenerate geometry retained: ${degenerateEdges} zero-length edges; ${degenerateFaces} zero-area faces. Undefined directions/normals must not be inferred.`);
  if(dimension===2&&vertices.some(vertex=>!new D(vertex[2]).isZero()))failure('DIMENSION_MISMATCH','A declared 2D object must remain in z = 0. Use dimension 3 for out-of-plane transforms.');
  return {id:def.id,name:def.name??def.id,type:def.type,vertices,edges,faces,unit:def.unit??'u',dimension,coordinateFrame:'MATH_CARTESIAN_RIGHT_HANDED',timeDependency:classifyTimeDependency(def),layer:copy(def.layer??{}),parameters:copy(def.parameters??{}),status:'VALID',connectivity,degeneracy:{zeroLengthEdges:degenerateEdges,zeroAreaFaces:degenerateFaces},limitations};
}

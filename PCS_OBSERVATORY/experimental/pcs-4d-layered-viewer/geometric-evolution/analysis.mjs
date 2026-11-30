/** Pure mathematical measurements. Decimal strings are never display coordinates. */
import {parseExpression} from './expression.mjs';

export const ANALYSIS_VERSION = 'pcs-geometric-analysis-0.1.0';
/** Declared model frequencies only; never infer a signal period from finite samples. */
export function analyzeDeclaredFrequencies(definitions,ctx,parameters={}){
  const result={status:'INCONCLUSIVE',method:'DECLARED_MODEL_PARAMETER_RATIOS',frequencies:[],ratios:[],periodicity:'INCONCLUSIVE',limitations:['These are user-declared model frequencies in cycles per mathematical time unit, not frequencies estimated from observed data.','Rounded numerical ratios do not prove rationality, irrationality, exact periodicity or quasi-periodicity.']};
  if(definitions===undefined||definitions===null)return result;
  if(typeof definitions!=='object'||Array.isArray(definitions)||Object.keys(definitions).length>16)return{...result,status:'UNDEFINED',reason:'Supply at most 16 named frequency expressions.'};
  for(const [name,expression]of Object.entries(definitions)){
    try{const value=ctx.evaluate(expression,parameters);result.frequencies.push({name,expression:String(expression),value:value.toString(),unit:'cycles/t',status:'APPROXIMATE'});}
    catch(error){result.frequencies.push({name,expression:String(expression),value:null,unit:'cycles/t',status:'UNDEFINED',reason:error.code||error.message});}
  }
  for(let i=0;i<result.frequencies.length;i++)for(let j=i+1;j<result.frequencies.length;j++){
    const a=result.frequencies[i],b=result.frequencies[j],valid=a.value!==null&&b.value!==null&&!new ctx.D(b.value).isZero();
    const ratio=valid?new ctx.D(a.value).div(b.value):null,representable=ratio?.isFinite()&&!(ratio.isZero()&&!new ctx.D(a.value).isZero());
    result.ratios.push({numerator:a.name,denominator:b.name,value:representable?ratio.toString():null,unit:'1',status:representable?'APPROXIMATE':'UNDEFINED',rationality:'INCONCLUSIVE',reason:representable?null:valid?'NUMERICAL_RANGE':'Missing frequency or zero denominator'});
  }
  result.status=[...result.frequencies,...result.ratios].some(f=>f.status==='UNDEFINED')?'UNDEFINED':result.frequencies.length?'APPROXIMATE':'INCONCLUSIVE';return result;
}
const OBSERVED = 'NUMERICALLY_OBSERVED';
const APPROXIMATE = 'APPROXIMATE';
const UNDEFINED = 'UNDEFINED';
const RESOURCE_VERTEX_LIMIT = 64;
const sub = (a,b) => a.map((v,i)=>v.minus(b[i]));
function numericFailure(code,message){const error=Error(message);error.code=code;throw error;}
function product(a,b){
  const value=a.times(b);
  if(!value.isFinite())numericFailure('OVERFLOW','A geometric product exceeds the decimal range.');
  if(value.isZero()&&!a.isZero()&&!b.isZero())numericFailure('UNDERFLOW','A nonzero geometric product underflowed; no zero was substituted.');
  return value;
}
function dot(a,b){
  const terms=a.map((v,i)=>product(v,b[i])),sum=terms.reduce((s,v)=>s.plus(v),a[0].times(0));
  if(!sum.isFinite())numericFailure('OVERFLOW','A geometric sum exceeds the decimal range.');
  if(sum.isZero()&&terms.some(v=>!v.isZero())){
    const G=a[0].constructor.clone({precision:a[0].constructor.precision*2+8});
    const guard=a.reduce((value,v,i)=>value.plus(new G(v.toString()).times(b[i].toString())),new G(0));
    if(!guard.isZero())numericFailure('PRECISION_LOSS','Geometric cancellation is unresolved at the selected precision.');
  }
  return sum;
}
function cross(a,b){
  return [[1,2],[2,0],[0,1]].map(([i,j])=>{
    const left=product(a[i],b[j]),right=product(a[j],b[i]),value=left.minus(right);
    if(value.isZero()&&!left.isZero()){
      const G=a[0].constructor.clone({precision:a[0].constructor.precision*2+8});
      const guard=new G(a[i].toString()).times(b[j].toString()).minus(new G(a[j].toString()).times(b[i].toString()));
      if(!guard.isZero())numericFailure('PRECISION_LOSS','A near-degenerate cross product requires higher precision.');
    }
    return value;
  });
}
function norm(a){
  const scale=a.reduce((largest,v)=>largest.gte(v.abs())?largest:v.abs(),a[0].times(0));
  if(scale.isZero())return scale;
  const normalized=a.map(v=>v.div(scale));return product(dot(normalized,normalized).sqrt(),scale);
}
const det = (a,b,c) => dot(a,cross(b,c));
const strings = vector => vector.map(value=>value.toString());
const maximum = (values,D) => values.reduce((a,b)=>a.gte(b)?a:b,new D(0));
const issue = (reason,unit,method) => ({value:null,status:UNDEFINED,unit,method,reason});
function metric(value,unit,method,status=OBSERVED) {
  if(Array.isArray(value))return value.every(x=>x.isFinite())?{value:strings(value),status,unit,method}:issue('NON_FINITE_RESULT',unit,method);
  return value?.isFinite()?{value:value.toString(),status,unit,method}:issue('NON_FINITE_RESULT',unit,method);
}
function points(vertices,ctx) {
  if(!Array.isArray(vertices)||vertices.length===0)throw Error('At least one vertex is required');
  return vertices.map(vertex=>{
    if(!Array.isArray(vertex)||![2,3].includes(vertex.length))throw Error('Each vertex needs two or three coordinates');
    const result=[...vertex,...(vertex.length===2?['0']:[])].map(value=>{
      if(value===null||value===undefined||typeof value==='boolean'||(typeof value==='string'&&!value.trim()))throw Error('Missing coordinates are not zero');
      const number=new ctx.D(value);if(!number.isFinite())throw Error('Coordinates must be finite');if(number.sd()>ctx.precision)numericFailure('PRECISION_LIMIT','Input coordinates contain more significant digits than the selected analysis precision.');return number;
    });
    return result;
  });
}
function centroid(vertices,D) {
  return [0,1,2].map(axis=>vertices.reduce((sum,p)=>sum.plus(p[axis]),new D(0)).div(vertices.length));
}

/** Measurements use ordered vertices: A-B distance, angle ABC, ABC area, ABCD volume. */
export function analyzeGeometry(vertices,ctx,options={}) {
  try{return geometryMeasurements(vertices,ctx,options);}
  catch(error){const result=geometryMeasurements([],ctx,options);result.status=UNDEFINED;result.reason=error.code||error.message;for(const key of ['distance','angle','area','volume','tetraVolume','centroid','relativeDirection','normal'])result[key].reason=result.reason;return result;}
}
function geometryMeasurements(vertices,ctx,{unit='u',space='TRUE_3D'}={}) {
  const methods={distance:'Euclidean norm(B-A)',angle:'atan2(norm((A-B)×(C-B)), (A-B)·(C-B))',area:'norm((B-A)×(C-A))/2',volume:'abs(det(B-A,C-A,D-A))/6',centroid:'Arithmetic mean of all supplied vertices',relativeDirection:'(B-A)/norm(B-A)',normal:'((B-A)×(C-A))/norm((B-A)×(C-A))'};
  const units={distance:unit,angle:'degree',area:`${unit}^2`,volume:`${unit}^3`,centroid:unit,relativeDirection:'1',normal:'1'};
  const output={version:ANALYSIS_VERSION,status:OBSERVED,space,coordinateUnit:unit,vertexCount:Array.isArray(vertices)?vertices.length:0,limitations:['Ordered vertex correspondence; no inferred topology or units.','Measurements use computation-space coordinates, never camera or screen coordinates.']};
  let p;
  try {
    if(!['TRUE_3D','PROJECTED_2D','DISPLAY_SPACE'].includes(space))throw Error('Unknown measurement space');
    p=points(vertices,ctx);
    if(space==='PROJECTED_2D'&&p.some(v=>!v[2].isZero()))throw Error('PROJECTED_2D requires explicit projected coordinates with z=0');
  } catch(error) {
    output.status=UNDEFINED;for(const key of Object.keys(methods))output[key]=issue(error.message,units[key],methods[key]);output.tetraVolume=output.volume;return output;
  }
  for(const key of Object.keys(methods))output[key]=issue('INSUFFICIENT_VERTICES',units[key],methods[key]);
  output.centroid=metric(centroid(p,ctx.D),unit,methods.centroid);
  if(p.length>=2){
    const direction=sub(p[1],p[0]),distance=norm(direction);
    output.distance=metric(distance,unit,methods.distance);
    output.relativeDirection=distance.isZero()?issue('COINCIDENT_POINTS','1',methods.relativeDirection):metric(direction.map(v=>v.div(distance)),'1',methods.relativeDirection);
  }
  if(p.length>=3){
    const left=sub(p[0],p[1]),right=sub(p[2],p[1]),normal=cross(sub(p[1],p[0]),sub(p[2],p[0])),normalLength=norm(normal);
    output.area=metric(normalLength.div(2),units.area,methods.area);
    output.area.degenerate=normalLength.isZero();
    output.angle=norm(left).isZero()||norm(right).isZero()?issue('ANGLE_HAS_ZERO_LENGTH_SIDE','degree',methods.angle):metric(ctx.D.atan2(norm(cross(left,right)),dot(left,right)).times(180).div(ctx.D.acos(-1)),'degree',methods.angle);
    output.normal=normalLength.isZero()?issue('COLLINEAR_OR_COINCIDENT_POINTS','1',methods.normal):metric(normal.map(v=>v.div(normalLength)),'1',methods.normal);
  }
  if(p.length>=4){
    output.volume=metric(det(sub(p[1],p[0]),sub(p[2],p[0]),sub(p[3],p[0])).abs().div(6),units.volume,methods.volume);
    output.volume.degenerate=output.volume.value==='0';
  }
  output.tetraVolume=output.volume;
  return output;
}

/** Compare finite ordered point sets. No output certifies a period or an infinite recurrence. */
export function compareGeometry(a,b,ctx,{tolerance='1e-8',unit='u',space='TRUE_3D'}={}) {
  const result={version:ANALYSIS_VERSION,status:OBSERVED,domain:'FINITE_COMPARISON',space,coordinateUnit:unit,correspondence:'SAME_VERTEX_ORDER',tolerance:String(tolerance),toleranceUnit:unit,exactPeriod:'INCONCLUSIVE',limitations:['Finite coordinate comparison is not a proof of exact periodicity or infinite recurrence.','Rotational and reflection equivalence allow centroid alignment.','Pairwise comparisons preserve vertex identity; permutations are not searched.']};
  let left,right,tol;
  try {
    if(!['TRUE_3D','PROJECTED_2D','DISPLAY_SPACE'].includes(space))throw Error('Unknown comparison space');
    left=points(a,ctx);right=points(b,ctx);tol=new ctx.D(tolerance);
    if(space==='PROJECTED_2D'&&[...left,...right].some(p=>!p[2].isZero()))throw Error('PROJECTED_2D requires explicit projected coordinates with z=0');
    if(!tol.isFinite()||tol.lt(0))throw Error('Tolerance must be finite and nonnegative');
    if(left.length!==right.length)throw Error('Ordered vertex counts differ');
    if(left.length>RESOURCE_VERTEX_LIMIT)return {...result,status:'INCONCLUSIVE',reason:'RESOURCE_LIMIT',maxVertices:RESOURCE_VERTEX_LIMIT,vertexCount:left.length};
  }catch(error){return {...result,status:UNDEFINED,reason:error.message};}
  const D=ctx.D, ca=centroid(left,D),cb=centroid(right,D),x=left.map(p=>sub(p,ca)),y=right.map(p=>sub(p,cb));
  const maximumError=(xs,ys)=>maximum(xs.map((p,i)=>norm(sub(p,ys[i]))),D);
  const comparison=(error,method)=>({matches:error.lte(tol),status:OBSERVED,maxError:error.toString(),errorUnit:unit,method});
  result.absoluteCoordinates=comparison(maximumError(left,right),'Maximum corresponding Euclidean displacement');
  result.absoluteCoordinates.exactRepresentedCoordinates=left.every((p,i)=>p.every((v,j)=>v.eq(right[i][j])));
  result.translationEquivalence=comparison(maximumError(x,y),'Maximum corresponding displacement after centroid alignment');
  let pairError=new D(0);
  for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)pairError=D.max(pairError,norm(sub(x[i],x[j])).minus(norm(sub(y[i],y[j]))).abs());
  result.pairDistanceError=pairError.toString();result.pairDistanceErrorUnit=unit;
  // Pivoted basis, O(n), distinguishes full-rank direct and improper isometries.
  let i0=0;for(let i=1;i<x.length;i++)if(norm(x[i]).gt(norm(x[i0])))i0=i;
  let i1=0;for(let i=1;i<x.length;i++)if(norm(cross(x[i0],x[i])).gt(norm(cross(x[i0],x[i1]))))i1=i;
  let i2=0;for(let i=1;i<x.length;i++)if(det(x[i0],x[i1],x[i]).abs().gt(det(x[i0],x[i1],x[i2]).abs()))i2=i;
  const signedA=det(x[i0],x[i1],x[i2]),signedB=det(y[i0],y[i1],y[i2]);
  const radius=maximum(x.map(norm),D),orientationThreshold=tol.times(radius.times(radius));
  const fullRank=signedA.abs().gt(orientationThreshold)&&signedB.abs().gt(orientationThreshold);
  const preserving=fullRank?signedA.isPositive()===signedB.isPositive():null;
  result.orientation={status:fullRank?OBSERVED:'INCONCLUSIVE',basisIndices:[i0,i1,i2],signedDeterminantA:signedA.toString(),signedDeterminantB:signedB.toString(),determinantUnit:`${unit}^3`,preserving,reason:fullRank?null:'Insufficient noncoplanar information at the chosen tolerance; 3D orientation cannot be distinguished.'};
  result.rotationEquivalence={matches:pairError.gt(tol)?false:fullRank?preserving:true,status:OBSERVED,maxError:pairError.toString(),method:'Pair distances plus orientation of a nondegenerate centered basis',toleranceAppliesTo:'PAIR_DISTANCE_RESIDUAL_NOT_FITTED_ROTATION_RESIDUAL',orientationAmbiguous:!fullRank};
  result.reflectionEquivalence={matches:pairError.gt(tol)?false:fullRank?!preserving:null,status:fullRank||pairError.gt(tol)?OBSERVED:'INCONCLUSIVE',maxError:pairError.toString(),method:'Orientation-reversing rigid equivalence after centroid alignment; not necessarily one plane reflection'};
  if(space!=='TRUE_3D'){result.rotationEquivalence={matches:null,status:'INCONCLUSIVE',reason:'Three-dimensional rotational equivalence is not inferred from projected or display-space coordinates.'};result.reflectionEquivalence={matches:null,status:'INCONCLUSIVE',reason:'Three-dimensional reflection equivalence is not inferred from projected or display-space coordinates.'};}
  const radiusA=x.reduce((sum,p)=>sum.plus(dot(p,p)),new D(0)).sqrt(),radiusB=y.reduce((sum,p)=>sum.plus(dot(p,p)),new D(0)).sqrt();
  if(radiusA.isZero()||radiusB.isZero())result.scaleSimilarity={matches:null,status:UNDEFINED,scale:null,reason:'COINCIDENT_POINT_SET'};
  else {
    const scale=radiusB.div(radiusA);let error=new D(0);
    for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)error=D.max(error,norm(sub(x[i],x[j])).minus(norm(sub(y[i],y[j])).div(scale)).abs());
    result.scaleSimilarity={...comparison(error,'Pair distances after positive RMS-radius normalization; includes either orientation'),scale:scale.toString(),orientationPreserving:preserving};
  }
  return result;
}

/** Nonuniform three-point numerical derivatives. Missing frames create gaps, not interpolation. */
export function analyzeEvolution(frames,ctx,{unit='u',timeUnit='dimensionless'}={}) {
  const D=ctx.D, timeLabel=timeUnit==='dimensionless'?'t':timeUnit;
  if(!Array.isArray(frames))return {status:UNDEFINED,reason:'Frames must be an array',samples:[]};
  if(frames.length>4096)return {status:'INCONCLUSIVE',reason:'RESOURCE_LIMIT',maxSamples:4096,samples:[]};
  const parsed=frames.map(frame=>{
    try{if(frame?.status&&frame.status!=='VALID')return null;const t=new D(frame.t);if(!t.isFinite())return null;const vertices=points(frame.vertices,ctx);return {t,vertices,geometry:analyzeGeometry(frame.vertices,ctx,{unit})};}catch(_){return null;}
  });
  const derivative=(values,h0,h1,order=1)=>{
    const slope0=values[1].minus(values[0]).div(h0),slope1=values[2].minus(values[1]).div(h1);
    return order===1?slope0.times(h1).plus(slope1.times(h0)).div(h0.plus(h1)):slope1.minus(slope0).times(2).div(h0.plus(h1));
  };
  const samples=frames.map((frame,index)=>{
    const current=parsed[index],row={t:String(frame?.t??''),status:APPROXIMATE,curvature:issue('THREE_VALID_ADJACENT_SAMPLES_REQUIRED',`1/${unit}`,'Nonuniform three-point derivatives: norm(r′×r″)/norm(r′)^3'),distanceRate:issue('THREE_VALID_ADJACENT_SAMPLES_REQUIRED',`${unit}/${timeLabel}`,'Nonuniform three-point derivative'),areaRate:issue('THREE_VALID_ADJACENT_SAMPLES_REQUIRED',`${unit}^2/${timeLabel}`,'Nonuniform three-point derivative'),volumeRate:issue('THREE_VALID_ADJACENT_SAMPLES_REQUIRED',`${unit}^3/${timeLabel}`,'Nonuniform three-point derivative')};
    if(!current){row.status=UNDEFINED;return row;}
    const prev=parsed[index-1],next=parsed[index+1];
    if(!prev||!next)return row;
    const h0=current.t.minus(prev.t),h1=next.t.minus(current.t);
    if(h0.isZero()||h1.isZero()||h0.isPositive()!==h1.isPositive()){
      for(const key of ['curvature','distanceRate','areaRate','volumeRate'])row[key].reason='DUPLICATE_OR_NONMONOTONE_TIME';return row;
    }
    for(const [name,key]of [['distanceRate','distance'],['areaRate','area'],['volumeRate','volume']]){
      const values=[prev,current,next].map(sample=>sample.geometry[key].value);
      if(values.every(value=>value!==null))row[name]=metric(derivative(values.map(value=>new D(value)),h0,h1),row[name].unit,row[name].method,APPROXIMATE);
      else row[name].reason='GEOMETRIC_QUANTITY_UNDEFINED';
    }
    if(prev.vertices.length!==current.vertices.length||next.vertices.length!==current.vertices.length){row.curvature.reason='VERTEX_CORRESPONDENCE_CHANGED';return row;}
    const velocity=[0,1,2].map(axis=>derivative([prev,current,next].map(sample=>sample.vertices[0][axis]),h0,h1));
    const acceleration=[0,1,2].map(axis=>derivative([prev,current,next].map(sample=>sample.vertices[0][axis]),h0,h1,2));
    const speed=norm(velocity);
    row.curvature=speed.isZero()?issue('ZERO_ESTIMATED_SPEED',`1/${unit}`,row.curvature.method):metric(norm(cross(velocity,acceleration)).div(speed.pow(3)),`1/${unit}`,row.curvature.method,APPROXIMATE);
    row.stencil={times:[prev.t.toString(),current.t.toString(),next.t.toString()],method:'LOCAL_QUADRATIC_THREE_POINT'};
    return row;
  });
  return {version:ANALYSIS_VERSION,status:APPROXIMATE,domain:'FINITE_SAMPLES',space:'TRUE_3D',timeUnit,samples,limitations:['Finite-difference derivatives are numerical approximations, not analytic derivatives.','No derivative is computed across invalid samples; endpoint rates remain undefined.','Sampling may miss curvature, reversals, discontinuities and high-frequency behavior.']};
}

// The proof subset uses exact rationals. Decimal coefficient rounding must not
// erase a leading term and turn divergence into a purported finite limit.
const literal = value => typeof value==='number'?Number.isFinite(value):typeof value==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim());
const proofBudget = () => {const error=Error('Exact symbolic coefficient resource budget exceeded');error.code='SYMBOLIC_RESOURCE_LIMIT';throw error;};
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){const rest=a%b;a=b;b=rest;}return a;};
function fraction(n,d=1n){
  if(d===0n)throw Error('Zero symbolic denominator');
  if(n.toString(2).length+d.toString(2).length>16384)proofBudget();
  if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return {n:n/g,d:d/g};
}
function rational(value){
  if(!literal(value))return null;
  const [mantissa,exponent='0']=String(value).trim().toLowerCase().split('e');
  if(exponent.length>5||Math.abs(Number(exponent))>2048||mantissa.length>2048)proofBudget();
  const sign=mantissa.startsWith('-')?-1n:1n,body=mantissa.replace(/^[+-]/,''),parts=body.split('.');
  const n=sign*BigInt(parts.join('')),power=Number(exponent)-(parts[1]?.length||0);
  return power>=0?fraction(n*10n**BigInt(power)):fraction(n,10n**BigInt(-power));
}
const radd=(a,b)=>fraction(a.n*b.d+b.n*a.d,a.d*b.d);
const rmul=(a,b)=>fraction(a.n*b.n,a.d*b.d);
const rdiv=(a,b)=>fraction(a.n*b.d,a.d*b.n);
const rneg=a=>({n:-a.n,d:a.d});
const rzero=()=>({n:0n,d:1n});
const rone=()=>({n:1n,d:1n});
const decimal=(r,ctx)=>new ctx.D(r.n.toString()).div(r.d.toString());
const exactText=r=>r.d===1n?r.n.toString():`${r.n}/${r.d}`;
function polynomial(ast,parameters) {
  const trim=p=>{while(p.length>1&&p.at(-1).n===0n)p.pop();return p;};
  const add=(a,b,negative=false)=>trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>radd(a[i]||rzero(),negative?rneg(b[i]||rzero()):(b[i]||rzero()))));
  const multiply=(a,b)=>{
    if(a.length+b.length-2>32)return null;
    const out=Array.from({length:a.length+b.length-1},rzero);
    for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)out[i+j]=radd(out[i+j],rmul(a[i],b[j]));return trim(out);
  };
  function visit(node){
    if(node.type==='number')return [rational(node.value)];
    if(node.type==='identifier'){
      if(node.name==='t')return [rzero(),rone()];
      if(Object.hasOwn(parameters,node.name)&&literal(parameters[node.name]))return [rational(parameters[node.name])];
      return null;
    }
    if(node.type==='unary'&&['+','-'].includes(node.operator)){const p=visit(node.argument);return p&&(node.operator==='-'?p.map(rneg):p);}
    if(node.type!=='binary')return null;
    const a=visit(node.left),b=visit(node.right);if(!a||!b)return null;
    if(node.operator==='+')return add(a,b);
    if(node.operator==='-')return add(a,b,true);
    if(node.operator==='*')return multiply(a,b);
    if(node.operator==='/'&&b.length===1&&b[0].n!==0n)return a.map(x=>rdiv(x,b[0]));
    if(node.operator==='^'&&b.length===1&&b[0].d===1n&&b[0].n>=0n&&b[0].n<=32n){
      let out=[rone()];for(let i=0n;i<b[0].n;i++){out=multiply(out,a);if(!out)return null;}return out;
    }
    return null;
  }
  return visit(ast);
}
function proveLimit(ast,ctx,parameters,direction) {
  const sign=direction==='POSITIVE'?1n:-1n;
  const finite=(value,method,exact=null)=>({status:'ANALYTICALLY_VERIFIED',classification:'FINITE_LIMIT',value:value.toString(),method,exactRationalValue:exact,valueRepresentation:exact?'DECIMAL_APPROXIMATION_OF_EXACT_RATIONAL':'DECIMAL_APPROXIMATION'});
  const finiteRational=(r,method)=>finite(decimal(r,ctx),method,exactText(r));
  const infinity=(positive,method)=>({status:'ANALYTICALLY_VERIFIED',classification:positive?'POSITIVE_DIVERGENCE':'NEGATIVE_DIVERGENCE',value:positive?'+INFINITY':'-INFINITY',method});
  const p=polynomial(ast,parameters);
  if(p){
    if(p.length===1)return finiteRational(p[0],'Constant polynomial with exact rational coefficient algebra');
    const positive=p.at(-1).n*(sign<0n&&(p.length-1)%2?-1n:1n)>0n;
    return infinity(positive,'Leading coefficient and degree of an explicitly parsed polynomial; exact rational coefficient algebra');
  }
  if(ast.type==='binary'&&ast.operator==='/'){
    const a=polynomial(ast.left,parameters),b=polynomial(ast.right,parameters);
    if(a&&b){
      if(b.length===1&&b[0].n===0n)return {status:UNDEFINED,classification:'UNDEFINED',value:null,reason:'IDENTICALLY_ZERO_DENOMINATOR'};
      if(a.length<b.length)return finiteRational(rzero(),'Polynomial degree comparison for a rational function');
      const ratio=rdiv(a.at(-1),b.at(-1));
      if(a.length===b.length)return finiteRational(ratio,'Exact ratio of leading coefficients of equal-degree polynomials');
      return infinity(ratio.n*(sign<0n&&(a.length-b.length)%2?-1n:1n)>0n,'Leading-term sign of a rational function');
    }
  }
  if(ast.type==='call'&&ast.args.length===1){
    const exponent=polynomial(ast.args[0],parameters);
    if(exponent&&exponent.length<=2&&ast.name==='exp'){
      if(exponent.length===1){const value=decimal(exponent[0],ctx).exp();if(value.isFinite()&&!value.isZero())return finite(value,'Exponential of a finite constant');return {status:'INCONCLUSIVE',classification:'UNRESOLVED',value:null,reason:'NUMERICAL_RANGE_LIMIT',method:'The finite exponential constant is outside the representable numerical range.'};}
      else return exponent[1].n*sign>0n?infinity(true,'Exponential of a linear function with positive directed slope'):finiteRational(rzero(),'Exponential decay of a linear function with negative directed slope');
    }
    if(exponent&&exponent.length===2&&['sin','cos','sinpi','cospi'].includes(ast.name))return {status:'ANALYTICALLY_VERIFIED',classification:'BOUNDED_OSCILLATION_NO_LIMIT',value:null,bounded:true,method:'Nonconstant sinusoid of a real affine parameter'};
  }
  if(ast.type==='binary'&&ast.operator==='^'){
    const base=polynomial(ast.left,parameters),exponent=polynomial(ast.right,parameters);
    if(base?.length===1&&base[0].n>0n&&exponent?.length===2){
      if(base[0].n===base[0].d)return finiteRational(rone(),'Unit base');
      return ((base[0].n>base[0].d)===(exponent[1].n*sign>0n))?infinity(true,'Positive-base real exponential with directed growth'):finiteRational(rzero(),'Positive-base real exponential with directed decay');
    }
  }
  return {status:'INCONCLUSIVE',classification:'UNRESOLVED',value:null,reason:'Outside the explicitly verified symbolic subset; no finite sampling was used as a proof.'};
}

/** Symbolic direction only. This function never chooses a large finite timestamp. */
export function asymptoticAnalysis(def,ctx,{direction='POSITIVE'}={}) {
  const result={version:ANALYSIS_VERSION,mode:'ASYMPTOTIC_ANALYSIS',direction,status:'INCONCLUSIVE',sampledTime:null,coordinates:[],limitations:['Analytic subset: constants, degree-limited polynomials/rational functions, simple real exponentials and affine sinusoids.','A coordinate limit is not a theorem about recurrence, symmetry, topology or the entire geometry.','Finite precision represents numerical constants; output includes the configured decimal precision.'],precision:ctx.precision};
  if(!['POSITIVE','NEGATIVE'].includes(direction))return {...result,status:UNDEFINED,reason:'Unknown infinity direction'};
  if(def?.transforms?.length)return {...result,reason:'TRANSFORMED_GEOMETRY_NOT_SYMBOLICALLY_VERIFIED'};
  const expressions=def?.coordinates||(Array.isArray(def?.vertices)?def.vertices.flat():null);
  if(!Array.isArray(expressions)||!expressions.length)return {...result,reason:'No explicit coordinate functions available for symbolic verification'};
  if(expressions.length>192)return {...result,reason:'RESOURCE_LIMIT',maxCoordinateExpressions:192};
  const parameters=def.parameters||{};
  result.coordinates=expressions.map(expression=>{
    try{return {expression:String(expression),...proveLimit(parseExpression(String(expression)),ctx,parameters,direction)};}
    catch(error){const limited=error.code==='SYMBOLIC_RESOURCE_LIMIT'||/precision|exponent|overflow/i.test(error.message);return {expression:String(expression),status:limited?'INCONCLUSIVE':UNDEFINED,classification:limited?'UNRESOLVED':'UNDEFINED',value:null,reason:error.code||error.message};}
  });
  result.status=result.coordinates.some(x=>x.status===UNDEFINED)?UNDEFINED:result.coordinates.every(x=>x.status==='ANALYTICALLY_VERIFIED')?'ANALYTICALLY_VERIFIED':'INCONCLUSIVE';
  return result;
}

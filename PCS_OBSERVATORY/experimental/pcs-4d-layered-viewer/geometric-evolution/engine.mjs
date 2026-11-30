import {createContext,MathError} from './expression.mjs';
import {buildGeometry,classifyTimeDependency} from './geometry.mjs';
import {makeTimeGrid,finiteTime,MAX_SAMPLES} from './time.mjs';
import {analyzeGeometry,analyzeEvolution,compareGeometry,asymptoticAnalysis,analyzeDeclaredFrequencies} from './analysis.mjs';

export const MODEL_VERSION='0.1.0';
export const EXPERIMENT_SCHEMA='pcs-geometric-experiment-v0.1';
export const RESOURCE_BUDGET=Object.freeze({objects:128,vertexEvaluations:200000,retainedVertices:200000,sequenceTerms:2048,inputBytes:262144});
const fail=(code,message)=>{throw new MathError(code,message);};
const reserved=new Set(['t','u','v','x','y','z','n','prev','prev2','pi','e','__proto__','constructor','prototype']);
function validateTree(value,depth=0){
  if(depth>32)fail('RESOURCE_LIMIT','Experiment nesting exceeds 32 levels.');
  if(typeof value==='number'&&!Number.isFinite(value))fail('NON_FINITE','Invalid numbers cannot be imported as zero.');
  if(value&&typeof value==='object')for(const [key,item]of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key))fail('UNSAFE_INPUT','Unsafe object key.');validateTree(item,depth+1);}
}
export function parseExperiment(input){
  if(typeof input==='string'&&input.length>RESOURCE_BUDGET.inputBytes)fail('RESOURCE_LIMIT','Experiment JSON exceeds 256 KiB.');
  let value;try{value=typeof input==='string'?JSON.parse(input):structuredClone(input);}catch(error){fail('INVALID_EXPERIMENT','Experiment must be valid JSON: '+error.message);}
  validateTree(value);if(JSON.stringify(value).length>RESOURCE_BUDGET.inputBytes)fail('RESOURCE_LIMIT','Experiment exceeds 256 KiB.');
  if(value?.schemaVersion!==EXPERIMENT_SCHEMA||value.mode!=='PURE_MATHEMATICS')fail('UNSUPPORTED_MODE','Only the versioned PURE_MATHEMATICS experiment schema is admitted. Astronomy and physical extrapolation are not enabled.');
  if(!Array.isArray(value.objects)||!value.objects.length||value.objects.length>RESOURCE_BUDGET.objects)fail('RESOURCE_LIMIT','Supply 1–128 geometry objects; this is a workload budget.');
  if(new Set(value.objects.map(x=>x.id)).size!==value.objects.length)fail('DUPLICATE_ID','Every object needs a unique ID.');
  if(!value.time||typeof value.time!=='object')fail('INVALID_TIME','Declare the finite diagnostic time domain.');
  if(!['FINITE_DOMAIN','ASYMPTOTIC_ANALYSIS'].includes(value.analysis?.mode??'FINITE_DOMAIN'))fail('INVALID_ANALYSIS','Unknown analysis mode.');
  value.unit=value.unit||'u';if(typeof value.unit!=='string'||value.unit.length>40)fail('INVALID_UNIT','Declare a short coordinate unit.');
  for(const object of value.objects)if(object.unit!==undefined&&object.unit!==value.unit)fail('INCOMPATIBLE_UNITS','All objects in this comparison must declare the same unit; no implicit conversion is performed.');
  return value;
}
function parameters(def,ctx,base={}){
  if(def===undefined)return{...base};if(!def||Array.isArray(def)||typeof def!=='object'||Object.keys(def).length>64)fail('INVALID_PARAMETERS','Parameters must be a map of at most 64 mathematical scalars.');
  const values={...base};
  for(const [key,value]of Object.entries(def)){if(!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(key)||reserved.has(key))fail('INVALID_PARAMETERS','Reserved or invalid parameter: '+key);values[key]=ctx.evaluate(value,values).toString();}
  return values;
}
function sequence(def,ctx,vars){
  const config=def.recurrence??{},count=Number(config.count??32),initial=config.initial??['0'];
  if(!Number.isInteger(count)||count<1||count>RESOURCE_BUDGET.sequenceTerms||!Array.isArray(initial)||!initial.length||initial.length>16)fail('RESOURCE_LIMIT','A recurrence needs 1–16 initial terms and 1–2048 generated terms.');
  const terms=initial.map(x=>ctx.evaluate(x,vars).toString()),next=ctx.compile(config.expression??'prev'),coordinates=config.coordinates??def.coordinates??['n','a','0'];
  if(!Array.isArray(coordinates)||![2,3].includes(coordinates.length))fail('INVALID_COORDINATE','Sequence coordinates require two or three expressions.');
  const expressions=coordinates.map(x=>ctx.compile(x)),vertices=[];
  for(let n=0;n<count;n++){
    if(n>=terms.length)terms.push(next.evaluate({...vars,n:String(n),prev:terms[n-1],prev2:terms[Math.max(0,n-2)]}).toString());
    vertices.push(expressions.map(x=>x.evaluate({...vars,n:String(n),a:terms[n]}).toString()));
  }
  const result=buildGeometry({...def,type:'points',vertices,parameters:{}},ctx,vars);
  return{...result,type:'sequence',recurrence:{method:'EXPLICIT_BOUNDED_RECURRENCE',terms:terms.slice(0,count),initial,expression:config.expression??'prev'},limitations:[...result.limitations,'A finite recurrence prefix is computed; no infinite sequence has been enumerated.']};
}
function selectedVertices(frame,selection){
  if(selection!==undefined){
    if(!Array.isArray(selection)||selection.length>2048)fail('INVALID_SELECTION','Analysis points must be explicit objectId/index references.');
    return selection.map(ref=>{const object=frame.objects.find(x=>x.id===ref.objectId);if(!object||object.status!=='VALID'||!Number.isInteger(ref.index)||!object.vertices[ref.index])throw new MathError('MISSING_POINT','A selected point is undefined at this time.');return object.vertices[ref.index];});
  }
  if(frame.objects.some(x=>x.status!=='VALID'))throw new MathError('MISSING_POINT','A geometry is undefined; point ordering has not been silently changed.');
  return frame.objects.flatMap(x=>x.vertices);
}
function projectVertices(vertices,plane){const axes={XY:[0,1],XZ:[0,2],YZ:[1,2]}[plane];if(!axes)fail('INVALID_PROJECTION','Projection must be XY, XZ or YZ.');return vertices.map(p=>[p[axes[0]],p[axes[1]],'0']);}
function errorRecord(error){return{code:error.code||'NUMERICAL_ERROR',message:error.message};}
function possibleTimeDiscontinuity(value,ctx){
  if(Array.isArray(value))return value.some(x=>possibleTimeDiscontinuity(x,ctx));
  if(value&&typeof value==='object')return Object.values(value).some(x=>possibleTimeDiscontinuity(x,ctx));
  if(typeof value!=='string')return false;
  let ast;try{ast=ctx.compile(value).ast;}catch{return false;}
  const depends=node=>node&&typeof node==='object'&&(node.type==='identifier'&&node.name==='t'||Object.values(node).some(x=>Array.isArray(x)?x.some(depends):depends(x)));
  const inspect=node=>{
    if(!node||typeof node!=='object')return false;
    if(depends(node)&&((node.type==='conditional')||(node.type==='call'&&['if','floor','ceil','tan'].includes(node.name))||(node.type==='binary'&&(node.operator==='%'||node.operator==='/'&&depends(node.right)))))return true;
    return Object.values(node).some(x=>Array.isArray(x)?x.some(inspect):inspect(x));
  };
  return inspect(ast);
}

/** CPU-only computation, suitable for a Worker or independent Node tests. */
export function runExperiment(input){
  const experiment=parseExperiment(input),base=createContext({precision:experiment.precision??50}),cache=new Map();
  // Cache only parsed expressions; values and rounded results are never cached across times.
  const ctx={...base,compile(expression){const key=String(expression);if(!cache.has(key))cache.set(key,base.compile(expression));return cache.get(key);}};
  ctx.evaluate=(expression,vars={})=>ctx.compile(expression).evaluate(vars);
  const globals=parameters(experiment.parameters,ctx),objectParameters=new Map(experiment.objects.map(def=>[def.id,parameters(def.parameters,ctx,globals)]));
  const grid=makeTimeGrid(experiment.time,ctx),frameCache=new Map(),staticObjects=new Map(),analysisConfig=experiment.analysis||{};
  const timeDependencies=new Map(experiment.objects.map(def=>[def.id,classifyTimeDependency(def)]));
  let vertexEvaluations=0,geometryEvaluations=0,staticReuses=0,retainedVertices=0;
  const retain=count=>{retainedVertices+=count;if(retainedVertices>RESOURCE_BUDGET.retainedVertices)fail('RESOURCE_LIMIT','Computed geometry storage exceeds 200,000 vertices. Reduce object/mesh/sample density; the time domain has no fixed bound.');};
  function at(time){
    const t=finiteTime(time,ctx).toString();if(frameCache.has(t))return frameCache.get(t);
    const objects=experiment.objects.map(def=>{
      if(staticObjects.has(def.id)){const stored=staticObjects.get(def.id);retain(stored.vertices.length);staticReuses++;return structuredClone(stored);}
      geometryEvaluations++;
      try{
        const vars={...objectParameters.get(def.id),t},definition={...def,unit:experiment.unit,parameters:{}};
        const object=def.type==='sequence'?sequence(definition,ctx,vars):buildGeometry(definition,ctx,vars);
        vertexEvaluations+=object.vertices.length;if(vertexEvaluations>RESOURCE_BUDGET.vertexEvaluations)fail('RESOURCE_LIMIT','Computation exceeds 200,000 vertex evaluations. Reduce mesh resolution or sampling density; the time span need not shrink.');
        retain(object.vertices.length);
        // Parameters are time-independent, but several transforms read t implicitly.
        // Use the same conservative classification for the cache and exported metadata.
        object.timeDependency=timeDependencies.get(def.id);
        if(object.timeDependency==='STATIC')staticObjects.set(def.id,structuredClone(object));
        return object;
      }catch(error){if(error.code==='RESOURCE_LIMIT')throw error;return{id:def.id,type:def.type,status:'UNDEFINED',vertices:[],edges:[],faces:[],unit:experiment.unit,layer:structuredClone(def.layer||{}),issues:[errorRecord(error)]};}
    });
    const frame={t,objects,status:objects.every(x=>x.status==='VALID')?'VALID':'UNDEFINED'};
    try{const vertices=selectedVertices(frame,analysisConfig.points);frame.metrics=analyzeGeometry(vertices,ctx,{unit:experiment.unit});if(analysisConfig.projection)frame.projectedMetrics={plane:analysisConfig.projection,...analyzeGeometry(projectVertices(vertices,analysisConfig.projection),ctx,{unit:experiment.unit,space:'PROJECTED_2D'})};}
    catch(error){frame.metrics=analyzeGeometry([],ctx,{unit:experiment.unit});frame.metrics.reason=errorRecord(error);}
    frameCache.set(t,frame);return frame;
  }
  let frames=grid.times.map(at),adaptiveEvaluations=0,adaptiveBudgetExhausted=false;
  if(grid.method==='ADAPTIVE'&&frames.length>1){
    const tolerance=finiteTime(experiment.time.tolerance??'0.01',ctx);if(tolerance.lte(0))fail('DOMAIN','Adaptive chord-error tolerance must be positive and uses coordinate units.');
    const max=countBudget(grid.requestedSamples),pending=frames.slice(0,-1).map((left,i)=>({left,right:frames[i+1],depth:0})),accepted=new Map(frames.map(frame=>[frame.t,frame]));
    while(pending.length){
      if(accepted.size>=max){adaptiveBudgetExhausted=true;break;}
      const {left,right,depth}=pending.shift(),mid=new ctx.D(left.t).plus(right.t).div(2);
      if(mid.eq(left.t)||mid.eq(right.t))throw new MathError('PRECISION_LOSS','Adaptive midpoint collapses at the configured precision.');
      const middle=at(mid.toString());adaptiveEvaluations++;let refine=[left,middle,right].some(f=>f.status!=='VALID');
      if(!refine){for(let oi=0;oi<middle.objects.length&&!refine;oi++){const a=left.objects[oi].vertices,b=right.objects[oi].vertices,m=middle.objects[oi].vertices;if(a.length!==m.length||b.length!==m.length){refine=true;break;}for(let vi=0;vi<m.length&&!refine;vi++){const error=m[vi].reduce((sum,v,axis)=>{const residual=new ctx.D(v).minus(new ctx.D(a[vi][axis]).plus(b[vi][axis]).div(2));return sum.plus(residual.pow(2));},new ctx.D(0)).sqrt();if(error.gt(tolerance))refine=true;}}}
      if(refine){accepted.set(middle.t,middle);if(depth<16)pending.push({left,right:middle,depth:depth+1},{left:middle,right,depth:depth+1});else adaptiveBudgetExhausted=true;}
    }
    const sign=new ctx.D(frames.at(-1).t).gt(frames[0].t)?1:-1;frames=[...accepted.values()].sort((a,b)=>new ctx.D(a.t).cmp(b.t)*sign);grid.times=frames.map(f=>f.t);
    grid.warnings.push('Adaptive refinement checks midpoint chord error only. It is not a certified error bound and can miss oscillations or discontinuities.');
    if(adaptiveBudgetExhausted)grid.warnings.push('Adaptive sample/depth budget exhausted; tolerance is not certified.');
  }
  const outputVertices=frames.reduce((total,frame)=>total+frame.objects.reduce((n,object)=>n+object.vertices.length,0),0);
  if(outputVertices>RESOURCE_BUDGET.retainedVertices)fail('RESOURCE_LIMIT','Repeated segment output exceeds the 200,000 vertex serialization budget.');
  if(possibleTimeDiscontinuity(experiment.objects,ctx)){
    grid.discontinuityStatus='UNRESOLVED_BETWEEN_SAMPLES';
    grid.breakBefore=Array.from({length:Math.max(0,frames.length-1)},(_,i)=>i+1);
    grid.warnings.push('DISCONTINUITY_NOT_RESOLVED: piecewise/step/remainder/tangent or time-dependent denominator detected. Points are retained; temporal connections and finite-difference stencils are suppressed until continuity is established.');
  }
  const evolutionInput=frames.map(frame=>{try{return{t:frame.t,vertices:selectedVertices(frame,analysisConfig.points),status:'VALID'};}catch{return{t:frame.t,vertices:[],status:'UNDEFINED'};}});
  // Compute each declared segment separately; derivatives never bridge a gap.
  const boundaries=[0,...grid.breakBefore,frames.length],evolutionParts=[];
  for(let i=1;i<boundaries.length;i++)evolutionParts.push(analyzeEvolution(evolutionInput.slice(boundaries[i-1],boundaries[i]),ctx,{unit:experiment.unit,timeUnit:experiment.time.unit||'dimensionless'}));
  const evolution={...evolutionParts[0],samples:evolutionParts.flatMap(p=>p.samples),segmentCount:evolutionParts.length};
  let recurrence;
  const timeA=analysisConfig.timeA??frames[0].t,timeB=analysisConfig.timeB??frames.at(-1).t;
  try{recurrence={...compareGeometry(selectedVertices(at(timeA),analysisConfig.points),selectedVertices(at(timeB),analysisConfig.points),ctx,{tolerance:analysisConfig.tolerance??'1e-8',unit:experiment.unit}),timeA:finiteTime(timeA,ctx).toString(),timeB:finiteTime(timeB,ctx).toString()};}
  catch(error){recurrence={status:'UNDEFINED',exactPeriod:'INCONCLUSIVE',issues:[errorRecord(error)]};}
  const asymptotic=analysisConfig.mode==='ASYMPTOTIC_ANALYSIS'?experiment.objects.map(def=>({objectId:def.id,...asymptoticAnalysis({...def,parameters:{...experiment.parameters,...def.parameters}},ctx,{direction:analysisConfig.direction||'POSITIVE'})})):null;
  const issues=frames.flatMap(frame=>frame.objects.flatMap(object=>(object.issues||[]).map(issue=>({...issue,objectId:object.id,t:frame.t}))));
  return{
    schemaVersion:'pcs-geometric-evolution-v0.1',modelVersion:MODEL_VERSION,dataMode:'PURE_MATHEMATICS',status:issues.length?'PARTIAL':'COMPLETE',experiment,
    coordinateFrame:'MATHEMATICAL_CARTESIAN_RIGHT_HANDED',positionUnit:experiment.unit,
    precision:{digits:ctx.precision,library:'decimal.js',version:'10.6.0',arithmetic:'ROUND_HALF_EVEN significant digits',display:'Separate normalized binary64 projection; never an analysis input'},
    time:{...grid,unit:experiment.time.unit||'dimensionless',infinityMode:'ASYMPTOTIC_ANALYSIS',finiteDiagnosticWindow:true},frames,
    analysis:{evolution,recurrence,asymptotic,frequencyRatios:analyzeDeclaredFrequencies(analysisConfig.frequencies,ctx,globals)},
    diagnostics:{samples:frames.length,geometryEvaluations,vertexEvaluations,retainedVertices,outputVertices,staticReuses,invalidSamples:frames.filter(f=>f.status!=='VALID').length,adaptiveEvaluations,adaptiveBudgetExhausted,issues,resourceBudget:RESOURCE_BUDGET},
    limitations:['PCS 5D is a geometric evolution research framework, not a fifth physical spacetime dimension.','PURE_MATHEMATICS: these are evaluated mathematical models, not astronomical observations.','Finite sampling cannot prove limits, exact recurrence or periodicity.','Sampling can alias high frequencies and miss singularities or discontinuities between samples; no universal error bound is claimed.','Only expressly supported expressions receive analytic asymptotic verification; otherwise the result is INCONCLUSIVE.','Current/history render simplification never replaces computed coordinates or full JSON/CSV results.','All geometric quantities keep separate units; no combined scalar index is produced.',...grid.warnings],
  };
}
function countBudget(value){if(!Number.isInteger(value)||value<2||value>MAX_SAMPLES)fail('RESOURCE_LIMIT','Invalid adaptive sample budget.');return value;}

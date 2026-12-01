/** Geometry from admitted stored celestial state samples. Never a propagator. */
import {loadData} from '../data.mjs';
import {comparisonContract} from '../science.mjs';
import {createContext,MathError} from './expression.mjs';
import {finiteTime} from './time.mjs';
import {analyzeGeometry,analyzeEvolution,compareGeometry} from './analysis.mjs';

export const ASTRONOMY_MODEL_VERSION='0.1.0';
export const ASTRONOMY_SCHEMA='pcs-astronomical-geometry-v0.1';
const admittedResults=new WeakSet();
const copy=value=>structuredClone(value);
const fail=(code,message)=>{throw new MathError(code,message);};
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const colors=['#9ae3bf','#f1a073','#8eb9ef','#c3a5f0','#f2d88b','#eaa4c8'];
const finitePosition=position=>Array.isArray(position)&&position.length===3&&position.every(Number.isFinite);
const temporalLimits=[
  'Only exactly matching stored UTC epochs are used. No interpolation, propagation, resampling or gap filling.',
  'The numeric t coordinate is a nominal UTC calendar-day offset from referenceEpoch for ordering, display and finite differences; it is not a TT/TDB or SI elapsed-time conversion.',
  'Rate estimates use stored model positions per nominal UTC calendar day. They are not measured velocities or the supplied AU/TDB-day state-vector velocities.',
  'Source velocity samples retain their original derivative time scale and are never filled from playback speed.',
  'Sample connections are display polylines, not a continuous orbit or physical evolution model.',
];

/** Keeps the established byte/hash/provenance admission path intact. */
export async function loadAstronomy(options={}){return loadData(options);}
/** True only for the immutable object actually built from admitted products here. */
export function isAstronomyEvolution(value){return admittedResults.has(value);}

function selection(products,selectedIds){
  if(!Array.isArray(products)||!products.length)fail('SOURCE_UNAVAILABLE','No admitted celestial products are available.');
  const ids=selectedIds===undefined?products.map(product=>product?.canonicalObjectId):selectedIds;
  if(!Array.isArray(ids)||!ids.length||ids.length>64||ids.some(id=>typeof id!=='string'||!id.trim()))fail('INVALID_SELECTION','Select 1–64 canonical celestial object IDs.');
  if(new Set(ids).size!==ids.length)fail('DUPLICATE_ID','Selected celestial object IDs must be unique.');
  const selected=ids.map(id=>{
    const matches=products.filter(product=>product?.canonicalObjectId===id);
    if(matches.length===0)fail('SOURCE_UNAVAILABLE','No admitted source for '+id+'.');
    if(matches.length!==1)fail('AMBIGUOUS_SOURCE','More than one source product has canonical ID '+id+'.');
    return matches[0];
  });
  for(const product of selected){
    const contract=comparisonContract(selected[0],product);
    if(contract.status==='NOT_COMPARABLE')fail('NOT_COMPARABLE',contract.reasons.join('; '));
    if(product.timeScale!=='UTC'||product.timeRepresentation!=='ISO_8601')fail('UNSUPPORTED_TIME_SCALE','This connector only consumes already-admitted UTC ISO sample labels; it does not convert TT or TDB.');
    if(product.positionUnits!=='AU')fail('INCOMPATIBLE_UNITS','No implicit position-unit conversion is available.');
    if(!['MODEL_DERIVED','EPHEMERIS_DERIVED'].includes(product.dataLevel))fail('UNSUPPORTED_DATA_LEVEL','This connector admits ephemeris/model-derived samples only; observations and synthetic fixtures must not be relabeled.');
  }
  return selected;
}

/** Common exact epochs, preserving canonical source ordering; missing coordinates remain epochs. */
export function listCommonEpochs(products,selectedIds){
  const selected=selection(products,selectedIds),sets=selected.slice(1).map(product=>new Set(product.samples.map(sample=>sample.epoch)));
  return selected[0].samples.map(sample=>sample.epoch).filter(epoch=>sets.every(set=>set.has(epoch)));
}

function markDerived(metrics){
  metrics.dataMode='EPHEMERIS_MODEL';
  metrics.evidence='NUMERICAL_GEOMETRY_OF_STORED_EPHEMERIS_SAMPLES';
  metrics.limitations.push('NUMERICALLY_OBSERVED describes a numerical calculation, not a direct astronomical observation.');
  return metrics;
}

/** CPU-only derived geometry. Source values are copied, never transformed. */
export function buildAstronomyEvolution(products,options={}){
  if(!options||typeof options!=='object'||Array.isArray(options))fail('INVALID_SELECTION','Supply an astronomy selection object.');
  // Mathematical operations on source positions are not permitted in this pipeline.
  for(const key of ['objects','transforms','parameters','coordinates','mode'])if(options[key]!==undefined)fail('UNSUPPORTED_OPERATION','Celestial source coordinates cannot be edited or transformed: '+key+'.');
  const selected=selection(products,options.selectedIds),ctx=createContext({precision:options.precision??50});
  const common=listCommonEpochs(products,selected.map(product=>product.canonicalObjectId));
  if(!common.length)fail('NO_COMMON_EPOCHS','The selected sources have no exactly matching stored epochs.');
  if(common.length>4096)fail('RESOURCE_LIMIT','The common source sample set exceeds the 4,096-frame processing budget.');
  const startEpoch=options.startEpoch??common[0],endEpoch=options.endEpoch??common.at(-1);
  for(const [label,value]of [['startEpoch',startEpoch],['endEpoch',endEpoch]]){
    if(typeof value!=='string'||!common.includes(value))fail('EPOCH_NOT_STORED',label+' must be an exact common stored UTC epoch; extrapolation and interpolation are unavailable.');
  }
  if(startEpoch>endEpoch)fail('INVALID_TIME_RANGE','The selected stored time range is reversed.');
  const epochs=common.filter(epoch=>epoch>=startEpoch&&epoch<=endEpoch);
  const timeA=options.timeA??epochs[0],timeB=options.timeB??epochs.at(-1);
  if(!epochs.includes(timeA)||!epochs.includes(timeB))fail('EPOCH_NOT_STORED','Recurrence comparison must use exact stored epochs inside the selected range.');
  let tolerance;
  try{tolerance=finiteTime(options.tolerance??'1e-8',ctx);}catch(error){fail(error.code??'INVALID_TOLERANCE','Tolerance: '+error.message);}
  if(!tolerance.isFinite()||tolerance.lt(0))fail('INVALID_TOLERANCE','Tolerance must be finite and nonnegative in AU.');
  const referenceEpoch=common[0],referenceMilliseconds=new ctx.D(String(Date.parse(referenceEpoch)));
  const sampleMaps=selected.map(product=>new Map(product.samples.map((sample,index)=>[sample.epoch,{sample,index}])));
  const pairs=[];for(let a=0;a<selected.length;a++)for(let b=a+1;b<selected.length;b++)pairs.push([a,b]);
  const faces=selected.length===3?[[0,1,2]]:selected.length===4?[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]:[];
  const issues=[];
  const frames=epochs.map(epoch=>{
    const t=new ctx.D(String(Date.parse(epoch))).minus(referenceMilliseconds).div('86400000').toString();
    const objects=selected.map((product,index)=>{
      const {sample, index:sourceIndex}=sampleMaps[index].get(epoch),valid=finitePosition(sample.position);
      if(!valid)issues.push({code:'SOURCE_POSITION_UNAVAILABLE',objectId:product.canonicalObjectId,epoch});
      return {id:product.canonicalObjectId,name:product.name??product.canonicalObjectId,type:'point',status:valid?'VALID':'UNDEFINED',
        vertices:valid?[sample.position.map(value=>String(value))]:[],edges:[],faces:[],unit:'AU',coordinateFrame:product.frame,
        dataLevel:product.dataLevel,timeDependency:'STORED_EPHEMERIS_SAMPLES',layer:{visible:true,opacity:1,color:colors[index%colors.length],order:index},
        sourceReference:{productId:product.productId,canonicalObjectId:product.canonicalObjectId,provenanceHash:product.provenanceHash,sourceHash:product.sourceHash??product.provenanceHash,sourceIndex,epoch},
        velocity:sample.velocity===null||sample.velocity===undefined?null:sample.velocity.map(value=>String(value)),velocityUnits:product.velocityUnits??null,velocityTimeScale:product.velocityTimeScale??null,
        limitations:valid?[]:['This stored sample has no position; no replacement coordinate was fabricated.']};
    });
    const valid=objects.every(object=>object.status==='VALID'),vertices=valid?objects.map(object=>object.vertices[0]):[];
    const metrics=markDerived(analyzeGeometry(vertices,ctx,{unit:'AU',space:'TRUE_3D'}));
    if(!valid)metrics.reason='SOURCE_POSITION_UNAVAILABLE';
    if(selected.length>1)objects.push({id:'pcs:derived:celestial-geometric-relations',name:'Derived geometric relations',type:'polyhedron',status:valid?'VALID':'UNDEFINED',vertices:copy(vertices),edges:valid?copy(pairs):[],faces:valid?copy(faces):[],unit:'AU',coordinateFrame:selected[0].frame,
      dataLevel:'DERIVED_GEOMETRY',timeDependency:'STORED_EPHEMERIS_SAMPLES',layer:{visible:true,opacity:.35,color:'#c3a5f0',order:selected.length},derived:true,
      vertexObjectIds:selected.map(product=>product.canonicalObjectId),limitations:['Edges and faces visualize mathematical relations between stored positions; they are not physical structures or forces.']});
    return {t,epoch,status:valid?'VALID':'UNDEFINED',objects,metrics};
  });
  const breakBefore=[];
  for(let i=1;i<frames.length;i++){
    const previous=frames[i-1],current=frames[i];
    const gap=previous.status!=='VALID'||current.status!=='VALID'||sampleMaps.some(map=>{
      const a=map.get(previous.epoch),b=map.get(current.epoch);
      return b.index!==a.index+1||a.sample.segmentId!==b.sample.segmentId;
    });
    if(gap)breakBefore.push(i);
  }
  const verticesOf=frame=>frame.status==='VALID'?frame.objects.slice(0,selected.length).map(object=>object.vertices[0]):[];
  const boundaries=[0,...breakBefore,frames.length],evolutionParts=[];
  for(let i=1;i<boundaries.length;i++){
    const input=frames.slice(boundaries[i-1],boundaries[i]).map(frame=>({t:frame.t,vertices:verticesOf(frame),status:frame.status}));
    try{evolutionParts.push(analyzeEvolution(input,ctx,{unit:'AU',timeUnit:'UTC calendar day'}));}
    catch(error){
      const unavailable=analyzeEvolution(input.map(frame=>({...frame,vertices:[],status:'UNDEFINED'})),ctx,{unit:'AU',timeUnit:'UTC calendar day'});
      unavailable.status='INCONCLUSIVE';unavailable.reason={code:error.code??'NUMERICAL_ERROR',message:error.message};
      unavailable.limitations.push('Derivative computation could not resolve this segment at the selected precision; original stored coordinates are retained.');
      evolutionParts.push(unavailable);issues.push({scope:'EVOLUTION_ANALYSIS',...unavailable.reason});
    }
  }
  const evolution={...evolutionParts[0],status:evolutionParts.some(part=>part.status==='INCONCLUSIVE')?'INCONCLUSIVE':evolutionParts[0].status,samples:evolutionParts.flatMap(part=>part.samples),segmentCount:evolutionParts.length,timeScale:'UTC',derivativeTimeBasis:'NOMINAL_UTC_CALENDAR_DAY_OFFSET',sourceVelocityUsed:false,limitations:[...new Set(evolutionParts.flatMap(part=>part.limitations)),...temporalLimits]};
  evolution.samples.forEach((sample,index)=>{sample.epoch=frames[index].epoch;});
  const frameA=frames.find(frame=>frame.epoch===timeA),frameB=frames.find(frame=>frame.epoch===timeB);
  let comparison;
  try{comparison=compareGeometry(verticesOf(frameA),verticesOf(frameB),ctx,{unit:'AU',tolerance:tolerance.toString()});}
  catch(error){comparison={status:'INCONCLUSIVE',exactPeriod:'INCONCLUSIVE',reason:{code:error.code??'NUMERICAL_ERROR',message:error.message},tolerance:tolerance.toString(),toleranceUnit:'AU',limitations:['Numerical geometry comparison could not be resolved at this precision; source coordinates are unchanged.']};issues.push({scope:'RECURRENCE_ANALYSIS',...comparison.reason});}
  const recurrence={...comparison,timeA,timeB,timeScale:'UTC',method:'ORDERED_GEOMETRY_AT_TWO_EXACT_STORED_EPOCHS',physicalPeriod:'INCONCLUSIVE'};
  const sourceLimitations=[...new Set(selected.flatMap(product=>product.limitations))];
  const result={schemaVersion:'pcs-geometric-evolution-v0.1',modelVersion:ASTRONOMY_MODEL_VERSION,dataMode:'EPHEMERIS_MODEL',status:issues.length?'PARTIAL':'COMPLETE',
    experiment:{schemaVersion:ASTRONOMY_SCHEMA,mode:'EPHEMERIS_MODEL',selectedIds:selected.map(product=>product.canonicalObjectId),precision:ctx.precision,startEpoch,endEpoch,timeA,timeB,tolerance:tolerance.toString(),method:'EXACT_STORED_COMMON_EPOCH_GEOMETRY',physicalExtrapolation:'NOT_PERFORMED'},
    coordinateFrame:selected[0].frame,origin:selected[0].origin,positionUnit:'AU',quantitySpace:'TRUE_3D',timeScale:'UTC',
    precision:{digits:ctx.precision,library:'decimal.js',version:'10.6.0',arithmetic:'ROUND_HALF_EVEN significant digits',source:'Original source coordinates are stored JSON numbers; conversion uses String(number) without adding source precision.',display:'Separate normalized binary64 projection; never an analysis input'},
    time:{method:'EXACT_STORED_EPOCH_INTERSECTION',times:frames.map(frame=>frame.t),epochs:copy(epochs),unit:'UTC calendar day',timeScale:'UTC',timeRepresentation:'ISO_8601',referenceEpoch,startEpoch,endEpoch,validity:{start:common[0],end:common.at(-1)},breakBefore,sourceEpochCount:common.length,interpolation:'NOT_PERFORMED',extrapolation:'NOT_PERFORMED',resampling:'NOT_PERFORMED',warnings:temporalLimits},
    frames,analysis:{evolution,recurrence,asymptotic:null},sources:selected.map(copy),
    selectionSemantics:{orderedObjectIds:selected.map(product=>product.canonicalObjectId),distance:'First two selected bodies',angle:'Angle ABC of first three selected bodies',area:'Triangle of first three selected bodies',volume:'Tetrahedron of first four selected bodies',centroid:'All selected bodies, unweighted geometric mean; not center of mass',curvature:'First selected body; finite-difference model trajectory'},
    provenance:{kind:'DERIVED_GEOMETRY_FROM_PINNED_EPHEMERIS',observation:false,modelVersion:ASTRONOMY_MODEL_VERSION,method:'Exact common stored epochs; original source coordinates retained',inputProducts:selected.map(product=>({canonicalObjectId:product.canonicalObjectId,productId:product.productId,sourceHash:product.sourceHash??product.provenanceHash,provenanceHash:product.provenanceHash})),sourceContracts:'Complete original admitted contracts, samples, source metadata and limitations are retained in sources.'},
    sourceLimitations,diagnostics:{samples:frames.length,objects:selected.length,commonSourceEpochs:common.length,missingPositionSamples:frames.filter(frame=>frame.status!=='VALID').length,issues,breakCount:breakBefore.length},
    limitations:['PCS 5D is a geometric evolution research framework, not a fifth physical spacetime dimension.','EPHEMERIS_MODEL: these are model-derived celestial positions, not direct observations.','No source coordinates are changed by camera, visualization scale, geometric relations or history layers.','The selected time domain is limited to common admitted stored samples; astronomical data is never extrapolated to arbitrary mathematical time.','Finite geometry comparisons do not prove an exact period, continuous encounter, MOID, collision or physical influence.','More decimal digits improve derived arithmetic, not the precision or uncertainty of the original stored coordinates.','Geometric center is an unweighted mean of positions, not a center of mass.',...temporalLimits,...sourceLimitations],
  };
  freeze(result);admittedResults.add(result);return result;
}

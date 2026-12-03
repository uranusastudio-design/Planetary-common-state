/** Same-time geometric connections for display only; never a computation input. */
import Decimal from './vendor/decimal.mjs';

export const DISPLAY_RELATION_ID='pcs:display:geometric-relations';
export const RELATION_MODES=Object.freeze(['NONE','CLOSED_CHAIN','ALL_PAIRS']);
export const RELATION_DISPLAY_BUDGET=Object.freeze({frames:4096,closedChainPoints:128,allPairsPoints:64});
const fail=(code,message)=>{const error=new Error(message);error.code=code;throw error;};
const usableCoordinate=value=>{
  if(typeof value!=='string'&&typeof value!=='number')return false;
  try{return new Decimal(value).isFinite();}catch{return false;}
};
const usableVertex=value=>Array.isArray(value)&&value.length===3&&value.every(usableCoordinate);

function selectedPoints(result){
  const explicit=result.experiment?.analysis?.points;
  const refs=explicit===undefined
    ?(result.frames[0]?.objects||[]).filter(object=>object?.type==='point'&&!object.displayOnly&&!object.derived).map(object=>({objectId:object.id,index:0}))
    :explicit;
  if(!Array.isArray(refs)||refs.some(ref=>!ref||typeof ref.objectId!=='string'||!ref.objectId||!Number.isInteger(ref.index)||ref.index<0))fail('INVALID_RELATION_SELECTION','Display connections require ordered objectId/index point references.');
  // A repeated reference is retained deliberately; it is not silently deduplicated.
  return refs.map(ref=>Object.freeze({objectId:ref.objectId,index:ref.index}));
}

function edgesFor(count,mode){
  const edges=[];
  if(mode==='ALL_PAIRS'){
    for(let left=0;left<count;left++)for(let right=left+1;right<count;right++)edges.push(Object.freeze([left,right]));
  }else{
    for(let index=1;index<count;index++)edges.push(Object.freeze([index-1,index]));
    if(count>2)edges.push(Object.freeze([count-1,0]));
  }
  return Object.freeze(edges);
}

/**
 * Return a rendering view with one connection object per sample. Every original
 * object and metric is kept by reference, and no scientific result is mutated.
 * Consumers must export/analyze the original result, not this display view.
 */
export function buildRelationDisplay(result,{mode='CLOSED_CHAIN'}={}){
  if(!RELATION_MODES.includes(mode))fail('INVALID_RELATION_MODE','Display relation mode must be NONE, CLOSED_CHAIN or ALL_PAIRS.');
  if(!Array.isArray(result?.frames)||result.frames.some(frame=>!Array.isArray(frame?.objects)))fail('INVALID_RELATION_RESULT','Computed frames with object arrays are required.');
  if(mode==='NONE')return{result,limitations:[]};
  if(result.frames.length>RELATION_DISPLAY_BUDGET.frames)fail('DISPLAY_RELATION_RESOURCE_LIMIT','Display connections support up to 4,096 computed samples; scientific results are unchanged.');
  if(result.frames.some(frame=>frame.objects.some(object=>object?.id===DISPLAY_RELATION_ID)))fail('DISPLAY_RELATION_ID_COLLISION','A display connection object already exists; the scientific object will not be overwritten.');
  const refs=Object.freeze(selectedPoints(result));
  const limit=mode==='ALL_PAIRS'?RELATION_DISPLAY_BUDGET.allPairsPoints:RELATION_DISPLAY_BUDGET.closedChainPoints;
  if(refs.length>limit)fail('DISPLAY_RELATION_RESOURCE_LIMIT',`${mode} supports up to ${limit} selected points. Reduce the display selection or use CLOSED_CHAIN; original calculations are unchanged.`);
  const topology=edgesFor(refs.length,mode),empty=Object.freeze([]);
  let unavailableFrames=0;
  const frames=result.frames.map(frame=>{
    let reason=refs.length<2?'At least two selected points are needed for a geometric connection.':null;
    const vertices=[],objectsById=new Map();
    for(const object of frame.objects){
      if(typeof object?.id==='string')objectsById.set(object.id,objectsById.has(object.id)?null:object);
    }
    for(const ref of refs){
      const object=objectsById.get(ref.objectId),vertex=object?.vertices?.[ref.index];
      if(!object||object.displayOnly||object.status!=='VALID'||!usableVertex(vertex)){
        reason='A selected point is missing, ambiguous or undefined at this sample; no point was dropped or replaced.';
        break;
      }
      vertices.push([...vertex]);
    }
    if(reason)unavailableFrames++;
    const relation={
      id:DISPLAY_RELATION_ID,type:'DISPLAY_RELATION',displayOnly:true,derived:true,
      status:reason?'UNDEFINED':'VALID',vertices:reason?[]:vertices,edges:reason?empty:topology,faces:empty,
      unit:result.positionUnit||'u',coordinateFrame:result.coordinateFrame||'MATHEMATICAL_CARTESIAN_RIGHT_HANDED',
      quantitySpace:'TRUE_3D',timeDependency:'SAME_COMPUTED_SAMPLE',sourceTime:frame.t,
      selection:refs,relationMode:mode,layer:{visible:true,opacity:1},
      limitations:['Connections use the selected computed positions at one time; they are display geometry, not orbits, forces or additional scientific samples.'],
      ...(reason?{reason}:{})
    };
    return{...frame,objects:[...frame.objects,relation]};
  });
  const limitations=['Geometric connections are display-only. Distances, areas, volumes, source coordinates and scientific exports use the original calculation.'];
  if(unavailableFrames)limitations.push(`DISPLAY_RELATION_UNAVAILABLE: ${unavailableFrames} frame(s) lack a complete selected point set; connections are omitted at those samples.`);
  return{result:{...result,frames},limitations};
}

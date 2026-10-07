import {createHash} from 'node:crypto';

export const TEMPORAL_PRODUCT_TYPES=Object.freeze(['EPOCH_STATE','MULTI_EPOCH_STATE','TRAJECTORY','STATE_VECTOR']);
export const DEFAULT_EPOCHS=Object.freeze(['2026-06-01T00:00:00.000Z','2026-07-01T00:00:00.000Z','2026-08-01T00:00:00.000Z']);
const clone=value=>JSON.parse(JSON.stringify(value));
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const finite3=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);

function baseState(state){
  return {object_id:state.objectId,epoch:state.epoch,time_standard:state.timeStandard,time_mode:state.timeMode,
    reference_frame:state.frame,position:[...state.positionAu],position_units:'AU',velocity:state.velocityAuPerDay?[...state.velocityAuPerDay]:null,
    velocity_units:state.velocityAuPerDay?'AU/day':null,source_model:state.provenance?.solutionId||state.provenance?.source,
    provenance:clone(state.provenance),fidelity:state.fidelity,validated_temporal_domain:clone(state.validatedDomain||null)};
}
function assertState(state){if(!state?.available||!finite3(state.positionAu))throw new RangeError(state?.status||'TEMPORAL STATE UNAVAILABLE');}
function finalize(product){const scientific=clone(product.scientific_coordinates);return Object.freeze({...product,scientific_coordinates:scientific,scientific_hash:hash(scientific)});}

export function eligibility(evaluator,objectId,epochs=DEFAULT_EPOCHS){
  const states=epochs.map(epoch=>evaluator.stateAt({objectId,epoch})),all=states.every(state=>state.available&&finite3(state.positionAu));
  return Object.freeze({object_id:objectId,EPOCH_STATE:all,MULTI_EPOCH_STATE:all,TRAJECTORY:all,
    STATE_VECTOR:all&&states.every(state=>finite3(state.velocityAuPerDay)),reason:all?null:states.find(state=>!state.available)?.status||'UNAVAILABLE'});
}
export function createEpochState(evaluator,{objectId,epoch=DEFAULT_EPOCHS[0]}){
  const state=evaluator.stateAt({objectId,epoch});assertState(state);const scientific=baseState(state);
  return finalize({schema_version:1,semantic_type:'OBJECT_STATE',product_type:'EPOCH_STATE',object_id:objectId,
    epoch:state.epoch,scientific_coordinates:scientific,display_coordinates:null,field_admission:'NOT_REQUESTED',source_contract:'PCSDeepSpaceTemporalEvolution.stateAt'});
}
export function createMultiEpochState(evaluator,{objectId,epochs=DEFAULT_EPOCHS}){
  const states=epochs.map(epoch=>{const state=evaluator.stateAt({objectId,epoch});assertState(state);return baseState(state);});
  return finalize({schema_version:1,semantic_type:'OBJECT_STATE_SERIES',product_type:'MULTI_EPOCH_STATE',object_id:objectId,
    epochs:states.map(state=>state.epoch),scientific_coordinates:{states},display_coordinates:null,field_admission:'NOT_REQUESTED',source_contract:'PCSDeepSpaceTemporalEvolution.stateAt'});
}
export function createTrajectory(evaluator,{objectId,startEpoch=DEFAULT_EPOCHS[0],endEpoch=DEFAULT_EPOCHS[2],sampleCount=64}){
  const result=evaluator.trajectory({objectId,startEpoch,endEpoch,samples:sampleCount});if(!result?.available)throw new RangeError(result?.status||'TRAJECTORY UNAVAILABLE');
  const scientific={object_id:objectId,T_start:result.startEpoch,T_end:result.endEpoch,sample_epochs:result.samples.map(state=>state.epoch),
    sample_count:result.sampleCount,reference_frame:result.frame,position_units:'AU',samples:result.samples.map(state=>({epoch:state.epoch,position:[...state.positionAu]})),
    source_model:result.provenance.solutionId||result.provenance.source,provenance:clone(result.provenance),fidelity:result.provenance.fidelity,
    validated_temporal_domain:clone(result.samples[0]?.validatedDomain||null)};
  return finalize({schema_version:1,semantic_type:'TRAJECTORY',product_type:'TRAJECTORY',object_id:objectId,epoch_range:[result.startEpoch,result.endEpoch],
    scientific_coordinates:scientific,display_coordinates:null,field_admission:'NOT_REQUESTED',source_contract:'PCSDeepSpaceTemporalEvolution.trajectory'});
}
export function createStateVector(evaluator,{objectId,epoch=DEFAULT_EPOCHS[0]}){
  const state=evaluator.stateAt({objectId,epoch});assertState(state);if(!finite3(state.velocityAuPerDay))throw new RangeError('STATE VECTOR VELOCITY UNAVAILABLE');
  const [r_x,r_y,r_z]=state.positionAu,[v_x,v_y,v_z]=state.velocityAuPerDay;
  const scientific={object_id:objectId,epoch:state.epoch,frame:state.frame,position_units:'AU',velocity_units:'AU/day',r_x,r_y,r_z,v_x,v_y,v_z,
    time_standard:state.timeStandard,time_mode:state.timeMode,source_model:state.provenance.solutionId||state.provenance.source,provenance:clone(state.provenance),fidelity:state.fidelity,
    validated_temporal_domain:clone(state.validatedDomain||null)};
  return finalize({schema_version:1,semantic_type:'OBJECT_STATE',product_type:'STATE_VECTOR',object_id:objectId,epoch:state.epoch,
    scientific_coordinates:scientific,display_coordinates:null,field_admission:'NOT_REQUESTED',source_contract:'PCSDeepSpaceTemporalEvolution.stateAt'});
}

export function addDisplayCoordinates(product,{width=1200,height=760,padding=90,headerClearance=150,footerClearance=90}={}){
  const points=product.product_type==='TRAJECTORY'?product.scientific_coordinates.samples.map(sample=>sample.position):
    product.product_type==='MULTI_EPOCH_STATE'?product.scientific_coordinates.states.map(state=>state.position):[product.product_type==='STATE_VECTOR'?[product.scientific_coordinates.r_x,product.scientific_coordinates.r_y,product.scientific_coordinates.r_z]:product.scientific_coordinates.position];
  const plotBounds={left:padding,right:width-padding,top:headerClearance,bottom:height-footerClearance},
    center={x:(plotBounds.left+plotBounds.right)/2,y:(plotBounds.top+plotBounds.bottom)/2},
    extent=Math.max(...points.flatMap(point=>[Math.abs(point[0]),Math.abs(point[1])]),Number.EPSILON),
    scale=Math.min(plotBounds.right-plotBounds.left,plotBounds.bottom-plotBounds.top)/(2*extent);
  const mapped=points.map(point=>({x:center.x+point[0]*scale,y:center.y-point[1]*scale,source:[...point]}));
  return Object.freeze({...product,display_coordinates:{projection:'XY_ORTHOGRAPHIC',width,height,padding,plot_bounds:plotBounds,scale_px_per_au:scale,points:mapped}});
}

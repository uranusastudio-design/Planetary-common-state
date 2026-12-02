/** Copy one verified celestial snapshot into editable, nonphysical mathematics. */
import {isAstronomyEvolution} from './astronomy.mjs';
import {EXPERIMENT_SCHEMA,parseExperiment} from './engine.mjs';
import {MathError} from './expression.mjs';
import {DEFAULT_LAYERS} from './history.mjs';

export const CELESTIAL_SEED_SCHEMA='pcs-celestial-geometry-seed-v1';
const copy=value=>structuredClone(value);
const fail=(code,message)=>{throw new MathError(code,message);};
const finitePosition=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
const limitations=[
  'Only the initial coordinates come from the recorded celestial snapshot. Editable geometry is not an astronomical observation or a prediction of a body position.',
  'Mathematical t defaults to model years, with one Julian model year defined as 365.25 model days. It is independent of the source epoch: negative or positive t does not mean a past or future astronomical date, and no UTC conversion is performed.',
  'Source velocities are retained as provenance only; they do not initialize motion. There is no gravitational model, orbit propagation or physical extrapolation.',
  'Coordinates, functions and transformations are independent editable copies. Editing them never modifies the original celestial source or the saved initial positions.',
  'Source hashes identify the original products; they do not authenticate later user edits or imported metadata. A JSON import is a mathematical definition, not source admission.',
  'More arithmetic digits do not increase the precision or reduce the uncertainty of the original source coordinates.'
];

/**
 * Requires the immutable in-memory result built by astronomy.mjs. Serialized
 * copies cannot create a new source-backed seed by asserting metadata alone.
 * The returned experiment is deliberately editable and has no admission token.
 */
export function createCelestialSeedExperiment(result,{index=0}={}){
  if(!isAstronomyEvolution(result))fail('UNVERIFIED_CELESTIAL_SEED','A verified in-memory celestial calculation is required; imported or forged result metadata is not source admission.');
  if(!Number.isInteger(index)||index<0||index>=result.frames.length)fail('INVALID_SEED_INDEX','Select an existing celestial frame index.');
  const frame=result.frames[index],points=frame.objects.filter(object=>!object.derived);
  if(frame.status!=='VALID'||!points.length||points.some(object=>object.type!=='point'||object.status!=='VALID'||object.vertices.length!==1))fail('SEED_SOURCE_POSITION_UNAVAILABLE','Every selected body must have a valid position at this source epoch; missing coordinates are not replaced or omitted.');

  const objects=[],sources=[];
  for(const [order,point] of points.entries()){
    const product=result.sources.find(source=>source.canonicalObjectId===point.id);
    const sourceSample=product?.samples.find(sample=>sample.epoch===frame.epoch);
    if(!product||!finitePosition(sourceSample?.position)||JSON.stringify(point.vertices[0])!==JSON.stringify(sourceSample.position.map(String)))fail('SEED_SOURCE_POSITION_UNAVAILABLE','The selected geometry must match its exact stored source sample.');
    const id=`celestial-seed-${order+1}`,coordinates=copy(point.vertices[0]);
    objects.push({id,name:product.name||product.canonicalObjectId,type:'point',coordinates,unit:'AU',parameters:{},transforms:[],layer:{...copy(point.layer),locked:false}});
    sources.push({
      geometryObjectId:id,canonicalObjectId:product.canonicalObjectId,name:product.name||product.canonicalObjectId,productId:product.productId,
      frame:product.frame,origin:product.origin,timeScale:product.timeScale,timeRepresentation:product.timeRepresentation,positionUnits:product.positionUnits,
      velocityUnits:product.velocityUnits??null,velocityTimeScale:product.velocityTimeScale??null,velocityUse:'NOT_USED',
      dataLevel:product.dataLevel,source:copy(product.source),provenanceHash:product.provenanceHash,sourceHash:product.sourceHash??product.provenanceHash,velocitySourceHash:product.velocitySourceHash??null,
      sourceSchemaVersion:product.schemaVersion??null,provenance:copy(product.provenance??null),
      validity:copy(product.validity),quality:copy(product.quality),uncertainty:copy(product.uncertainty),limitations:copy(product.limitations),
      sourceSample:copy(sourceSample),initialPosition:copy(coordinates)
    });
  }
  return parseExperiment({
    schemaVersion:EXPERIMENT_SCHEMA,name:'Celestial snapshot · free geometry / 天體快照・自由幾何',mode:'PURE_MATHEMATICS',unit:'AU',precision:50,parameters:{},objects,
    time:{start:'-15000',end:'15000',samples:81,method:'LINEAR',unit:'year'},
    layers:DEFAULT_LAYERS.map(layer=>({...layer,visible:layer.id==='CURRENT'||layer.id==='TIME_GRADIENT',lineWidth:layer.id==='CURRENT'?1.5:.8,opacity:layer.id==='CURRENT'?1:layer.opacity})),
    analysis:{mode:'FINITE_DOMAIN',direction:'POSITIVE',timeA:'-15000',timeB:'15000',tolerance:'1e-8',points:objects.map(object=>({objectId:object.id,index:0}))},
    initialConditions:{
      schemaVersion:CELESTIAL_SEED_SCHEMA,kind:'CELESTIAL_SNAPSHOT',modelSemantics:'USER_DEFINED_FREE_GEOMETRY',sourceMode:'EPHEMERIS_MODEL',observation:false,
      sourceEpoch:frame.epoch,sourceTimeScale:result.time.timeScale,sourceTimeRepresentation:result.time.timeRepresentation,
      sourceCoordinateFrame:result.coordinateFrame,sourceOrigin:result.origin,positionUnits:'AU',sourceFrameIndex:index,
      mathematicalTime:{anchor:'0',unit:'year',unitDefinition:'Julian model year = 365.25 model days; no conversion to source UTC',physicalTimeMapping:'NONE'},
      sources,limitations:copy(limitations)
    },
    limitations:copy(limitations)
  });
}

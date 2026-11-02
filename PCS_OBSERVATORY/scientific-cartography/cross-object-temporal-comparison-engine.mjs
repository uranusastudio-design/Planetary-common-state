/**
 * Phase 10 comparison contract.  This module deliberately decides eligibility
 * from declared data contracts; a product title, object class, or a visual
 * resemblance can never make two measurements comparable.
 */
export const COMPARISON_STATUS=Object.freeze({COMPARABLE:'COMPARABLE',LIMITED:'COMPARABLE_WITH_LIMITATIONS',NOT:'NOT_COMPARABLE',INSUFFICIENT:'INSUFFICIENT_DATA'});
const text=value=>String(value??'').trim();
const unique=values=>[...new Set(values.filter(Boolean))];
const required=['productId','canonicalObjectId','quantity','units','measurementDefinition','timeCoordinate','timeSystem','sampling','source','provenanceHash'];

export function validateContract(contract){
  const missing=required.filter(key=>!text(contract?.[key]));
  return {valid:missing.length===0,missing,contract:{...contract}};
}

export function comparePair(left,right){
  const a=validateContract(left),b=validateContract(right);
  if(!a.valid||!b.valid)return {status:COMPARISON_STATUS.INSUFFICIENT,reasons:unique([...a.missing.map(key=>`${left?.productId||'left'} lacks ${key}`),...b.missing.map(key=>`${right?.productId||'right'} lacks ${key}`)]),method:'NONE'};
  const reasons=[],limitations=[];
  if(left.quantity!==right.quantity)reasons.push(`quantity differs: ${left.quantity} vs ${right.quantity}`);
  if(left.units!==right.units)reasons.push(`units differ: ${left.units} vs ${right.units}`);
  if(left.measurementDefinition!==right.measurementDefinition)reasons.push('measurement definition differs');
  if(left.timeCoordinate!==right.timeCoordinate)reasons.push(`time coordinate differs: ${left.timeCoordinate} vs ${right.timeCoordinate}`);
  if(left.timeSystem!==right.timeSystem)reasons.push(`time system differs: ${left.timeSystem} vs ${right.timeSystem}`);
  if(reasons.length)return {status:COMPARISON_STATUS.NOT,reasons,limitations:['No interpolation, resampling, coordinate conversion, unit conversion, or baseline alignment was applied.'],method:'NONE'};
  if(left.sampling!==right.sampling)limitations.push(`sampling differs: ${left.sampling} vs ${right.sampling}; raw samples remain separate`);
  if(left.canonicalObjectId!==right.canonicalObjectId)limitations.push('Different canonical objects: descriptive comparison only; no causal or physical equivalence is implied.');
  if(left.dataLevel!==right.dataLevel)limitations.push(`data levels differ: ${left.dataLevel} vs ${right.dataLevel}`);
  return {status:limitations.length?COMPARISON_STATUS.LIMITED:COMPARISON_STATUS.COMPARABLE,reasons:[],limitations,method:'RAW_DESCRIPTIVE_ONLY'};
}

export function compareSelection(contracts){
  const selected=contracts.map(validateContract),invalid=selected.filter(item=>!item.valid);
  if(contracts.length<2)return {status:COMPARISON_STATUS.INSUFFICIENT,pairs:[],reasons:['Select at least two products with canonical identities.'],method:'NONE'};
  if(invalid.length)return {status:COMPARISON_STATUS.INSUFFICIENT,pairs:[],reasons:invalid.flatMap(item=>item.missing.map(key=>`${item.contract.productId||'product'} lacks ${key}`)),method:'NONE'};
  const pairs=[];for(let i=0;i<contracts.length;i++)for(let j=i+1;j<contracts.length;j++)pairs.push({leftProductId:contracts[i].productId,rightProductId:contracts[j].productId,...comparePair(contracts[i],contracts[j])});
  const statuses=pairs.map(pair=>pair.status),status=statuses.includes(COMPARISON_STATUS.NOT)?COMPARISON_STATUS.NOT:statuses.includes(COMPARISON_STATUS.INSUFFICIENT)?COMPARISON_STATUS.INSUFFICIENT:statuses.includes(COMPARISON_STATUS.LIMITED)?COMPARISON_STATUS.LIMITED:COMPARISON_STATUS.COMPARABLE;
  return {schemaVersion:'pcs-cross-object-temporal-comparison-contract-v1',status,method:'RAW_DESCRIPTIVE_ONLY',pairs,reasons:unique(pairs.flatMap(pair=>pair.reasons)),limitations:unique(pairs.flatMap(pair=>pair.limitations)),prohibitions:['No interpolation','No resampling','No gap filling','No baseline alignment','No causal interpretation']};
}

export function phase9Contract(metadata,selected){
  return {productId:metadata.productId||selected.productId,canonicalObjectId:metadata.canonicalObjectId,displayName:'Kepler-75 DR25 Q1–Q17 source light curve',quantity:'flux',units:'e-/s',measurementDefinition:'Kepler DR25 SAP/PDCSAP calibrated pipeline flux; chosen variable is explicit in Phase 9 analysis',timeCoordinate:'BJD',timeSystem:'TDB',sampling:'Kepler long cadence; native source cadence with explicit gaps',source:'MAST / STScI Kepler DR25',provenanceHash:metadata.sourceHashes?.phase8CatalogSha256||metadata.sourceHashes?.phase7Q2SnapshotSha256||'DECLARED_IN_PHASE9',dataLevel:'SOURCE_MEASUREMENT',rawArtifact:selected.files?.JSON||'output/phase9-temporal-analysis-v1/kepler-75-temporal-analysis/scientific.json',qualityPolicy:'Source SAP_QUALITY preserved; no values are filled'};
}

export function temporalRegistryContract(product){
  const manifest=product.manifest||{};
  const type=product.productType;
  const quantity=type==='STATE_VECTOR'?'position_and_velocity':type==='TRAJECTORY'||type==='MULTI_EPOCH_STATE'?'position':'position';
  return {productId:product.productId,canonicalObjectId:product.canonicalObjectId,displayName:product.title,quantity,units:product.units||manifest.positionUnits||'UNKNOWN',measurementDefinition:`${type} from ${product.sourceContract||manifest.sourceContract||'declared temporal evaluator'}`,timeCoordinate:'epoch',timeSystem:'UTC_ISO_8601',sampling:type==='TRAJECTORY'?'64 accepted evaluator samples':type==='MULTI_EPOCH_STATE'?'3 declared epochs':'single declared epoch',source:(product.sourceDatasets||[product.sourceContract]).filter(Boolean).join('; ')||'DECLARED_SOURCE',provenanceHash:product.scientificHash||manifest.scientificHash||'MISSING',dataLevel:'MODEL_DERIVED_ACCEPTED_TEMPORAL_EVALUATOR',rawArtifact:product.files?.JSON||null,qualityPolicy:'No missing-data transformation declared by this product manifest'};
}

export const stableJson=value=>`${JSON.stringify(value,Object.keys(value).sort(),2)}\n`;

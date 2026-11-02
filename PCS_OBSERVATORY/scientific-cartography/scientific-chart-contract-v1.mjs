const freeze=Object.freeze;
export const SCHEMA_VERSION="pcs-scientific-chart-contract-v1";
export const UNKNOWN="UNKNOWN";
export const NOT_APPLICABLE="NOT_APPLICABLE";
export const CLASSIFICATION=freeze({OBSERVATION:"OBSERVATION",MODEL:"MODEL",DERIVED:"DERIVED",REPRESENTATION:"REPRESENTATION"});
export const COMPOSITION=freeze({OVERLAY:"OVERLAY",COMPARE:"COMPARE",REJECT:"REJECT"});

const present=value=>value!==null&&value!==undefined&&value!=="";
const explicit=value=>present(value)&&value!==UNKNOWN;
const required=["chartId","canonicalTargetId","sourceDataset","sourceVersion","classification","coordinateFrame","projection","spatialReference","spatialUnits","temporalReference","variableName","physicalDimension","valueUnits","uncertainty","missingData","provenance","citation","originalReference"];
const allowedSentinel=value=>value!==undefined&&value!==null&&value!=="";

export function validateChartContract(chart){
  const errors=[];
  if(chart?.schemaVersion!==SCHEMA_VERSION)errors.push("SCHEMA_VERSION_UNSUPPORTED");
  for(const key of required)if(!allowedSentinel(chart?.[key]))errors.push(`MISSING_${key.toUpperCase()}`);
  if(!Object.values(CLASSIFICATION).includes(chart?.classification))errors.push("CLASSIFICATION_UNSUPPORTED");
  if(!Array.isArray(chart?.data))errors.push("DATA_NOT_ARRAY");
  if(!Array.isArray(chart?.transformations))errors.push("TRANSFORMATIONS_NOT_ARRAY");
  if(!Array.isArray(chart?.compatibility?.acceptedWith)&&!Array.isArray(chart?.compatibility?.rejectedWith))errors.push("COMPATIBILITY_RECORD_REQUIRED");
  return freeze({valid:errors.length===0,errors:freeze(errors)});
}

function sameOrUnknown(a,b){return explicit(a)&&explicit(b)&&a===b;}
export function compatibility(left,right){
  const reasons=[];
  if(!left||!right)return freeze({mode:COMPOSITION.REJECT,reasons:freeze(["CHART_REQUIRED"])});
  const lv=validateChartContract(left),rv=validateChartContract(right);
  if(!lv.valid||!rv.valid)return freeze({mode:COMPOSITION.REJECT,reasons:freeze(["INVALID_CONTRACT",...lv.errors,...rv.errors])});
  if(!sameOrUnknown(left.canonicalTargetId,right.canonicalTargetId))reasons.push("CANONICAL_TARGET_MISMATCH_OR_UNKNOWN");
  if(!sameOrUnknown(left.coordinateFrame,right.coordinateFrame))reasons.push("COORDINATE_FRAME_MISMATCH_OR_UNKNOWN");
  if(!sameOrUnknown(left.projection,right.projection))reasons.push("PROJECTION_MISMATCH_OR_UNKNOWN");
  if(!sameOrUnknown(left.spatialUnits,right.spatialUnits))reasons.push("SPATIAL_UNITS_MISMATCH_OR_UNKNOWN");
  if(!sameOrUnknown(left.physicalDimension,right.physicalDimension))reasons.push("PHYSICAL_DIMENSION_MISMATCH_OR_UNKNOWN");
  if(!sameOrUnknown(left.valueUnits,right.valueUnits))reasons.push("VALUE_UNITS_MISMATCH_OR_UNKNOWN");
  const temporalCompatible=left.temporalReference===NOT_APPLICABLE&&right.temporalReference===NOT_APPLICABLE||sameOrUnknown(left.temporalReference,right.temporalReference);
  if(!temporalCompatible)reasons.push("TEMPORAL_REFERENCE_MISMATCH_OR_UNKNOWN");
  if(reasons.length)return freeze({mode:COMPOSITION.COMPARE,reasons:freeze(reasons),overlayAllowed:false});
  return freeze({mode:COMPOSITION.OVERLAY,reasons:freeze([]),overlayAllowed:true});
}

export function adaptPaperTable(table,metadata={}){
  const missing=[];
  for(const key of ["chartId","canonicalTargetId","sourceDataset","sourceVersion","classification","coordinateFrame","projection","spatialReference","spatialUnits","temporalReference","variableName","physicalDimension","valueUnits","uncertainty","missingData","provenance","citation","originalReference"]){if(!allowedSentinel(metadata[key]))missing.push(key);}
  if(!table||table.kind!=="TABLE")missing.push("paperTable.kind=TABLE");
  if(!Array.isArray(table?.columns)||!Array.isArray(table?.rows))missing.push("paperTable.columns/rows");
  if(missing.length)return freeze({accepted:false,reason:"PAPER_TABLE_METADATA_INCOMPLETE",missing:freeze(missing)});
  const chart=freeze({schemaVersion:SCHEMA_VERSION,...metadata,adapter:"pcs-paper-table-adapter-v1",paperRecord:table,data:freeze(table.rows.map(row=>freeze(Array.isArray(row)?[...row]:{...row}))),transformations:freeze([...(metadata.transformations||[])]),compatibility:freeze({acceptedWith:freeze([]),rejectedWith:freeze([])})});
  const check=validateChartContract(chart);
  return check.valid?freeze({accepted:true,chart}):freeze({accepted:false,reason:"CHART_CONTRACT_INVALID",errors:check.errors});
}

export function composeCharts(charts){
  if(!Array.isArray(charts)||charts.length<2)return freeze({mode:COMPOSITION.REJECT,reason:"AT_LEAST_TWO_CHARTS_REQUIRED",charts:freeze(charts||[])});
  const pairwise=[];let overlay=true;
  for(let i=0;i<charts.length;i++)for(let j=i+1;j<charts.length;j++){const result=compatibility(charts[i],charts[j]);pairwise.push(freeze({left:charts[i].chartId,right:charts[j].chartId,...result}));if(!result.overlayAllowed)overlay=false;}
  return freeze({schemaVersion:SCHEMA_VERSION,mode:overlay?COMPOSITION.OVERLAY:COMPOSITION.COMPARE,overlayAllowed:overlay,charts:freeze([...charts]),pairwise:freeze(pairwise),attribution:freeze(charts.map(chart=>freeze({chartId:chart.chartId,sourceDataset:chart.sourceDataset,sourceVersion:chart.sourceVersion,citation:chart.citation,originalReference:chart.originalReference}))) });
}

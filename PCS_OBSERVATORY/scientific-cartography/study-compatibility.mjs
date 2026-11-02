const STATES=Object.freeze({COMPATIBLE:'COMPATIBLE',TRANSFORM_REQUIRED:'TRANSFORM_REQUIRED',INCOMPATIBLE:'INCOMPATIBLE',UNDECIDABLE:'UNDECIDABLE'});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function evaluateCompatibility(left,right){
  const required=['variableDefinition','coordinateFrame','epochSemantics','units','spatialScale','temporalScale','measurementQuality','uncertaintyPolicy'];
  const missing=required.filter(key=>left?.[key]==null||right?.[key]==null);
  if(missing.length)return {status:STATES.UNDECIDABLE,reasons:[`Missing declared contract fields: ${missing.join(', ')}`],transform:null};
  const reasons=[];
  if(left.variableDefinition!==right.variableDefinition)reasons.push('Variable definitions differ.');
  if(left.spatialScale!==right.spatialScale)reasons.push('Spatial scales differ.');
  if(left.temporalScale!==right.temporalScale)reasons.push('Temporal scales differ.');
  if(reasons.length)return {status:STATES.INCOMPATIBLE,reasons,transform:null};
  const frameMatch=left.coordinateFrame===right.coordinateFrame,epochMatch=left.epochSemantics===right.epochSemantics,unitMatch=same(left.units,right.units);
  if(frameMatch&&epochMatch&&unitMatch)return {status:STATES.COMPATIBLE,reasons:['Frame, epoch semantics, units, variable definition, and spatial/temporal scales match.','Population selection and measurement quality remain visible and are not normalized away.'],transform:null};
  const declared=left.transforms?.[right.id]||right.transforms?.[left.id];
  if(declared&&unitMatch)return {status:STATES.TRANSFORM_REQUIRED,reasons:['A declared coordinate/epoch transform is required before composition.','The engine does not execute transforms silently.'],transform:declared};
  return {status:STATES.INCOMPATIBLE,reasons:['Coordinate frame, epoch semantics, or units differ and no compatible declared transform is available.'],transform:null};
}
export {STATES};

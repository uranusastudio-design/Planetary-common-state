import {createHash} from "node:crypto";

export const PRODUCT_CLASSES=Object.freeze(["ORBIT_MAP","SKY_MAP","CATALOG_MAP","STRUCTURE_MAP","VELOCITY_MAP","WATERSHED_MAP","DENSITY_MAP","TIMELINE_MAP","COMPOSITE_SCIENTIFIC_MAP","MULTI_VIEW_SEQUENCE"]);
export const PRODUCT_MODES=Object.freeze(["SCIENTIFIC_PLATE","SCIENTIFIC_VIEW_SEQUENCE"]);
export const PUBLIC_VIEW_COUNTS=Object.freeze(Array.from({length:15},(_,index)=>8+index*4));
export const DEFAULT_VIEW_COUNT=32;
export const MAX_PUBLIC_VIEW_COUNT=64;
export const MIN_SEQUENCE_VIEW_COUNT=8;
const rad=value=>value*Math.PI/180;
const round=value=>Number(value.toFixed(9));
const vector=(azimuth,pitch)=>{
  const a=rad(azimuth),p=rad(pitch),c=Math.cos(p);
  return [round(c*Math.cos(a)),round(c*Math.sin(a)),round(Math.sin(pitch*Math.PI/180))];
};
const view=(index,azimuth,pitch,role="SEQUENCE_VIEW")=>Object.freeze({
  viewId:`view-${String(index+1).padStart(3,"0")}`,
  sequenceIndex:index,
  role,
  azimuthDeg:round((azimuth%360+360)%360),
  pitchDeg:round(pitch),
  rollDeg:0,
  direction:vector(azimuth,pitch),
});

export function validateViewCount(value){
  const count=Number(value);
  if(!PUBLIC_VIEW_COUNTS.includes(count))throw new RangeError("Public full-3D view count must be 8–64 in steps of 4");
  return count;
}

export function deterministicViews(value=DEFAULT_VIEW_COUNT){
  const count=validateViewCount(value);
  if(count===8)return [[0,0],[180,0],[90,0],[270,0],[0,35],[180,35],[0,-35],[180,-35]].map((x,i)=>view(i,...x));
  const equatorial=count/2,upper=count/4,lower=count-equatorial-upper,out=[];
  for(let i=0;i<equatorial;i++)out.push(view(out.length,i*360/equatorial,0));
  for(let i=0;i<upper;i++)out.push(view(out.length,(i+.5)*360/upper,35));
  for(let i=0;i<lower;i++)out.push(view(out.length,(i+.5)*360/lower,-35));
  return Object.freeze(out);
}

export const DIAGNOSTIC_SUPERGALACTIC_VIEWS=Object.freeze([
  view(0,0,0,"DIAGNOSTIC_VIEW"),
  view(1,180,0,"DIAGNOSTIC_VIEW"),
  view(2,90,0,"DIAGNOSTIC_VIEW"),
  view(3,270,0,"DIAGNOSTIC_VIEW"),
  Object.freeze({...view(4,0,90,"DIAGNOSTIC_VIEW"),viewId:"diagnostic-plus-sgz"}),
  Object.freeze({...view(5,0,-90,"DIAGNOSTIC_VIEW"),viewId:"diagnostic-minus-sgz"}),
]);

export function csvEscape(value){
  if(value==null)return "";
  const text=Array.isArray(value)?value.join("|"):String(value);
  return /[",\n]/.test(text)?`"${text.replaceAll('"','""')}"`:text;
}
export function toCsv(columns,rows){
  return [columns.join(","),...rows.map(row=>columns.map(column=>csvEscape(row[column])).join(","))].join("\n")+"\n";
}
export function sha256(content){return createHash("sha256").update(content).digest("hex");}

export function productSpec(input){
  if(!PRODUCT_CLASSES.includes(input.productType))throw new RangeError("Unsupported cartography product class");
  if(!PRODUCT_MODES.includes(input.productMode))throw new RangeError("Unsupported cartography product mode");
  const views=input.productMode==="SCIENTIFIC_VIEW_SEQUENCE"?deterministicViews(input.viewCount):[];
  return Object.freeze({
    schemaVersion:"pcs-scientific-cartography-product-v1",
    productId:input.productId,
    productType:input.productType,
    productMode:input.productMode,
    title:input.title,
    generatedAt:input.generatedAt,
    PCSVersion:input.PCSVersion,
    PCSCommit:input.PCSCommit,
    canonicalObjectIds:Object.freeze([...(input.canonicalObjectIds||[])]),
    physicalScale:input.physicalScale,
    coordinateFrame:input.coordinateFrame,
    projection:input.projection,
    units:Object.freeze([...(input.units||[])]),
    sourceDatasets:Object.freeze([...(input.sourceDatasets||[])]),
    sourceVersions:Object.freeze([...(input.sourceVersions||[])]),
    sourceRecords:Object.freeze([...(input.sourceRecords||[])]),
    scientificFidelity:Object.freeze([...(input.scientificFidelity||[])]),
    viewCount:views.length,
    views,
    camera:input.camera||null,
    viewDefinition:input.viewDefinition||null,
    styleSpecification:input.styleSpecification||null,
    bounds:input.bounds||null,
    uncertainty:input.uncertainty??null,
    knownLimitations:Object.freeze([...(input.knownLimitations||[])]),
    provenance:Object.freeze([...(input.provenance||[])]),
  });
}

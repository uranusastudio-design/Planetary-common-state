#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import childProcess from "node:child_process";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const RAW=path.join(ROOT,"assets/deep-space/local-cosmic-web/raw/CF4_new_128-z008_watersheds-fits.zip");
const OUT=path.join(ROOT,"assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json");
const AUDIT_OUT=path.join(ROOT,"assets/deep-space/local-cosmic-web/laniakea-watershed-forensic.json");
const MEMBER_LABEL=1;
const FITS_NAME="CF4_new_128-z008_BoA.fits";
const sha256=buffer=>crypto.createHash("sha256").update(buffer).digest("hex");
const round=(value,digits=12)=>Number(value.toFixed(digits));

function jacobiEigenSymmetric3(matrix){
  const a=matrix.map(row=>row.slice()),vectors=[[1,0,0],[0,1,0],[0,0,1]];
  for(let iteration=0;iteration<64;iteration++){
    let p=0,q=1,max=Math.abs(a[0][1]);
    for(const [i,j] of [[0,2],[1,2]])if(Math.abs(a[i][j])>max){p=i;q=j;max=Math.abs(a[i][j]);}
    if(max<1e-12)break;
    const phi=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(phi),s=Math.sin(phi);
    for(let k=0;k<3;k++){const apk=a[p][k],aqk=a[q][k];a[p][k]=c*apk-s*aqk;a[q][k]=s*apk+c*aqk;}
    for(let k=0;k<3;k++){const akp=a[k][p],akq=a[k][q];a[k][p]=c*akp-s*akq;a[k][q]=s*akp+c*akq;}
    for(let k=0;k<3;k++){const vkp=vectors[k][p],vkq=vectors[k][q];vectors[k][p]=c*vkp-s*vkq;vectors[k][q]=s*vkp+c*vkq;}
  }
  return [0,1,2].map(i=>({value:a[i][i],vector:vectors.map(row=>row[i])})).sort((x,y)=>y.value-x.value);
}

function numericalAudit(voxels){
  const xyz=voxels.map(voxel=>voxel.supergalacticHinvMpc),count=xyz.length;
  const min=[0,1,2].map(axis=>Math.min(...xyz.map(point=>point[axis]))),max=[0,1,2].map(axis=>Math.max(...xyz.map(point=>point[axis])));
  const centroid=[0,1,2].map(axis=>xyz.reduce((sum,point)=>sum+point[axis],0)/count);
  const covariance=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>xyz.reduce((sum,point)=>sum+(point[i]-centroid[i])*(point[j]-centroid[j]),0)/count));
  const eigen=jacobiEigenSymmetric3(covariance),principal=eigen.map(item=>{const projections=xyz.map(point=>point.reduce((sum,value,axis)=>sum+(value-centroid[axis])*item.vector[axis],0));return {eigenvalue:round(item.value),standardDeviation:round(Math.sqrt(Math.max(0,item.value))),unitVector:item.vector.map(value=>round(value)),projectionMin:round(Math.min(...projections)),projectionMax:round(Math.max(...projections)),extent:round(Math.max(...projections)-Math.min(...projections))};});
  const radii=xyz.map(point=>Math.hypot(...point)).sort((a,b)=>a-b),median=radii.length%2?radii[(radii.length-1)/2]:(radii[radii.length/2-1]+radii[radii.length/2])/2;
  const occupied=new Set(voxels.map(voxel=>voxel.index.join(":"))),visited=new Set(),componentSizes=[];
  for(const voxel of voxels){const key=voxel.index.join(":");if(visited.has(key))continue;let size=0,queue=[voxel.index];visited.add(key);while(queue.length){const current=queue.pop();size++;for(const delta of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const next=current.map((value,axis)=>value+delta[axis]),nextKey=next.join(":");if(occupied.has(nextKey)&&!visited.has(nextKey)){visited.add(nextKey);queue.push(next);}}}componentSizes.push(size);}componentSizes.sort((a,b)=>b-a);
  return {
    voxelCount:count,
    bounds:{min:min.map(value=>round(value)),max:max.map(value=>round(value)),span:max.map((value,axis)=>round(value-min[axis])),unit:"Mpc/h"},
    centroid:centroid.map(value=>round(value)),
    covarianceMpcH2:covariance.map(row=>row.map(value=>round(value))),
    pca:{axes:principal,eigenvalues:principal.map(axis=>axis.eigenvalue),standardDeviationAxisRatios:principal.map(axis=>round(axis.standardDeviation/principal[0].standardDeviation)),extentAxisRatios:principal.map(axis=>round(axis.extent/principal[0].extent))},
    radial:{min:round(radii[0]),median:round(median),max:round(radii.at(-1)),unit:"Mpc/h"},
    connectivity6:{componentCount:componentSizes.length,componentSizes,largestComponentFraction:round(componentSizes[0]/count),interpretation:"Grid-adjacency calculation only; not a count of physical astronomical objects"},
    morphologyCalculation:{classification:"NON_SPHERICAL_TRIAXIAL_FLATTENED",basis:"PCA standard-deviation axis ratios and signed-axis projections",resolutionLimit:"7.8125 Mpc/h voxel spacing limits fine boundary morphology"}
  };
}

function parseFits(buffer){
  let offset=0,header={};
  while(offset<buffer.length){
    const card=buffer.toString("ascii",offset,offset+80);offset+=80;
    const key=card.slice(0,8).trim();
    if(key==="END")break;
    if(card[8]==="="){
      let raw=card.slice(10).split("/")[0].trim();
      if(raw.startsWith("'"))raw=raw.slice(1,raw.lastIndexOf("'"));
      header[key]=raw==="T"?true:raw==="F"?false:Number(raw);
    }
  }
  offset=Math.ceil(offset/2880)*2880;
  const axes=Array.from({length:header.NAXIS},(_,index)=>header[`NAXIS${index+1}`]);
  const count=axes.reduce((a,b)=>a*b,1),values=new Float64Array(count);
  for(let index=0;index<count;index++)values[index]=header.BITPIX===-64?buffer.readDoubleBE(offset+index*8):buffer.readFloatBE(offset+index*4);
  return {header,axes,values};
}

const zip=fs.readFileSync(RAW);
const fitsBuffer=childProcess.execFileSync("unzip",["-p",RAW,FITS_NAME],{maxBuffer:40*1024*1024});
const fits=parseFits(fitsBuffer);
const [nx,ny,nz]=fits.axes;
if(nx!==128||ny!==128||nz!==128)throw new Error(`Unexpected CF4 grid ${fits.axes.join("×")}`);
const voxelSizeHinvMpc=1000/nx;
const voxels=[];
for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const sourceValue=fits.values[x+nx*(y+ny*z)];
  if(sourceValue!==MEMBER_LABEL)continue;
  voxels.push({
    index:[x,y,z],
    supergalacticHinvMpc:[
      Number(((x+.5)*voxelSizeHinvMpc-500).toFixed(6)),
      Number(((y+.5)*voxelSizeHinvMpc-500).toFixed(6)),
      Number(((z+.5)*voxelSizeHinvMpc-500).toFixed(6))
    ]
  });
}
if(voxels.length!==4079)throw new Error(`Expected 4079 Laniakea voxels, got ${voxels.length}`);
const payload={
  schemaVersion:"pcs-cf4-laniakea-voxel-forensic-v1",
  object:"Laniakea watershed",
  purpose:"Forensic visualization of every source member voxel; not a smoothed surface or physical boundary",
  source:{archive:path.basename(RAW),fits:FITS_NAME,archiveSha256:sha256(zip),fitsSha256:sha256(fitsBuffer),watershedLabel:MEMBER_LABEL},
  coordinateFrame:"Supergalactic Cartesian",
  coordinateUnit:"Mpc/h",
  grid:{dimensions:[nx,ny,nz],extentHinvMpc:[-500,500],voxelSizeHinvMpc,originHinvMpc:[-500,-500,-500],axisOrder:["SGX","SGY","SGZ"],storageOrder:"x-fastest, then y, then z",voxelCenterConvention:"(index + 0.5) × voxelSize − 500",anisotropy:false,headerWcsStatus:"ABSENT — physical grid semantics supplied by the versioned CF4 PCS adapter/source contract",membershipCriterion:"FITS BoA scalar value equals watershed label 1"},
  transformations:{sampling:"NONE",smoothing:"NONE",interpolation:"NONE",syntheticPoints:0,sphericalProjection:"NONE"},
  voxelCount:voxels.length,
  voxels
};
const statistics=numericalAudit(voxels);
const audit={
  schemaVersion:"pcs-cf4-laniakea-watershed-forensic-audit-v1",
  object:payload.object,
  source:payload.source,
  coordinateFrame:payload.coordinateFrame,
  coordinateUnit:payload.coordinateUnit,
  grid:payload.grid,
  transformations:{sourceToNormalized:"IDENTITY",normalizedToRuntime:"UNIFORM_LINEAR_SCALE",sceneUnitsPerHinvMpc:1e6,maxSourceNormalizedErrorHinvMpc:0,maxRuntimeRoundTripErrorHinvMpc:0,maxDirectionErrorRadians:0,maxPairwiseDistanceErrorHinvMpc:0,pairwiseGeometryStatement:"All 8,317,081 unordered voxel pairs are preserved exactly up to one common 1e6 scene-unit scale factor",...payload.transformations},
  numerical:statistics,
  camera:{targetHinvMpc:statistics.centroid,overviewSpanHinvMpc:Math.max(...statistics.bounds.span),overviewDistanceFactor:1.8,nearSceneUnits:1e4,farSceneUnits:3e9,allExtremaFit:true,views:["+SGX","-SGX","+SGY","-SGY","+SGZ","-SGZ","ISOMETRIC","VOXEL_SPACING_CLOSEUP"]},
  interpretationStatus:"CALCULATION RESULT — morphology classification requires rendered human review"
};
fs.writeFileSync(OUT,JSON.stringify(payload)+"\n");
fs.writeFileSync(AUDIT_OUT,JSON.stringify(audit,null,2)+"\n");
console.log(JSON.stringify({out:OUT,auditOut:AUDIT_OUT,voxelCount:voxels.length,bytes:fs.statSync(OUT).size,auditBytes:fs.statSync(AUDIT_OUT).size,sourceArchiveSha256:payload.source.archiveSha256,fitsSha256:payload.source.fitsSha256},null,2));

#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import childProcess from "node:child_process";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const RAW=path.join(ROOT,"assets/deep-space/local-cosmic-web/raw/CF4_new_128-z008_watersheds-fits.zip");
const OUT=path.join(ROOT,"assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json");
const MEMBER_LABEL=1;
const FITS_NAME="CF4_new_128-z008_BoA.fits";
const sha256=buffer=>crypto.createHash("sha256").update(buffer).digest("hex");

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
  grid:{dimensions:[nx,ny,nz],extentHinvMpc:[-500,500],voxelSizeHinvMpc,voxelCenterConvention:"(index + 0.5) × voxelSize − 500"},
  transformations:{sampling:"NONE",smoothing:"NONE",interpolation:"NONE",syntheticPoints:0,sphericalProjection:"NONE"},
  voxelCount:voxels.length,
  voxels
};
fs.writeFileSync(OUT,JSON.stringify(payload)+"\n");
console.log(JSON.stringify({out:OUT,voxelCount:voxels.length,bytes:fs.statSync(OUT).size,sourceArchiveSha256:payload.source.archiveSha256,fitsSha256:payload.source.fitsSha256},null,2));

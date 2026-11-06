import {readFile,writeFile,mkdir,rm} from "node:fs/promises";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {deterministicViews,toCsv} from "./product-spec.mjs";

const here=dirname(fileURLToPath(import.meta.url)),appRoot=resolve(here,".."),out=resolve(here,"output/laniakea-diagnostic-8");
async function stabilizePdf(path){
  const bytes=await readFile(path);
  let stable=bytes.toString("latin1").replace(/D:\d{14}\+00'00'/g,"D:20260908000000+00'00'");
  stable=stable.replace(/\/ID \[\(([^)]*)\) \(([^)]*)\) \]/g,(match,left,right)=>match.replace(left,"0".repeat(left.length)).replace(right,"0".repeat(right.length)));
  await writeFile(path,Buffer.from(stable,"latin1"));
}
const sourcePath=resolve(appRoot,"assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json");
const data=JSON.parse(await readFile(sourcePath,"utf8")),views=deterministicViews(8),W=1440,H=900,plot=680;
if(data.voxelCount!==4079||data.voxels.length!==4079)throw new Error("Expected all 4,079 CF4 Laniakea voxels");
const centroid=[0,1,2].map(axis=>data.voxels.reduce((sum,row)=>sum+row.supergalacticHinvMpc[axis],0)/data.voxels.length);
const centered=data.voxels.map(row=>row.supergalacticHinvMpc.map((value,axis)=>value-centroid[axis])),radius=Math.max(...centered.map(v=>Math.hypot(...v)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((sum,value,index)=>sum+value*b[index],0),norm=a=>{const m=Math.hypot(...a);return a.map(v=>v/m);};
function svg(view){
  const direction=view.direction,reference=Math.abs(direction[2])>.92?[0,1,0]:[0,0,1],right=norm(cross(reference,direction)),up=norm(cross(direction,right));
  const points=centered.map((p,index)=>({x:W/2+dot(p,right)/radius*plot/2,y:H/2-dot(p,up)/radius*plot/2,z:dot(p,direction),index})).sort((a,b)=>a.z-b.z);
  const circles=points.map(p=>`<circle cx="${p.x.toFixed(3)}" cy="${p.y.toFixed(3)}" r="1.55"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>svg{background:#050708;font-family:ui-monospace,monospace}.frame{fill:none;stroke:#aeb8b5}.point{fill:#78efd4;fill-opacity:.72}.title,.meta{fill:#e7ebe7}.title{font-size:24px}.meta{font-size:13px}</style><rect x="24" y="24" width="${W-48}" height="${H-48}" class="frame"/><text x="54" y="67" class="title">CF4 LANIAKEA WATERSHED — DIAGNOSTIC SUPPORT</text><text x="54" y="94" class="meta">SEQUENCE ${view.sequenceIndex+1}/8 · AZ ${view.azimuthDeg}° · PITCH ${view.pitchDeg??view.pitchDeg}° · SUPERGALACTIC CARTESIAN · Mpc/h</text><text x="54" y="118" class="meta">4,079 SOURCE VOXELS · UNIFORM ORTHOGRAPHIC PROJECTION · HUMAN ACCEPTANCE PENDING · NOT A FINAL PRODUCT</text><g class="point">${circles}</g><text x="54" y="${H-48}" class="meta">SOURCE: CF4 BoA watershed label 1 · NO SAMPLING · NO SMOOTHING · NO SYNTHETIC GEOMETRY</text></svg>`;
}
await rm(out,{recursive:true,force:true});await mkdir(resolve(out,"views"),{recursive:true});
const chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",files=[];
for(const view of views){
  const base=view.viewId,svgName=`views/${base}.svg`,pngName=`views/${base}.png`,pdfName=`views/${base}.pdf`,content=svg(view);
  await writeFile(resolve(out,svgName),content);const url=`file://${resolve(out,svgName)}`;
  let result=spawnSync(chrome,["--headless=new","--disable-gpu","--hide-scrollbars",`--window-size=${W},${H}`,`--screenshot=${resolve(out,pngName)}`,url],{encoding:"utf8"});if(result.status!==0)throw new Error(result.stderr);
  result=spawnSync(chrome,["--headless=new","--disable-gpu","--no-pdf-header-footer",`--print-to-pdf=${resolve(out,pdfName)}`,url],{encoding:"utf8"});if(result.status!==0)throw new Error(result.stderr);
  await stabilizePdf(resolve(out,pdfName));
  files.push(svgName,pngName,pdfName);
}
const merge=spawnSync("pdfunite",views.map(v=>resolve(out,`views/${v.viewId}.pdf`)).concat(resolve(out,"product.pdf")),{encoding:"utf8"});if(merge.status!==0)throw new Error(merge.stderr);
await stabilizePdf(resolve(out,"product.pdf"));
const montage=spawnSync("magick",["montage","-font","/System/Library/Fonts/SFNS.ttf","-label","",...views.map(v=>resolve(out,`views/${v.viewId}.png`)),"-tile","4x2","-geometry","480x300+4+4",resolve(out,"contact-sheet.png")],{encoding:"utf8"});if(montage.status!==0)throw new Error(montage.stderr);
const rows=data.voxels.map(row=>({voxel_i:row.index[0],voxel_j:row.index[1],voxel_k:row.index[2],sgx_mpc_h:row.supergalacticHinvMpc[0],sgy_mpc_h:row.supergalacticHinvMpc[1],sgz_mpc_h:row.supergalacticHinvMpc[2],watershed_label:1}));
await writeFile(resolve(out,"data.csv"),toCsv(["voxel_i","voxel_j","voxel_k","sgx_mpc_h","sgy_mpc_h","sgz_mpc_h","watershed_label"],rows));
const pcsCommit=spawnSync("git",["rev-parse","HEAD"],{cwd:resolve(appRoot,".."),encoding:"utf8"}).stdout.trim();
const manifestViews=await Promise.all(views.map(async view=>({...view,cameraPosition:view.direction.map((value,axis)=>centroid[axis]+value*radius*2.4),cameraTarget:centroid,physicalScale:"LANIAKEA",coordinateFrame:"SUPERGALACTIC_CARTESIAN",projection:"ORTHOGRAPHIC",dataBounds:{radiusMpcH:radius},sourceDataset:"CF4 BoA watershed label 1",sourceVersion:data.source?.fits||"CF4_new_128-z008_BoA.fits",scientificFidelity:"RECONSTRUCTED",pcsCommit,renderChecksum:createHash("sha256").update(await readFile(resolve(out,`views/${view.viewId}.png`))).digest("hex")})));
const viewManifest={schemaVersion:1,productId:"pcs-cartography:diagnostic:laniakea-watershed:8",productType:"MULTI_VIEW_SEQUENCE",productMode:"SCIENTIFIC_VIEW_SEQUENCE",publicationStatus:"DIAGNOSTIC_SUPPORT_ONLY / HUMAN_ACCEPTANCE_PENDING",physicalScale:"LANIAKEA",canonicalObjectId:"pcs:reconstructed-structure:laniakea-context",voxelCount:data.voxelCount,viewCount:8,coordinateFrame:"SUPERGALACTIC_CARTESIAN",projection:"ORTHOGRAPHIC",units:"Mpc/h",cameraTarget:centroid,dataBounds:{radiusMpcH:radius},sourceDataset:"CF4 BoA watershed label 1",sourceVersion:data.source?.fits||"CF4_new_128-z008_BoA.fits",scientificFidelity:"RECONSTRUCTED",pcsCommit,views:manifestViews,knownLimitations:["Diagnostic support only; not a final Laniakea Cartography product.","7.8125 Mpc/h voxel spacing limits fine morphology.","Human viewer acceptance remains pending."]};
await writeFile(resolve(out,"view-manifest.json"),JSON.stringify(viewManifest,null,2)+"\n");
const outputs=["product.pdf","contact-sheet.png","data.csv","view-manifest.json",...files],checksums={};for(const file of outputs){const bytes=await readFile(resolve(out,file));checksums[file]={bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};}
await writeFile(resolve(out,"manifest.json"),JSON.stringify({...viewManifest,outputFiles:outputs,checksums},null,2)+"\n");
console.log(JSON.stringify({productId:viewManifest.productId,viewCount:8,voxelCount:data.voxelCount,outputs:outputs.length},null,2));

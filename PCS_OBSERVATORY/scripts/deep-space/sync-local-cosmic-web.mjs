#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import childProcess from "node:child_process";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const OUT=path.join(ROOT,"assets/deep-space/local-cosmic-web");
const RAW=path.join(OUT,"raw");
const RETRIEVED="2026-08-29";
const H=0.746;
const sha=file=>crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const field=(line,a,b)=>line.slice(a-1,b).trim();
const number=value=>value===""||value==="99.999"||value==="9.999"?null:Number(value);
const round=(value,digits=6)=>value==null?null:Number(value.toFixed(digits));
const spherical=(lon,lat,r)=>{const d=Math.PI/180,a=lon*d,b=lat*d,c=Math.cos(b);return [r*c*Math.cos(a),r*c*Math.sin(a),r*Math.sin(b)].map(v=>round(v,5));};
const distanceFromModulus=dm=>10**((dm-25)/5);
const hash32=value=>{let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const lines=gz=>zlib.gunzipSync(fs.readFileSync(gz)).toString("utf8").trimEnd().split(/\n/);

function parseFits(buffer){
  let offset=0,header={};
  while(offset<buffer.length){const card=buffer.toString("ascii",offset,offset+80);offset+=80;const key=card.slice(0,8).trim();if(key==="END")break;if(card[8]==="="){let raw=card.slice(10).split("/")[0].trim();if(raw.startsWith("'"))raw=raw.slice(1,raw.lastIndexOf("'"));header[key]=raw==="T"?true:raw==="F"?false:Number(raw);}}
  offset=Math.ceil(offset/2880)*2880;
  const axes=Array.from({length:header.NAXIS},(_,i)=>header[`NAXIS${i+1}`]);
  const count=axes.reduce((a,b)=>a*b,1),values=new Float64Array(count),bits=header.BITPIX;
  for(let i=0;i<count;i++)values[i]=bits===-64?buffer.readDoubleBE(offset+i*8):buffer.readFloatBE(offset+i*4);
  return {header,axes,values};
}
function unzipFits(name){return parseFits(childProcess.execFileSync("unzip",["-p",path.join(RAW,"CF4_new_128-z008_watersheds-fits.zip"),name],{maxBuffer:40*1024*1024}));}
function boundaryPoints(fits,label,step=2){
  const [nx,ny,nz]=fits.axes,points=[];let voxels=0;
  const at=(x,y,z)=>fits.values[x+nx*(y+ny*z)];
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(at(x,y,z)===label){
    voxels++;if((x+y+z)%step)continue;
    const edge=x===0||y===0||z===0||x===nx-1||y===ny-1||z===nz-1||at(Math.max(0,x-1),y,z)!==label||at(Math.min(nx-1,x+1),y,z)!==label||at(x,Math.max(0,y-1),z)!==label||at(x,Math.min(ny-1,y+1),z)!==label||at(x,y,Math.max(0,z-1))!==label||at(x,y,Math.min(nz-1,z+1))!==label;
    if(edge)points.push([round((x+.5)*1000/nx-500,4),round((y+.5)*1000/ny-500,4),round((z+.5)*1000/nz-500,4)]);
  }
  return {voxels,points};
}

const cf4Galaxies=lines(path.join(RAW,"cf4-table2.dat.gz")).map(line=>{
  const pgc=number(field(line,1,7)),groupPgc=number(field(line,9,15)),vcmb=number(field(line,23,27)),dm=number(field(line,29,34)),edm=number(field(line,36,40)),ra=number(field(line,138,145)),dec=number(field(line,147,154)),glon=number(field(line,156,163)),glat=number(field(line,165,172)),sgl=number(field(line,174,181)),sgb=number(field(line,183,190)),distance=distanceFromModulus(dm);
  return [pgc,groupPgc,ra,dec,glon,glat,sgl,sgb,vcmb,round(vcmb/299792.458,7),round(distance,4),dm,edm,spherical(sgl,sgb,distance)];
});
const cf4Groups=lines(path.join(RAW,"cf4-table4.dat.gz")).map(line=>{
  const pgc=number(field(line,1,7)),dm=number(field(line,9,14)),edm=number(field(line,16,20)),distance=number(field(line,22,26)),vh=number(field(line,28,32)),vls=number(field(line,34,38)),vcmb=number(field(line,40,44)),vpec=number(field(line,65,69)),ra=number(field(line,84,91)),dec=number(field(line,93,100)),glon=number(field(line,102,109)),glat=number(field(line,111,118)),sgl=number(field(line,120,127)),sgb=number(field(line,129,136));
  return [pgc,ra,dec,glon,glat,sgl,sgb,round(vcmb/299792.458,7),distance,dm,edm,vh,vls,vcmb,vpec,spherical(sgl,sgb,distance)];
});
const twoMrs=lines(path.join(RAW,"2mrs-table3.dat.gz")).map(line=>{const id=field(line,1,16),ra=number(field(line,18,26)),dec=number(field(line,28,36)),glon=number(field(line,38,46)),glat=number(field(line,48,56)),cz=number(field(line,174,178)),ecz=number(field(line,180,182));return [id,ra,dec,glon,glat,cz==null?null:round(cz/299792.458,7),cz,ecz,field(line,160,163)||null,field(line,206,233)||null];});
if(cf4Galaxies.length!==55877||cf4Groups.length!==38053||twoMrs.length!==44599)throw new Error(`source count mismatch ${cf4Galaxies.length}/${cf4Groups.length}/${twoMrs.length}`);

const buckets=new Map();
for(const row of twoMrs){if(row[1]==null||row[2]==null)continue;const key=`${Math.floor(row[1]*10)}:${Math.floor((row[2]+90)*10)}`;(buckets.get(key)||buckets.set(key,[]).get(key)).push(row);}
let resolved=0,ambiguous=0;const crossMatches=[];
for(const row of cf4Galaxies){const [pgc,,ra,dec,,,,,vcmb]=row;if(ra==null||dec==null)continue;let candidates=[];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const list=buckets.get(`${Math.floor(ra*10)+dx}:${Math.floor((dec+90)*10)+dy}`)||[];for(const other of list){const cos=Math.max(.05,Math.cos(dec*Math.PI/180)),sep=Math.hypot((ra-other[1])*cos,dec-other[2])*3600;if(sep<=30&&(other[6]==null||Math.abs(vcmb-other[6])<=500))candidates.push([other,sep]);}}
  candidates.sort((a,b)=>a[1]-b[1]);if(candidates.length===1){resolved++;crossMatches.push([pgc,candidates[0][0][0],round(candidates[0][1],3),"RESOLVED"]);}else if(candidates.length>1){ambiguous++;crossMatches.push([pgc,null,round(candidates[0][1],3),"AMBIGUOUS MATCH"]);}
}

const boa=unzipFits("CF4_new_128-z008_BoA.fits"),bor=unzipFits("CF4_new_128-z008_BoR.fits");
const watershedDefinitions=[
  [1,"laniakea","Laniakea",[-62,-8,39],1.9],[2,"apus","Apus",[-125,-23,-31],9.5],[3,"hercules","Hercules",[-39,70,78],3.1],[4,"lepus","Lepus",[-62,-39,-109],8.1],[5,"perseus-pisces","Perseus–Pisces",[47,-23,-31],4.8],[6,"shapley","Shapley",[-141,62,-16],7.9]
];
const watersheds=watershedDefinitions.map(([label,id,name,attractor,volume])=>{const shape=boundaryPoints(boa,label,3);return {id:`pcs:watershed:${id}`,canonicalName:name,aliases:name==="Perseus–Pisces"?["Perseus-Pisces"]:[],objectType:"Supercluster / Watershed Basin",watershedLabel:label,attractorSupergalacticHinvMpc:attractor,volumeMillionHinvMpc3:volume,voxelCount:shape.voxels,boundarySampleSupergalacticHinvMpc:shape.points,sourceEvidence:"Dupuy & Courtois 2023 Table A.1 + CF4 ungrouped BoA FITS",scientificFidelity:"WATERSHED RECONSTRUCTION",reconstructionStatus:"Observation-derived CF4 velocity-field watershed; 7.8125 Mpc/h voxel resolution"};});
const repellerDefinitions=[[1,"sculptor-repeller","Sculptor Repeller",[23,-109,-16],1.3],[2,"bootes-repeller","Boötes Repeller",[-31,125,8],7.8],[3,"dipole-cold-spot-repeller","Dipole / Cold Spot Repeller",[133,-133,62],163]];
const repellers=repellerDefinitions.map(([label,id,name,center,volume])=>{const shape=boundaryPoints(bor,label,4);return {id:`pcs:repeller:${id}`,canonicalName:name,aliases:[],objectType:"Repeller",repellerLabel:label,centerSupergalacticHinvMpc:center,volumeMillionHinvMpc3:volume,voxelCount:shape.voxels,boundarySampleSupergalacticHinvMpc:shape.points,sourceEvidence:"Dupuy & Courtois 2023 Table A.1 + CF4 ungrouped BoR FITS",scientificFidelity:"OBSERVATION-DERIVED RECONSTRUCTION",reconstructionStatus:"Velocity-field repeller; not a physical object"};});

const anchors=[
 {id:"pcs:wall:south-pole",canonicalName:"South Pole Wall",aliases:[],objectType:"Wall / Sheet",context:[-30,-100,-10],sourceEvidence:"Pomarede et al. 2020, DOI 10.3847/1538-4357/ab9952",scientificFidelity:"OBSERVATION-DERIVED RECONSTRUCTION",geometryStatus:"Published CF3 velocity/density reconstruction context; no independent machine-readable wall spine deployed"},
 {id:"pcs:wall:coma-great-wall",canonicalName:"CfA / Coma Great Wall",aliases:["Coma Great Wall","CfA Great Wall"],objectType:"Wall / Sheet",context:[0,70,10],sourceEvidence:"Geller & Huchra 1989, DOI 10.1126/science.246.4932.897",scientificFidelity:"CATALOG-DERIVED",geometryStatus:"Reference anchor only; no validated wall boundary deployed"},
 {id:"pcs:filament:norma-pavo-indus",canonicalName:"Norma–Pavo–Indus structure",aliases:["Norma-Pavo-Indus filament"],objectType:"Filament",context:[-45,-5,-5],sourceEvidence:"Tully et al. 2019 Local Void cosmography, DOI 10.3847/1538-4357/ab2597",scientificFidelity:"OBSERVATION-DERIVED RECONSTRUCTION",geometryStatus:"Published context only; no extrapolated complete filament"},
 {id:"pcs:void:local",canonicalName:"Local Void",aliases:[],objectType:"Void",context:[20,-10,10],sourceEvidence:"Tully et al. 2019, DOI 10.3847/1538-4357/ab2597",scientificFidelity:"OBSERVATION-DERIVED RECONSTRUCTION",geometryStatus:"Underdensity context; not rendered as a spherical hole"},
 {id:"pcs:void:sculptor",canonicalName:"Sculptor Void",aliases:[],objectType:"Void",context:[23,-109,-16],sourceEvidence:"Dupuy & Courtois 2023 + Tully et al. 2019",scientificFidelity:"VOID / FILAMENT RECONSTRUCTION",geometryStatus:"Void context distinct from CF4 repeller basin"},
 {id:"pcs:void:bootes",canonicalName:"Boötes Void",aliases:["Bootes Void"],objectType:"Void",context:[-31,125,8],sourceEvidence:"Dupuy & Courtois 2023",scientificFidelity:"VOID / FILAMENT RECONSTRUCTION",geometryStatus:"Void context distinct from CF4 repeller basin"},
 {id:"pcs:cluster:virgo-local-web",canonicalName:"Virgo Cluster",aliases:["Virgo"],objectType:"Galaxy Cluster",context:[-3,16,-1],sourceEvidence:"Existing accepted PCS Phase 4B reference",scientificFidelity:"CATALOG-DERIVED",geometryStatus:"Reference anchor; Phase 4B scientific record remains authoritative"},
 {id:"pcs:cluster:coma-local-web",canonicalName:"Coma Cluster",aliases:["Abell 1656"],objectType:"Galaxy Cluster",context:[0,70,10],sourceEvidence:"Abell 1656 cross-identification; Shapley basin relationship discussed by Dupuy & Courtois 2023",scientificFidelity:"CATALOG-DERIVED",geometryStatus:"Reference anchor"},
 {id:"pcs:observer:local-group",canonicalName:"Local Group / Milky Way observer",aliases:["Local Group","Milky Way"],objectType:"Galaxy Group",context:[0,0,0],sourceEvidence:"PCS observer reference",scientificFidelity:"REFERENCE ANCHOR",geometryStatus:"Observer reference; existing Local Group data unchanged"}
];

const groupMembers=new Map();for(const row of cf4Galaxies)groupMembers.set(row[1],(groupMembers.get(row[1])||0)+1);
const groupRender=cf4Groups.filter(r=>r[8]<=450&&(hash32(r[0])%5===0||groupMembers.get(r[0])>=5));
const galaxyRender=cf4Galaxies.filter(r=>r[10]<=450&&hash32(r[0])%8===0);
const twoMrsRender=twoMrs.filter(r=>r[6]!=null&&r[6]<=32000&&hash32(r[0])%10===0).map(r=>{const d=r[6]/74.6,sg=spherical(r[3],r[4],d);return [...r,round(d,4),sg];});
const velocityFits=parseFits(fs.readFileSync(path.join(RAW,"CF4gp_new_64-z008_velocity.fits")));
const velocity=[];for(let z=4;z<60;z+=7)for(let y=4;y<60;y+=7)for(let x=4;x<60;x+=7){const base=x+64*(y+64*z),n=64**3;const vector=[velocityFits.values[base],velocityFits.values[n+base],velocityFits.values[2*n+base]].map(v=>round(v*52,2));if(vector.every(Number.isFinite))velocity.push([[round((x+.5)*1000/64-500,4),round((y+.5)*1000/64-500,4),round((z+.5)*1000/64-500,4)],vector]);}

const checksums=Object.fromEntries(fs.readdirSync(RAW).sort().map(name=>[name,sha(path.join(RAW,name))]));
const bundle={schemaVersion:"pcs-local-cosmic-web-v1",generatedAt:RETRIEVED,coordinateFrame:"Supergalactic Cartesian",distanceContracts:{directDistance:"CF4 luminosity distance from source distance modulus",redshift:"Observed source velocity divided by c; stored independently",redshiftContext:"2MRS cz/74.6 representative Hubble-law display coordinate only",watershed:"Mpc/h in source reconstruction grid",velocity:"CF4 grouped reconstruction, source grid values multiplied by published factor 52"},sourceCounts:{cf4Galaxies:cf4Galaxies.length,cf4Groups:cf4Groups.length,twoMrsGalaxies:twoMrs.length,watershedVoxels:boa.values.length,repellerVoxels:bor.values.length},acceptedCounts:{cf4Galaxies:cf4Galaxies.length,cf4Groups:cf4Groups.length,twoMrsGalaxies:twoMrs.filter(r=>r[6]!=null).length},rejectedCounts:{cf4Galaxies:0,cf4Groups:0,twoMrsGalaxies:twoMrs.filter(r=>r[6]==null).length},crossMatch:{resolved,ambiguous,unmatched:cf4Galaxies.length-resolved-ambiguous,records:crossMatches},coverage:{cf4:"Approximately uniform to 8,000 km/s; distant 6dF and SDSS FP patches are anisotropic and less constrained",twoMrs:"Ks≤11.75, |b|≥5° (≥8° toward bulge), 91% sky, 97.6% complete within stated limits",zoneOfAvoidance:"Unfilled; Milky Way extinction and source selection preserved",unknown:"No-data and weakly constrained voxels remain UNKNOWN / UNOBSERVED; no synthetic completion"},watersheds,repellers,anchors,render:{galaxies:galaxyRender,groups:groupRender,twoMrs:twoMrsRender,velocity},relationships:{galaxyToGroup:cf4Galaxies.map(r=>[r[0],r[1]]),structureMembership:"Watershed membership is voxel-derived at runtime; never nearest screen-space marker"},checksums};
fs.writeFileSync(path.join(OUT,"local-cosmic-web.json"),JSON.stringify(bundle)+"\n");
fs.writeFileSync(path.join(OUT,"source-contract.json"),JSON.stringify({schemaVersion:"pcs-source-contract-v1",adapter:"local-cosmic-web-cf4-multisource",sourceFrame:"Supergalactic Cartesian; source ICRS/Galactic retained",sourceEpoch:"J2000 where angular coordinates apply",distanceConvention:bundle.distanceContracts,redshiftConvention:"Observed z/cz distinct from direct distance and peculiar velocity",cosmologyAssumption:"CF4 H0=74.6 km/s/Mpc; watershed units remain Mpc/h; 2MRS display-only coordinate uses H0=74.6",transformVersion:"pcs-local-cosmic-web-v1",sourceChecksums:checksums,qualityStatus:"locally validated; pending human scientific acceptance",knownLimitations:[bundle.coverage.cf4,bundle.coverage.twoMrs,bundle.coverage.zoneOfAvoidance,"CF4 reconstruction resolution is 7.8125 Mpc/h; boundary samples are deterministic surface-voxel samples, not exact physical shells.","Wall and void reference anchors without machine-readable boundaries are not rendered as complete geometry."]},null,2)+"\n");
console.log(JSON.stringify({sourceCounts:bundle.sourceCounts,acceptedCounts:bundle.acceptedCounts,rejectedCounts:bundle.rejectedCounts,crossMatch:{resolved,ambiguous},render:{galaxies:galaxyRender.length,groups:groupRender.length,twoMrs:twoMrsRender.length,velocity:velocity.length},watersheds:watersheds.map(w=>[w.canonicalName,w.voxelCount,w.boundarySampleSupergalacticHinvMpc.length]),repellers:repellers.map(w=>[w.canonicalName,w.voxelCount,w.boundarySampleSupergalacticHinvMpc.length])},null,2));

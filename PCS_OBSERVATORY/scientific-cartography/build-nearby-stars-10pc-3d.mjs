import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const observatory=resolve(here,'..');
const sourcePath=resolve(observatory,'assets/deep-space/nearby-stars/nearby-stars-10pc.json');
const metadataPath=resolve(observatory,'assets/deep-space/nearby-stars/catalog-metadata.json');
const phase1Path=resolve(here,'output/nearby-stars-gcns-10pc-v1/scientific.json');
const phase2Path=resolve(here,'output/nearby-stars-gcns-10pc-mollweide-v1/scientific.json');
const out=resolve(here,'output/nearby-stars-gcns-10pc-icrs-cartesian-v1');
const productId='pcs-cartography:nearby-stars:gcns-10pc:distance-supported-3d:icrs-cartesian:v1';
const canonicalObjectId='gaia:gcns:10pc';
const generatedAt='2026-10-12T00:00:00+08:00';
const sourceReleaseCommit='24c80ce57419f1a0aa84968919fe129edaa28103';
const integrationBaseCommit='2108d9385d47e51df96ddbdb9b53470469878fa4';
const sha256=value=>createHash('sha256').update(value).digest('hex');
const stable=value=>`${JSON.stringify(value,null,2)}\n`;
const finite=value=>Number.isFinite(value);
const round=value=>Number(value.toPrecision(16));
const toCartesian=(raDeg,decDeg,distancePc)=>{const ra=raDeg*Math.PI/180,dec=decDeg*Math.PI/180,c=Math.cos(dec);return [round(distancePc*c*Math.cos(ra)),round(distancePc*c*Math.sin(ra)),round(distancePc*Math.sin(dec))];};

function renderSvg(records,sourceHash,productHash){
  const yaw=-0.72,pitch=0.42,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const projected=records.map(record=>{const [x,y,z]=record.cartesianPc,rx=cy*x-sy*z,rz=sy*x+cy*z,ry=cp*y-sp*rz,depth=sp*y+cp*rz,scale=27;return {...record,sx:800+rx*scale,sy:445-ry*scale,depth};}).sort((a,b)=>a.depth-b.depth);
  const points=projected.map(item=>`<circle cx="${item.sx.toFixed(3)}" cy="${item.sy.toFixed(3)}" r="2.8" data-source-id="${item.sourceId}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" role="img" aria-labelledby="title description">
<title id="title">Nearby Stars 10 pc distance-supported ICRS Cartesian distribution</title>
<description id="description">Static preview of 303 Gaia EDR3 GCNS sources transformed from ICRS right ascension, declination and distance at J2016.0. The web product provides interactive rotation, zoom and source selection.</description>
<rect width="1600" height="900" fill="#071013"/><g stroke="#35515a" stroke-width="1" opacity=".55"><circle cx="800" cy="445" r="270" fill="none"/><line x1="510" y1="445" x2="1090" y2="445"/><line x1="800" y1="155" x2="800" y2="735"/></g>
<g fill="#d9e4e5" opacity=".92">${points}</g><circle cx="800" cy="445" r="5" fill="#e4774f"/>
<g font-family="Menlo" fill="#e5e1d6"><text x="70" y="64" font-size="30" letter-spacing="2">NEARBY STARS · GCNS 10 PC</text><text x="70" y="96" font-size="16" fill="#a7b8b8">DISTANCE-SUPPORTED 3D · ICRS CARTESIAN · J2016.0 · PC</text><text x="70" y="810" font-size="15">303 SOURCE-SUPPORTED POINTS · OBSERVER ORIGIN · INTERACTIVE CAMERA AVAILABLE IN WEB VIEW</text><text x="70" y="838" font-size="13" fill="#a7b8b8">PHYSICAL XYZ ARE DISTINCT FROM DISPLAY PROJECTION; NO MOTION, TRAJECTORY, DENSITY FIELD OR SYNTHETIC GEOMETRY</text><text x="70" y="864" font-size="12" fill="#819294">SOURCE SHA-256 ${sourceHash}</text><text x="900" y="864" font-size="12" fill="#819294">PRODUCT SHA-256 ${productHash}</text></g></svg>\n`;
}

const sourceBytes=await readFile(sourcePath),metadataBytes=await readFile(metadataPath);
const source=JSON.parse(sourceBytes),metadata=JSON.parse(metadataBytes),phase1=JSON.parse(await readFile(phase1Path)),phase2=JSON.parse(await readFile(phase2Path));
if(source.tier!=='10pc'||source.radiusPc!==10||source.records.length!==303)throw Error('GCNS 10 pc source boundary mismatch');
const sourceIds=source.records.map(record=>String(record.source_id));
if(new Set(sourceIds).size!==303)throw Error('GCNS 10 pc source IDs are not unique');
for(const [name,payload] of [['Phase 1',phase1],['Phase 2',phase2]])if(JSON.stringify(sourceIds)!==JSON.stringify(payload.records.map(record=>record.sourceId)))throw Error(`${name} source identity parity mismatch`);
const excluded=source.records.filter(record=>!finite(record.ra)||record.ra<0||record.ra>=360||!finite(record.dec)||record.dec< -90||record.dec>90||!finite(record.distancePc)||record.distancePc<=0||!Array.isArray(record.distanceIntervalPc)||record.distanceIntervalPc.length!==2||record.distanceIntervalPc.some(value=>!finite(value)));
if(excluded.length)throw Error(`GCNS 10 pc admission failed: ${excluded.length} record(s) lack required coordinates or distance`);
const sourceHash=sha256(sourceBytes),metadataHash=sha256(metadataBytes);
const records=source.records.map(record=>({
  sourceId:String(record.source_id),sourceCatalog:record.sourceCatalog,release:record.release,referenceEpoch:record.referenceEpoch,
  spherical:{raDeg:record.ra,decDeg:record.dec,distancePc:record.distancePc,distanceMethod:record.distanceMethod,distanceIntervalPc:record.distanceIntervalPc},
  cartesian:{frame:'ICRS',origin:'Observer / catalog heliocentric origin',units:'pc',xPc:toCartesian(record.ra,record.dec,record.distancePc)[0],yPc:toCartesian(record.ra,record.dec,record.distancePc)[1],zPc:toCartesian(record.ra,record.dec,record.distancePc)[2]},
  angularUncertainty:{raErrorMas:record.ra_error,decErrorMas:record.dec_error,parallaxMas:record.parallax,parallaxErrorMas:record.parallax_error},
  radialVelocityKmS:record.radial_velocity,radialVelocityErrorKmS:record.radial_velocity_error,radialVelocityAvailable:record.radialVelocityAvailable,
  dataStatus:record.dataStatus,uncertaintyNotes:record.uncertaintyNotes,qualityFlags:record.qualityFlags
}));
const scientific={schemaVersion:'pcs-nearby-stars-distance-supported-3d-v1',productId,canonicalObjectId,semanticType:'DISTANCE_SUPPORTED_3D_DISTRIBUTION',scientificFidelity:'OBSERVATION-DERIVED',recordCount:records.length,eligibleRecords:records.length,excludedRecords:0,
  source:{catalog:metadata.catalog,release:metadata.release,queryDate:metadata.queryDate,queryFile:metadata.queryFile,sha256:sourceHash,metadataSha256:metadataHash},
  coordinates:{inputFrame:'ICRS',outputFrame:'ICRS Cartesian',origin:'Observer / catalog heliocentric origin',referenceEpoch:metadata.referenceEpoch,angularUnits:'degrees',distanceUnits:'pc',cartesianUnits:'pc',distanceMethod:metadata.distanceMethod},
  transformation:{raDecComputationUnits:'radians',equations:['X = d cos(Dec) cos(RA)','Y = d cos(Dec) sin(RA)','Z = d sin(Dec)'],canonicalSphericalValues:'Preserved unchanged in records[].spherical',derivedValues:'Stored separately in records[].cartesian',displayPolicy:'Camera rotation, perspective and canvas pixels are display-only and never written to physical XYZ.'},
  uncertaintyPolicy:'Catalog distance method, distance interval, angular/parallax errors, quality flags, uncertainty notes and null fields are preserved. Derived XYZ are point estimates from the admitted distance estimate and do not imply greater precision.',
  nullPolicy:'Source nulls remain JSON null. Missing radial velocity is not zero and is not used to derive position.',
  limitations:['The 303 records are the bounded deployed GCNS 10 pc snapshot, not a claim of a complete stellar census.','XYZ are deterministic transforms of catalog-epoch RA, Dec and admitted distance estimates; they are not independent position measurements.','Distance and angular uncertainties are preserved as metadata but are not rendered as uncertainty volumes.','No proper-motion propagation, velocity completion, trajectory, interpolation, density field, synthetic filler or representative Milky Way geometry is provided.'],records};
const scientificBytes=stable(scientific),productHash=sha256(scientificBytes);
const render={schemaVersion:'pcs-cartography-interactive-3d-render-v1',productId,physicalCoordinates:{frame:'ICRS Cartesian',origin:scientific.coordinates.origin,units:'pc'},displayCoordinates:{type:'Interactive perspective camera',initialYawRad:-0.72,initialPitchRad:0.42,initialZoom:1,policy:scientific.transformation.displayPolicy},records:records.map(record=>({sourceId:record.sourceId,cartesianPc:[record.cartesian.xPc,record.cartesian.yPc,record.cartesian.zPc]}))};
const svg=renderSvg(render.records,sourceHash,productHash);
const product={schemaVersion:'pcs-scientific-cartography-product-v1',productId,productType:'DISTANCE_SUPPORTED_3D_DISTRIBUTION',productMode:'INTERACTIVE_3D',title:'Nearby Stars — GCNS 10 pc Distance-Supported 3D Distribution',canonicalObjectId,physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',epoch:'J2016.0',epochMode:'SOURCE_CATALOG_EPOCH',coordinateFrame:'ICRS Cartesian',projection:'Interactive perspective camera; physical XYZ remain ICRS Cartesian',units:'pc',scientificFidelity:'OBSERVATION-DERIVED',recordCount:303,sourceDatasets:['ESA Gaia Archive · Gaia EDR3 / GCNS v1'],sourceVersion:'Gaia EDR3 / GCNS v1',sourceSha256:sourceHash,scientificPayloadSha256:productHash,generatedAt,sourceReleaseCommit,integrationBaseCommit,transformations:scientific.transformation.equations,knownLimitations:scientific.limitations};
const provenance={schemaVersion:'pcs-cartography-provenance-v1',productId,source:{catalog:metadata.catalog,archiveTable:'external.gaiaedr3_gcns_main_1',release:metadata.release,queryDate:metadata.queryDate,queryFile:metadata.queryFile,sourcePath:'assets/deep-space/nearby-stars/nearby-stars-10pc.json',sourceSha256:sourceHash,metadataSha256:metadataHash,citation:'Gaia Collaboration, Smart et al. 2021, A&A 649, A6',doi:'10.1051/0004-6361/202039498'},classification:'OBSERVATION-DERIVED',transform:'ICRS RA/Dec/distance → deterministic ICRS Cartesian XYZ in pc; canonical spherical values unchanged; camera projection display-only',uncertaintyHandling:scientific.uncertaintyPolicy,nullSemantics:scientific.nullPolicy,generatedBy:'PCS — Planetary Common State',studio:'URANUS A STUDIO'};

await mkdir(out,{recursive:true});
for(const [file,value] of [['scientific.json',scientificBytes],['render.json',stable(render)],['product.json',stable(product)],['provenance.json',stable(provenance)],['plate.svg',svg]])await writeFile(resolve(out,file),value);
execFileSync('magick',['-font','/System/Library/Fonts/Menlo.ttc',resolve(out,'plate.svg'),'-strip','-define','png:exclude-chunks=date,time',resolve(out,'plate.png')]);
const csv=['source_id,ra_deg,dec_deg,distance_pc,x_pc,y_pc,z_pc,distance_method,distance_low_pc,distance_high_pc,radial_velocity_km_s',...records.map(record=>[record.sourceId,record.spherical.raDeg,record.spherical.decDeg,record.spherical.distancePc,record.cartesian.xPc,record.cartesian.yPc,record.cartesian.zPc,`"${record.spherical.distanceMethod.replaceAll('"','""')}"`,...record.spherical.distanceIntervalPc,record.radialVelocityKmS??''].join(','))].join('\n')+'\n';
await writeFile(resolve(out,'data.csv'),csv);
const files=['scientific.json','render.json','product.json','provenance.json','plate.svg','plate.png','data.csv'],checksums={};
for(const file of files){const bytes=await readFile(resolve(out,file));checksums[file]={bytes:bytes.length,sha256:sha256(bytes)};}
const manifest={schemaVersion:'pcs-cartography-manifest-v1',productId,canonicalObjectId,recordCount:303,eligibleRecords:303,excludedRecords:0,sourceSha256:sourceHash,productHash,outputFiles:files,checksums};
await writeFile(resolve(out,'manifest.json'),stable(manifest));
const base='output/nearby-stars-gcns-10pc-icrs-cartesian-v1';
const registry={schemaVersion:'pcs-cartography-extension-registry-v1',generatedAt,objects:[{canonicalObjectId,canonicalName:'Gaia GCNS stars within 10 pc',aliases:['Nearby Stars 10 pc','GCNS 10 pc'],physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',capabilityStatus:'TRACK_B_PHASE_3'}],products:[{canonicalObjectId,productId,productType:'DISTANCE_SUPPORTED_3D_DISTRIBUTION',title:product.title,physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',epoch:'J2016.0',epochMode:'SOURCE_CATALOG_EPOCH',coordinateFrame:'ICRS Cartesian',units:'pc',scientificFidelity:'OBSERVATION-DERIVED',sourceDatasets:product.sourceDatasets,viewCount:1,interactive3d:true,interactiveDataPath:`${base}/render.json`,legendText:'303 source-supported points. X/Y/Z are ICRS Cartesian parsecs; orange origin marks the observer. Drag rotates, wheel or controls zoom, and selecting a point reveals source identity.',limitationsSummary:'Catalog-epoch point estimates only. Camera projection is display-only; no uncertainty volume, motion, trajectory, interpolation, density field or synthetic geometry.',availableFormats:['SVG','PNG','JSON','CSV'],previewPath:`${base}/plate.png`,files:{SVG:`${base}/plate.svg`,PNG:`${base}/plate.png`,JSON:`${base}/scientific.json`,CSV:`${base}/data.csv`},manifestPath:`${base}/manifest.json`,provenancePath:`${base}/provenance.json`} ]};
await writeFile(resolve(out,'registry.json'),stable(registry));
console.log(JSON.stringify({productId,eligibleRecords:303,excludedRecords:0,sourceHash,productHash,outputs:files.length+2},null,2));

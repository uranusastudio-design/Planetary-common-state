import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const observatory=resolve(here,'..');
const sourcePath=resolve(observatory,'assets/deep-space/nearby-stars/nearby-stars-10pc.json');
const metadataPath=resolve(observatory,'assets/deep-space/nearby-stars/catalog-metadata.json');
const out=resolve(here,'output/nearby-stars-gcns-10pc-v1');
const productId='pcs-cartography:nearby-stars:gcns-10pc:catalog-position:v1';
const canonicalObjectId='gaia:gcns:10pc';
const generatedAt='2026-10-12T00:00:00+08:00';
const sourceReleaseCommit='24c80ce57419f1a0aa84968919fe129edaa28103';
const integrationBaseCommit='a0e2481d7b506aa4516aa009e591513a83b4b7b4';
const sha256=value=>createHash('sha256').update(value).digest('hex');
const stable=value=>`${JSON.stringify(value,null,2)}\n`;
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const round=value=>Number(value.toFixed(6));

function hammer(raDeg,decDeg){
  const lambda=((((raDeg-180)+180)%360+360)%360-180)*Math.PI/180;
  const phi=decDeg*Math.PI/180;
  const denominator=Math.sqrt(1+Math.cos(phi)*Math.cos(lambda/2));
  const x=2*Math.SQRT2*Math.cos(phi)*Math.sin(lambda/2)/denominator;
  const y=Math.SQRT2*Math.sin(phi)/denominator;
  return {x:round(120+(x+2*Math.SQRT2)/(4*Math.SQRT2)*1360),y:round(140+(Math.SQRT2-y)/(2*Math.SQRT2)*620)};
}

function pathForLongitude(raDeg){
  const points=[];
  for(let dec=-90;dec<=90;dec+=3){const point=hammer(raDeg,dec);points.push(`${point.x},${point.y}`);}
  return points.join(' ');
}
function pathForLatitude(decDeg){
  const points=[];
  for(let ra=0;ra<=360;ra+=3){const point=hammer(ra===360?359.999999:ra,decDeg);points.push(`${point.x},${point.y}`);}
  return points.join(' ');
}
function color(distancePc){
  if(distancePc<=4)return '#f4c66f';
  if(distancePc<=7)return '#91cbd1';
  return '#d9dce1';
}
function renderSvg(records,renderRecords,sourceHash,productHash){
  const longitudeGrid=[0,60,120,180,240,300].map(ra=>`<polyline points="${pathForLongitude(ra)}"/>`).join('');
  const latitudeGrid=[-60,-30,0,30,60].map(dec=>`<polyline points="${pathForLatitude(dec)}"/>`).join('');
  const stars=renderRecords.map((item,index)=>`<circle data-source-id="${esc(item.sourceId)}" cx="${item.display.x}" cy="${item.display.y}" r="${records[index].distancePc<=4?3.2:2.25}" fill="${color(records[index].distancePc)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" role="img" aria-labelledby="title description">
<title id="title">Nearby Stars 10 pc GCNS catalog-position plate</title>
<description id="description">Hammer projection of exactly 303 Gaia EDR3 GCNS catalog positions at reference epoch J2016.0. Display coordinates are derived screen positions and are not scientific coordinates.</description>
<rect width="1600" height="900" fill="#071013"/>
<g fill="none" stroke="#35515a" stroke-width="1" opacity="0.62">${longitudeGrid}${latitudeGrid}</g>
<g fill="none" stroke="#8cb2bb" stroke-width="1.3"><ellipse cx="800" cy="450" rx="680" ry="310"/></g>
<g>${stars}</g>
<g font-family="Menlo" fill="#e5e1d6">
<text x="70" y="64" font-size="30" letter-spacing="2">NEARBY STARS · GCNS 10 PC</text>
<text x="70" y="96" font-size="16" fill="#a7b8b8">CATALOG POSITION PLATE · ICRS · J2016.0 · HAMMER PROJECTION</text>
<text x="70" y="802" font-size="15">303 CANONICAL SOURCES · DISTANCE ≤ 10 PC · UNOBSERVED STARS ARE NOT FILLED</text>
<text x="70" y="830" font-size="13" fill="#a7b8b8">COLOR: ≤4 PC GOLD · 4–7 PC CYAN · 7–10 PC WHITE · COLOR ENCODES CATALOG DISTANCE ONLY</text>
<text x="70" y="856" font-size="12" fill="#819294">SOURCE SHA-256 ${sourceHash}</text>
<text x="900" y="856" font-size="12" fill="#819294">PRODUCT SHA-256 ${productHash}</text>
<text x="1450" y="438" font-size="13" text-anchor="end">RA 0° / 360°</text><text x="815" y="790" font-size="13">RA 180°</text>
</g></svg>\n`;
}

const sourceBytes=await readFile(sourcePath);
const metadataBytes=await readFile(metadataPath);
const source=JSON.parse(sourceBytes);
const metadata=JSON.parse(metadataBytes);
if(source.tier!=='10pc'||source.radiusPc!==10||source.records.length!==303)throw Error('GCNS 10 pc source boundary mismatch');
const sourceIds=source.records.map(record=>String(record.source_id));
if(new Set(sourceIds).size!==303)throw Error('GCNS 10 pc source IDs are not unique');
if(source.records.some(record=>!Number.isFinite(record.ra)||!Number.isFinite(record.dec)||!Number.isFinite(record.distancePc)||record.distancePc>10))throw Error('GCNS 10 pc source coordinate or distance mismatch');
const sourceHash=sha256(sourceBytes);
const metadataHash=sha256(metadataBytes);
const scientificRecords=source.records.map(record=>({
  sourceId:String(record.source_id),
  sourceCatalog:record.sourceCatalog,
  release:record.release,
  referenceEpoch:record.referenceEpoch,
  raDeg:record.ra,
  decDeg:record.dec,
  distancePc:record.distancePc,
  distanceIntervalPc:record.distanceIntervalPc,
  raErrorMas:record.ra_error,
  decErrorMas:record.dec_error,
  parallaxMas:record.parallax,
  parallaxErrorMas:record.parallax_error,
  properMotionRaMasYr:record.pmra,
  properMotionRaErrorMasYr:record.pmra_error,
  properMotionDecMasYr:record.pmdec,
  properMotionDecErrorMasYr:record.pmdec_error,
  radialVelocityKmS:record.radial_velocity,
  radialVelocityErrorKmS:record.radial_velocity_error,
  radialVelocityAvailable:record.radialVelocityAvailable,
  qualityFlags:record.qualityFlags,
  dataStatus:record.dataStatus,
  uncertaintyNotes:record.uncertaintyNotes
}));
const scientific={
  schemaVersion:'pcs-nearby-stars-catalog-position-v1',productId,canonicalObjectId,
  semanticType:'CATALOG_POSITION_SET',scientificFidelity:'OBSERVED / CATALOG',recordCount:303,
  source:{catalog:metadata.catalog,release:metadata.release,queryDate:metadata.queryDate,queryFile:metadata.queryFile,sha256:sourceHash,metadataSha256:metadataHash},
  coordinates:{nativeFrame:'ICRS',referenceEpoch:metadata.referenceEpoch,angularUnits:'degrees',distanceUnits:'pc',distanceMethod:metadata.distanceMethod},
  selection:{tier:source.tier,radiusPc:source.radiusPc,magnitudeLimit:source.magnitudeLimit,maxObjects:source.maxObjects,qualityFilters:metadata.qualityFilters,excludedCounts:metadata.excludedCounts['10pc']},
  nullPolicy:'Source nulls remain JSON null. Missing radial velocity is not zero and is not used by this static position product.',
  limitations:['The 303 records are the bounded deployed GCNS 10 pc snapshot, not a claim of a complete stellar census.','Sky density reflects the GCNS selection and quality criteria.','This product is catalog-epoch position only: no temporal propagation, trajectory, interpolation, synthetic completion, or field is provided.'],
  records:scientificRecords
};
const scientificBytes=stable(scientific);
const productHash=sha256(scientificBytes);
const renderRecords=source.records.map(record=>({sourceId:String(record.source_id),display:hammer(record.ra,record.dec),catalogPosition:{raDeg:record.ra,decDeg:record.dec,distancePc:record.distancePc}}));
const render={schemaVersion:'pcs-cartography-render-map-v1',productId,projection:{name:'Hammer',inputFrame:'ICRS',centralMeridianDeg:180,viewBox:[0,0,1600,900],plotBounds:{left:120,right:1480,top:140,bottom:760}},displayCoordinatePolicy:'SVG viewBox pixels are derived display coordinates only. They are not catalog coordinates and must not be written back to canonical data.',records:renderRecords};
const renderBytes=stable(render);
const svg=renderSvg(source.records,renderRecords,sourceHash,productHash);
const product={schemaVersion:'pcs-scientific-cartography-product-v1',productId,productType:'CATALOG_POSITION_PLATE',productMode:'SCIENTIFIC_PLATE',title:'Nearby Stars — GCNS 10 pc Catalog Positions',canonicalObjectId,physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',epoch:'J2016.0',epochMode:'SOURCE_CATALOG_EPOCH',coordinateFrame:'ICRS',projection:'Hammer · central meridian RA 180°',units:'degrees; pc',scientificFidelity:'OBSERVED / CATALOG',recordCount:303,sourceDatasets:['ESA Gaia Archive · Gaia EDR3 / GCNS v1'],sourceVersion:'Gaia EDR3 / GCNS v1',sourceSha256:sourceHash,scientificPayloadSha256:productHash,generatedAt,sourceReleaseCommit,integrationBaseCommit,transformations:['Canonical RA/Dec are read without mutation.','Hammer projection derives SVG display coordinates in a separate render payload.','Distance is used only for the documented three-bin visual encoding.'],knownLimitations:scientific.limitations};
const provenance={schemaVersion:'pcs-cartography-provenance-v1',productId,source:{catalog:metadata.catalog,archiveTable:'external.gaiaedr3_gcns_main_1',release:metadata.release,queryDate:metadata.queryDate,queryFile:metadata.queryFile,sourcePath:'assets/deep-space/nearby-stars/nearby-stars-10pc.json',sourceSha256:sourceHash,metadataSha256:metadataHash,citation:'Gaia Collaboration, Smart et al. 2021, A&A 649, A6',doi:'10.1051/0004-6361/202039498'},classification:'OBSERVED / CATALOG',transform:'ICRS RA/Dec → deterministic Hammer display projection; canonical values unchanged',nullSemantics:scientific.nullPolicy,generatedBy:'PCS — Planetary Common State',studio:'URANUS A STUDIO'};

await mkdir(out,{recursive:true});
await writeFile(resolve(out,'scientific.json'),scientificBytes);
await writeFile(resolve(out,'render.json'),renderBytes);
await writeFile(resolve(out,'product.json'),stable(product));
await writeFile(resolve(out,'provenance.json'),stable(provenance));
await writeFile(resolve(out,'plate.svg'),svg);
execFileSync('magick',['-font','/System/Library/Fonts/Menlo.ttc',resolve(out,'plate.svg'),'-strip','-define','png:exclude-chunks=date,time',resolve(out,'plate.png')]);
const files=['scientific.json','render.json','product.json','provenance.json','plate.svg','plate.png'];
const checksums={};
for(const file of files){const bytes=await readFile(resolve(out,file));checksums[file]={bytes:bytes.length,sha256:sha256(bytes)};}
const manifest={schemaVersion:'pcs-cartography-manifest-v1',productId,canonicalObjectId,recordCount:303,sourceSha256:sourceHash,productHash,outputFiles:files,checksums};
await writeFile(resolve(out,'manifest.json'),stable(manifest));
const registry={schemaVersion:'pcs-cartography-extension-registry-v1',generatedAt,objects:[{canonicalObjectId,canonicalName:'Gaia GCNS stars within 10 pc',aliases:['Nearby Stars 10 pc','GCNS 10 pc'],physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',capabilityStatus:'TRACK_B_PHASE_1'}],products:[{canonicalObjectId,productId,productType:'CATALOG_POSITION_PLATE',title:product.title,physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',epoch:'J2016.0',epochMode:'SOURCE_CATALOG_EPOCH',coordinateFrame:'ICRS',units:'degrees; pc',scientificFidelity:'OBSERVED / CATALOG',sourceDatasets:product.sourceDatasets,viewCount:1,availableFormats:['SVG','PNG','JSON'],previewPath:'output/nearby-stars-gcns-10pc-v1/plate.png',files:{SVG:'output/nearby-stars-gcns-10pc-v1/plate.svg',PNG:'output/nearby-stars-gcns-10pc-v1/plate.png',JSON:'output/nearby-stars-gcns-10pc-v1/scientific.json'},manifestPath:'output/nearby-stars-gcns-10pc-v1/manifest.json',provenancePath:'output/nearby-stars-gcns-10pc-v1/provenance.json'}]};
await writeFile(resolve(out,'registry.json'),stable(registry));
console.log(JSON.stringify({productId,records:303,sourceHash,productHash,outputs:files.length+2},null,2));

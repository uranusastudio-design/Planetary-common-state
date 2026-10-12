import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mollweideDisplay} from './mollweide-projection.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const observatory=resolve(here,'..');
const sourcePath=resolve(observatory,'assets/deep-space/nearby-stars/nearby-stars-10pc.json');
const metadataPath=resolve(observatory,'assets/deep-space/nearby-stars/catalog-metadata.json');
const phase1Path=resolve(here,'output/nearby-stars-gcns-10pc-v1/scientific.json');
const out=resolve(here,'output/nearby-stars-gcns-10pc-mollweide-v1');
const productId='pcs-cartography:nearby-stars:gcns-10pc:sky-distribution:mollweide:v1';
const canonicalObjectId='gaia:gcns:10pc';
const generatedAt='2026-10-12T00:00:00+08:00';
const sourceReleaseCommit='24c80ce57419f1a0aa84968919fe129edaa28103';
const integrationBaseCommit='db422893bdbd1ba9fe7274f94dbbba5f53802fb3';
const centralMeridianDeg=180;
const plot={left:120,right:1480,top:140,bottom:760};
const sha256=value=>createHash('sha256').update(value).digest('hex');
const stable=value=>`${JSON.stringify(value,null,2)}\n`;
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function pointsForLongitude(raDeg){
  const points=[];
  for(let dec=-90;dec<=90;dec+=2)points.push(mollweideDisplay(raDeg,dec,{centralMeridianDeg,...plot}));
  return points.map(point=>`${point.x},${point.y}`).join(' ');
}
function pointsForLatitude(decDeg){
  const points=[];
  for(let offset=-180;offset<=180;offset+=2){
    const ra=((centralMeridianDeg-offset)%360+360)%360;
    points.push(mollweideDisplay(ra,decDeg,{centralMeridianDeg,...plot}));
  }
  return points.map(point=>`${point.x},${point.y}`).join(' ');
}
function renderSvg(renderRecords,sourceHash,productHash){
  const longitudeGrid=[0,60,120,180,240,300].map(ra=>`<polyline points="${pointsForLongitude(ra)}"/>`).join('');
  const latitudeGrid=[-60,-30,0,30,60].map(dec=>`<polyline points="${pointsForLatitude(dec)}"/>`).join('');
  const stars=renderRecords.map(item=>`<circle data-source-id="${esc(item.sourceId)}" cx="${item.display.x}" cy="${item.display.y}" r="2.5"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" role="img" aria-labelledby="title description">
<title id="title">Nearby Stars 10 pc GCNS sky distribution map</title>
<description id="description">Full-sky Mollweide projection of exactly 303 Gaia EDR3 GCNS right ascension and declination positions at reference epoch J2016.0. This map shows two-dimensional angular distribution, not three-dimensional physical separation.</description>
<rect width="1600" height="900" fill="#071013"/>
<g fill="none" stroke="#35515a" stroke-width="1" opacity="0.62">${longitudeGrid}${latitudeGrid}</g>
<ellipse cx="800" cy="450" rx="680" ry="310" fill="none" stroke="#8cb2bb" stroke-width="1.3"/>
<g fill="#d9e4e5" opacity="0.9">${stars}</g>
<g font-family="Menlo" fill="#e5e1d6">
<text x="70" y="64" font-size="30" letter-spacing="2">NEARBY STARS · GCNS 10 PC</text>
<text x="70" y="96" font-size="16" fill="#a7b8b8">SKY DISTRIBUTION MAP · ICRS · J2016.0 · MOLLWEIDE · RA 180° CENTRAL</text>
<text x="800" y="126" font-size="13" text-anchor="middle">DECLINATION +90°</text><text x="800" y="786" font-size="13" text-anchor="middle">DECLINATION −90°</text>
<text x="126" y="448" font-size="13">RA 360°</text><text x="800" y="448" font-size="13" text-anchor="middle">RA 180°</text><text x="1474" y="448" font-size="13" text-anchor="end">RA 0°</text>
<text x="70" y="812" font-size="15">303 CANONICAL SOURCES · EQUAL GLYPHS · RA INCREASES LEFT · ANGULAR DISTRIBUTION ONLY</text>
<text x="70" y="838" font-size="13" fill="#a7b8b8">DISTANCE (PC), UNCERTAINTY, AND SOURCE NULLS REMAIN IN JSON; DISTANCE IS NOT ENCODED IN THIS MAP</text>
<text x="70" y="864" font-size="12" fill="#819294">SOURCE SHA-256 ${sourceHash}</text>
<text x="900" y="864" font-size="12" fill="#819294">PRODUCT SHA-256 ${productHash}</text>
</g></svg>\n`;
}

const sourceBytes=await readFile(sourcePath);
const metadataBytes=await readFile(metadataPath);
const source=JSON.parse(sourceBytes);
const metadata=JSON.parse(metadataBytes);
const phase1=JSON.parse(await readFile(phase1Path));
if(source.tier!=='10pc'||source.radiusPc!==10||source.records.length!==303)throw Error('GCNS 10 pc source boundary mismatch');
const sourceIds=source.records.map(record=>String(record.source_id));
if(new Set(sourceIds).size!==303)throw Error('GCNS 10 pc source IDs are not unique');
if(JSON.stringify(sourceIds)!==JSON.stringify(phase1.records.map(record=>record.sourceId)))throw Error('Phase 1 source identity parity mismatch');
if(source.records.some(record=>!Number.isFinite(record.ra)||!Number.isFinite(record.dec)||record.ra<0||record.ra>=360||record.dec< -90||record.dec>90))throw Error('GCNS sky coordinate mismatch');
const sourceHash=sha256(sourceBytes),metadataHash=sha256(metadataBytes);
const scientificRecords=source.records.map(record=>({
  sourceId:String(record.source_id),sourceCatalog:record.sourceCatalog,release:record.release,referenceEpoch:record.referenceEpoch,
  raDeg:record.ra,decDeg:record.dec,distancePc:record.distancePc,distanceIntervalPc:record.distanceIntervalPc,
  raErrorMas:record.ra_error,decErrorMas:record.dec_error,parallaxMas:record.parallax,parallaxErrorMas:record.parallax_error,
  properMotionRaMasYr:record.pmra,properMotionRaErrorMasYr:record.pmra_error,properMotionDecMasYr:record.pmdec,properMotionDecErrorMasYr:record.pmdec_error,
  radialVelocityKmS:record.radial_velocity,radialVelocityErrorKmS:record.radial_velocity_error,radialVelocityAvailable:record.radialVelocityAvailable,
  qualityFlags:record.qualityFlags,dataStatus:record.dataStatus,uncertaintyNotes:record.uncertaintyNotes
}));
const scientific={
  schemaVersion:'pcs-nearby-stars-sky-distribution-v1',productId,canonicalObjectId,semanticType:'ANGULAR_SKY_DISTRIBUTION',scientificFidelity:'OBSERVED / CATALOG',recordCount:303,
  source:{catalog:metadata.catalog,release:metadata.release,queryDate:metadata.queryDate,queryFile:metadata.queryFile,sha256:sourceHash,metadataSha256:metadataHash},
  coordinates:{nativeFrame:'ICRS',referenceEpoch:metadata.referenceEpoch,angularUnits:'degrees',distanceUnits:'pc',distanceMethod:metadata.distanceMethod},
  projection:{name:'Mollweide',centralMeridianDeg,longitudeConvention:'Right ascension in degrees, wrapped at RA 0°/360°.',handedness:'Astronomical sky-map convention: RA increases from right to left.',transform:'lambda = wrap(centralMeridian - RA); solve 2 theta + sin(2 theta) = pi sin(dec); x = 2 sqrt(2) lambda cos(theta) / pi; y = sqrt(2) sin(theta).'},
  selection:{tier:source.tier,radiusPc:source.radiusPc,magnitudeLimit:source.magnitudeLimit,maxObjects:source.maxObjects,qualityFilters:metadata.qualityFilters,excludedCounts:metadata.excludedCounts['10pc']},
  nullPolicy:'Source nulls remain JSON null. Missing radial velocity is not zero and is not used by this angular map.',
  limitations:['This is a two-dimensional angular distribution of catalog RA/Dec, not a physical three-dimensional distance map.','The 303 records are the bounded deployed GCNS 10 pc snapshot, not a claim of a complete stellar census.','Sky density reflects the GCNS selection and quality criteria; unobserved or excluded stars are not filled.','This product is catalog-epoch position only: no proper-motion propagation, trajectory, interpolation, synthetic completion, or field is provided.'],
  records:scientificRecords
};
const scientificBytes=stable(scientific),productHash=sha256(scientificBytes);
const renderRecords=source.records.map(record=>({sourceId:String(record.source_id),display:mollweideDisplay(record.ra,record.dec,{centralMeridianDeg,...plot}),catalogPosition:{raDeg:record.ra,decDeg:record.dec}}));
const render={schemaVersion:'pcs-cartography-render-map-v1',productId,projection:{name:'Mollweide',inputFrame:'ICRS',centralMeridianDeg,longitudeConvention:'RA increases left; wrap discontinuity at RA 0°/360°.',viewBox:[0,0,1600,900],plotBounds:plot},displayCoordinatePolicy:'SVG viewBox pixels are derived display coordinates only. They are not catalog coordinates and must not be written back to canonical data.',records:renderRecords};
const svg=renderSvg(renderRecords,sourceHash,productHash);
const product={schemaVersion:'pcs-scientific-cartography-product-v1',productId,productType:'SKY_DISTRIBUTION_MAP',productMode:'SCIENTIFIC_PLATE',title:'Nearby Stars — GCNS 10 pc Sky Distribution',canonicalObjectId,physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',epoch:'J2016.0',epochMode:'SOURCE_CATALOG_EPOCH',coordinateFrame:'ICRS',projection:'Mollweide · central meridian RA 180° · RA increases left',units:'RA/Dec degrees; distance metadata pc',scientificFidelity:'OBSERVED / CATALOG',recordCount:303,sourceDatasets:['ESA Gaia Archive · Gaia EDR3 / GCNS v1'],sourceVersion:'Gaia EDR3 / GCNS v1',sourceSha256:sourceHash,scientificPayloadSha256:productHash,generatedAt,sourceReleaseCommit,integrationBaseCommit,transformations:['Canonical RA/Dec are read without mutation.','RA is wrapped at 0°/360° around central meridian 180° and transformed by the documented Mollweide equations.','All star glyphs are equal; physical distance is preserved in JSON but is not encoded in the 2D map.'],knownLimitations:scientific.limitations};
const provenance={schemaVersion:'pcs-cartography-provenance-v1',productId,source:{catalog:metadata.catalog,archiveTable:'external.gaiaedr3_gcns_main_1',release:metadata.release,queryDate:metadata.queryDate,queryFile:metadata.queryFile,sourcePath:'assets/deep-space/nearby-stars/nearby-stars-10pc.json',sourceSha256:sourceHash,metadataSha256:metadataHash,citation:'Gaia Collaboration, Smart et al. 2021, A&A 649, A6',doi:'10.1051/0004-6361/202039498'},classification:'OBSERVED / CATALOG',transform:'ICRS RA/Dec → deterministic full-sky Mollweide display projection; canonical values unchanged',nullSemantics:scientific.nullPolicy,generatedBy:'PCS — Planetary Common State',studio:'URANUS A STUDIO'};

await mkdir(out,{recursive:true});
await writeFile(resolve(out,'scientific.json'),scientificBytes);await writeFile(resolve(out,'render.json'),stable(render));await writeFile(resolve(out,'product.json'),stable(product));await writeFile(resolve(out,'provenance.json'),stable(provenance));await writeFile(resolve(out,'plate.svg'),svg);
execFileSync('magick',['-font','/System/Library/Fonts/Menlo.ttc',resolve(out,'plate.svg'),'-strip','-define','png:exclude-chunks=date,time',resolve(out,'plate.png')]);
const files=['scientific.json','render.json','product.json','provenance.json','plate.svg','plate.png'],checksums={};
for(const file of files){const bytes=await readFile(resolve(out,file));checksums[file]={bytes:bytes.length,sha256:sha256(bytes)};}
const manifest={schemaVersion:'pcs-cartography-manifest-v1',productId,canonicalObjectId,recordCount:303,sourceSha256:sourceHash,productHash,outputFiles:files,checksums};
await writeFile(resolve(out,'manifest.json'),stable(manifest));
const registry={schemaVersion:'pcs-cartography-extension-registry-v1',generatedAt,objects:[{canonicalObjectId,canonicalName:'Gaia GCNS stars within 10 pc',aliases:['Nearby Stars 10 pc','GCNS 10 pc'],physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',capabilityStatus:'TRACK_B_PHASE_2'}],products:[{canonicalObjectId,productId,productType:'SKY_DISTRIBUTION_MAP',title:product.title,physicalScale:'STELLAR_NEIGHBORHOOD',objectClass:'STAR',epoch:'J2016.0',epochMode:'SOURCE_CATALOG_EPOCH',coordinateFrame:'ICRS',units:product.units,scientificFidelity:'OBSERVED / CATALOG',sourceDatasets:product.sourceDatasets,viewCount:1,legendText:'Each equal-size marker is one of 303 canonical GCNS sources. Physical distance is preserved in JSON but is not encoded in this map.',limitationsSummary:'2D angular RA/Dec distribution only. The bounded GCNS snapshot is not a complete stellar census; excluded or unobserved stars are not filled, and no proper-motion propagation is applied.',availableFormats:['SVG','PNG','JSON'],previewPath:'output/nearby-stars-gcns-10pc-mollweide-v1/plate.png',files:{SVG:'output/nearby-stars-gcns-10pc-mollweide-v1/plate.svg',PNG:'output/nearby-stars-gcns-10pc-mollweide-v1/plate.png',JSON:'output/nearby-stars-gcns-10pc-mollweide-v1/scientific.json'},manifestPath:'output/nearby-stars-gcns-10pc-mollweide-v1/manifest.json',provenancePath:'output/nearby-stars-gcns-10pc-mollweide-v1/provenance.json'}]};
await writeFile(resolve(out,'registry.json'),stable(registry));
console.log(JSON.stringify({productId,records:303,sourceHash,productHash,outputs:files.length+2},null,2));

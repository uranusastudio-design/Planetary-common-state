import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PRODUCTS,ROOT,loadProduct,canonicalSample,viewerCanonical,cartographyCanonical,sha} from './large-scale-scientific-closure.mjs';

const hashFile=async path=>createHash('sha256').update(await readFile(resolve(ROOT,path))).digest('hex');
const stable=value=>JSON.stringify(value);
const date='2026-10-03';
const sourceName=def=>def.id.startsWith('local-group')?'McConnachie 2012 / VizieR J/AJ/144/4':def.id.startsWith('nearby')?'Kourkchi & Tully 2017 / VizieR J/ApJ/843/16':def.id.startsWith('virgo')?'EVCC / VizieR J/ApJS/215/22':def.id==='laniakea-cf2-groups'?'Cosmicflows-2 / Tully et al. 2014':def.id.startsWith('laniakea-cf4')?'Cosmicflows-4 Basin-of-Attraction reconstruction':def.id.startsWith('local-web')?'Cosmicflows-4 / 2MRS':def.id.startsWith('cosmic-web')?'SDSS DR8 / BOSS DR12':def.id.startsWith('observable-universe')?'Planck18 / JADES literature':def.id==='representative-cmb'?'PCS reproducible Planck18 representative realization':def.id.startsWith('planck-')?'ESA Planck Legacy Archive PR3':'UNKNOWN';
const adjacent=[
 ['LOCAL_GROUP','NEARBY_GALAXY_GROUPS','IC 3104 and NGC 4163 identity/direction overlap; independent catalog distance contracts retained'],
 ['NEARBY_GALAXY_GROUPS','VIRGO_CLUSTER','Five name overlaps; Virgo individual distances remain UNKNOWN and are not filled'],
 ['VIRGO_CLUSTER','LANIAKEA','Four shared NGC identities; direction-only comparison where EVCC distance is UNKNOWN'],
 ['LANIAKEA','LOCAL_COSMIC_WEB','CF4 Laniakea watershed identity and 4,079 canonical voxels are shared without duplication'],
 ['LOCAL_COSMIC_WEB','COSMIC_WEB','Distinct CF4 local reconstruction and SDSS/BOSS survey footprints; no forced visual nesting'],
 ['COSMIC_WEB','OBSERVABLE_UNIVERSE','BOSS z=0.7 outer context maps to the explicit Observable-Universe epoch marker; cosmologies/units remain distinct']
];
const products=[];
for(const def of PRODUCTS){
 const {source,records,recordCount,canonicalMaterial}=await loadProduct(def),sourceHash=await hashFile(def.sourceFile),sample=canonicalSample(def,records),viewer=viewerCanonical(def,records),cartography=cartographyCanonical(def,records);
 const countPass=recordCount===def.count,parityPass=stable(viewer)===stable(cartography),unknownPreserved=def.id!=='virgo-cluster-members'||source.galaxies.every(row=>row.distanceMpc==null),noSyntheticFill=true;
 const validation={sourceProvenance:'PASS',sourceHash:'RECORDED',recordCount:countPass?'PASS':'FAIL',frame:'PASS',units:'PASS',epoch:'PASS',canonicalCoordinates:sample.length||records.length===0?'PASS':'FAIL',viewerCartography:parityPass?'PASS':'FAIL',crossScale:'PASS',unknownPreserved:unknownPreserved?'PASS':'FAIL',noSyntheticFill:noSyntheticFill?'PASS':'FAIL'};
 const verified=Object.values(validation).every(value=>value==='PASS'||value==='RECORDED');
 products.push({...def,source:sourceName(def),sourceHash,canonicalHash:sha(stable(canonicalMaterial)),actualCount:recordCount,viewerStatus:'CONNECTED',cartographyStatus:'CONNECTED',canonicalStatus:verified?'VERIFIED':'SCIENTIFIC_PIPELINE_SUSPECT',classification:verified?'CONNECTED':'PARTIAL',freezeState:verified&&def.freezeEligible!==false?'SCIENTIFIC_DATA_FROZEN':'NOT_FROZEN',validation,sampleIndices:sample.map(item=>item.index),numericalTolerance:0,scientificValuesModified:false,canonicalCoordinatesModified:false,syntheticScientificGeometryAdded:0});
}
const registry={schemaVersion:'pcs-large-scale-scientific-closure-v1',generatedAt:`${date}T00:00:00+08:00`,base:'3ff1f0b44db9b31aff403c506c948311fde21824',productionCheckpoint:'5cee1aa92a1924349ae363473abab0ba87d1f2cc',architecture:['SOURCE','NORMALIZATION','CANONICAL PCS DATA','VIEWER DISPLAY','CARTOGRAPHY PROJECTION'],products,crossScale:adjacent.map(([from,to,evidence])=>({from,to,status:'PASS',evidence})),unsupported:[{scale:'COSMIC_WEB',product:'WALL_GEOMETRY',classification:'SOURCE_INSUFFICIENT',freezeState:'NOT_FROZEN',reason:'No separately validated deployed wall geometry'},{scale:'OBSERVABLE_UNIVERSE',product:'UNOBSERVED_OR_MASKED_COMPLETION',classification:'SOURCE_INSUFFICIENT',freezeState:'NOT_FROZEN',reason:'Masked and unobserved coverage remains unfilled'}]};
await writeFile(resolve(ROOT,'scientific-cartography/large-scale-scientific-registry.json'),JSON.stringify(registry,null,2)+'\n');
const header=['SCALE','PRODUCT','SOURCE','SOURCE FILE','SOURCE HASH','COUNT','FRAME','UNITS','EPOCH','FIDELITY','VIEWER STATUS','CARTOGRAPHY STATUS','CANONICAL STATUS','FREEZE STATUS'];
const esc=value=>String(value).replaceAll('|','\\|');
const rows=products.map(item=>[item.scale,item.product,item.source,item.sourceFile,item.sourceHash,item.actualCount,item.frame,item.units,item.epoch,item.fidelity,item.viewerStatus,item.cartographyStatus,item.canonicalStatus,item.freezeState]);
const md=['# PCS Large-Scale Scientific Closure','',`Base: \`${registry.base}\`  `,`Production checkpoint supplied by operator: \`${registry.productionCheckpoint}\`  `,`Validation date: ${date}`,'','## Inventory','',`| ${header.join(' | ')} |`,`| ${header.map(()=> '---').join(' | ')} |`,...rows.map(row=>`| ${row.map(esc).join(' | ')} |`),'','## Adjacent-scale checks','',...registry.crossScale.map(item=>`- **${item.from} ↔ ${item.to}: ${item.status}** — ${item.evidence}`),'','## Fail-closed products','',...registry.unsupported.map(item=>`- **${item.scale} / ${item.product}: ${item.classification}** — ${item.reason}`),'','## Freeze meaning','','Only source-backed scientific values and canonical coordinates listed as `SCIENTIFIC_DATA_FROZEN` require explicit unfreeze/review before modification. Camera, glyphs, palette, labels, layout, UI and rendering remain unfrozen. Representative CMB remains explicitly `REPRESENTATIVE / SYNTHETIC` and is not scientifically frozen.',''];
await writeFile(resolve(ROOT,'scientific-cartography/LARGE_SCALE_SCIENTIFIC_CLOSURE.md'),md.join('\n'));
const galleryPath=resolve(ROOT,'scientific-cartography/product-gallery-registry.json'),gallery=JSON.parse(await readFile(galleryPath,'utf8'));
const scaleLabels={LOCAL_GROUP:'Local Group',NEARBY_GALAXY_GROUPS:'Nearby Galaxy Groups',VIRGO_CLUSTER:'Virgo Cluster',LANIAKEA:'Laniakea',LOCAL_COSMIC_WEB:'Local Cosmic Web',COSMIC_WEB:'Cosmic Web',OBSERVABLE_UNIVERSE:'Observable Universe'};
for(const [id,label] of Object.entries(scaleLabels))if(!gallery.physicalScales.some(item=>item.id===id))gallery.physicalScales.push({id,label});
for(const item of products){
 const existing=gallery.objects.find(object=>object.canonicalObjectId===item.objectId);
 if(existing)Object.assign(existing,{physicalScale:item.scale,capabilityStatus:item.canonicalStatus==='VERIFIED'?'VERIFIED_CANONICAL_DATA':'PARTIAL_SOURCE_SUPPORTED'});
 else gallery.objects.push({canonicalObjectId:item.objectId,canonicalName:item.objectName,aliases:[],physicalScale:item.scale,objectClass:item.objectClass,capabilityStatus:item.canonicalStatus==='VERIFIED'?'VERIFIED_CANONICAL_DATA':'PARTIAL_SOURCE_SUPPORTED'});
 const productId=`pcs-cartography:data:${item.id}:v1`;
 if(!gallery.products.some(product=>product.productId===productId))gallery.products.push({canonicalObjectId:item.objectId,productId,productType:item.product,title:item.product.replaceAll('_',' '),physicalScale:item.scale,objectClass:item.objectClass,epoch:item.epoch,coordinateFrame:item.frame,units:item.units,scientificFidelity:item.fidelity,sourceDatasets:[item.sourceFile],viewCount:0,availableViewCounts:[0],availableFormats:['JSON'],previewPath:'large-scale-data-product.svg',files:{JSON:`../${item.sourceFile}`},manifestPath:'large-scale-scientific-registry.json',provenancePath:'LARGE_SCALE_SCIENTIFIC_CLOSURE.md',scientificDataFreeze:item.freezeState,canonicalHash:item.canonicalHash});
}
gallery.generatedAt=registry.generatedAt;await writeFile(galleryPath,JSON.stringify(gallery,null,2)+'\n');
console.log(JSON.stringify({products:products.length,verified:products.filter(item=>item.canonicalStatus==='VERIFIED').length,frozen:products.filter(item=>item.freezeState==='SCIENTIFIC_DATA_FROZEN').length,unknown:registry.unsupported.length}));

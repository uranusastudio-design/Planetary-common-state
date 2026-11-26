import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {loadArchive,loadArchiveProduct,loadArchiveCollection,fetchArchiveAsset,archiveAssetUrl,parseArchiveCsv} from './archive-data.mjs';

const base=new URL('./',import.meta.url);
async function localFetch(url){
  try{return new Response(await readFile(fileURLToPath(url)));}
  catch(error){if(error.code==='ENOENT')return new Response('Missing',{status:404});throw error;}
}
const library=await loadArchive({fetchImpl:localFetch});
const load=entry=>loadArchiveProduct(entry,{fetchImpl:localFetch});
const find=predicate=>{const found=library.entries.find(predicate);assert(found);return found;};

test('All14 frozen registries preserve218 entries including duplicate product identities',async()=>{
  assert.equal(library.entries.length,218);assert.equal(library.manifest.registries.length,14);
  assert.equal(new Set(library.entries.map(e=>e.entryKey)).size,218);
  assert.equal(new Set(library.entries.map(e=>e.productId)).size,217);
  assert.equal(new Set(library.entries.map(e=>e.canonicalObjectId)).size,63);
  for(const pin of library.manifest.registries){
    const source=JSON.parse(await readFile(new URL(pin.path,base),'utf8'));
    const entries=library.entries.filter(e=>e.registryPath===pin.registryPath);
    assert.equal(entries.length,source.products.length);
    for(const entry of entries)for(const [key,value] of Object.entries(source.products[entry.registryIndex]))assert.deepEqual(entry[key],value);
  }
  assert.equal(library.supplements.length,1);
});

test('Every registered product loads original documents and every original export is pinned',async()=>{
  for(const entry of library.entries){
    const loaded=await load(entry);assert(loaded.documents.length>0,entry.entryKey);
    assert(loaded.documents.some(d=>d.role==='json'),entry.entryKey);
    for(const [format,file] of Object.entries(entry.files))assert.equal(new URL(entry.assets['format:'+format].path,base).href,new URL('../../scientific-cartography/'+file,base).href);
    assert(['NATIVE_3D','NON_SPATIAL','FRAME_CONFLICT'].includes(loaded.scene.status));
    for(const point of loaded.scene.points)assert(point.position.length===3&&point.position.every(Number.isFinite));
  }
});

test('All19 DEMO catalogs retain44608 rows, identities, nulls and original provenance',async()=>{
  const entries=library.entries.filter(e=>e.demoCatalog);assert.equal(entries.length,19);let count=0;
  for(const entry of entries){
    const loaded=await load(entry),original=JSON.parse(await readFile(new URL(entry.assets.json.path,base),'utf8'));
    assert.deepEqual(loaded.records,original.records);assert.equal(loaded.records.length,entry.recordCount);count+=loaded.records.length;
    assert.deepEqual(loaded.metadata.sourceSnapshots,original.sourceSnapshots);
  }
  assert.equal(count,44608);
});

test('GCNS native XYZ remains identical to303 source triples; no angular-only catalog depth is invented',async()=>{
  const loaded=await load(find(e=>e.productType==='DISTANCE_SUPPORTED_3D_DISTRIBUTION'));
  assert.equal(loaded.scene.status,'NATIVE_3D');assert.equal(loaded.scene.units,'pc');assert.equal(loaded.scene.points.length,303);
  loaded.records.forEach((row,i)=>assert.deepEqual(loaded.scene.points[i].position,[row.cartesian.xPc,row.cartesian.yPc,row.cartesian.zPc]));
  const sky=await load(find(e=>e.demoCatalog&&e.productType==='CATALOG_SKY_MAP'));
  assert.equal(sky.scene.status,'NON_SPATIAL');assert.equal(sky.scene.points.length,0);
});

test('Filament vertices and void centers preserve source Mpc/h and do not synthesize radii',async()=>{
  const filaments=await load(find(e=>e.productType==='FILAMENT_SPINE_MAP'));
  assert.equal(filaments.scene.paths.length,2306);
  assert.equal(filaments.scene.paths.reduce((n,p)=>n+p.points.length,0),102417);
  filaments.records.forEach((row,i)=>assert.deepEqual(filaments.scene.paths[i].points,row.positionsMpcH));
  const voids=await load(find(e=>e.productType==='VOID_CENTER_MAP'));
  assert.equal(voids.scene.points.length,1228);assert.match(voids.scene.units,/Mpc\/h/);
  voids.records.forEach((row,i)=>{assert.deepEqual(voids.scene.points[i].position,row.positionMpcH);assert.equal(voids.scene.points[i].radius,undefined);});
});

test('All four Moon products remain inspectable but spatial admission rejects the known frame conflict',async()=>{
  const moon=library.entries.filter(e=>e.canonicalObjectId==='moon'&&e.registryPath.includes('temporal'));
  assert.equal(moon.length,4);
  for(const entry of moon){const loaded=await load(entry);assert.equal(loaded.scene.status,'FRAME_CONFLICT');assert.equal(loaded.scene.points.length,0);assert(loaded.records.length>0);}
});

test('Metadata-only products use full upstream arrays instead of three diagnostic samplePoints',async()=>{
  const entry=find(e=>e.files.JSON==='output/large-scale-view-audit-v1/local-group-galaxies/product.json');
  const loaded=await load(entry);
  assert.equal(loaded.records.length,102);
  assert.equal(loaded.documents.find(d=>d.role==='renderInput').data.samplePoints.length,3);
  assert.equal(loaded.scene.points.length,101);
  assert.equal(loaded.records[0].distanceKpc,null);
});

test('Kepler Q1–Q17 collections expose every69302 original cadences with exact quality/time metadata',async()=>{
  const entry=find(e=>e.productType==='MULTI_QUARTER_TIME_SERIES'),loaded=await load(entry);
  const collections=loaded.recordCollections.filter(c=>c.id.startsWith('quarter:'));
  assert.equal(collections.length,17);let total=0;
  for(const c of collections){
    assert.equal(c.rows,null);
    const actual=await loadArchiveCollection(entry,c.id,{fetchImpl:localFetch}),original=JSON.parse(await readFile(new URL(c.asset.path,base),'utf8'));
    assert.deepEqual(actual.rows,original.records);assert.deepEqual(actual.metadata.time,original.time);assert.deepEqual(actual.metadata.source,original.source);total+=actual.rows.length;
  }
  assert.equal(total,69302);
  const analysis=await load(find(e=>e.productType==='TEMPORAL_ANALYSIS_WORKSPACE'));
  assert.equal(analysis.recordCollections.filter(c=>c.id.startsWith('quarter:')).length,17);
  assert.equal(analysis.scene.status,'NON_SPATIAL');
});

test('Planck frequency samples and binary SMICA fields retain distinct source values and masks',async()=>{
  const frequency=find(e=>e.productType==='PLANCK_FREQUENCY_MAP_857_GHZ');await load(frequency);
  const chunks=frequency.collections.filter(c=>c.kind==='HEALPIX_JSON');assert.equal(chunks.length,12);
  assert.equal(chunks.reduce((n,c)=>n+c.recordCount,0),49152);
  const chunk=await loadArchiveCollection(frequency,chunks[0].id,{fetchImpl:localFetch}),original=JSON.parse(await readFile(new URL(chunks[0].asset.path,base),'utf8'));
  assert.equal(chunk.rows.length,4096);assert.equal(chunk.rows[0].value,original.values[0]);assert.deepEqual(chunk.rows[0].unitVectorIcrs,original.unitVectorsIcrs[0]);
  const smica=find(e=>e.productType==='COMPONENT_SEPARATED_CMB_SMICA');await load(smica);
  assert.equal(smica.collections.filter(c=>c.id.startsWith('numerical:temperature:')).reduce((n,c)=>n+c.recordCount,0),786432);
  const collection=smica.collections.find(c=>c.id==='numerical:temperature:0'),rows=await loadArchiveCollection(smica,collection.id,{fetchImpl:localFetch});
  const bytes=await readFile(new URL(collection.asset.path,base));
  assert.equal(rows.rows[0].value,bytes.readFloatLE(0));assert.equal(rows.rows.length,8192);
  assert(smica.collections.some(c=>c.id.startsWith('numerical:confidenceMask:')));
});

test('Paper composition is a separate supplement with199 linked source rows',async()=>{
  const loaded=await load(library.supplements[0]);
  assert.equal(loaded.metadata.recordCount,199);
  assert.equal(loaded.recordCollections.find(c=>c.id==='relatedScientific:records').rows.length,199);
});

test('Revisiting an evicted record collection verifies its source again and preserves exact rows',async()=>{
  const first=find(e=>e.productType==='DISTANCE_SUPPORTED_3D_DISTRIBUTION');
  const original=await load(first);
  const collection=original.recordCollections.find(c=>c.rows===original.records);
  await load(find(e=>e.productType==='FILAMENT_SPINE_MAP'));
  await load(find(e=>e.productType==='VOID_CENTER_MAP'));
  const reads=[];
  const restored=await loadArchiveCollection(first,collection.id,{fetchImpl:async url=>{reads.push(String(url));return localFetch(url);}});
  assert.deepEqual(restored.rows,original.records);
  assert(reads.includes(archiveAssetUrl(first.assets.json)),'Evicted data must be verified again, not replaced by a placeholder');
});

test('Registry/source hash mismatch and missing files fail closed without substitute data',async()=>{
  const corrupt=async url=>String(url).endsWith('product-gallery-registry.json')?new Response('{}'):localFetch(url);
  await assert.rejects(loadArchive({fetchImpl:corrupt}),/HASH_MISMATCH/);
  const entry=find(e=>e.productType==='DISTANCE_SUPPORTED_3D_DISTRIBUTION'),pin=entry.assets.json;
  await assert.rejects(fetchArchiveAsset(pin,{fetchImpl:async()=>new Response('{}')}),/HASH_MISMATCH/);
  await assert.rejects(fetchArchiveAsset(pin,{fetchImpl:async()=>new Response('',{status:503})}),/UNAVAILABLE/);
  await assert.rejects(loadArchiveProduct({...entry},{fetchImpl:localFetch}),/NOT_ADMITTED/);
  assert.equal(archiveAssetUrl(pin),new URL(pin.path,base).href);
});

test('CSV parser preserves quoted commas, embedded line breaks, identifiers and empty cells',()=>{
  assert.deepEqual(parseArchiveCsv('id,note,value\r\n001,"a,b\nsecond",\r\n'),[{id:'001',note:'a,b\nsecond',value:''}]);
  assert.throws(()=>parseArchiveCsv('id,id\na,b\n'),/DUPLICATE_COLUMN/);
  assert.throws(()=>parseArchiveCsv('id,note\na,"unterminated'),/UNCLOSED_QUOTE/);
});

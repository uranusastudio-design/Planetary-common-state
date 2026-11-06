import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const read=name=>JSON.parse(fs.readFileSync(path.join(here,name)));
const capabilities=read('deep-space-cartography-capabilities.json');
const registry=read('output/phase-1/orbital-registries.json');
const local=read('../assets/deep-space/local-cosmic-web/local-cosmic-web.json');
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

test('capability records reference existing Deep Space canonical identities rather than creating copies',()=>{
 const halley=capabilities.records.find(x=>x.canonicalObjectId==='sbdb:1000036');
 assert(halley);assert(registry.comets.some(x=>x.object_id===halley.canonicalObjectId));
 const laniakea=capabilities.records.find(x=>x.canonicalObjectId==='pcs:watershed:laniakea');
 assert(laniakea);assert(local.watersheds.some(x=>x.id===laniakea.canonicalObjectId));
 const context=capabilities.records.find(x=>x.canonicalObjectId==='pcs:local-cosmic-web:context');assert(context);
});

test('Deep Space Object Card routes the shared Halley identity to the supported context product',()=>{
 const deepSpace=fs.readFileSync(path.join(here,'../deep-space.js'),'utf8'),viewer=fs.readFileSync(path.join(here,'sequence-viewer.js'),'utf8');
 assert.match(deepSpace,/params\.set\("object","sbdb:1000036"\)/);assert.match(deepSpace,/params\.set\("product","solar-system-context"\)/);
 assert.match(deepSpace,/params\.set\("object","sbdb:1000132"\)/);assert.match(deepSpace,/c-1995-o1-hale-bopp-solar-system-context/);
 assert.match(viewer,/sbdb:1000036\|ORBIT_ONLY/);assert.match(viewer,/sbdb:1000036\|SOLAR_SYSTEM_CONTEXT/);
});

test('Halley Solar System Context bundles preserve identity counts and all manifest checksums',()=>{
 const root=path.join(here,'output/halley-solar-system-context-v1'),catalog=JSON.parse(fs.readFileSync(path.join(root,'catalog.json')));
 assert.deepEqual(catalog.availableCounts,[8,16,32,64]);assert.equal(catalog.canonicalObjectId,'sbdb:1000036');assert.equal(catalog.moonStatus,'EXCLUDED_FRAME_TRANSFORM_REQUIRED');
 for(const count of catalog.availableCounts){
  const folder=path.join(root,String(count)),view=JSON.parse(fs.readFileSync(path.join(folder,'view-manifest.json'))),manifest=JSON.parse(fs.readFileSync(path.join(folder,'manifest.json')));
  assert.equal(view.views.length,count);assert.equal(view.contextObjectCount,14);assert.equal(view.renderedObjectCount,15);assert.equal(view.referenceOrbitCount,14);assert.equal(view.transformations.synthetic,0);assert.equal(view.scaleMode,'PHYSICAL_LINEAR');
  for(const [file,expected] of Object.entries(manifest.checksums)){const target=path.join(folder,file);assert(fs.existsSync(target),file);assert.equal(fs.statSync(target).size,expected.bytes,file);assert.equal(digest(target),expected.sha256,file);}
 }
});

test('Local Cosmic Web counts and fidelity classes remain separate and unchanged',()=>{
 assert.deepEqual(local.sourceCounts,{cf4Galaxies:55877,cf4Groups:38053,twoMrsGalaxies:44599,watershedVoxels:2097152,repellerVoxels:2097152});
 assert.deepEqual(Object.fromEntries(Object.entries(local.render).map(([k,v])=>[k,v.length])),{galaxies:6643,groups:7924,twoMrs:4361,velocity:512});
 assert.deepEqual(local.watersheds.map(x=>x.voxelCount),[4079,19972,6595,16959,10067,16589]);
 assert.equal(new Set(local.watersheds.map(x=>x.voxelCount)).size,6);
 assert.equal(local.repellers.length,3);assert(local.anchors.some(x=>x.objectType==='Void'));assert(local.anchors.some(x=>x.objectType.includes('Wall')));
});

test('future propagation and unsupported Local Cosmic Web full geometry remain fail-closed',()=>{
 const halley=capabilities.records.find(x=>x.canonicalObjectId==='sbdb:1000036');assert(halley.unsupportedProducts.every(x=>x.reason==='MODEL_REQUIRED'));
 const context=capabilities.records.find(x=>x.canonicalObjectId==='pcs:local-cosmic-web:context');assert.equal(context.supportedProducts.length,7);assert(context.supportedProducts.every(x=>x.status.startsWith('LOCAL_CANDIDATE_')));assert.deepEqual(context.deferredProducts.map(x=>x.id).sort(),['LOCAL_COSMIC_WEB_FILAMENT_MAP','LOCAL_COSMIC_WEB_FULL_VOLUME_WATERSHED','LOCAL_COSMIC_WEB_VOID_BOUNDARY_MAP']);
});

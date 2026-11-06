import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha} from './multiview-engine.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const out=resolve(here,'output/large-scale-phase2-v1');
const read=async path=>JSON.parse(await readFile(resolve(here,path),'utf8'));

test('Laniakea plate preserves the complete accepted CF4 voxel master',async()=>{
 const product=await read('output/large-scale-phase2-v1/laniakea/watershed-map/product.json');
 assert.equal(product.canonicalObjectId,'pcs:watershed:laniakea');
 assert.equal(product.voxelCount,4079);
 assert.equal(product.sourceGeometry.length,4079);
 assert.deepEqual(product.gridDimensions,[128,128,128]);
 assert.equal(product.gridSpacing,7.8125);
 assert.equal(product.membershipDefinition,'CF4 Basin-of-Attraction label = 1');
 assert.equal(product.transformations.sampling,'NONE');
 assert.equal(product.transformations.smoothing,'NONE');
 assert.equal(product.transformations.synthetic,0);
 const csv=(await readFile(resolve(out,'laniakea/watershed-map/data.csv'),'utf8')).trim().split('\n');
 assert.equal(csv.length,4080);
 assert.equal(csv[0],'voxel_id,grid_i,grid_j,grid_k,SGX,SGY,SGZ,membership_label');
});

test('Local Cosmic Web preserves six separate basins in one physical frame and scale',async()=>{
 const product=await read('output/large-scale-phase2-v1/local-cosmic-web/local-cosmic-web-multi-view/32/product.json');
 assert.equal(product.canonicalObjectId,'pcs:local-cosmic-web:context');
 assert.equal(product.coordinateFrame,'Supergalactic Cartesian');
 assert.equal(product.units,'Mpc/h');
 assert.equal(product.basinInventory.length,6);
 assert.deepEqual(product.basinInventory.map(item=>item.boundarySampleCount),[490,1352,671,977,673,1143]);
 assert.equal(product.transformations.perViewRefit,false);
 assert.equal(product.transformations.coordinateMutation,false);
 assert.equal(product.transformations.synthetic,0);
 assert.match(product.knownLimitations.join(' '),/not complete normalized volumes/);
});

test('large-scale context products support deterministic 8/16/32/64 views',async()=>{
 const products=[
  ['laniakea','groups-map','GROUPS_MAP',2174],['laniakea','peculiar-velocity-map','PECULIAR_VELOCITY_MAP',12],['laniakea','composite-map','COMPOSITE_MAP',6265],
  ['local-cosmic-web','local-cosmic-web-groups-map','LOCAL_COSMIC_WEB_GROUPS_MAP',7924],['local-cosmic-web','local-cosmic-web-velocity-context','LOCAL_COSMIC_WEB_VELOCITY_CONTEXT',512],['local-cosmic-web','local-cosmic-web-composite-map','LOCAL_COSMIC_WEB_COMPOSITE_MAP',22106]
 ];
 for(const [scope,slug,type,records] of products)for(const count of [8,16,32,64]){
  const manifest=await read(`output/large-scale-phase2-v1/${scope}/${slug}/${count}/view-manifest.json`);
  assert.equal(manifest.productType,type);
  assert.equal(manifest.recordCount,records);
  assert.equal(manifest.viewCount,count);
  assert.equal(manifest.views.length,count);
  const invariant=key=>new Set(manifest.views.map(view=>JSON.stringify(view[key]))).size;
  for(const key of ['cameraTarget','projection','physicalScale','coordinateFrame','units','dataBounds','geometrySha256'])assert.equal(invariant(key),1,`${type}:${count}:${key}`);
  assert.equal(new Set(manifest.views.map(view=>JSON.stringify(view.cameraPosition))).size,count);
 }
});

test('all Phase 2 manifests enumerate existing files with matching checksums',async()=>{
 const catalog=await read('output/large-scale-phase2-v1/catalog.json');
 assert.equal(catalog.products.length,35);
 for(const item of catalog.products){const root=resolve(out,dirname(item.manifest)),manifest=await readFile(resolve(out,item.manifest),'utf8').then(JSON.parse);for(const file of manifest.outputFiles){const bytes=await readFile(resolve(root,file));assert.equal(manifest.checksums[file].sha256,sha(bytes),`${item.productType}:${file}`);}}
});

test('gallery registry exposes only registered large-scale products',async()=>{
 const registry=await read('product-gallery-registry.json');
 const rendered=registry.products.filter(item=>!item.productId.startsWith('pcs-cartography:data:'));
 assert.equal(rendered.filter(item=>item.canonicalObjectId==='pcs:watershed:laniakea').length,5);
 assert.equal(rendered.filter(item=>item.canonicalObjectId==='pcs:local-cosmic-web:context').length,7);
 for(const type of ['GROUPS_MAP','PECULIAR_VELOCITY_MAP','COMPOSITE_MAP'])assert.deepEqual(registry.products.find(item=>item.canonicalObjectId==='pcs:watershed:laniakea'&&item.productType===type).availableViewCounts,[8,16,32,64]);
 for(const type of ['LOCAL_COSMIC_WEB_GROUPS_MAP','LOCAL_COSMIC_WEB_VELOCITY_CONTEXT','LOCAL_COSMIC_WEB_COMPOSITE_MAP'])assert.deepEqual(registry.products.find(item=>item.canonicalObjectId==='pcs:local-cosmic-web:context'&&item.productType===type).availableViewCounts,[8,16,32,64]);
 assert.ok(registry.objects.some(item=>item.canonicalObjectId==='pcs:local-cosmic-web:context'));
});

test('query contract traces both surfaces to the same normalized datasets',async()=>{
 const query=await read('large-scale-scientific-query.json');
 assert.equal(query.queries.length,2);
 for(const item of query.queries){assert.ok(item.deepSpaceDataset.includes('../assets/deep-space/'));assert.ok(item.cartographyProducts.length);}
});

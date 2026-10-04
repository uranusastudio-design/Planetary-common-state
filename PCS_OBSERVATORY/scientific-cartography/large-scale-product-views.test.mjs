import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PRODUCTS,ROOT} from './large-scale-scientific-closure.mjs';

const read=async path=>JSON.parse(await readFile(resolve(ROOT,path)));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const base='scientific-cartography/output/large-scale-view-audit-v1';

test('all 55 canonical products have separately registered Cartography views',async()=>{
 const audit=await read(`${base}/audit.json`);assert.equal(audit.products.length,55);assert.deepEqual(audit.counts,{total:55,geometricRenderable:35,angularSkyRenderable:17,statisticalSpectral:3,nonGeometric:0,insufficientData:0,actualViewsRegistered:55});
 for(const item of audit.products){assert.equal(item.viewRegisteredBefore,false,item.id);assert.equal(item.viewRegisteredAfter,true,item.id);assert.equal(item.cartographyViewStatus,'REGISTERED',item.id);assert.equal(item.humanVisualAcceptance,'PENDING',item.id);assert.equal(item.scientificValuesModified,false,item.id);assert.equal(item.canonicalCoordinatesModified,false,item.id);assert.equal(item.sourceDataChanged,false,item.id);assert.equal(item.syntheticScientificGeometryAdded,0,item.id);assert.match(item.canonicalHash,/^[a-f0-9]{64}$/);assert.match(item.renderInputHash,/^[a-f0-9]{64}$/);}
});

test('every manifest verifies and render-input hashes remain product-specific',async()=>{
 const audit=await read(`${base}/audit.json`),hashes=new Set();
 for(const item of audit.products){const folder=resolve(ROOT,`${base}/${item.id}`),manifest=await read(`${base}/${item.id}/manifest.json`);for(const file of manifest.files){const bytes=await readFile(resolve(folder,file));assert.equal(bytes.length,manifest.checksums[file].bytes,`${item.id}:${file}:bytes`);assert.equal(hash(bytes),manifest.checksums[file].sha256,`${item.id}:${file}:hash`);}assert.equal(manifest.canonicalHash,item.canonicalHash);assert.equal(manifest.renderInputHash,item.renderInputHash);hashes.add(item.renderInputHash);}
 assert.equal(hashes.size,55);
});

test('Phase 2 sky masks and Planck frequency maps remain non-geometric',async()=>{
 const audit=await read(`${base}/audit.json`),byId=id=>audit.products.find(item=>item.id===id);
 for(const name of ['030','044','070','100','217','353','545']){const item=byId(`planck-${name}-frequency-map`);assert.equal(item.viewClassification,'POST_PROCESS_SKY');assert.equal(item.diagnostics.length,0);}
 const mask=byId('planck-smica-confidence-mask'),input=await read(`${base}/planck-smica-confidence-mask/render-input.json`);assert.equal(mask.viewClassification,'POST_PROCESS_SKY');assert.equal(input.projection,'EQUIRECTANGULAR_GALACTIC_MASK');assert.match(input.mask.renderPolicy,/masked coverage is not displayed as equally observed/);
});

test('Virgo is an ICRS angular catalog view and never receives inferred radial geometry',async()=>{
 const audit=await read(`${base}/audit.json`),virgo=audit.products.find(item=>item.id==='virgo-cluster-members'),input=await read(`${base}/virgo-cluster-members/render-input.json`),svg=await readFile(resolve(ROOT,`${base}/virgo-cluster-members/plate.svg`),'utf8');
 assert.equal(virgo.viewClassification,'ANGULAR_ONLY');assert.equal(virgo.frame,'ICRS/J2000');assert.equal(virgo.diagnostics.length,0);assert.equal(input.projection,'EQUIRECTANGULAR_ICRS_LOCAL_WINDOW');assert.equal(input.radialDistancePolicy,'UNKNOWN_PRESERVED');assert.equal(input.coordinates.length,1589);assert.match(svg,/INDIVIDUAL DISTANCE UNKNOWN/);assert.doesNotMatch(svg,/SGX|SGY|SGZ|Laniakea|Cosmic Web/i);
});

test('Supergalactic/Cartesian products alone receive seven axis-valid diagnostics',async()=>{
 const audit=await read(`${base}/audit.json`);for(const item of audit.products){if(item.diagnostics.length){assert.equal(item.diagnostics.length,7,item.id);assert.equal(item.viewClassification,'GEOMETRIC_RENDERABLE',item.id);assert.ok(!item.id.startsWith('observable-universe-'),item.id);}else assert.ok(['ANGULAR_ONLY','POST_PROCESS_SKY','REPRESENTATIVE','SPECTRAL_STATISTICAL'].includes(item.viewClassification)||item.id.startsWith('observable-universe-'),item.id);}
});

test('gallery routes each data product to its own source-backed plate',async()=>{
 const gallery=await read('scientific-cartography/product-gallery-registry.json');for(const def of PRODUCTS){const product=gallery.products.find(item=>item.productId===`pcs-cartography:data:${def.id}:v1`);assert.ok(product,def.id);assert.equal(product.canonicalObjectId,def.objectId);assert.equal(product.productType,def.product);assert.equal(product.viewCount,1);assert.equal(product.cartographyViewStatus,'REGISTERED');assert.match(product.previewPath,new RegExp(`/${def.id}/plate\\.svg$`));assert.equal(product.files.SVG,product.previewPath);}
});

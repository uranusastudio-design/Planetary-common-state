import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PRODUCTS,ROOT,loadProduct,viewerCanonical,cartographyCanonical} from './large-scale-scientific-closure.mjs';

const read=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));
const hash=async path=>createHash('sha256').update(await readFile(resolve(ROOT,path))).digest('hex');
const norm=value=>String(value).toLowerCase().replace(/[^a-z0-9]+/g,'');
const exactMatches=(a,b)=>{const index=new Map(b.map(record=>[norm(record.canonicalName),record]));return a.map(record=>[record,index.get(norm(record.canonicalName))]).filter(([,record])=>record);};

test('inventory is complete, source hashes/counts are current, and freezes are individual',async()=>{
 const registry=await read('scientific-cartography/large-scale-scientific-registry.json');
 assert.equal(registry.products.length,55);
 assert.equal(registry.products.filter(item=>item.freezeState==='SCIENTIFIC_DATA_FROZEN').length,54);
 assert.equal(registry.products.find(item=>item.id==='representative-cmb').freezeState,'NOT_FROZEN');
 for(const def of PRODUCTS){const entry=registry.products.find(item=>item.id===def.id),loaded=await loadProduct(def);assert.ok(entry,def.id);assert.equal(entry.actualCount,def.count,def.id);assert.equal(entry.sourceHash,await hash(def.sourceFile),def.id);assert.equal(loaded.recordCount,def.count,def.id);assert.equal(entry.canonicalStatus,'VERIFIED',def.id);}
});

test('Viewer and Cartography consume identical pre-render canonical samples',async()=>{
 for(const def of PRODUCTS){const {records}=await loadProduct(def);assert.deepEqual(cartographyCanonical(def,records),viewerCanonical(def,records),def.id);}
});

test('adjacent catalog overlap preserves identity, direction, and UNKNOWN distances',async()=>{
 const local=(await read('assets/deep-space/phase-3/local-group-galaxies.json')).records;
 const nearby=await read('assets/deep-space/phase-4a/nearby-galaxy-groups.json');
 const virgo=await read('assets/deep-space/phase-4b/virgo-cluster.json');
 const laniakea=await read('assets/deep-space/phase-4c/laniakea-context.json');
 const localNearby=exactMatches(local,nearby.galaxies);assert.equal(localNearby.length,2);
 for(const [a,b] of localNearby){assert.ok(Math.abs(a.raDeg-b.raDeg)<0.001);assert.ok(Math.abs(a.decDeg-b.decDeg)<0.001);}
 const nearbyVirgo=exactMatches(nearby.galaxies,virgo.galaxies);assert.equal(nearbyVirgo.length,5);
 for(const [a,b] of nearbyVirgo){assert.ok(Math.abs(a.raDeg-b.raDeg)<=0.001);assert.ok(Math.abs(a.decDeg-b.decDeg)<=0.0011);assert.equal(b.distanceMpc,null);}
 const virgoLaniakea=exactMatches(virgo.galaxies,laniakea.groups);assert.equal(virgoLaniakea.length,4);for(const [a] of virgoLaniakea)assert.equal(a.distanceMpc,null);
});

test('Laniakea identity is shared and Local Web unknown coverage is fail-closed',async()=>{
 const voxels=await read('assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json'),local=await read('assets/deep-space/local-cosmic-web/local-cosmic-web.json');
 const basin=local.watersheds.find(item=>item.id==='pcs:watershed:laniakea');assert.equal(voxels.voxelCount,4079);assert.equal(voxels.voxels.length,4079);assert.equal(basin.voxelCount,4079);assert.match(local.coverage.unknown,/UNKNOWN \/ UNOBSERVED/);assert.match(local.coverage.zoneOfAvoidance,/Unfilled/);
});

test('Cosmic Web locks counts, walls, and ZOBOV centre-only semantics',async()=>{
 const web=await read('assets/deep-space/phase-4d/cosmic-web.json'),registry=await read('scientific-cartography/large-scale-scientific-registry.json');
 assert.deepEqual(web.deployedCounts,{galaxyLodSample:48041,richGroupLod:2686,densityCells:18054,filaments:2306,filamentPoints:102417,voids:1228});
 assert.match(web.coverage.walls,/Unavailable/);const zobov=registry.products.find(item=>item.id==='cosmic-web-zobov-centres');assert.match(zobov.fidelity,/NOT RADIUS \/ BOUNDARY \/ VOLUME/);
 assert.ok(registry.unsupported.some(item=>item.product==='WALL_GEOMETRY'&&item.classification==='SOURCE_INSUFFICIENT'));
});

test('Observable Universe keeps representative, Planck frequency, SMICA, and spectra identities distinct',async()=>{
 const registry=await read('scientific-cartography/large-scale-scientific-registry.json'),byId=id=>registry.products.find(item=>item.id===id);
 assert.match(byId('representative-cmb').fidelity,/REPRESENTATIVE \/ SYNTHETIC/);assert.equal(byId('representative-cmb').freezeState,'NOT_FROZEN');
 assert.match(byId('planck-143-frequency-map').product,/PLANCK_FREQUENCY_MAP_143_GHZ/);assert.match(byId('planck-857-frequency-map').product,/PLANCK_FREQUENCY_MAP_857_GHZ/);assert.match(byId('planck-smica').product,/COMPONENT_SEPARATED_CMB_SMICA/);
 for(const name of ['tt','te','ee'])assert.match(byId(`planck-${name}-spectrum`).product,/ANGULAR_POWER_SPECTRUM/);
 for(const name of ['030','044','070','100','217','353','545'])assert.match(byId(`planck-${name}-frequency-map`).product,/PLANCK_FREQUENCY_MAP/);
 assert.match(byId('planck-smica-confidence-mask').fidelity,/MASKED SKY UNFILLED/);
 const smica=await read('assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/layer.json');assert.match(smica.mask.renderPolicy,/masked coverage is not displayed as equally observed/);
});

test('Phase 2 product decomposition is source-supported and fail-closed',async()=>{
 const registry=await read('scientific-cartography/large-scale-scientific-registry.json'),byId=id=>registry.products.find(item=>item.id===id);
 assert.equal(byId('local-group-distance').actualCount,101);assert.equal(byId('local-group-radial-velocity').actualCount,86);
 assert.equal(byId('nearby-member-distance').actualCount,228);
 for(const id of ['virgo-membership','virgo-radial-velocity']){assert.equal(byId(id).actualCount,1589);assert.match(byId(id).frame,/ICRS/);}
 assert.equal(byId('local-web-2mrs').actualCount,4361);assert.equal(byId('local-web-anchors').actualCount,9);
 assert.equal(byId('cosmic-web-composite').actualCount,72315);
 assert.ok(registry.unsupported.some(item=>item.product==='WALL_GEOMETRY'));
 assert.ok(registry.unsupported.some(item=>item.product==='UNOBSERVED_OR_MASKED_COMPLETION'));
});

test('Cosmic Web to Observable Universe retains the z=0.7 boundary without unit conflation',async()=>{
 const web=await read('assets/deep-space/phase-4d/cosmic-web.json'),universe=await read('assets/deep-space/phase-4e/observable-universe.json'),marker=universe.epochMarkers.find(item=>item.redshift===0.7);
 assert.match(web.coverage.boss,/0.2≤z≤0.7/);assert.equal(marker.role,'Inner survey connector');assert.equal(marker.comovingMpc,2579.197110865);assert.equal(web.coordinateContract.renderUnit,'source-native comoving Mpc/h');
});

test('Cartography registry exposes all seven scales through source-backed views without duplicating canonical data',async()=>{
 const gallery=await read('scientific-cartography/product-gallery-registry.json'),closure=await read('scientific-cartography/large-scale-scientific-registry.json');
 for(const scale of ['LOCAL_GROUP','NEARBY_GALAXY_GROUPS','VIRGO_CLUSTER','LANIAKEA','LOCAL_COSMIC_WEB','COSMIC_WEB','OBSERVABLE_UNIVERSE'])assert.ok(gallery.physicalScales.some(item=>item.id===scale),scale);
 for(const item of closure.products){const product=gallery.products.find(candidate=>candidate.productId===`pcs-cartography:data:${item.id}:v1`);assert.ok(product,item.id);assert.deepEqual(product.availableFormats,['SVG','JSON']);assert.equal(product.viewCount,1);assert.equal(product.cartographyViewStatus,'REGISTERED');assert.match(product.previewPath,new RegExp(`large-scale-view-audit-v1/${item.id}/plate\\.svg$`));}
});

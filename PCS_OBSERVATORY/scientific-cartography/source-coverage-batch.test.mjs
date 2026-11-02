import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const read=path=>readFile(resolve(here,path));
const json=async path=>JSON.parse(await read(path));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('frozen 114 and 68 registries remain byte-identical',async()=>{
 assert.equal(hash(await read('product-gallery-registry.json')),'eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7');
 assert.equal(hash(await read('output/temporal-4d-v1/registry.json')),'ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24');
});
test('coverage extension has unique objects/products and expected source-backed counts',async()=>{const registry=await json('output/source-coverage-batch-v1/registry.json');assert.equal(registry.objects.length,5);assert.equal(registry.products.length,5);assert.equal(new Set(registry.objects.map(x=>x.canonicalObjectId)).size,5);assert.equal(new Set(registry.products.map(x=>x.productId)).size,5);const expected={ASTEROID_SMALL_BODY:5365,BLACK_HOLE:1,GAMMA_RAY_BURST:5237,GRAVITATIONAL_WAVE_EVENT:391};for(const product of registry.products.filter(x=>x.objectClass!=='METEOR_SHOWER')){const scientific=await json(product.files.JSON);assert.equal(scientific.recordCount,expected[product.objectClass]);assert.equal(scientific.records.length,expected[product.objectClass]);}});
test('angular products preserve finite directions and prohibit inferred distance',async()=>{for(const slug of ['sgr-a-star','gamma-ray-bursts']){const product=await json(`output/source-coverage-batch-v1/${slug}/scientific.json`);assert.match(product.semanticType,/ANGULAR/);assert.match(product.distancePolicy,/not|Angular only/i);assert.ok(product.records.every(r=>Number.isFinite(r.raDeg)&&Number.isFinite(r.decDeg)&&r.raDeg>=0&&r.raDeg<360&&r.decDeg>=-90&&r.decDeg<=90));}});
test('GW product is a timeline and never claims a sky point or HEALPix geometry',async()=>{const product=await json('output/source-coverage-batch-v1/gwosc-events/scientific.json');assert.equal(product.semanticType,'EVENT_TIMELINE');assert.equal(product.coordinateFrame,'NOT_APPLICABLE');assert.ok(product.records.every(r=>Number.isFinite(Date.parse(r.eventTime))&&!Object.hasOwn(r,'raDeg')&&!Object.hasOwn(r,'decDeg')));assert.match(product.limitations.join(' '),/No HEALPix/);});
test('main-belt view is explicitly an orbital-parameter distribution',async()=>{const product=await json('output/source-coverage-batch-v1/main-belt-sbdb/scientific.json');assert.equal(product.semanticType,'ORBITAL_PARAMETER_DISTRIBUTION');assert.ok(product.records.every(r=>r.semiMajorAxisAu>0&&r.eccentricity>=0&&r.eccentricity<1&&Number.isFinite(r.epochJdTdb)));assert.match(product.limitations.join(' '),/not a current-position/);});
test('unsupported classes carry explicit non-placeholder decisions',async()=>{const holds=await json('output/source-coverage-batch-v1/holds.json'),allowed=new Set(['READY_EXISTING','SOURCE_GAP','INGEST_GAP','RENDERER_GAP','CONTRACT_GAP','NO_MATCHING_PRODUCT','NOT_APPLICABLE','HOLD']);assert.equal(holds.decisions.length,6);assert.ok(holds.decisions.every(item=>allowed.has(item.classification)&&item.reason.length>20));assert.equal(holds.decisions.find(x=>x.id==='EXOPLANET').classification,'CONTRACT_GAP');assert.equal(holds.decisions.find(x=>x.id==='FAST_RADIO_BURST').classification,'HOLD');});
test('UI loads extension, exposes stable option ids and installs bounded viewer',async()=>{const gallery=(await read('product-gallery.js')).toString(),viewer=(await read('coverage-batch-viewer.js')).toString(),html=(await read('index.html')).toString();assert.match(gallery,/source-coverage-batch-v1\/registry\.json/);assert.match(gallery,/dataset\.stableId/);assert.match(gallery,/dataset\.disabledReason/);assert.match(viewer,/presentation filters do not alter exports/);assert.match(html,/data-coverage-viewer/);assert.match(html,/coverage-batch-viewer\.js/);});

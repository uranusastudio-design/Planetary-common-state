import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url)));
const bytes=path=>readFile(new URL(path,import.meta.url));
const sha=value=>createHash('sha256').update(value).digest('hex');
const source=await read('../assets/deep-space/nearby-stars/nearby-stars-10pc.json');
const scientific=await read('./output/nearby-stars-gcns-10pc-v1/scientific.json');
const render=await read('./output/nearby-stars-gcns-10pc-v1/render.json');
const product=await read('./output/nearby-stars-gcns-10pc-v1/product.json');
const manifest=await read('./output/nearby-stars-gcns-10pc-v1/manifest.json');
const extension=await read('./output/nearby-stars-gcns-10pc-v1/registry.json');
const baseBytes=await bytes('./product-gallery-registry.json');
const temporalBytes=await bytes('./output/temporal-4d-v1/registry.json');

test('product preserves exactly 303 canonical source identities',()=>{
 assert.equal(source.records.length,303);assert.equal(scientific.records.length,303);assert.equal(scientific.recordCount,303);
 assert.deepEqual(scientific.records.map(record=>record.sourceId),source.records.map(record=>String(record.source_id)));
 assert.equal(new Set(scientific.records.map(record=>record.sourceId)).size,303);
});
test('catalog coordinates, distance, epoch and uncertainty values are unchanged',()=>{
 for(let index=0;index<303;index++){const actual=scientific.records[index],expected=source.records[index];assert.equal(actual.raDeg,expected.ra);assert.equal(actual.decDeg,expected.dec);assert.equal(actual.distancePc,expected.distancePc);assert.deepEqual(actual.distanceIntervalPc,expected.distanceIntervalPc);assert.equal(actual.raErrorMas,expected.ra_error);assert.equal(actual.decErrorMas,expected.dec_error);assert.equal(actual.parallaxMas,expected.parallax);assert.equal(actual.parallaxErrorMas,expected.parallax_error);assert.equal(actual.referenceEpoch,expected.referenceEpoch);}
 assert.equal(scientific.coordinates.nativeFrame,'ICRS');assert.equal(scientific.coordinates.referenceEpoch,'J2016.0');assert.equal(scientific.coordinates.distanceUnits,'pc');
});
test('distance boundary and null semantics remain source-faithful',()=>{
 assert(source.records.every(record=>record.distancePc>0&&record.distancePc<=10));assert.equal(scientific.selection.radiusPc,10);
 for(let index=0;index<303;index++){const actual=scientific.records[index],expected=source.records[index];assert.equal(actual.radialVelocityKmS,expected.radial_velocity);assert.equal(actual.radialVelocityErrorKmS,expected.radial_velocity_error);assert.equal(actual.radialVelocityAvailable,expected.radialVelocityAvailable);}
 assert.equal(scientific.records.filter(record=>record.radialVelocityKmS===null).length,224);
});
test('display coordinates are derived and segregated from scientific coordinates',()=>{
 assert.equal(render.records.length,303);assert.match(render.displayCoordinatePolicy,/not catalog coordinates/i);
 for(let index=0;index<303;index++){assert.equal(render.records[index].sourceId,scientific.records[index].sourceId);assert.deepEqual(render.records[index].catalogPosition,{raDeg:scientific.records[index].raDeg,decDeg:scientific.records[index].decDeg,distancePc:scientific.records[index].distancePc});assert(Number.isFinite(render.records[index].display.x));assert(Number.isFinite(render.records[index].display.y));}
});
test('source and product hashes match exact deployed bytes',async()=>{
 assert.equal(product.sourceSha256,sha(await bytes('../assets/deep-space/nearby-stars/nearby-stars-10pc.json')));
 assert.equal(manifest.sourceSha256,product.sourceSha256);assert.equal(manifest.productHash,sha(await bytes('./output/nearby-stars-gcns-10pc-v1/scientific.json')));assert.equal(product.scientificPayloadSha256,manifest.productHash);
 for(const file of manifest.outputFiles){const value=await bytes(`./output/nearby-stars-gcns-10pc-v1/${file}`);assert.equal(manifest.checksums[file].bytes,value.length);assert.equal(manifest.checksums[file].sha256,sha(value));}
});
test('extension integrates one static product without mutating frozen registries',()=>{
 assert.equal(extension.objects.length,1);assert.equal(extension.products.length,1);assert.equal(extension.products[0].productId,'pcs-cartography:nearby-stars:gcns-10pc:catalog-position:v1');assert.equal(extension.products[0].viewCount,1);
 assert.equal(sha(baseBytes),'eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7');assert.equal(JSON.parse(baseBytes).products.length,114);
 assert.equal(sha(temporalBytes),'ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24');assert.equal(JSON.parse(temporalBytes).products.length,68);
});
test('Track A and Track B reuse the same canonical source path',async()=>{
 const trackA=await readFile(new URL('../nearby-stars.js',import.meta.url),'utf8'),gallery=await readFile(new URL('./product-gallery.js',import.meta.url),'utf8');
 assert.match(trackA,/nearby-stars-\$\{id\}\.json/);assert.match(gallery,/nearby-stars-gcns-10pc-v1\/registry\.json/);assert.equal(product.sourceSha256,'8f1196928224bea4d119ac2bfb8a2a9c99e3edd826fce5341295087a2b8f3f4e');
});
test('product remains static observation-only Cartography',()=>{
 assert.equal(product.productMode,'SCIENTIFIC_PLATE');assert.equal(product.scientificFidelity,'OBSERVED / CATALOG');assert.equal(product.epoch,'J2016.0');assert.equal(product.coordinateFrame,'ICRS');assert.match(scientific.nullPolicy,/not zero/);assert.equal(product.epochMode,'SOURCE_CATALOG_EPOCH');assert.equal(product.viewCount,undefined);assert.equal(scientific.semanticType,'CATALOG_POSITION_SET');assert(scientific.limitations.some(item=>/no temporal propagation, trajectory, interpolation, synthetic completion, or field/i.test(item)));
});

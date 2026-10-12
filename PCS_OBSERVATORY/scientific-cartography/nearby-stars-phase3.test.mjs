import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url))),bytes=async path=>readFile(new URL(path,import.meta.url)),sha=value=>createHash('sha256').update(value).digest('hex');
const source=await read('../assets/deep-space/nearby-stars/nearby-stars-10pc.json');
const phase1=await read('./output/nearby-stars-gcns-10pc-v1/scientific.json');
const phase2=await read('./output/nearby-stars-gcns-10pc-mollweide-v1/scientific.json');
const phase3=await read('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/scientific.json');
const render=await read('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/render.json');
const product=await read('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/product.json');
const manifest=await read('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/manifest.json');
const extension=await read('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/registry.json');

test('all 303 canonical sources pass explicit angular and distance admission',()=>{
 assert.equal(source.records.length,303);assert.equal(phase3.eligibleRecords,303);assert.equal(phase3.excludedRecords,0);assert.equal(phase3.records.length,303);
 for(const record of source.records){assert(Number.isFinite(record.ra)&&record.ra>=0&&record.ra<360);assert(Number.isFinite(record.dec)&&record.dec>=-90&&record.dec<=90);assert(Number.isFinite(record.distancePc)&&record.distancePc>0);assert.equal(record.distanceMethod,'GCNS geometric distance posterior median (dist_50)');assert.equal(record.distanceIntervalPc.length,2);assert(record.distanceIntervalPc.every(Number.isFinite));}
});
test('source identity set and order equal Phase 1, Phase 2 and Track A canonical source',()=>{
 const ids=source.records.map(record=>String(record.source_id)),one=phase1.records.map(record=>record.sourceId),two=phase2.records.map(record=>record.sourceId),three=phase3.records.map(record=>record.sourceId);
 assert.deepEqual(three,ids);assert.deepEqual(new Set(three),new Set(one));assert.deepEqual(new Set(three),new Set(two));assert.equal(new Set(three).size,303);
});
test('ICRS spherical to Cartesian equations are accurate and distance preserving',()=>{
 let maxEquationError=0,maxDistanceError=0;
 for(let index=0;index<source.records.length;index++){const original=source.records[index],record=phase3.records[index],ra=original.ra*Math.PI/180,dec=original.dec*Math.PI/180,expected=[original.distancePc*Math.cos(dec)*Math.cos(ra),original.distancePc*Math.cos(dec)*Math.sin(ra),original.distancePc*Math.sin(dec)],actual=[record.cartesian.xPc,record.cartesian.yPc,record.cartesian.zPc];for(let axis=0;axis<3;axis++)maxEquationError=Math.max(maxEquationError,Math.abs(expected[axis]-actual[axis]));maxDistanceError=Math.max(maxDistanceError,Math.abs(Math.hypot(...actual)-original.distancePc));assert.deepEqual(record.spherical,{raDeg:original.ra,decDeg:original.dec,distancePc:original.distancePc,distanceMethod:original.distanceMethod,distanceIntervalPc:original.distanceIntervalPc});}
 assert(maxEquationError<1e-13,'equation error '+maxEquationError);assert(maxDistanceError<1e-13,'distance error '+maxDistanceError);
});
test('Cartesian to spherical round-trip stays within stated tolerance',()=>{
 let maxAngularErrorDeg=0,maxDistanceErrorPc=0;
 for(const record of phase3.records){const {xPc:x,yPc:y,zPc:z}=record.cartesian,d=Math.hypot(x,y,z),ra=(Math.atan2(y,x)*180/Math.PI+360)%360,dec=Math.asin(z/d)*180/Math.PI,wrapped=Math.min(Math.abs(ra-record.spherical.raDeg),360-Math.abs(ra-record.spherical.raDeg));maxAngularErrorDeg=Math.max(maxAngularErrorDeg,wrapped,Math.abs(dec-record.spherical.decDeg));maxDistanceErrorPc=Math.max(maxDistanceErrorPc,Math.abs(d-record.spherical.distancePc));}
 assert(maxAngularErrorDeg<1e-12,'angular round-trip '+maxAngularErrorDeg+' deg');assert(maxDistanceErrorPc<1e-13,'distance round-trip '+maxDistanceErrorPc+' pc');
});
test('null radial velocities and admitted uncertainty metadata remain explicit',()=>{
 assert.equal(source.records.filter(record=>record.radial_velocity===null).length,224);assert.equal(phase3.records.filter(record=>record.radialVelocityKmS===null).length,224);
 for(let index=0;index<303;index++){const original=source.records[index],record=phase3.records[index];assert.equal(record.radialVelocityKmS,original.radial_velocity);assert.equal(record.radialVelocityErrorKmS,original.radial_velocity_error);assert.deepEqual(record.angularUncertainty,{raErrorMas:original.ra_error,decErrorMas:original.dec_error,parallaxMas:original.parallax,parallaxErrorMas:original.parallax_error});assert.deepEqual(record.qualityFlags,original.qualityFlags);assert.deepEqual(record.uncertaintyNotes,original.uncertaintyNotes);}
 assert.match(phase3.uncertaintyPolicy,/do not imply greater precision/i);assert.match(phase3.nullPolicy,/not zero/i);
});
test('frame, epoch, units, physical/display separation and limitations are explicit',()=>{
 assert.equal(phase3.coordinates.inputFrame,'ICRS');assert.equal(phase3.coordinates.outputFrame,'ICRS Cartesian');assert.equal(phase3.coordinates.referenceEpoch,'J2016.0');assert.equal(phase3.coordinates.cartesianUnits,'pc');assert.match(phase3.transformation.displayPolicy,/display-only/);assert.equal(product.productMode,'INTERACTIVE_3D');assert.equal(render.records.length,303);assert.equal(render.physicalCoordinates.units,'pc');assert(phase3.limitations.some(value=>/no proper-motion propagation/i.test(value)));
});
test('source, product, Phase 1/2 and frozen registries have exact hashes',async()=>{
 assert.equal(sha(await bytes('../assets/deep-space/nearby-stars/nearby-stars-10pc.json')),'8f1196928224bea4d119ac2bfb8a2a9c99e3edd826fce5341295087a2b8f3f4e');
 assert.equal(sha(await bytes('./output/nearby-stars-gcns-10pc-v1/scientific.json')),'971e564147df0907fc7ab5ca5a6c3c590457165a50d9c65ea136769d32b19079');
 assert.equal(sha(await bytes('./output/nearby-stars-gcns-10pc-mollweide-v1/scientific.json')),'7e40188b2446f8c69030c32b5f2e084ef326b766827553d81c2cef2aa97e5095');
 assert.equal(sha(await bytes('./product-gallery-registry.json')),'eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7');
 assert.equal(sha(await bytes('./output/temporal-4d-v1/registry.json')),'ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24');
 assert.equal(manifest.productHash,sha(await bytes('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/scientific.json')));assert.equal(product.scientificPayloadSha256,manifest.productHash);
});
test('manifest, registry and supported exports are internally complete',async()=>{
 assert.equal(extension.products[0].productId,phase3.productId);assert.equal(extension.products[0].interactive3d,true);assert.deepEqual(extension.products[0].availableFormats,['SVG','PNG','JSON','CSV']);
 for(const file of manifest.outputFiles){const value=await bytes('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/'+file);assert.equal(manifest.checksums[file].bytes,value.length);assert.equal(manifest.checksums[file].sha256,sha(value));}
});
test('build is deterministic including product hash and all declared files',async()=>{
 const files=['scientific.json','render.json','product.json','provenance.json','plate.svg','plate.png','data.csv','manifest.json','registry.json'],before=new Map(await Promise.all(files.map(async file=>[file,sha(await bytes('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/'+file))])));
 execFileSync(process.execPath,[new URL('./build-nearby-stars-10pc-3d.mjs',import.meta.url).pathname]);
 for(const [file,hash] of before)assert.equal(sha(await bytes('./output/nearby-stars-gcns-10pc-icrs-cartesian-v1/'+file)),hash,file);
});
test('builder contains an explicit fail-closed admission gate',async()=>{
 const script=await readFile(new URL('./build-nearby-stars-10pc-3d.mjs',import.meta.url),'utf8');assert.match(script,/if\(excluded\.length\)throw Error/);
 const altered=structuredClone(source);altered.records[0].distancePc=null;assert.equal(altered.records.filter(record=>!Number.isFinite(record.distancePc)||record.distancePc<=0).length,1);
});

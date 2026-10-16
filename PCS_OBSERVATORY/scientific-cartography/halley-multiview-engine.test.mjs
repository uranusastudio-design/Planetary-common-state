import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {directions} from './multiview-engine.mjs';
import {halleyModel,makeHalleySpec,projectHalleyPath,renderHalleySvg} from './halley-multiview-engine.mjs';

const product=JSON.parse(await readFile(new URL('./output/phase-1/halley-orbit-analysis-full.json',import.meta.url)));
const registry=JSON.parse(await readFile(new URL('./output/phase-1/orbital-registries.json',import.meta.url)));
const gallery=await readFile(new URL('./index.html',import.meta.url),'utf8');
const original=JSON.stringify({paths:product.paths,objects:product.objects}),model=halleyModel(product,registry),version={commit:'test',engine:'test'};

test('Halley capability gate uses canonical 3D orbit and authoritative registry metadata',()=>{
  const orbit=model.paths.find(path=>path.id==='sbdb:1000036');assert.equal(orbit.points.length,1081);assert(Math.max(...orbit.points.map(point=>Math.abs(point[2])))>1);
  assert.equal(model.record.reference_frame.id,'HELIOCENTRIC_ECLIPTIC_J2000');assert.equal(model.record.source.name,'NASA/JPL SBDB + Horizons');
  assert.equal(model.sourceGeometrySha256,product.scientificGeometryHash);assert.equal(JSON.stringify({paths:product.paths,objects:product.objects}),original);
});

test('8/16/32/64 reuse the accepted deterministic view directions and retain one object identity',()=>{
  for(const count of [8,16,32,64]){const spec=makeHalleySpec(product,registry,version,count);assert.deepEqual(spec.views.map(v=>[v.azimuth,v.pitch]),directions(count).map(v=>[v.azimuth,v.pitch]));assert.equal(spec.canonicalObjectId,'sbdb:1000036');assert.equal(spec.canonicalName,'1P/Halley');assert.equal(spec.viewCount,count);assert.equal(spec.orbitSampleCount,1081);assert.equal(spec.transformations.synthetic,0);assert.equal(spec.transformations.perViewRefit,false);}
});

test('camera changes only: fixed target, scale, bounds, orbital coordinates, elements and epoch',()=>{
  const specs=[8,16,32,64].map(count=>makeHalleySpec(product,registry,version,count));for(const key of ['cameraTarget','dataBounds','scalePixelsPerAu','geometrySha256','orbitalElements','epoch','coordinateFrame'])assert.equal(new Set(specs.map(spec=>JSON.stringify(spec[key]))).size,1,key);
  assert.equal(JSON.stringify({paths:product.paths,objects:product.objects}),original);
});

test('rigid projection round-trips the complete Halley orbit without mutation',()=>{
  const spec=makeHalleySpec(product,registry,version,64),orbit=model.paths.find(path=>path.id==='sbdb:1000036');let maximumError=0;
  for(const view of spec.views){const projected=projectHalleyPath(orbit,spec,view);for(const point of projected){const source=orbit.points[point.index],coords=[(point.x-960)/spec.scalePixelsPerAu,(550-point.y)/spec.scalePixelsPerAu,point.z],recovered=[0,1,2].map(i=>spec.cameraTarget[i]+coords[0]*view.right[i]+coords[1]*view.up[i]+coords[2]*view.direction[i]);maximumError=Math.max(maximumError,Math.hypot(...recovered.map((value,i)=>value-source[i])));}}
  assert(maximumError<1e-12);assert.equal(JSON.stringify({paths:product.paths,objects:product.objects}),original);console.log(JSON.stringify({maximumRoundtripErrorAu:maximumError,scientificMutation:false}));
});

test('Halley SVG and manifest contain no Laniakea identity, geometry or text',()=>{const spec=makeHalleySpec(product,registry,version,64),svg=renderHalleySvg(model,spec,spec.views[0]);assert.match(svg,/1P\/HALLEY/);assert.match(svg,/sbdb:1000036/);assert.doesNotMatch(svg,/Laniakea|CF4|voxel/i);assert.equal((svg.match(/data-object-id="sbdb:1000036"/g)||[]).length,2);});

test('invalid or planar substitutes fail the scientific capability gate',()=>{const wrong=structuredClone(product);wrong.objectId='fake';assert.throws(()=>halleyModel(wrong,registry));const planar=structuredClone(product);planar.paths.find(path=>path.id==='sbdb:1000036').points.forEach(point=>point[2]=0);assert.throws(()=>halleyModel(planar,registry));});

test('gallery uses the current static-product-state sequence-player cache key',()=>{assert.match(gallery,/sequence-viewer\.js\?v=local-group-static-product-state-v1/);assert.doesNotMatch(gallery,/sequence-viewer\.js\?v=multiview-v2/);});

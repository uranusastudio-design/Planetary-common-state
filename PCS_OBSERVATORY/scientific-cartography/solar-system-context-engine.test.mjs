import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {solarSystemContextModel,makeSolarSystemContextSpec,sampleOsculatingElements} from './solar-system-context-engine.mjs';

const product=JSON.parse(await readFile(new URL('./output/phase-1/halley-orbit-analysis-full.json',import.meta.url)));
const registry=JSON.parse(await readFile(new URL('./output/phase-1/orbital-registries.json',import.meta.url)));
const model=solarSystemContextModel(product,registry);

test('uses the shared Halley canonical identity and all supported heliocentric context objects',()=>{
  assert.equal(model.halleyRecord.object_id,'sbdb:1000036');
  assert.equal(model.objects.length,15);
  assert.equal(model.paths.length,14);
  for(const name of ['Sun','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Ceres','Pluto','Haumea','Makemake','Eris','1P/Halley'])assert(model.objects.some(x=>x.name===name));
});

test('keeps Moon excluded until an explicit Earth-centered to heliocentric transform exists',()=>{
  assert.equal(model.moonExcluded,true);
  assert.equal(model.objects.some(x=>x.id==='moon'),false);
  assert.equal(registry.solarSystem.find(x=>x.object_id==='moon').reference_frame.origin,'Earth');
});

test('reference orbit samples are deterministic and close in three dimensions',()=>{
  for(const record of registry.solarSystem.filter(x=>['planet','dwarf_planet'].includes(x.object_type))){
    const points=sampleOsculatingElements(record);
    assert.equal(points.length,361);
    assert(Math.hypot(...points[0].map((v,i)=>v-points.at(-1)[i]))<1e-12);
    assert(points.every(p=>p.length===3&&p.every(Number.isFinite)));
  }
});

test('8 16 32 and 64 specs preserve identity geometry bounds frame epoch and physical scale',()=>{
  const specs=[8,16,32,64].map(count=>makeSolarSystemContextSpec(product,registry,{commit:'test',engine:'engine'},count));
  for(const [i,spec] of specs.entries()){
    assert.equal(spec.views.length,[8,16,32,64][i]);
    assert.equal(spec.canonicalObjectId,'sbdb:1000036');
    assert.equal(spec.contextObjectCount,14);
    assert.equal(spec.renderedObjectCount,15);
    assert.equal(spec.referenceOrbitCount,14);
    assert.equal(spec.coordinateFrame,'HELIOCENTRIC_ECLIPTIC_J2000');
    assert.equal(spec.scaleMode,'PHYSICAL_LINEAR');
    assert.equal(spec.transformations.perViewRefit,false);
    assert.equal(spec.transformations.geometryMutation,false);
    assert.equal(spec.transformations.synthetic,0);
    assert.equal(spec.geometrySha256,specs[0].geometrySha256);
    assert.deepEqual(spec.dataBounds,specs[0].dataBounds);
    assert.equal(spec.epoch,specs[0].epoch);
  }
});

test('future propagation is not claimed by the context product',()=>{
  const spec=makeSolarSystemContextSpec(product,registry,{commit:'test',engine:'engine'},32);
  assert(spec.knownLimitations.some(x=>x.includes('not multi-body propagated trajectories')));
  assert(!JSON.stringify(spec).includes('PREDICTED EPHEMERIS'));
});

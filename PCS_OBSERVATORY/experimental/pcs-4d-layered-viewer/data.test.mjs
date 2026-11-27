import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {loadData} from './data.mjs';
import {sha256,stableStringify,geometricMinimum,temporalEncounters} from './science.mjs';

const root = new URL('../../', import.meta.url);
const read = name => fs.readFile(new URL(name, root));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const localFetch = async url => new Response(await fs.readFile(url));

test('all 17 frozen trajectories are accounted for: 16 admitted objects and one explicit Moon frame conflict', async () => {
  const {products:allProducts,pending} = await loadData({fetchImpl:localFetch});
  const products=allProducts.filter(p=>p.canonicalObjectId!=='sbdb:1000036');
  assert.equal(allProducts.length,17);
  assert.deepEqual(products.map(p=>p.name),['Earth','Mars','Neptune','Pluto','Eris','Sun','Mercury','Venus','Jupiter','Saturn','Uranus','Ceres','Haumea','Makemake','2I/Borisov','3I/ATLAS']);
  assert.equal(pending.length,2);assert.equal(pending[0].name,'2026 ED138');
  assert.equal(pending.find(p=>p.canonicalObjectId==='moon').status,'FRAME_CONFLICT');
  const catalog=JSON.parse(await read('scientific-cartography/output/temporal-4d-v1/catalog.json'));
  assert.deepEqual(new Set([...products.map(p=>p.canonicalObjectId),'moon']),new Set(catalog.products.filter(p=>p.productType==='TRAJECTORY').map(p=>p.objectId)));
  for (const product of products) {
    const source = JSON.parse(await fs.readFile(new URL(product.provenance.originalProduct,import.meta.url)));
    assert.equal(product.samples.length,64);
    assert.deepEqual(product.samples.map(s=>s.position),source.scientific_coordinates.samples.map(s=>s.position));
    assert.deepEqual(product.samples.map(s=>s.epoch),source.scientific_coordinates.sample_epochs);
    assert.equal(product.samples.filter(s=>s.velocity !== null).length,1);
    assert.equal(product.timeScale,'UTC');assert.equal(product.velocityTimeScale,'TDB');
    assert.match(product.source.license,/NOT_DECLARED/);
    assert(Object.isFrozen(product.samples[0].position));
  }
});

test('tampered source bytes cannot be silently admitted; other products survive', async () => {
  const result = await loadData({fetchImpl: async url => {
    const bytes=await fs.readFile(url);
    return new Response(url.pathname.endsWith('/earth/trajectory/scientific.json') ? Buffer.concat([bytes,Buffer.from(' ')]) : bytes);
  }});
  assert.equal(result.products.length,16);
  assert.match(result.pending.find(p=>p.name==='Earth').reasons.join(' '),/SOURCE_HASH_MISMATCH/);
});

test('scientific payload hash is separately verified from artifact byte hash', async () => {
  const sourcePath='scientific-cartography/output/temporal-4d-v1/earth/trajectory/scientific.json';
  const source=JSON.parse(await read(sourcePath));source.scientific_coordinates.samples[0].position[0]+=1;
  const changed=JSON.stringify(source);
  const result=await loadData({fetchImpl:async url=>{
    if(url.pathname.endsWith('/earth/trajectory/scientific.json'))return new Response(changed);
    if(url.pathname.endsWith('/data-manifest.json')){
      const manifest=JSON.parse(await fs.readFile(url));manifest.artifacts[0].trajectory.sha256=hash(changed);return new Response(JSON.stringify(manifest));
    }
    return localFetch(url);
  }});
  assert.match(result.pending.find(p=>p.name==='Earth').reasons.join(' '),/SCIENTIFIC_HASH_MISMATCH/);
});

test('unknown time mapping evidence fails closed for the whole selection', async () => {
  await assert.rejects(loadData({fetchImpl:async url => new Response(url.pathname.endsWith('/solar-system-core.js') ? 'unverified code' : await fs.readFile(url))}),/SOURCE_HASH_MISMATCH/);
});

test('missing source is pending and never replaced by a different body', async () => {
  const result=await loadData({fetchImpl:async url=>url.pathname.includes('/neptune/') ? new Response('',{status:503}) : localFetch(url)});
  assert.equal(result.products.length,16);
  assert.match(result.pending.find(p=>p.name==='Neptune').reasons.join(' '),/SOURCE_UNAVAILABLE/);
});

test('all 1024 admitted stored positions reproduce from the original UTC-to-TDB evaluator', async () => {
  // This is an audit test only. Production adapter never imports/evaluates these
  // scripts, calls stateAt, or synthesizes a sample between stored epochs.
  const window={}, context=vm.createContext({window,Date,Math,RangeError,Object,Number,String,Boolean,Infinity,Set});
  for (const name of ['deep-space-registry.js','solar-system-core.js','data/solar-system/normalized/major-bodies-horizons-de441.js','data/solar-system/normalized/small-bodies-sbdb.js','data/solar-system/normalized/interstellar-objects-horizons.js','deep-space-ephemeris-cache.js','deep-space-ephemeris.js','deep-space-temporal-state.js','small-body-catalog.js','interstellar-objects.js','deep-space-temporal-evolution.js']) {
    vm.runInContext((await read(name)).toString(),context,{filename:name});
  }
  const {products}=await loadData({fetchImpl:localFetch});
  for(const product of products.filter(p=>p.canonicalObjectId!=='sbdb:1000036'))for(const sample of product.samples){
    const original=window.PCSDeepSpaceTemporalEvolution.stateAt({objectId:product.canonicalObjectId,epoch:sample.epoch});
    assert.equal(original.available,true);assert.equal(original.timeStandard,'TDB');
    assert.deepEqual([...original.positionAu],sample.position);
    if(sample.velocity)assert.deepEqual([...original.velocityAuPerDay],sample.velocity);
  }
});

test('the original five complete scientific contracts and Earth/Mars comparison results are unchanged', async () => {
  const {products}=await loadData({fetchImpl:localFetch});
  // Recorded from the already deployed five-object adapter before this extension.
  assert.equal(await sha256(stableStringify(products.slice(0,5))),'b30b11b1b1d307213c8384a16853c8a9158ae379070a091bee614dceaa6a3511');
  const geometric=geometricMinimum(products[0],products[1]),temporal=temporalEncounters(products[0],products[1]);
  assert.equal(geometric.minimum.distance,1.4198830974166603);
  assert.equal(geometric.minimum.epochA,'2026-08-01T00:00:00.000Z');
  assert.equal(geometric.minimum.epochB,'2026-06-01T00:00:00.000Z');
  assert.equal(temporal.minimum.distance,1.9976061112343568);
  assert.equal(temporal.minimum.relativeVelocity,null);
});

test('Moon original data is preserved but cannot enter heliocentric comparison under its conflicting label',async()=>{
  const {products,pending}=await loadData({fetchImpl:localFetch});
  const moon=pending.find(p=>p.canonicalObjectId==='moon');
  assert.equal(moon.status,'FRAME_CONFLICT');assert.match(moon.reasons[0],/500@399/);
  assert(!products.some(p=>p.canonicalObjectId==='moon'));
  const original=JSON.parse(await read('scientific-cartography/output/temporal-4d-v1/moon/trajectory/scientific.json'));
  assert.match(original.scientific_coordinates.reference_frame,/heliocentric/);
  assert(Math.hypot(...original.scientific_coordinates.samples[0].position)<0.003);
});

test('Sun admission requires unchanged zero origin values, not a fabricated observed trajectory',async()=>{
  const {products}=await loadData({fetchImpl:localFetch}),sun=products.find(p=>p.canonicalObjectId==='sun');
  assert(sun.samples.every(s=>s.position.every(n=>n===0)));
  assert.deepEqual(sun.samples[0].velocity,[0,0,0]);assert.equal(sun.samples[1].velocity,null);
  assert.match(sun.limitations.join(' '),/origin by definition/);
  const source=JSON.parse(await read('scientific-cartography/output/temporal-4d-v1/sun/trajectory/scientific.json'));
  source.scientific_coordinates.samples[0].position[0]=1;
  source.scientific_hash=hash(JSON.stringify(source.scientific_coordinates));
  const changed=JSON.stringify(source);
  const result=await loadData({fetchImpl:async url=>{
    if(url.pathname.endsWith('/sun/trajectory/scientific.json'))return new Response(changed);
    if(url.pathname.endsWith('/data-manifest.json')){
      const manifest=JSON.parse(await fs.readFile(url)),pin=manifest.artifacts.find(p=>p.canonicalObjectId==='sun').trajectory;
      pin.sha256=hash(changed);pin.scientificHash=source.scientific_hash;return new Response(JSON.stringify(manifest));
    }
    return localFetch(url);
  }});
  assert.match(result.pending.find(p=>p.name==='Sun').reasons.join(' '),/ORIGIN_DEFINITION_MISMATCH/);
});

test('interstellar source metadata retains unknown acquisition time, observation arc, model limitations and element errors',async()=>{
  const {products}=await loadData({fetchImpl:localFetch});
  for(const p of products.filter(p=>p.canonicalObjectId.startsWith('interstellar:'))){
    assert.equal(p.source.retrievedAt,null);
    assert.equal(p.source.generatedAt,'2026-08-12T02:37:19.056Z');
    assert.equal(p.source.retrievalStatus,'NOT_DECLARED_IN_FROZEN_METADATA');
    assert.match(p.source.retrievalReason,/Generation time/);
    assert.equal(p.provenance.retrievalMetadata.reason,p.source.retrievalReason);
    assert(p.provenance.originalSourceRecord.elementUncertainty.e>0);
    assert(p.provenance.originalSourceRecord.modelParameters.length>0);
    assert.equal(p.provenance.observationArc.sampleStatus,'EPHEMERIS_DERIVED_OUTSIDE_OBSERVATION_ARC');
    assert(p.samples.every(s=>s.epoch.slice(0,10)>p.provenance.observationArc.end));
    assert.equal(p.dataLevel,'MODEL_DERIVED');
    assert.equal(p.provenance.sourceValidation.comparisons.length,2);
    assert.match(p.provenance.upstreamManifest,/interstellar-objects-horizons\.js/);
    assert(!stableStringify(p).includes('undefined'));
  }
});

test('failed interstellar evidence refuses both affected products without losing the 15 independent objects',async()=>{
  const result=await loadData({fetchImpl:async url=>url.pathname.endsWith('/interstellar-objects/authoritative-position-comparison.json')?new Response('unavailable',{status:503}):localFetch(url)});
  assert.equal(result.products.length,15);
  for(const id of ['interstellar:2I','interstellar:3I'])assert.match(result.pending.find(p=>p.canonicalObjectId===id).reasons.join(' '),/SOURCE_UNAVAILABLE/);
});

test('an undeclared source family cannot fall through to the dwarf validator',async()=>{
  const result=await loadData({fetchImpl:async url=>{
    if(url.pathname.endsWith('/data-manifest.json')){
      const manifest=JSON.parse(await fs.readFile(url));manifest.artifacts.find(p=>p.name==='Pluto').sourceFamily='unknown';return new Response(JSON.stringify(manifest));
    }
    return localFetch(url);
  }});
  assert.match(result.pending.find(p=>p.name==='Pluto').reasons.join(' '),/SOURCE_FAMILY_UNVERIFIED/);
});

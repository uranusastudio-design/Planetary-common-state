import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {loadData} from './data.mjs';

const root = new URL('../../', import.meta.url);
const read = name => fs.readFile(new URL(name, root));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const localFetch = async url => new Response(await fs.readFile(url));

test('real frozen artifacts admit five objects without adding or modifying coordinates', async () => {
  const {products,pending} = await loadData({fetchImpl:localFetch});
  assert.deepEqual(products.map(p=>p.name),['Earth','Mars','Neptune','Pluto','Eris']);
  assert.equal(pending.length,1);assert.equal(pending[0].name,'2026 ED138');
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
  assert.equal(result.products.length,4);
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
  assert.equal(result.products.length,4);
  assert.match(result.pending.find(p=>p.name==='Neptune').reasons.join(' '),/SOURCE_UNAVAILABLE/);
});

test('all 320 stored positions reproduce from the pinned original UTC-to-TDB evaluator', async () => {
  // This is an audit test only. Production adapter never imports/evaluates these
  // scripts, calls stateAt, or synthesizes a sample between stored epochs.
  const window={}, context=vm.createContext({window,Date,Math,RangeError,Object,Number,String,Boolean,Infinity,Set});
  for (const name of ['deep-space-registry.js','solar-system-core.js','data/solar-system/normalized/major-bodies-horizons-de441.js','data/solar-system/normalized/small-bodies-sbdb.js','data/solar-system/normalized/interstellar-objects-horizons.js','deep-space-ephemeris-cache.js','deep-space-ephemeris.js','deep-space-temporal-state.js','small-body-catalog.js','interstellar-objects.js','deep-space-temporal-evolution.js']) {
    vm.runInContext((await read(name)).toString(),context,{filename:name});
  }
  const {products}=await loadData({fetchImpl:localFetch});
  for(const product of products)for(const sample of product.samples){
    const original=window.PCSDeepSpaceTemporalEvolution.stateAt({objectId:product.canonicalObjectId,epoch:sample.epoch});
    assert.equal(original.available,true);assert.equal(original.timeStandard,'TDB');
    assert.deepEqual([...original.positionAu],sample.position);
    if(sample.velocity)assert.deepEqual([...original.velocityAuPerDay],sample.velocity);
  }
});

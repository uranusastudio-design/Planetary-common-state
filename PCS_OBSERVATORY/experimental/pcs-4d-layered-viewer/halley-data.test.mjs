import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadData} from './data.mjs';
import {sha256,stableStringify,temporalEncounters,velocityAt} from './science.mjs';
import {parseHalleyVectors} from './halley-vectors.mjs';

const localFetch=async url=>new Response(await fs.readFile(url));
const source=async name=>JSON.parse(await fs.readFile(new URL('./halley-source-v1/'+name,import.meta.url)));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('Halley adds 64 provider state vectors without changing any of the original 16 contracts',async()=>{
  const {products}=await loadData({fetchImpl:localFetch});
  assert.equal(products.length,17);
  assert.equal(await sha256(stableStringify(products.slice(0,16))),'4ee143d507e95a38146463c1f36d2c8eece59a34a024e7f73aa1b3afba79f6ef');
  const halley=products.at(-1),earth=products[0],raw=await source('raw-response.json');
  assert.equal(halley.canonicalObjectId,'sbdb:1000036');assert.equal(halley.name,'1P/Halley');
  assert.equal(halley.samples.length,64);assert.deepEqual(halley.samples.map(s=>s.epoch),earth.samples.map(s=>s.epoch));
  const rows=raw.responses.flatMap(response=>JSON.parse(response.body).result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map(line=>line.split(',').map(x=>x.trim())));
  for(const [i,row]of rows.entries()){
    assert.deepEqual(halley.samples[i].position,row.slice(2,5).map(Number));
    assert.deepEqual(halley.samples[i].velocity,row.slice(5,8).map(Number));
  }
  assert(Object.isFrozen(halley.samples[0].position));
  assert.equal(halley.timeScale,'UTC');assert.equal(halley.velocityTimeScale,'TDB');
  assert.notEqual(halley.dataLevel,'SOURCE_MEASUREMENT');assert.match(halley.source.version,/75/);
  assert(Number.isFinite(Date.parse(halley.source.retrievedAt)));
  assert.match(halley.limitations.join(' '),/1994|observation arc/i);
  assert.match(halley.uncertainty,/covariance/i);
  assert(halley.source.license);assert(halley.provenance);
});

test('Earth/Halley comparison uses exact common epochs and source TDB velocities',async()=>{
  const {products}=await loadData({fetchImpl:localFetch}),earth=products[0],halley=products.at(-1);
  const result=temporalEncounters(earth,halley);
  assert.equal(result.commonSampleCount,64);assert(result.minimum.distance>30);
  const event=result.samples.find(row=>row.epoch===earth.samples[0].epoch);
  assert(event);assert.deepEqual(event.relativeVelocity.vector,halley.samples[0].velocity.map((v,i)=>v-earth.samples[0].velocity[i]));
  assert.equal(result.samples[1].relativeVelocity,null);
  const velocity=velocityAt(halley,halley.samples[1].epoch);
  assert.deepEqual(velocity.vector,halley.samples[1].velocity);
  assert.equal(velocityAt(halley,'2026-06-01T00:00:01.000Z').vector,null);
});

test('Halley source failure and byte tampering isolate only Halley; never replace it with static orbit geometry',async()=>{
  for(const filename of ['product.json','raw-response.json','request.json','verification.json']){
    for(const mode of ['missing','corrupt']){
      const result=await loadData({fetchImpl:async url=>{
        if(url.pathname.endsWith('/halley-source-v1/'+filename))return mode==='missing'?new Response('',{status:503}):new Response(Buffer.concat([await fs.readFile(url),Buffer.from(' ')]));
        return localFetch(url);
      }});
      assert.equal(result.products.length,16);
      assert(!result.products.some(p=>p.canonicalObjectId==='sbdb:1000036'));
      assert.match(result.pending.find(p=>p.canonicalObjectId==='sbdb:1000036').reasons.join(' '),/SOURCE_(UNAVAILABLE|HASH_MISMATCH)/);
    }
  }
});

test('a re-pinned normalized Halley value still must match the pinned original provider vector',async()=>{
  const product=await source('product.json');product.samples[0].position[0]+=1;const changed=JSON.stringify(product);
  const report=await source('verification.json');report.files['product.json'].sha256=hash(changed);report.files['product.json'].bytes=Buffer.byteLength(changed);const changedReport=JSON.stringify(report);
  const result=await loadData({fetchImpl:async url=>{
    if(url.pathname.endsWith('/halley-source-v1/product.json'))return new Response(changed);
    if(url.pathname.endsWith('/halley-source-v1/verification.json'))return new Response(changedReport);
    if(url.pathname.endsWith('/data-manifest.json')){
      const manifest=JSON.parse(await fs.readFile(url));manifest.sourceFamilies.halley.product.sha256=hash(changed);manifest.sourceFamilies.halley.verification.sha256=hash(changedReport);return new Response(JSON.stringify(manifest));
    }
    return localFetch(url);
  }});
  assert.equal(result.products.length,16);
  assert.match(result.pending.find(p=>p.canonicalObjectId==='sbdb:1000036').reasons.join(' '),/HALLEY_SOURCE_VECTOR_MISMATCH/);
});

test('a missing provider coordinate or velocity never becomes zero during CSV parsing',async()=>{
  const raw=await source('raw-response.json'),request=await source('request.json');
  for(const index of [0,2,3,4,5,6,7])for(const value of ['', 'NaN','Infinity','0x10']){
    const payload=JSON.parse(raw.responses[0].body);
    const first=payload.result.split('$$SOE')[1].trim().split('\n')[0],fields=first.split(',');fields[index]=value;
    payload.result=payload.result.replace(first,fields.join(','));
    assert.throws(()=>parseHalleyVectors(payload,request.timeMapping.slice(0,32)),/Missing or invalid Horizons numeric field/);
  }
});

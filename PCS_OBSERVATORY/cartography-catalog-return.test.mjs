import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('./deep-space.js',import.meta.url),'utf8');
const restore=source.slice(source.indexOf('async function restoreCartographyReturn(){'),source.indexOf('  function initialize(options)'));
const manifest=JSON.parse(fs.readFileSync(new URL('./assets/deep-space/canonical-search/derived/manifest.json',import.meta.url)));
const rows=id=>(manifest.segments[id].shards||[manifest.segments[id]]).flatMap(shard=>JSON.parse(fs.readFileSync(new URL(shard.path,import.meta.url))).records);
function harness(id,find){
 const calls=[],status={textContent:''},url=new URL('https://planetarycommonstate.org/PCS_OBSERVATORY/?cartographyReturn=1&context=catalog&object='+encodeURIComponent(id));
 const box={URL,URLSearchParams,global:{location:{search:url.search,href:url.href},history:{replaceState:(_a,_b,url)=>calls.push(['clean',url])}},active:true,open:async()=>calls.push(['open']),q:()=>status,
  CanonicalSearch:{loadSegment:async segment=>{calls.push(['segment',segment]);return find(segment);}},renderCanonicalChoices:(_s,r)=>calls.push(['choices',r.length]),selectCanonical:async row=>calls.push(['selected',row.pcsObjectId,row.focusCapability,row.positionFidelity])};
 vm.createContext(box);vm.runInContext(restore+';global.run=restoreCartographyReturn;',box);return{run:box.global.run,calls,status};
}
test('catalog return restores exact core, compact and cosmic source IDs through existing selection policy',async()=>{
 for(const [id,segment]of [['pcs:open-cluster:ngc7789','CORE_P0'],['pcs-compact:frb:306786c089b3e86a','COMPACT'],['pcs:filament:tempel2014:1','COSMIC_WEB']]){
  const original=rows(segment).find(r=>r.pcsObjectId===id);assert.ok(original,id);
  const h=harness(id,s=>{assert.equal(s,segment);return[original];});assert.equal(await h.run(),true);
  assert.deepEqual(h.calls.find(c=>c[0]==='selected'),['selected',id,original.focusCapability,original.positionFidelity]);
  assert.ok(h.calls.find(c=>c[0]==='clean'));if(segment==='COMPACT')assert.equal(original.focusCapability,'FOCUS_DATA_NOT_YET_DEPLOYED');
 }
});
test('absent or failed source restores keep the URL and never substitute another object',async()=>{
 for(const find of [()=>[],()=>{throw Error('source unavailable');}]){
  const h=harness('unknown',find);assert.equal(await h.run(),false);assert.ok(h.status.textContent.includes('unavailable'));
  assert.equal(h.calls.some(c=>c[0]==='selected'||c[0]==='clean'),false);
 }
});

test('all 314 admitted neutron-star and Green SNR return IDs resolve with unchanged source evidence',async()=>{
 const compact=new Map(rows('COMPACT').map(r=>[r.pcsObjectId,r]));
 let total=0;
 for(const name of ['neutron-stars.json','snr-green-catalog.json']){
  const source=JSON.parse(fs.readFileSync(new URL(`./assets/deep-space/compact-transient/${name}`,import.meta.url)));
  for(const input of source.records){
   const record=compact.get(input.id);assert.ok(record,input.id);assert.equal(record.raDeg,input.raDeg);assert.equal(record.decDeg,input.decDeg);assert.equal(record.distance,null);assert.equal(record.positionFidelity,'POSITION_ANGULAR_ONLY');
   const original=record.sourceRecords.find(s=>s.id===input.id);assert.ok(original);assert.equal(original.confirmationStatus,input.confirmationStatus);assert.deepEqual(original.provenance,input.provenance);
   const h=harness(input.id,s=>{assert.equal(s,'COMPACT');return[record];});assert.equal(await h.run(),true);assert.equal(h.calls.find(c=>c[0]==='selected')[1],input.id);total++;
  }
 }
 assert.equal(total,314);
});

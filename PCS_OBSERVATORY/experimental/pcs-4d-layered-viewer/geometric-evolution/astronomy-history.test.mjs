import test from 'node:test';
import assert from 'node:assert/strict';
import {rebaseAstronomyHistoryLayers} from './astronomy-lab.mjs';

const old={precision:{digits:50},time:{referenceEpoch:'2026-01-01T00:00:00.000Z'},frames:[{t:'0',epoch:'2026-01-01T00:00:00.000Z'},{t:'30',epoch:'2026-01-31T00:00:00.000Z'}]};
const narrowed={precision:{digits:50},time:{referenceEpoch:'2026-01-10T00:00:00.000Z'},frames:[{t:'0',epoch:'2026-01-10T00:00:00.000Z'}]};
test('absolute history epochs survive narrowed windows and changed reference epochs',()=>{
 const layers=[{id:'HISTORICAL',timeStart:'0',timeEnd:'30',locked:true}],before=structuredClone(layers);
 const rebased=rebaseAstronomyHistoryLayers(layers,old,narrowed);
 assert.equal(rebased[0].timeStart,'-9');assert.equal(rebased[0].timeEnd,'21');
 assert.equal(rebased[0].timeStartEpoch,old.frames[0].epoch);assert.equal(rebased[0].timeEndEpoch,old.frames[1].epoch);
 assert.equal(rebased[0].locked,true);assert.deepEqual(layers,before);
 const restored=rebaseAstronomyHistoryLayers(rebased,narrowed,old);assert.equal(restored[0].timeStart,'0');assert.equal(restored[0].timeEnd,'30');
});
test('explicit All clears both history bounds while unresolved bounds fail without widening',()=>{
 const cleared=rebaseAstronomyHistoryLayers([{timeStart:null,timeStartEpoch:old.frames[0].epoch,timeEnd:'',timeEndEpoch:old.frames[1].epoch}],old,narrowed);
 assert.equal(cleared[0].timeStart,null);assert.equal(cleared[0].timeStartEpoch,null);assert.equal(cleared[0].timeEnd,null);assert.equal(cleared[0].timeEndEpoch,null);
 assert.throws(()=>rebaseAstronomyHistoryLayers([{timeStart:'1.23',timeEnd:null}],old,narrowed),/LAYER_EPOCH_UNRESOLVED/);
 const legacy={...narrowed,time:old.time,sources:[{samples:[old.frames[1]]}]};
 assert.equal(rebaseAstronomyHistoryLayers([{timeStart:'30',timeEnd:null}],legacy,narrowed)[0].timeStart,'21');
});

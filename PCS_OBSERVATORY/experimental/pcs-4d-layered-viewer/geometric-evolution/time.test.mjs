import test from 'node:test';import assert from 'node:assert/strict';
import {createContext} from './expression.mjs';import {makeTimeGrid,finiteTime,ExtendedTimeController} from './time.mjs';
const ctx=createContext({precision:120});
test('signed billion and 1e100 spans use fixed independent sample budgets',()=>{
 for(const magnitude of ['1e9','1e100']){const result=makeTimeGrid({start:'-'+magnitude,end:magnitude,samples:17},ctx);assert.equal(result.times.length,17);assert.equal(result.times[8],'0');assert(new ctx.D(result.times[16]).eq(magnitude));assert.equal(result.fixedTimeLimit,null);}
});
test('exact large timestamps retain offsets when precision supports them',()=>{
 const start='1'+'0'.repeat(100),end=(BigInt(start)+2n).toString();const result=makeTimeGrid({start,end,samples:3},ctx);assert(new ctx.D(result.times[1]).eq((BigInt(start)+1n).toString()));
 assert.throws(()=>makeTimeGrid({start,end,samples:3},createContext({precision:50})),e=>e.code==='PRECISION_LOSS');
});
test('logarithmic negative time and explicit signed segments keep boundaries',()=>{
 const log=makeTimeGrid({start:'-1',end:'-1e6',samples:7,method:'LOG'},ctx);assert.equal(log.times.length,7);assert(new ctx.D(log.times[3]).minus(-1000).abs().lt('1e-100'));
 assert.throws(()=>makeTimeGrid({start:'-1',end:'1',samples:3,method:'LOG'},ctx),e=>e.code==='DOMAIN');
 const segmented=makeTimeGrid({method:'SEGMENTED',segments:[{start:'-2',end:'-1',samples:2},{start:'1',end:'2',samples:2}]},ctx);assert.deepEqual(segmented.times,['-2','-1','1','2']);assert.deepEqual(segmented.breakBefore,[2]);
});
test('interval density refuses oversized workloads without enumerating the span',()=>{
 assert.throws(()=>makeTimeGrid({start:'0',end:'1e100',interval:'1',samples:10},ctx),e=>e.code==='RESOURCE_LIMIT');
 assert.deepEqual(makeTimeGrid({start:'0',end:'1',interval:'.4',samples:20},ctx).times,['0','0.4','0.8','1']);
});
test('infinity and unrepresentable underflow remain errors, never finite stand-ins',()=>{
 for(const value of ['Infinity','-Infinity','NaN','1e-9000000000000001','1e9000000000000001'])assert.throws(()=>finiteTime(value,ctx));
 assert.equal(finiteTime('0e-9000000000000001',ctx).toString(),'0');
});
test('presentation clock reverses/loops/pauses without changing timestamps',async()=>{
 const times=['-1e100','0','1e100'],events=[],clock=new ExtendedTimeController(times,{rate:60,onFrame:s=>events.push(s)});clock.seek(1);clock.step(-1);assert.equal(clock.snapshot().t,'-1e100');clock.loop=true;clock.step(-1);assert.equal(clock.snapshot().t,'1e100');clock.play(-1);await new Promise(r=>setTimeout(r,40));clock.pause();assert.equal(clock.snapshot().playing,false);assert.deepEqual(times,['-1e100','0','1e100']);assert(events.length>=4);clock.dispose();
});

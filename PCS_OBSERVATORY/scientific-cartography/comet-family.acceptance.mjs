import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {connect} from './cdp-client.mjs';

const output=resolve(process.env.QA_OUTPUT||'test-results/cartography-comet-family');await mkdir(output,{recursive:true});
const browser=await connect(Number(process.env.CDP_PORT||18841)),{send,evaluate}=browser,base=process.env.QA_URL||'http://127.0.0.1:8767/PCS_OBSERVATORY/scientific-cartography/';
const objects=[['2p','sbdb:1000025'],['21p','sbdb:1000032'],['55p','sbdb:1000095'],['67p','sbdb:1000012'],['96p','sbdb:1000061'],['109p','sbdb:1000140'],['c-1995-o1','sbdb:1000132']];
async function until(expression){const start=Date.now();while(Date.now()-start<20000){if(await evaluate(expression))return;await new Promise(resolve=>setTimeout(resolve,50));}throw Error('Timed out: '+expression);}
async function select(identity,product,count){await evaluate(`(()=>{const s=document.querySelector('[data-physical-scale]'),c=document.querySelector('[data-object-class]');s.value='SOLAR_SYSTEM';s.dispatchEvent(new Event('change'));c.value='COMET';c.dispatchEvent(new Event('change'));const o=document.querySelector('[data-object-event]'),p=document.querySelector('[data-product-type]');o.value=${JSON.stringify(identity)};o.dispatchEvent(new Event('change'));p.value=${JSON.stringify(product)};p.dispatchEvent(new Event('change'));const r=document.querySelector('[data-view-count]');r.value=${count};r.dispatchEvent(new Event('change'));})()`);await until(`document.querySelector('[data-counter]').textContent==='1 / ${count}'`);}
const result={products:{},responsive:{}};
try{
 await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:base});await until(`window.PCSCartographySequenceDebug?.().viewCount===32`);
 for(const [slug,identity] of objects)for(const [suffix,mode] of [['orbit','orbit-only'],['context','solar-system-context']])for(const count of [8,16,32,64]){
  await select(identity,suffix==='orbit'?'ORBIT_ONLY':'SOLAR_SYSTEM_CONTEXT',count);const state=await evaluate(`({debug:PCSCartographySequenceDebug(),src:document.querySelector('[data-frame]').src,title:document.querySelector('[data-sequence-title]').textContent,summary:document.querySelector('[data-product-summary]').textContent})`);
  assert.equal(state.debug.objectId,identity);assert.equal(state.debug.viewCount,count);assert.equal(state.debug.requestedCount,count);assert(state.src.includes(`/comet-family-v1/${slug}/${mode}/${count}/views/view-001.png`));assert(!/Laniakea|CF4/i.test(state.title+state.summary));assert(state.debug.cachedFrames<=3);assert.equal(state.debug.canvases,0);assert.equal(state.debug.cesiumLoaded,false);result.products[`${slug}:${mode}:${count}`]='PASS';
 }
 for(const [width,height] of [[1440,900],[390,844]]){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});await select('sbdb:1000140','SOLAR_SYSTEM_CONTEXT',64);result.responsive[`${width}x${height}`]=await evaluate(`({overflow:document.documentElement.scrollWidth>innerWidth,counter:document.querySelector('[data-counter]').textContent,debug:PCSCartographySequenceDebug()})`);assert.equal(result.responsive[`${width}x${height}`].overflow,false);}
 result.exceptions=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');result.networkFailures=browser.events.filter(event=>event.method==='Network.loadingFailed'&&!event.params.canceled);assert.equal(result.exceptions.length,0);assert.equal(result.networkFailures.length,0);result.status='PASS';await writeFile(resolve(output,'report.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({status:result.status,products:Object.keys(result.products).length,responsive:result.responsive,exceptions:0,networkFailures:0}));
}finally{await browser.close();}

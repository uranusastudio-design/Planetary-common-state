import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {connect} from './cdp-client.mjs';
const output=resolve(process.env.QA_OUTPUT||'test-results/cartography-solar-system-context');await mkdir(output,{recursive:true});
const browser=await connect(Number(process.env.CDP_PORT||18841)),{send,evaluate}=browser,base=process.env.QA_URL||'http://127.0.0.1:8767/PCS_OBSERVATORY/scientific-cartography/';
async function until(expression){const start=Date.now();while(Date.now()-start<20000){if(await evaluate(expression))return;await new Promise(resolve=>setTimeout(resolve,50));}throw Error('Timed out: '+expression);}
async function capture(name){const result=await send('Page.captureScreenshot',{format:'png'});await writeFile(resolve(output,name),Buffer.from(result.data,'base64'));}
const result={counts:{},responsive:{}};
try{
 await send('Network.setCacheDisabled',{cacheDisabled:true});
 for(const [width,height] of [[1440,900],[390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});await send('Page.navigate',{url:base});await until(`window.PCSCartographySequenceDebug?.().viewCount===32`);
  await evaluate(`(()=>{const s=document.querySelector('[data-object-event]');s.value='halley-solar-system';s.dispatchEvent(new Event('change'));document.querySelector('[data-sequence-player]').scrollIntoView();})()`);await until(`PCSCartographySequenceDebug().objectId==='sbdb:1000036'&&document.querySelector('[data-counter]').textContent==='1 / 32'&&document.querySelector('[data-frame]').src.includes('/halley-solar-system-context-v1/')`);
  result.responsive[width]=await evaluate(`({overflow:document.documentElement.scrollWidth>innerWidth,debug:PCSCartographySequenceDebug(),title:document.querySelector('[data-sequence-title]').textContent,summary:document.querySelector('[data-product-summary]').textContent,status:document.querySelector('[data-player-status]').textContent})`);
  assert.equal(result.responsive[width].overflow,false);assert.equal(result.responsive[width].debug.canvases,0);assert.equal(result.responsive[width].debug.cesiumLoaded,false);assert(result.responsive[width].debug.cachedFrames<=3);assert.match(result.responsive[width].title,/SOLAR SYSTEM CONTEXT/);assert.match(result.responsive[width].summary,/Sun \+ 8 planets \+ 5 dwarf planets \+ Halley/);await capture(`solar-context-${width}x${height}.png`);
 }
 for(const count of [8,16,32,64]){await evaluate(`(()=>{const r=document.querySelector('[data-view-count]');r.value=${count};r.dispatchEvent(new Event('change'));})()`);await until(`document.querySelector('[data-counter]').textContent==='1 / ${count}'`);result.counts[count]=await evaluate(`({debug:PCSCartographySequenceDebug(),src:document.querySelector('[data-frame]').src,summary:document.querySelector('[data-product-summary]').textContent})`);assert.equal(result.counts[count].debug.viewCount,count);assert(result.counts[count].debug.cacheUrls.every(url=>url.includes(`/halley-solar-system-context-v1/${count}/`)));}
 await evaluate(`document.querySelector('[data-next]').click()`);await until(`document.querySelector('[data-counter]').textContent==='2 / 64'`);await evaluate(`document.querySelector('[data-prev]').click()`);await until(`document.querySelector('[data-counter]').textContent==='1 / 64'`);
 result.exceptions=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');result.networkFailures=browser.events.filter(event=>event.method==='Network.loadingFailed'&&!event.params.canceled);assert.equal(result.exceptions.length,0);assert.equal(result.networkFailures.length,0);result.status='PASS';await writeFile(resolve(output,'report.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}

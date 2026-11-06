import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {connect} from './cdp-client.mjs';
import {COUNTS} from './multiview-engine.mjs';
const out=resolve(process.env.QA_OUTPUT||'test-results/cartography-multiview-v2');await mkdir(out,{recursive:true});
const browser=await connect(Number(process.env.CDP_PORT||18841)),{send,evaluate}=browser;
const base=process.env.QA_URL||'http://127.0.0.1:8767/PCS_OBSERVATORY/scientific-cartography/';
async function until(expr){const start=Date.now();while(Date.now()-start<20000){if(await evaluate(expr))return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out: '+expr);}
async function capture(file){const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(resolve(out,file),Buffer.from(r.data,'base64'));}
const results={responsive:{},counts:{}};
try{
 await send('Network.setCacheDisabled',{cacheDisabled:true});
 for(const [width,height] of [[1920,1080],[1440,900],[390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  await send('Page.navigate',{url:base});
  await until(`window.PCSCartographySequenceDebug?.().viewCount===32 && document.querySelector('[data-counter]').textContent==='1 / 32'`);
  await evaluate(`document.querySelector('[data-sequence-player]').scrollIntoView()`);
  results.responsive[width]=await evaluate(`({overflow:document.documentElement.scrollWidth>innerWidth,debug:PCSCartographySequenceDebug(),heap:performance.memory?.usedJSHeapSize,loadMs:performance.now()})`);
  assert.equal(results.responsive[width].overflow,false);assert.equal(results.responsive[width].debug.canvases,0);assert.equal(results.responsive[width].debug.cesiumLoaded,false);assert(results.responsive[width].debug.cachedFrames<=3);
  await capture(`gallery-${width}x${height}.png`);
 }
 for(const count of COUNTS){
  await evaluate(`(()=>{const r=document.querySelector('[data-view-count]');r.value=${count};r.dispatchEvent(new Event('change'));})()`);
  await until(`PCSCartographySequenceDebug().viewCount===${count} && document.querySelector('[data-counter]').textContent==='1 / ${count}'`);
  await evaluate(`document.querySelector('[data-prev]').click()`);
  await until(`document.querySelector('[data-counter]').textContent==='${count} / ${count}'`);
  results.counts[count]=await evaluate(`PCSCartographySequenceDebug()`);assert(results.counts[count].cacheUrls.every(u=>u.includes(`/${count}/`)));assert(results.counts[count].cachedFrames<=3);
 }
 await evaluate(`document.querySelector('[data-next]').click()`);await until(`document.querySelector('[data-counter]').textContent==='1 / 64'`);
 await evaluate(`document.querySelector('[data-play]').click()`);await until(`PCSCartographySequenceDebug().frame>1`);await evaluate(`document.querySelector('[data-pause]').click()`);assert.equal(await evaluate(`PCSCartographySequenceDebug().playing`),false);
 for(const id of ['plus-sgx','minus-sgx','plus-sgy','minus-sgy','plus-sgz','minus-sgz','isometric']){
  await evaluate(`document.querySelector('[data-diagnostic="${id}"]').click()`);await until(`document.querySelector('[data-counter]').textContent==='DIAGNOSTIC · ${id}'`);assert.equal(await evaluate('PCSCartographySequenceDebug().cachedFrames'),1);
 }
 // Deliberately unreachable manifest: fail explicitly, never substitute the 8-frame fixture.
 await evaluate(`window.__realFetch=window.fetch;window.fetch=()=>Promise.reject(new Error('intentional QA outage'));document.querySelector('[data-view-preset="16"]').click()`);
 await until(`document.querySelector('[data-player-status]').textContent.startsWith('BUNDLE UNAVAILABLE')`);
 results.missingBundle=await evaluate(`document.querySelector('[data-counter]').textContent`);assert.equal(results.missingBundle,'0 / 16');
 await capture('missing-bundle-mobile.png');
 await evaluate(`window.fetch=window.__realFetch;document.querySelector('[data-view-preset="32"]').click()`);
 await until(`document.querySelector('[data-counter]').textContent==='1 / 32'`);
 await evaluate(`document.querySelector('[data-view-preset="64"]').click();document.querySelector('[data-view-preset="8"]').click();document.querySelector('[data-view-preset="32"]').click()`);
 await until(`PCSCartographySequenceDebug().viewCount===32 && document.querySelector('[data-counter]').textContent==='1 / 32'`);
 await evaluate(`document.querySelector('[data-frame]').scrollIntoView({block:'center'})`);
 const drag=await evaluate(`(()=>{const r=document.querySelector('[data-frame]').getBoundingClientRect();return {x:r.x+r.width*.7,y:r.y+r.height*.5,end:r.x+r.width*.3};})()`);
 await send('Input.dispatchMouseEvent',{type:'mousePressed',x:drag.x,y:drag.y,button:'left',clickCount:1});
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:drag.end,y:drag.y,button:'left',buttons:1});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:drag.end,y:drag.y,button:'left',clickCount:1});
 await until(`document.querySelector('[data-counter]').textContent==='2 / 32'`);results.drag='PASS';
 results.rapidSwitch='PASS';results.final=await evaluate('PCSCartographySequenceDebug()');
 results.exceptions=browser.events.filter(e=>e.method==='Runtime.exceptionThrown');
 results.networkFailures=browser.events.filter(e=>e.method==='Network.loadingFailed'&&!e.params.canceled);
 assert.equal(results.exceptions.length,0);assert.equal(results.networkFailures.length,0);
 results.status='PASS';await writeFile(resolve(out,'report.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({status:'PASS',counts:COUNTS,responsive:results.responsive,missingBundle:results.missingBundle,rapidSwitch:results.rapidSwitch},null,2));
}finally{await browser.close();}

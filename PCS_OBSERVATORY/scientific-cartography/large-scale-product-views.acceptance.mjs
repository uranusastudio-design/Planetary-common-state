import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {connect} from './cdp-client.mjs';

const output=resolve(process.env.QA_OUTPUT||'test-results/large-scale-product-views');await mkdir(output,{recursive:true});
const registry=JSON.parse(await readFile(new URL('./product-gallery-registry.json',import.meta.url)));
const audit=JSON.parse(await readFile(new URL('./output/large-scale-view-audit-v1/audit.json',import.meta.url)));
const browser=await connect(Number(process.env.CDP_PORT||18861)),{send,evaluate}=browser;
const base=process.env.QA_URL||'http://127.0.0.1:18765/PCS_OBSERVATORY/scientific-cartography/';
const viewport={width:Number(process.env.QA_WIDTH||1440),height:Number(process.env.QA_HEIGHT||1000)};
const wait=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
async function until(expression){const start=Date.now();while(Date.now()-start<40000){if(await evaluate(expression))return;await wait(40);}throw Error('Timed out: '+expression);}
async function key(key,code,keyCode){await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode});}
async function pointerSelect(selector,value){
 await until(`[...document.querySelector(${JSON.stringify(selector)}).options].some(option=>option.value===${JSON.stringify(value)}&&!option.disabled)`);
 await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);await wait(80);
 const changed=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),o=[...e.options].find(o=>o.value===${JSON.stringify(value)});if(!o||o.disabled)return false;e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);assert.equal(changed,true,`Unavailable ${selector}=${value}`);
 await until(`document.querySelector(${JSON.stringify(selector)}).value===${JSON.stringify(value)}`);await wait(120);
}
async function state(){return evaluate(`(()=>{const g=PCSCartographyGalleryDebug(),v=PCSCartographySequenceDebug(),image=document.querySelector('[data-frame]'),diagnostics=document.querySelector('[data-diagnostic-controls]');return {scale:document.querySelector('[data-physical-scale]').value,classId:document.querySelector('[data-object-class]').value,objectId:document.querySelector('[data-object-event]').value,productType:document.querySelector('[data-product-type]').value,selectedProductId:g.selectedProductId,displayedProductId:v.displayedProductId,metadataProductId:v.metadataProductId,frameSource:image.getAttribute('src'),frameAlt:image.alt,imageHidden:image.hidden,emptyState:v.emptyState,title:document.querySelector('[data-sequence-title]').textContent,description:document.querySelector('[data-sequence-description]').textContent,status:document.querySelector('[data-player-status]').textContent,viewCount:document.querySelector('[data-view-count]').value,diagnosticsHidden:diagnostics.hidden,diagnosticsVisible:getComputedStyle(diagnostics).display!=='none'};})()`);}

const results=[];
try{
 await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Emulation.setDeviceMetricsOverride',{...viewport,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:base+'?qa=large-scale-product-views-v1'});await until(`typeof PCSCartographyGalleryDebug==='function'&&typeof PCSCartographySequenceDebug==='function'`);
 for(const item of audit.products){const product=registry.products.find(p=>p.productId===item.canonicalProductId);assert(product,item.id);await pointerSelect('[data-physical-scale]',product.physicalScale);await pointerSelect('[data-object-class]',product.objectClass);await pointerSelect('[data-object-event]',product.canonicalObjectId);await pointerSelect('[data-product-type]',product.productType);await until(`PCSCartographySequenceDebug().displayedProductId===PCSCartographyGalleryDebug().selectedProductId`);const value=await state();
  assert.deepEqual([value.scale,value.classId,value.objectId,value.productType],[product.physicalScale,product.objectClass,product.canonicalObjectId,product.productType],item.id);assert.equal(value.selectedProductId,value.displayedProductId,item.id);assert.equal(value.selectedProductId,value.metadataProductId,item.id);assert.equal(value.frameSource,product.previewPath,item.id);assert.equal(value.imageHidden,false,item.id);assert.equal(value.emptyState,null,item.id);assert.equal(value.viewCount,'1',item.id);assert.equal(value.diagnosticsHidden,!item.diagnostics.length,item.id);assert.equal(value.diagnosticsVisible,Boolean(item.diagnostics.length),item.id);assert.match(value.title,new RegExp(product.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),item.id);if(item.id==='virgo-cluster-members'){assert.match(value.description,/ICRS\/J2000/);assert.match(value.description,/deg/);assert.doesNotMatch(value.description,/SGX|SGY|SGZ|Laniakea|Cosmic Web/i);}
  await evaluate(`document.querySelector('[data-sequence-player]').scrollIntoView({block:'center'})`);await wait(80);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const screenshot=`${String(results.length+1).padStart(2,'0')}-${item.id}.png`;await writeFile(resolve(output,screenshot),Buffer.from(shot.data,'base64'));results.push({...value,id:item.id,classification:item.viewClassification,screenshot});
 }
 const exceptions=browser.events.filter(event=>event.method==='Runtime.exceptionThrown'),networkFailures=browser.events.filter(event=>event.method==='Network.loadingFailed'&&!event.params.canceled);assert.equal(exceptions.length,0);assert.equal(networkFailures.length,0);
 await writeFile(resolve(output,'report.json'),JSON.stringify({status:'PASS',viewport,inputMode:'DOM_STANDARD_CHANGE_EVENT',products:results,wrongOrStaleProductFrames:0,exceptions:0,networkFailures:0},null,2)+'\n');console.log(JSON.stringify({status:'PASS',viewport,inputMode:'DOM_STANDARD_CHANGE_EVENT',products:results.length,wrongOrStaleProductFrames:0,exceptions:0,networkFailures:0}));
}finally{await browser.close();}

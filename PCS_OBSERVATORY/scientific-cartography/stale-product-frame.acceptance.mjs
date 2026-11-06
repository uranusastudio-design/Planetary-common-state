import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {connect} from './cdp-client.mjs';

const output=resolve(process.env.QA_OUTPUT||'test-results/stale-product-frame');
await mkdir(output,{recursive:true});
const browser=await connect(Number(process.env.CDP_PORT||18861)),{send,evaluate}=browser;
const base=process.env.QA_URL||'http://127.0.0.1:8767/PCS_OBSERVATORY/scientific-cartography/';
const wait=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
async function until(expression){const start=Date.now();while(Date.now()-start<20000){if(await evaluate(expression))return;await wait(50);}throw Error('Timed out: '+expression);}
async function selectValue(selector,value){
 const target=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),options=[...e.options],index=options.findIndex(o=>o.value===${JSON.stringify(value)});if(index>=0){e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));}return {index,value:e.value};})()`);
 assert(target.index>=0,`Missing option ${value}`);if(process.env.QA_DEBUG)console.error(target);
 await until(`document.querySelector(${JSON.stringify(selector)}).value===${JSON.stringify(value)}`);
 await wait(250);
}
async function state(){return evaluate(`(()=>{const gallery=PCSCartographyGalleryDebug(),viewer=PCSCartographySequenceDebug(),image=document.querySelector('[data-frame]'),range=document.querySelector('[data-view-count]'),frameSelect=document.querySelector('[data-select-frame]');return {scale:document.querySelector('[data-physical-scale]').value,classId:document.querySelector('[data-object-class]').value,objectId:document.querySelector('[data-object-event]').value,productType:document.querySelector('[data-product-type]').value,selectedProductId:gallery.selectedProductId,viewerProductId:viewer.displayedProductId,metadataProductId:viewer.metadataProductId,frameSource:image.getAttribute('src')||null,frameAlt:image.getAttribute('alt')||null,imageHidden:image.hidden,emptyState:viewer.emptyState,title:document.querySelector('[data-sequence-title]').textContent,status:document.querySelector('[data-player-status]').textContent,viewCountValue:range.value,viewCountDisabled:range.disabled,frameOptions:frameSelect.options.length,navigationDisabled:[...document.querySelectorAll('[data-sequence-player] button,[data-sequence-player] select,[data-count-minus],[data-count-plus],[data-view-preset]')].every(control=>control.disabled)};})()`);}
function assertRenderable(value){assert.equal(value.selectedProductId,value.viewerProductId);assert.equal(value.selectedProductId,value.metadataProductId);assert(value.frameSource);assert.equal(value.imageHidden,false);assert.equal(value.emptyState,null);if(value.viewCountValue!=='1'){assert.equal(value.viewCountDisabled,false);assert.equal(value.navigationDisabled,false);}}
function assertNonRenderable(value){assert(value.selectedProductId);assert.equal(value.viewerProductId,null);assert.equal(value.selectedProductId,value.metadataProductId);assert.equal(value.frameSource,null);assert.equal(value.frameAlt??'','');assert.equal(value.imageHidden,true);assert.equal(value.emptyState,'NO GEOMETRIC VIEW REGISTERED');assert.match(value.status,/NO GEOMETRIC VIEW REGISTERED/);assert.equal(value.viewCountValue,'0');assert.equal(value.viewCountDisabled,true);assert.equal(value.frameOptions,0);assert.equal(value.navigationDisabled,true);}

const results=[];
try{
 await send('Network.setCacheDisabled',{cacheDisabled:true});
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:base});
 await until(`typeof PCSCartographyGalleryDebug==='function'&&typeof PCSCartographySequenceDebug==='function'&&PCSCartographySequenceDebug().displayedProductId`);
 const transitions=[
  ['LANIAKEA','WATERSHED_STRUCTURE','pcs:watershed:laniakea','WATERSHED_MAP',true],
  ['VIRGO_CLUSTER','GALAXY_CLUSTER','pcs:galaxy-cluster:virgo','CLUSTER_MEMBER_CATALOG',true],
  ['LOCAL_COSMIC_WEB','WATERSHED_STRUCTURE','pcs:local-cosmic-web:context','LOCAL_COSMIC_WEB_WATERSHED_MAP',true],
  ['COSMIC_WEB','SURVEY_REGION','pcs:survey-region:cosmic-web-context','COSMIC_WEB_CATALOG_MAP',true],
  ['OBSERVABLE_UNIVERSE','SURVEY_REGION','pcs:observable-universe:context','COSMIC_EPOCH_RADIAL_MARKERS',true],
  ['LANIAKEA','WATERSHED_STRUCTURE','pcs:watershed:laniakea','WATERSHED_MAP',true]
 ];
 for(const [scale,classId,objectId,productType,renderable] of transitions){
  await selectValue('[data-physical-scale]',scale);
  await until(`PCSCartographyGalleryDebug().physicalScale===${JSON.stringify(scale)}&&PCSCartographyGalleryDebug().productType===${JSON.stringify(productType)}`);
  if(renderable)await until(`PCSCartographySequenceDebug().displayedProductId===PCSCartographyGalleryDebug().selectedProductId`);else await until(`PCSCartographySequenceDebug().emptyState==='NO GEOMETRIC VIEW REGISTERED'`);
  const value=await state();
  assert.deepEqual([value.scale,value.classId,value.objectId,value.productType],[scale,classId,objectId,productType]);
  renderable?assertRenderable(value):assertNonRenderable(value);
  results.push(value);
  if(scale==='VIRGO_CLUSTER'){
   await evaluate(`document.querySelector('[data-sequence-player]').scrollIntoView({block:'center'})`);await wait(250);
   const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
   await writeFile(resolve(output,'virgo-static-plate.png'),Buffer.from(shot.data,'base64'));
  }
 }
 const exceptions=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');
 const failures=browser.events.filter(event=>event.method==='Network.loadingFailed'&&!event.params.canceled);
 assert.equal(exceptions.length,0);assert.equal(failures.length,0);
 await writeFile(resolve(output,'report.json'),JSON.stringify({status:'PASS',transitions:results,exceptions:0,networkFailures:0},null,2)+'\n');
 console.log(JSON.stringify({status:'PASS',transitions:results.length,staleProductFrame:false,virgo:results.find(item=>item.scale==='VIRGO_CLUSTER')}));
}finally{await browser.close();}

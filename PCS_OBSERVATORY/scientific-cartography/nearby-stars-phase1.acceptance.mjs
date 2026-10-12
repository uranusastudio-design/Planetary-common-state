import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {connect} from './cdp-client.mjs';

const output=resolve(process.env.QA_OUTPUT||'test-results/nearby-stars-phase1');
const base=process.env.QA_URL||'http://127.0.0.1:8767/PCS_OBSERVATORY/scientific-cartography/';
const expectedProduct='gaia:gcns:10pc|CATALOG_POSITION_PLATE|SOURCE_CATALOG_EPOCH|J2016.0';
const browser=await connect(Number(process.env.CDP_PORT||18861)),{send,evaluate}=browser;
const wait=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
async function until(expression){const start=Date.now();while(Date.now()-start<20000){if(await evaluate(expression))return;await wait(50);}throw Error('Timed out: '+expression);}
async function state(){return evaluate(`(()=>{const gallery=PCSCartographyGalleryDebug(),viewer=PCSCartographySequenceDebug(),image=document.querySelector('[data-frame]'),cards=[...document.querySelectorAll('[data-product-gallery] .card')],labels=[...document.querySelectorAll('.filters label')],links=[...document.querySelectorAll('[data-bundle-links] a')].map(a=>a.textContent);return {gallery,viewer,image:{src:image.getAttribute('src'),alt:image.alt,hidden:image.hidden,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight},cardTitles:cards.map(card=>card.querySelector('h2')?.textContent),links,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,unlabelledFilters:labels.filter(label=>!label.querySelector('select')).length};})()`);}
const results=[];
try{
 await mkdir(output,{recursive:true});await send('Network.enable');await send('Runtime.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
 for(const [name,width,height] of [['desktop-1440x900',1440,900],['tablet-768x1024',768,1024],['mobile-390x844',390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700,screenWidth:width,screenHeight:height});
  await send('Page.navigate',{url:`${base}?object=gaia%3Agcns%3A10pc&product=catalog-position-plate`});
  await until(`typeof PCSCartographyGalleryDebug==='function'&&typeof PCSCartographySequenceDebug==='function'&&PCSCartographySequenceDebug().displayedProductId===${JSON.stringify(expectedProduct)}`);
  const value=await state();assert.equal(value.gallery.selectedProductId,expectedProduct);assert.equal(value.viewer.displayedProductId,expectedProduct);assert.equal(value.viewer.metadataProductId,expectedProduct);assert.equal(value.gallery.cardCount,2);assert.deepEqual(value.cardTitles,['Nearby Stars — GCNS 10 pc Catalog Positions','Nearby Stars — GCNS 10 pc Sky Distribution']);assert.deepEqual(value.links,['SVG','PNG','JSON','Manifest','Provenance']);assert.equal(value.image.hidden,false);assert.equal(value.image.naturalWidth,1600);assert.equal(value.image.naturalHeight,900);assert.match(value.image.alt,/Nearby Stars/);assert.equal(value.overflow,false);assert.equal(value.unlabelledFilters,0);
  await evaluate(`document.querySelector('[data-sequence-player]').scrollIntoView({block:'start'})`);await wait(150);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(resolve(output,`${name}.png`),Buffer.from(shot.data,'base64'));results.push({name,width,height,...value});
 }
 const payload=await evaluate(`Promise.all(['output/nearby-stars-gcns-10pc-v1/scientific.json','output/nearby-stars-gcns-10pc-v1/provenance.json'].map(path=>fetch(path).then(response=>response.json()))).then(([scientific,provenance])=>({recordCount:scientific.recordCount,limitations:scientific.limitations,sourceHash:provenance.source.sourceSha256,nullSemantics:provenance.nullSemantics}))`);assert.equal(payload.recordCount,303);assert.equal(payload.sourceHash,'8f1196928224bea4d119ac2bfb8a2a9c99e3edd826fce5341295087a2b8f3f4e');assert(payload.limitations.length>=3);assert.match(payload.nullSemantics,/not zero/i);
 await evaluate(`(()=>{const scale=document.querySelector('[data-physical-scale]');scale.value='LANIAKEA';scale.dispatchEvent(new Event('change'));})()`);await until(`PCSCartographyGalleryDebug().physicalScale==='LANIAKEA'&&PCSCartographySequenceDebug().displayedProductId!==${JSON.stringify(expectedProduct)}`);
 await evaluate(`(()=>{const scale=document.querySelector('[data-physical-scale]');scale.value='STELLAR_NEIGHBORHOOD';scale.dispatchEvent(new Event('change'));})()`);await until(`PCSCartographySequenceDebug().displayedProductId===${JSON.stringify(expectedProduct)}`);
 const restored=await state();assert.equal(restored.viewer.displayedProductId,expectedProduct);assert.match(restored.image.src,/nearby-stars-gcns-10pc-v1\/plate\.png/);
 const exceptions=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');const failures=browser.events.filter(event=>event.method==='Network.loadingFailed'&&!event.params.canceled);assert.equal(exceptions.length,0);assert.equal(failures.length,0);
 const report={status:'PASS',url:base,productId:'pcs-cartography:nearby-stars:gcns-10pc:catalog-position:v1',viewports:results.map(({name,width,height,overflow})=>({name,width,height,overflow})),sourceIdParity:'303/303',staleFrame:false,exceptions:0,networkFailures:0};await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();}

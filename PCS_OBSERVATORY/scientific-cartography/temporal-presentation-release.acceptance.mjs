import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {connect} from './cdp-client.mjs';

const output=resolve(process.env.QA_OUTPUT||'test-results/temporal-presentation-release');
await mkdir(output,{recursive:true});
const browser=await connect(Number(process.env.CDP_PORT||18861)),{send,evaluate}=browser;
const base=process.env.QA_URL||'http://127.0.0.1:8767/PCS_OBSERVATORY/scientific-cartography/';
const range='start=2026-06-01T00%3A00%3A00.000Z&end=2026-08-01T00%3A00%3A00.000Z';
const wait=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
async function until(expression){const started=Date.now();while(Date.now()-started<20000){if(await evaluate(expression))return;await wait(50);}throw Error('Timed out: '+expression);}
async function navigate(object){await send('Page.navigate',{url:`${base}?object=${encodeURIComponent(object)}&product=trajectory&${range}`});await until(`typeof PCSCartographyGalleryDebug==='function'&&typeof PCSCartographySequenceDebug==='function'&&PCSCartographySequenceDebug().displayedProductId===PCSCartographyGalleryDebug().selectedProductId`);return identity();}
async function identity(){return evaluate(`(()=>{const gallery=PCSCartographyGalleryDebug(),sequence=PCSCartographySequenceDebug(),frame=document.querySelector('[data-frame]'),card=document.querySelector('[data-product-gallery] .card');return {canonicalObjectId:gallery.canonicalObjectId,productType:gallery.productType,selectedProductId:gallery.selectedProductId,displayedProductId:sequence.displayedProductId,metadataProductId:sequence.metadataProductId,frameSource:sequence.frameSource,frameAlt:frame.alt,title:card?.querySelector('h2')?.textContent,cardImage:card?.querySelector('img')?.getAttribute('src'),overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth};})()`);}
function assertIdentity(value,id,name){assert.equal(value.canonicalObjectId,id);assert.equal(value.productType,'TRAJECTORY');assert.equal(value.selectedProductId,value.displayedProductId);assert.equal(value.selectedProductId,value.metadataProductId);assert(value.frameSource.includes(id==='earth'?'/earth/':'/sbdb-20000001/'));assert(value.cardImage.includes(id==='earth'?'/earth/':'/sbdb-20000001/'));assert(value.frameAlt.includes(name));assert.equal(value.title,`${name} — TRAJECTORY`);assert.equal(value.overflow,false);}
async function selectClassAndObject(classId,objectId){await evaluate(`(()=>{const classSelect=document.querySelector('[data-object-class]');classSelect.value=${JSON.stringify(classId)};classSelect.dispatchEvent(new Event('change',{bubbles:true}));const objectSelect=document.querySelector('[data-object-event]');objectSelect.value=${JSON.stringify(objectId)};objectSelect.dispatchEvent(new Event('change',{bubbles:true}));})()`);await until(`PCSCartographyGalleryDebug().canonicalObjectId===${JSON.stringify(objectId)}&&PCSCartographyGalleryDebug().productType==='TRAJECTORY'&&PCSCartographySequenceDebug().displayedProductId===PCSCartographyGalleryDebug().selectedProductId`);return identity();}
async function responsive(name,width,height){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700,screenWidth:width,screenHeight:height});await wait(250);const state=await identity();assertIdentity(state,'sbdb:20000001','Ceres');const layout=await evaluate(`(async()=>{const source=PCSCartographySequenceDebug().frameSource,json=await fetch(source.replace('/plate.svg','/scientific.json')).then(r=>r.json()),bounds=json.display_coordinates.plot_bounds,points=json.display_coordinates.points,frame=document.querySelector('[data-frame]').getBoundingClientRect();return {bounds,minY:Math.min(...points.map(point=>point.y)),maxY:Math.max(...points.map(point=>point.y)),pointCount:points.length,frame:{x:frame.x,y:frame.y,width:frame.width,height:frame.height},overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth};})()`);assert.equal(layout.pointCount,64);assert(layout.minY>=layout.bounds.top);assert(layout.maxY<=layout.bounds.bottom);assert(layout.bounds.top>112);assert.equal(layout.overflow,false);await evaluate(`document.querySelector('[data-sequence-player]').scrollIntoView({block:'start'})`);await wait(150);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(resolve(output,`${name}.png`),Buffer.from(shot.data,'base64'));return {...state,layout};}

const report={};
try{
 await Promise.all([send('Network.enable'),send('Runtime.enable'),send('Page.enable')]);
 await send('Network.setCacheDisabled',{cacheDisabled:true});
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 report.earthUrl=await navigate('earth');assertIdentity(report.earthUrl,'earth','Earth');
 report.ceresUrl=await navigate('ceres');assertIdentity(report.ceresUrl,'sbdb:20000001','Ceres');
 report.transition=[];
 report.transition.push(await selectClassAndObject('PLANET','earth'));assertIdentity(report.transition.at(-1),'earth','Earth');
 report.transition.push(await selectClassAndObject('DWARF_PLANET','sbdb:20000001'));assertIdentity(report.transition.at(-1),'sbdb:20000001','Ceres');
 report.transition.push(await selectClassAndObject('PLANET','earth'));assertIdentity(report.transition.at(-1),'earth','Earth');
 await navigate('ceres');
 report.responsive={};
 for(const [name,width,height] of [['1440x900',1440,900],['768x1024',768,1024],['390x844',390,844]])report.responsive[name]=await responsive(name,width,height);
 report.exceptions=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');
 report.networkFailures=browser.events.filter(event=>event.method==='Network.loadingFailed'&&!event.params.canceled);
 assert.equal(report.exceptions.length,0);assert.equal(report.networkFailures.length,0);
 report.status='PASS';report.staleFrames=0;report.staleMetadata=0;
 await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({status:report.status,earthUrl:report.earthUrl.canonicalObjectId,ceresUrl:report.ceresUrl.canonicalObjectId,transition:report.transition.map(x=>x.canonicalObjectId),responsive:Object.keys(report.responsive),staleFrames:0,staleMetadata:0,exceptions:0,networkFailures:0}));
}finally{await browser.close();}

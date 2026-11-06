import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const port=Number(process.env.PCS_CDP_PORT||18861);
const url=process.env.PCS_TEST_URL||'http://127.0.0.1:18765/PCS_OBSERVATORY/';
const output=process.env.PCS_COSMIC_ENTRY_OUTPUT||path.resolve('test-results/cosmic-web-default-entry');
fs.mkdirSync(output,{recursive:true});
const errors=[],failures=[],networkRequests=new Map(),pending=new Map();let sequence=0;
const target=await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'}).then(r=>r.json());
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok,bad)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',bad,{once:true});});
socket.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.id&&pending.has(message.id)){const item=pending.get(message.id);pending.delete(message.id);return message.error?item.reject(Error(message.error.message)):item.resolve(message.result);}if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);if(message.method==='Network.requestWillBeSent')networkRequests.set(message.params.requestId,{url:message.params.request.url,type:message.params.type});if(message.method==='Network.loadingFailed'&&!message.params.canceled){const request=networkRequests.get(message.params.requestId)||{};if(/^https?:/i.test(request.url||''))failures.push({url:request.url,type:request.type,errorText:message.params.errorText});}});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async(expression,timeout=180000)=>{const started=Date.now();while(Date.now()-started<timeout){if(await evaluate(`Boolean(${expression})`))return;await wait(200);}throw Error(`Timeout: ${expression}`);};
const assert=(value,message)=>{if(!value)throw Error(message);};
const frameMetrics=()=>evaluate(`(()=>{const c=cesiumViewer.camera,p=c.positionWC,d=c.directionWC,target=Cesium.Cartesian3.add(p,Cesium.Cartesian3.multiplyByScalar(d,-Cesium.Cartesian3.dot(p,d),new Cesium.Cartesian3()),new Cesium.Cartesian3()),debug=PCSDeepSpaceManager.debug(),required=Cesium.Cartesian3.magnitude(p)+PCSPhase4Coordinates.sceneRadiusMpc(1800,debug.mode,'cosmic-web');return {cameraPosition:[p.x,p.y,p.z],cameraDirection:[d.x,d.y,d.z],cameraTarget:[target.x,target.y,target.z],cameraDistanceFromObserver:Cesium.Cartesian3.magnitude(p),cameraDistanceFromTarget:Cesium.Cartesian3.distance(p,target),near:c.frustum.near,far:c.frustum.far,requiredVisibleRange:required,sceneMode:cesiumViewer.scene.mode,lod:debug.cosmicWeb?.lod,counts:debug.cosmicWeb,viewer:debug.viewerCount,canvas:debug.cesiumCanvasCount,primitives:cesiumViewer.scene.primitives.length,dataSources:cesiumViewer.dataSources.length,listeners:{changed:cesiumViewer.camera.changed.numberOfListeners,moveEnd:cesiumViewer.camera.moveEnd.numberOfListeners}};})()`);
async function captureScientificFrame(name){
 const rect=await evaluate(`(()=>{const r=cesiumViewer.scene.canvas.getBoundingClientRect(),top=110,bottom=138;return {x:Math.max(0,r.x),y:Math.max(0,r.y+top),width:Math.floor(r.width),height:Math.max(1,Math.floor(r.height-top-bottom))};})()`);
 const image=await send('Page.captureScreenshot',{format:'png',clip:{...rect,scale:1},captureBeyondViewport:false});
 const file=path.join(output,name);fs.writeFileSync(file,Buffer.from(image.data,'base64'));
 const result=spawnSync('magick',[file,'-colorspace','Gray','-threshold','3%','-format','%[fx:mean]','info:'],{encoding:'utf8'});
 if(result.status!==0)throw Error(`ImageMagick frame analysis failed: ${result.stderr}`);
 const coverage=Number(result.stdout.trim());
 return {file,coverage,visible:coverage>=0.005,threshold:{luminanceFloor:'3%',minimumCoverage:0.005,reason:'The central scientific viewport excludes UI chrome; at least 0.5% of pixels must exceed near-black. The reproduced clipped frame measured 0%, while valid Cosmic Web frames exceed this by a wide margin.'}};
}
async function normalEntry(width=1440,height=900,mobile=false){
 failures.length=0;networkRequests.clear();
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:mobile?2:1,mobile});
 await send('Page.navigate',{url});
 await until("document.readyState==='complete'&&document.querySelector('#intro-enter')");
 await evaluate("document.querySelector('#intro-enter').click()");
 await until("window.PCSDeepSpaceManager&&typeof cesiumViewer!=='undefined'&&cesiumViewer&&!cesiumViewer.isDestroyed()");
 await evaluate("document.querySelector('[data-solar-target=\"deep-space\"]').click()");
 await until("PCSDeepSpaceManager.isOpen()");
 await evaluate("document.querySelector('[data-ds-cosmic-web]').click()");
 await until("PCSDeepSpaceManager.debug().scaleContext==='cosmic-web'&&PCSDeepSpaceManager.debug().cosmicWeb?.galaxies===48041");
 await wait(1400);
 assert(failures.length===0,'required network failures=0 for this normal entry');
}
async function clickScale(selector,context){await evaluate(`document.querySelector('${selector}').click()`);await until(`PCSDeepSpaceManager.debug().scaleContext==='${context}'`);await wait(1100);}
async function setDirection(vector){await evaluate(`(()=>{const axis=Cesium.Cartesian3.normalize(new Cesium.Cartesian3(...${JSON.stringify(vector)}),new Cesium.Cartesian3()),range=Cesium.Cartesian3.magnitude(cesiumViewer.camera.positionWC),target=Cesium.Cartesian3.ZERO,destination=Cesium.Cartesian3.multiplyByScalar(axis,range,new Cesium.Cartesian3()),direction=Cesium.Cartesian3.negate(axis,new Cesium.Cartesian3()),hint=Math.abs(direction.z)>.95?Cesium.Cartesian3.UNIT_Y:Cesium.Cartesian3.UNIT_Z,right=Cesium.Cartesian3.normalize(Cesium.Cartesian3.cross(direction,hint,new Cesium.Cartesian3()),new Cesium.Cartesian3()),up=Cesium.Cartesian3.normalize(Cesium.Cartesian3.cross(right,direction,new Cesium.Cartesian3()),new Cesium.Cartesian3());cesiumViewer.camera.setView({destination,orientation:{direction,up}});cesiumViewer.scene.requestRender();})()`);await wait(450);}
async function setLayers(names){await evaluate(`(()=>{const enabled=new Set(${JSON.stringify(names)});document.querySelectorAll('[data-ds-cosmic-layer]:not(:disabled)').forEach(input=>{const wanted=enabled.has(input.dataset.dsCosmicLayer);if(input.checked!==wanted)input.click();});})()`);await wait(500);}

await Promise.all([send('Runtime.enable'),send('Network.enable'),send('Page.enable')]);
const report={url,blackFrameThreshold:null,normalEntry:null,controlledFailure:null,directions:{},transitions:[],layers:{},responsive:{},runtime:{},errors,failures};
await normalEntry();
report.normalEntry={metrics:await frameMetrics(),frame:await captureScientificFrame('AFTER-COSMIC-WEB-DEFAULT-ENTRY.png')};
report.blackFrameThreshold=report.normalEntry.frame.threshold;
assert(report.normalEntry.metrics.far>report.normalEntry.metrics.requiredVisibleRange,'far plane must exceed camera plus active Cosmic Web extent');
assert(report.normalEntry.frame.visible,'normal production entry must render scientific content');

await evaluate("cesiumViewer.camera.frustum.far=PCSPhase4Coordinates.sceneRadiusMpc(132,PCSDeepSpaceManager.debug().mode,'cosmic-web');cesiumViewer.scene.requestRender()");await wait(500);
const failedFrame=await captureScientificFrame('CONTROLLED-INSUFFICIENT-FAR.png');
report.controlledFailure={metrics:await frameMetrics(),frame:failedFrame,detected:!failedFrame.visible,status:failedFrame.visible?'FALSE_PASS':'BLACK-FRAME / SCIENTIFIC-CONTENT-NOT-VISIBLE'};
assert(report.controlledFailure.detected,'black-frame gate must reject insufficient far clipping');
await clickScale('[data-ds-return-local-cosmic-web]','local-cosmic-web');await clickScale('[data-ds-cosmic-web]','cosmic-web');

const directions=[['front',[1,0,0]],['back',[-1,0,0]],['left',[0,1,0]],['right',[0,-1,0]],['top',[0,0,1]],['bottom',[0,0,-1]],['isometric-a',[.577,.577,.577]],['isometric-b',[-.577,.577,.577]]];
for(const [name,vector] of directions){await setDirection(vector);const metrics=await frameMetrics(),frame=await captureScientificFrame(`direction-${name}.png`);report.directions[name]={metrics,frame};assert(metrics.far>metrics.requiredVisibleRange,`${name}: far plane sufficient`);assert(frame.visible,`${name}: scientific content visible`);}

const transition=async(name,steps)=>{for(const [selector,context] of steps)await clickScale(selector,context);const metrics=await frameMetrics(),frame=await captureScientificFrame(`transition-${name}.png`);report.transitions.push({name,metrics,frame});assert(metrics.far>metrics.requiredVisibleRange,`${name}: clipping restored`);assert(frame.visible,`${name}: frame visible`);};
await transition('laniakea-local-cosmic-web-cosmic-web',[["[data-ds-return-local-cosmic-web]",'local-cosmic-web'],["[data-ds-return-laniakea]",'laniakea'],["[data-ds-local-cosmic-web]",'local-cosmic-web'],["[data-ds-cosmic-web]",'cosmic-web']]);
await transition('cosmic-web-local-cosmic-web-cosmic-web',[["[data-ds-return-local-cosmic-web]",'local-cosmic-web'],["[data-ds-cosmic-web]",'cosmic-web']]);

for(const [name,layers] of [['galaxies',['galaxies']],['groups',['groups']],['density',['density']],['filaments',['filaments']],['voids',['voids']],['composite',['galaxies','groups','density','filaments','voids']]]){await setLayers(layers);await setDirection([.577,.577,.577]);const frame=await captureScientificFrame(`layer-${name}.png`);report.layers[name]=frame;assert(frame.visible,`${name}: visible scientific content`);}

const baseline=await frameMetrics();
for(const [name,width,height,mobile] of [['1920x1080',1920,1080,false],['1440x900',1440,900,false],['390x844',390,844,true]]){await normalEntry(width,height,mobile);const metrics=await frameMetrics(),frame=await captureScientificFrame(`responsive-${name}.png`),overflow=await evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth');report.responsive[name]={metrics,frame,overflow};assert(frame.visible,`${name}: visible on normal entry`);assert(!overflow,`${name}: no horizontal overflow`);}
const final=await frameMetrics();report.runtime={baseline,final,noPrimitiveGrowth:baseline.primitives===final.primitives,noListenerGrowth:JSON.stringify(baseline.listeners)===JSON.stringify(final.listeners),noDuplicateDataSources:baseline.dataSources===final.dataSources,viewer:final.viewer,canvas:final.canvas};
assert(final.viewer===1&&final.canvas===1,'Viewer=1 and Canvas=1');assert(report.runtime.noPrimitiveGrowth,'no primitive growth');assert(report.runtime.noListenerGrowth,'no listener growth');assert(report.runtime.noDuplicateDataSources,'no duplicate data sources');assert(errors.length===0,'console errors=0');assert(failures.length===0,'required network failures=0');
report.status='PASS';fs.writeFileSync(path.join(output,'acceptance.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));socket.close();

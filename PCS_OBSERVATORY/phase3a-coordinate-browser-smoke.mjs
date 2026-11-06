import fs from "node:fs";
import path from "node:path";

const port=Number(process.env.PCS_CDP_PORT||18829);
const url=process.env.PCS_TEST_URL||"http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/?v=phase3a-coordinate-normalization";
const outputDir=process.env.PCS_PHASE3A_OUTPUT||path.join(process.cwd(),"test-results","phase3a-coordinate-local");
fs.mkdirSync(outputDir,{recursive:true});
const target=await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:"PUT"}).then(response=>response.json());
const socket=new WebSocket(target.webSocketDebuggerUrl),pending=new Map(),requests=new Map(),consoleErrors=[],networkFailures=[];
let sequence=0;
await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
socket.addEventListener("message",event=>{const message=JSON.parse(event.data);if(message.id&&pending.has(message.id)){const promise=pending.get(message.id);pending.delete(message.id);return message.error?promise.reject(new Error(message.error.message)):promise.resolve(message.result);}if(message.method==="Network.requestWillBeSent")requests.set(message.params.requestId,{url:message.params.request.url,type:message.params.type});if(message.method==="Runtime.exceptionThrown")consoleErrors.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);if(message.method==="Network.loadingFailed"&&!message.params.canceled)networkFailures.push({...requests.get(message.params.requestId),errorText:message.params.errorText});});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const result=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
const wait=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));
const waitFor=async(expression,timeout=300000)=>{const started=Date.now();while(Date.now()-started<timeout){if(await evaluate(`Boolean(${expression})`))return;await wait(150);}throw new Error(`Timeout: ${expression}`);};
const assert=(condition,message)=>{if(!condition)throw new Error(message);};
const screenshot=async name=>{const result=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(outputDir,name),Buffer.from(result.data,"base64"));};

await Promise.all([send("Runtime.enable"),send("Network.enable"),send("Page.enable")]);
await waitFor("window.PCSPhase4Coordinates&&window.PCSDeepSpaceManager&&document.querySelector('#intro-enter')");
await evaluate("document.querySelector('#intro-enter')?.click()");
await waitFor("!document.body.classList.contains('intro-active')");
await waitFor("typeof cesiumViewer!=='undefined'&&cesiumViewer&&!cesiumViewer.isDestroyed()");
if(!await evaluate("PCSDeepSpaceManager.debug().initialized"))await evaluate("PCSDeepSpaceManager.initialize({viewer:cesiumViewer,host:document.querySelector('#cesium-globe')})");
await evaluate("PCSDeepSpaceManager.open();document.querySelector('[data-ds-local-cosmic-web]').click()");
await waitFor("PCSDeepSpaceManager.debug().scaleContext==='local-cosmic-web'");
await wait(1200);

const scientific=await evaluate(`(async()=>{const frame=PCSPhase4Coordinates.SHARED_OVERLAY_FRAME,group=await PCSDeepSpaceManager.searchPhase4('CF4 Group PGC 12'),watershed=await PCSDeepSpaceManager.searchPhase4('Laniakea'),velocity=[];for(const primitive of cesiumViewer.scene.primitives._primitives||[])if(primitive.length)for(let i=0;i<primitive.length;i++){const id=primitive.get?.(i)?.id;if(id?.localCosmicWebVelocity)velocity.push(id);}return{frame,groupSource:group.positionSupergalacticMpc,groupCanonical:group.positionNormalization.canonicalPositionMpcH,groupSourceUnit:group.positionNormalization.sourceUnit,groupConversion:group.positionNormalization.conversionApplied,watershedId:watershed.id,watershedCount:watershed.voxelCount,velocitySemantics:[...new Set(velocity.map(item=>item.velocitySemantics))],velocityCount:velocity.length,viewerCount:document.querySelectorAll('.cesium-viewer').length,canvasCount:document.querySelectorAll('.cesium-widget canvas').length};})()`);
assert(scientific.frame.unit==="Mpc/h"&&scientific.frame.h===0.746,"canonical frame metadata");
assert(scientific.groupSource.every((value,index)=>Math.abs(scientific.groupCanonical[index]-value*.746)<1e-12),"actual catalog placement normalized once");
assert(scientific.groupSourceUnit==="Mpc"&&scientific.groupConversion==="Mpc × 0.746 → Mpc/h","source coordinate preserved");
assert(scientific.watershedId==="pcs:watershed:laniakea"&&scientific.watershedCount===4079,"shared watershed identity");
assert(scientific.velocityCount===512&&scientific.velocitySemantics.length===1&&scientific.velocitySemantics[0]==="CF4_RECONSTRUCTED_3D_FIELD","velocity layer semantics");

const viewports=[],definitions=[{name:"desktop-1440x900",width:1440,height:900,mobile:false,scale:1},{name:"tablet-768x1024",width:768,height:1024,mobile:true,scale:1},{name:"mobile-390x844",width:390,height:844,mobile:true,scale:2}];
for(const viewport of definitions){await send("Emulation.setDeviceMetricsOverride",{width:viewport.width,height:viewport.height,deviceScaleFactor:viewport.scale,mobile:viewport.mobile});await wait(500);const result=await evaluate("({overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,viewerCount:document.querySelectorAll('.cesium-viewer').length,canvasCount:document.querySelectorAll('.cesium-widget canvas').length,scaleContext:PCSDeepSpaceManager.debug().scaleContext})");assert(!result.overflow,`${viewport.name} horizontal overflow`);assert(result.viewerCount===1&&result.canvasCount===1,`${viewport.name} Viewer/canvas count`);assert(result.scaleContext==="local-cosmic-web",`${viewport.name} scale context`);await screenshot(`${viewport.name}.png`);viewports.push({...viewport,...result});}
const relevantConsoleErrors=consoleErrors.filter(message=>/Uncaught|TypeError|ReferenceError|RangeError|coordinate|local-cosmic-web/i.test(message));
assert(relevantConsoleErrors.length===0,"no relevant console errors");
const requiredNetworkFailures=networkFailures.filter(item=>item.url?.startsWith(new URL(url).origin)&&/phase4-coordinates|laniakea-layer|local-cosmic-web-layer|local-cosmic-web\.json|laniakea-watershed-voxels/.test(item.url));
assert(requiredNetworkFailures.length===0,`no required network loading failures: ${JSON.stringify(requiredNetworkFailures)}`);
const report={generatedAt:new Date().toISOString(),url,scientific,viewports,relevantConsoleErrors,requiredNetworkFailures,networkFailures};
fs.writeFileSync(path.join(outputDir,"browser-smoke-report.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({scientific,viewports,relevantConsoleErrors:relevantConsoleErrors.length,requiredNetworkFailures:requiredNetworkFailures.length,networkFailures,outputDir},null,2));
socket.close();

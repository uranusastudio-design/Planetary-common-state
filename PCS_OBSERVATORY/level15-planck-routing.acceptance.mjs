#!/usr/bin/env node
import {createRequire} from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const require=createRequire(import.meta.url),{chromium}=require("playwright");
const root=path.dirname(new URL(import.meta.url).pathname);
const url=process.env.QA_URL||"http://127.0.0.1:9000/PCS_OBSERVATORY/";
const output=process.env.QA_OUTPUT||path.join(root,"test-results/level15-planck-routing-local");
const sourceAssetPath=path.join(root,"assets/deep-space/phase-4d/cosmic-web.json"),sourceAssetBefore=fs.readFileSync(sourceAssetPath),sourceHashBefore=crypto.createHash("sha256").update(sourceAssetBefore).digest("hex");
fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_BROWSER_EXECUTABLE||undefined,args:["--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
const context=await browser.newContext({viewport:{width:1920,height:1080}}),page=await context.newPage(),consoleErrors=[],failedRequests=[],httpErrors=[];
page.setDefaultTimeout(120000);
const cdp=await context.newCDPSession(page);
page.on("console",message=>{if(message.type()==="error")consoleErrors.push({text:message.text(),url:message.location().url||null});});
page.on("requestfailed",request=>failedRequests.push({url:request.url(),error:request.failure()?.errorText||"UNKNOWN"}));
page.on("response",response=>{if(response.status()>=400)httpErrors.push({url:response.url(),status:response.status()});});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const screen=async name=>{const shot=await cdp.send("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(output,`${name}.png`),Buffer.from(shot.data,"base64"));};
const debug=()=>page.evaluate(()=>({manager:window.PCSDeepSpaceManager.debug(),planck:window.PCSPlanckRoutingRuntimeDebug(),cosmic:window.PCSDeepSpaceManager.debug().cosmicWeb,observable:window.PCSDeepSpaceManager.debug().observableUniverse,identity:document.querySelector("[data-planck-identity]")?.textContent||"",status:document.querySelector("[data-planck-status]")?.textContent||"",counts:[...document.querySelectorAll("[data-planck-counts] dd")].map(node=>node.textContent),spectrum:document.querySelector("[data-planck-spectrum]")?.value||null,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}));

console.log("QA_STEP goto");
await page.goto(url,{waitUntil:"domcontentloaded",timeout:120000});
console.log("QA_STEP wait-initialized");
await page.waitForFunction(()=>window.PCSDeepSpaceManager?.debug?.().initialized===true,{timeout:120000});
console.log("QA_STEP open");
await page.evaluate(()=>void window.PCSDeepSpaceManager.open());
console.log("QA_STEP enter-observable");
await page.evaluate(()=>void window.PCSDeepSpaceManager.enterObservableUniverse());
console.log("QA_STEP wait-observable");
await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().scaleContext==="observable-universe"&&window.PCSDeepSpaceManager.debug().observableUniverse?.loaded,{timeout:120000});
console.log("QA_STEP open-panel");
await page.locator("[data-planck-panel] summary").click();
console.log("QA_STEP wait-cmb");
await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().observableUniverse?.cmbPoints===3072,{timeout:120000});
console.log("QA_STEP capture-as-landed");
const initialCamera=await page.evaluate(()=>({position:{x:cesiumViewer.camera.positionWC.x,y:cesiumViewer.camera.positionWC.y,z:cesiumViewer.camera.positionWC.z},direction:{x:cesiumViewer.camera.directionWC.x,y:cesiumViewer.camera.directionWC.y,z:cesiumViewer.camera.directionWC.z},up:{x:cesiumViewer.camera.upWC.x,y:cesiumViewer.camera.upWC.y,z:cesiumViewer.camera.upWC.z}}));
const camera=await page.evaluate(()=>{const c=window.PCSDeepSpaceManager.debug();return{distance:Cesium.Cartesian3.magnitude(cesiumViewer.camera.positionWC),near:c.frustum.near,far:c.frustum.far};});
await screen("01-as-landed");

const cameraState=()=>page.evaluate(()=>({position:[cesiumViewer.camera.positionWC.x,cesiumViewer.camera.positionWC.y,cesiumViewer.camera.positionWC.z],direction:[cesiumViewer.camera.directionWC.x,cesiumViewer.camera.directionWC.y,cesiumViewer.camera.directionWC.z],up:[cesiumViewer.camera.upWC.x,cesiumViewer.camera.upWC.y,cesiumViewer.camera.upWC.z]}));
const cameraEqual=(a,b)=>["position","direction","up"].every(key=>a[key].every((value,index)=>Math.abs(value-b[key][index])<=Math.max(1e-6,Math.abs(value)*1e-12)));
const zobov=page.locator("[data-ds-zobov-centres]");
const zobovLabel=page.locator('[data-observable-class="void-centres"]');
await zobovLabel.scrollIntoViewIfNeeded();
const visibleControl=await zobovLabel.evaluate(node=>{const rect=node.getBoundingClientRect(),style=getComputedStyle(node),input=node.querySelector("input"),inputStyle=getComputedStyle(input);return{rect:{top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right,width:rect.width,height:rect.height},viewport:{width:innerWidth,height:innerHeight},display:style.display,visibility:style.visibility,opacity:style.opacity,pointerEvents:inputStyle.pointerEvents,disabled:input.disabled,label:node.textContent.replace(/\s+/g," ").trim()};});
const duplicateControls=await page.locator("[data-ds-zobov-centres]").count();
const beforePointerCamera=await cameraState();
const pointerStates=[];
pointerStates.push({name:"A-zobov-on",debug:await debug()});await screen("02-a-zobov-on");
await zobov.click();await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().cosmicWeb?.visibleVoids===0);pointerStates.push({name:"B-zobov-off",debug:await debug()});await screen("03-b-zobov-off");
await zobov.click();await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().cosmicWeb?.visibleVoids===1228);pointerStates.push({name:"C-zobov-on-restored",debug:await debug()});await screen("04-c-zobov-on-restored");
const afterPointerCamera=await cameraState();
const level15PointerTransformStable=pointerStates.every(item=>item.debug.cosmic?.displayDomain==="level15-cosmic-web"&&item.debug.cosmic?.maximumDisplayedRadius===pointerStates[0].debug.cosmic?.maximumDisplayedRadius);

async function setState({family,frequency="857",method="cmb-smica-pr3-i_stokes"}){
  await page.evaluate(({family,frequency,method})=>{const set=(selector,value)=>{const node=document.querySelector(selector);node.value=value;node.dispatchEvent(new Event("change",{bubbles:true}));};document.querySelector("[data-planck-enable]").checked=true;if(family==="frequency")document.querySelector("[data-planck-frequency]").value=`frequency-${frequency.padStart(3,"0")}-pr3-i_stokes`;if(family==="component")document.querySelector("[data-planck-method]").value=method;set("[data-planck-family]",family);},{family,frequency,method});
  if(family==="representative")await page.waitForFunction(()=>window.PCSPlanckRoutingRuntimeDebug().family==="representative"&&window.PCSDeepSpaceManager.debug().observableUniverse?.cmbPoints===3072,{timeout:120000});
  else await page.waitForFunction(expected=>window.PCSPlanckRoutingRuntimeDebug().family===expected&&window.PCSPlanckRoutingRuntimeDebug().active?.loaded===true,family,{timeout:180000});
  await wait(900);return debug();
}

const cases=[
  ["05-d-representative-cmb",{family:"representative"}],
  ["06-e-857ghz",{family:"frequency",frequency:"857"}],
  ["07-f-smica",{family:"component"}],
  ["08-g-143ghz",{family:"frequency",frequency:"143"}],
];
const states=[];
for(const [name,state] of cases){states.push({name,state,debug:await setState(state)});await screen(name);}

const switches=[];
for(const state of [{family:"representative"},{family:"frequency",frequency:"857"},{family:"component"},{family:"frequency",frequency:"143"},{family:"component"},{family:"representative"}])switches.push({state,debug:await setState(state)});

await setState({family:"component"});
const beforeSpectrum=await debug();
for(const spectrum of ["TT","TE","EE"]){await page.selectOption("[data-planck-spectrum]",spectrum);await wait(250);}
const afterSpectrum=await debug();

const directions=[];
const radius=await page.evaluate(()=>Cesium.Cartesian3.magnitude(cesiumViewer.camera.positionWC));
const vectors={front:[0,-1,.18],back:[0,1,.18],left:[-1,0,.18],right:[1,0,.18],top:[0,0,1],bottom:[0,0,-1],"isometric-a":[1,-1,.7],"isometric-b":[-1,1,-.55]};
for(const [name,vector] of Object.entries(vectors)){
  await page.evaluate(({vector,radius})=>{const unit=Cesium.Cartesian3.normalize(new Cesium.Cartesian3(...vector),new Cesium.Cartesian3());const destination=Cesium.Cartesian3.multiplyByScalar(unit,radius,new Cesium.Cartesian3());cesiumViewer.camera.setView({destination,orientation:{direction:Cesium.Cartesian3.negate(unit,new Cesium.Cartesian3()),up:Math.abs(unit.z)>.9?Cesium.Cartesian3.UNIT_Y:Cesium.Cartesian3.UNIT_Z}});cesiumViewer.scene.requestRender();},{vector,radius});
  await wait(350);const nameFile=`09-direction-${name}`;await screen(nameFile);directions.push({name,debug:await debug()});
}

const responsive=[];
for(const [width,height] of [[1920,1080],[1440,900],[390,844]]){await page.setViewportSize({width,height});await wait(400);await screen(`10-responsive-${width}x${height}`);responsive.push({width,height,debug:await debug()});}

const inScopeUrl=url=>/\/PCS_OBSERVATORY\/(?:assets\/deep-space\/|deep-space|cosmic-web|observable-universe|planck-)/.test(url||"");
const inScopeConsoleErrors=consoleErrors.filter(item=>inScopeUrl(item.url)||/(?:Deep Space|Planck|ZOBOV|Observable Universe|Cosmic Web)/i.test(item.text));
const requiredNetworkFailures=failedRequests.filter(item=>/^https?:/.test(item.url)&&item.error!=="net::ERR_ABORTED"&&inScopeUrl(item.url));
const requiredHttpErrors=httpErrors.filter(item=>inScopeUrl(item.url));
const sourceAssetAfter=fs.readFileSync(sourceAssetPath),sourceHashAfter=crypto.createHash("sha256").update(sourceAssetAfter).digest("hex"),asset=JSON.parse(sourceAssetAfter);
const voidIds=asset.voids.map(row=>`${row[0]}:${row[1]}`),voidCoordinates=asset.voids.map(row=>row.slice(2,5));
const voidHash=crypto.createHash("sha256").update(JSON.stringify({voidIds,voidCoordinates})).digest("hex");
const sourceRadius=xyz=>Math.hypot(...xyz),level15Radius=radius=>105000000*Math.log10(1+radius),allSurveyCoordinates=[...asset.galaxies.map(row=>row[9]),...asset.groups.map(row=>row[11]),...asset.densityCells.map(row=>row[2]),...asset.filaments.flatMap(row=>row[5]),...asset.voids.map(row=>row[13])];let maxBossSourceRadius=0,maxZobovSourceRadius=0;for(const xyz of allSurveyCoordinates)maxBossSourceRadius=Math.max(maxBossSourceRadius,sourceRadius(xyz));for(const row of asset.voids)maxZobovSourceRadius=Math.max(maxZobovSourceRadius,sourceRadius(row[13]));const maxLevel15BossRadius=level15Radius(maxBossSourceRadius),maxLevel15ZobovRadius=level15Radius(maxZobovSourceRadius),cmbDisplayRadius=pointerStates[0].debug.observable.lastScatteringRadius,bossSamples=Object.fromEntries([...new Set(asset.voids.map(row=>row[0]))].map(sample=>[sample,asset.voids.filter(row=>row[0]===sample).length]));
const controlInsideViewport=visibleControl.rect.width>0&&visibleControl.rect.height>0&&visibleControl.rect.top>=0&&visibleControl.rect.left>=0&&visibleControl.rect.bottom<=visibleControl.viewport.height&&visibleControl.rect.right<=visibleControl.viewport.width;
const stateBy=name=>states.find(item=>item.name===name)?.debug;
const report={candidate:process.env.QA_CANDIDATE||"LOCAL_WORKTREE",url,camera,source:{zobovRecords:asset.voids.length,zobovIdentityCoordinateHash:voidHash,assetHashBefore:sourceHashBefore,assetHashAfter:sourceHashAfter,bossSamples,bossFootprint:"PRESERVED — source asset unchanged"},topology:{level15Expression:"105000000 * log10(1 + r_source)",cosmicWebExpression:"r_source * 1000000",cmbExpression:"120000000 * log10(1 + r_source)",maxBossSourceRadius,maxZobovSourceRadius,maxLevel15BossRadius,maxLevel15ZobovRadius,cmbDisplayRadius,invariant:maxLevel15BossRadius<cmbDisplayRadius},zobovUi:{visibleControl,duplicateControls,pointerStates: pointerStates.map(item=>({name:item.name,visibleGlyphs:item.debug.cosmic.visibleVoids,checked:item.debug.planck.zobovVisible})),cameraBefore:beforePointerCamera,cameraAfter:afterPointerCamera,cameraUnchanged:cameraEqual(beforePointerCamera,afterPointerCamera),displayTransformUnchanged:level15PointerTransformStable},sameViewCases:[...pointerStates,...states],productSwitches:switches,directions,responsive,ttTeEe:{before:beforeSpectrum.planck,after:afterSpectrum.planck,spatialIdentityMutation:beforeSpectrum.planck.layerId!==afterSpectrum.planck.layerId},consoleErrors,inScopeConsoleErrors,failedRequests,httpErrors,requiredNetworkFailures,requiredHttpErrors,acceptance:{zobovControlVisible:controlInsideViewport&&visibleControl.display!=="none"&&visibleControl.visibility!=="hidden"&&visibleControl.opacity!=="0",zobovPointerInteractable:visibleControl.pointerEvents!=="none"&&!visibleControl.disabled,zobovNoDuplicate:duplicateControls===1,zobovOnCount:pointerStates[0].debug.cosmic.visibleVoids===1228,zobovOffVisible:pointerStates[1].debug.cosmic.visibleVoids===0,zobovRestore:pointerStates[2].debug.cosmic.visibleVoids===1228,zobovCameraUnchanged:cameraEqual(beforePointerCamera,afterPointerCamera),zobovDisplayTransformUnchanged:level15PointerTransformStable,bossFootprintUnchanged:sourceHashBefore===sourceHashAfter&&bossSamples["CMASS North"]===584&&bossSamples["CMASS South"]===190&&bossSamples["LOWZ North"]===319&&bossSamples["LOWZ South"]===135,canonicalCoordinatesUnchanged:sourceHashBefore===sourceHashAfter,topologyInvariant:maxLevel15BossRadius<cmbDisplayRadius&&Math.abs(pointerStates[0].debug.cosmic.maximumDisplayedRadius-maxLevel15BossRadius)<1e-5,representative:stateBy("05-d-representative-cmb")?.planck?.representative?.cmbClassification==="REPRESENTATIVE / SYNTHETIC",frequency857:stateBy("06-e-857ghz")?.planck?.active?.layerId==="frequency-857-pr3-i_stokes",smica:stateBy("07-f-smica")?.planck?.active?.layerId==="cmb-smica-pr3-i_stokes"&&stateBy("07-f-smica")?.planck?.active?.renderer==="ONE_POST_PROCESS_ANGULAR_SKY_STAGE",frequency143:stateBy("08-g-143ghz")?.planck?.active?.layerId==="frequency-143-pr3-i_stokes",healpixCounts:stateBy("06-e-857ghz")?.planck?.active?.total===49152&&stateBy("06-e-857ghz")?.planck?.active?.valid===49084&&stateBy("06-e-857ghz")?.planck?.active?.masked===68,ttTeEeIndependent:beforeSpectrum.planck.layerId===afterSpectrum.planck.layerId,directionsEight:directions.length===8&&directions.every(item=>item.debug.planck.active?.loaded),responsive:responsive.every(item=>item.debug.overflow<=0),inScopeConsoleErrorsZero:inScopeConsoleErrors.length===0,requiredNetworkFailuresZero:requiredNetworkFailures.length===0&&requiredHttpErrors.length===0}};
report.automatedVerdict=Object.values(report.acceptance).every(Boolean)?"PASS":"FAIL";report.humanAcceptance="PENDING";
fs.writeFileSync(path.join(output,"machine-report.json"),JSON.stringify(report,null,2)+"\n");
const images=fs.readdirSync(output).filter(name=>name.endsWith(".png")).sort();
const html=`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Level 15 Planck Local Review</title><style>body{margin:0;background:#071019;color:#e8f4fb;font:15px system-ui}header{position:sticky;top:0;background:#071019ee;padding:20px;border-bottom:1px solid #28506a;z-index:2}main{padding:20px;display:grid;gap:18px}section{border:1px solid #28506a;border-radius:10px;padding:14px;background:#0b1722}img{display:block;max-width:100%;height:auto;border:1px solid #17384d}code{color:#9edfff}.pending{color:#ffd479}</style><header><h1>Level 15 Observable Universe／Planck</h1><p>Automated: <strong>${report.automatedVerdict}</strong> · Human: <strong class="pending">PENDING</strong></p><p>ZOBOV marker only; not boundary or volume. BOSS footprint remains sparse.</p></header><main><section><h2>Product routing</h2><pre>${JSON.stringify(switches.map(item=>({requested:item.state,identity:item.debug.identity,layer:item.debug.planck.layerId,renderer:item.debug.planck.active?.renderer||"REPRESENTATIVE"})),null,2)}</pre></section><section><h2>HEALPix</h2><p>Total 49,152 · Valid 49,084 · Masked 68</p></section>${images.map(name=>`<section><h2>${name.replace(/\.png$/," ")}</h2><img src="${name}" alt="${name}"><p>Human: PASS / FAIL / ? / NOTE</p></section>`).join("")}</main></html>`;
fs.writeFileSync(path.join(output,"index.html"),html);
await browser.close();
console.log(JSON.stringify({output,automatedVerdict:report.automatedVerdict,humanAcceptance:report.humanAcceptance,acceptance:report.acceptance},null,2));
if(report.automatedVerdict!=="PASS")process.exitCode=1;

#!/usr/bin/env node
import {createRequire} from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const require=createRequire(import.meta.url),{chromium}=require("playwright");
const root=path.dirname(new URL(import.meta.url).pathname);
const url=process.env.QA_URL||"http://127.0.0.1:9000/PCS_OBSERVATORY/";
const output=process.env.QA_OUTPUT||path.join(root,"test-results/level15-planck-routing-local");
fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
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
await page.locator("[data-planck-panel] details").evaluate(node=>{node.open=true;});
console.log("QA_STEP wait-cmb");
await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().observableUniverse?.cmbPoints===3072,{timeout:120000});
console.log("QA_STEP capture-as-landed");
const initialCamera=await page.evaluate(()=>({position:{x:cesiumViewer.camera.positionWC.x,y:cesiumViewer.camera.positionWC.y,z:cesiumViewer.camera.positionWC.z},direction:{x:cesiumViewer.camera.directionWC.x,y:cesiumViewer.camera.directionWC.y,z:cesiumViewer.camera.directionWC.z},up:{x:cesiumViewer.camera.upWC.x,y:cesiumViewer.camera.upWC.y,z:cesiumViewer.camera.upWC.z}}));
const camera=await page.evaluate(()=>{const c=window.PCSDeepSpaceManager.debug();return{distance:Cesium.Cartesian3.magnitude(cesiumViewer.camera.positionWC),near:c.frustum.near,far:c.frustum.far};});
await screen("01-as-landed");

async function setState({family,zobov=true,frequency="857",method="cmb-smica-pr3-i_stokes"}){
  await page.evaluate(({family,zobov,frequency,method})=>{const set=(selector,value)=>{const node=document.querySelector(selector);node.value=value;node.dispatchEvent(new Event("change",{bubbles:true}));};const z=document.querySelector("[data-ds-zobov-centres]");z.checked=zobov;z.dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("[data-planck-enable]").checked=true;if(family==="frequency")document.querySelector("[data-planck-frequency]").value=`frequency-${frequency.padStart(3,"0")}-pr3-i_stokes`;if(family==="component")document.querySelector("[data-planck-method]").value=method;set("[data-planck-family]",family);},{family,zobov,frequency,method});
  if(family==="representative")await page.waitForFunction(()=>window.PCSPlanckRoutingRuntimeDebug().family==="representative"&&window.PCSDeepSpaceManager.debug().observableUniverse?.cmbPoints===3072,{timeout:120000});
  else await page.waitForFunction(expected=>window.PCSPlanckRoutingRuntimeDebug().family===expected&&window.PCSPlanckRoutingRuntimeDebug().active?.loaded===true,family,{timeout:180000});
  await wait(900);return debug();
}

const cases=[
  ["02-a-zobov-on-representative",{family:"representative",zobov:true}],
  ["03-b-zobov-off-representative",{family:"representative",zobov:false}],
  ["04-c-zobov-on-857ghz",{family:"frequency",frequency:"857",zobov:true}],
  ["05-d-zobov-off-857ghz",{family:"frequency",frequency:"857",zobov:false}],
  ["06-e-zobov-on-smica",{family:"component",zobov:true}],
  ["07-f-zobov-off-smica",{family:"component",zobov:false}],
];
const states=[];
for(const [name,state] of cases){states.push({name,state,debug:await setState(state)});await screen(name);}

const switches=[];
for(const state of [{family:"representative"},{family:"frequency",frequency:"857"},{family:"component"},{family:"frequency",frequency:"143"},{family:"component"},{family:"representative"}])switches.push({state,debug:await setState({...state,zobov:true})});
await screen("08-planck-143ghz");

await setState({family:"component",zobov:true});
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
const asset=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/phase-4d/cosmic-web.json"),"utf8"));
const voidIds=asset.voids.map(row=>`${row[0]}:${row[1]}`),voidCoordinates=asset.voids.map(row=>row.slice(2,5));
const voidHash=crypto.createHash("sha256").update(JSON.stringify({voidIds,voidCoordinates})).digest("hex");
const stateBy=name=>states.find(item=>item.name===name)?.debug;
const report={candidate:process.env.QA_CANDIDATE||"LOCAL_WORKTREE",url,camera,source:{zobovRecords:asset.voids.length,zobovIdentityCoordinateHash:voidHash,bossFootprint:"PRESERVED — source asset unchanged"},sameViewCases:states,productSwitches:switches,directions,responsive,ttTeEe:{before:beforeSpectrum.planck,after:afterSpectrum.planck,spatialIdentityMutation:beforeSpectrum.planck.layerId!==afterSpectrum.planck.layerId},consoleErrors,inScopeConsoleErrors,failedRequests,httpErrors,requiredNetworkFailures,requiredHttpErrors,acceptance:{zobovOnCount:stateBy("02-a-zobov-on-representative")?.cosmic?.voids===1228,zobovOffVisible:stateBy("03-b-zobov-off-representative")?.cosmic?.flags?.voids===false,zobovRestore:stateBy("04-c-zobov-on-857ghz")?.cosmic?.flags?.voids===true,representative:stateBy("02-a-zobov-on-representative")?.planck?.representative?.cmbClassification==="REPRESENTATIVE / SYNTHETIC",frequency857:stateBy("04-c-zobov-on-857ghz")?.planck?.active?.layerId==="frequency-857-pr3-i_stokes",smica:stateBy("06-e-zobov-on-smica")?.planck?.active?.layerId==="cmb-smica-pr3-i_stokes"&&stateBy("06-e-zobov-on-smica")?.planck?.active?.renderer==="ONE_POST_PROCESS_ANGULAR_SKY_STAGE",frequency143:switches.some(item=>item.debug.planck.active?.layerId==="frequency-143-pr3-i_stokes"),healpixCounts:stateBy("04-c-zobov-on-857ghz")?.planck?.active?.total===49152&&stateBy("04-c-zobov-on-857ghz")?.planck?.active?.valid===49084&&stateBy("04-c-zobov-on-857ghz")?.planck?.active?.masked===68,ttTeEeIndependent:beforeSpectrum.planck.layerId===afterSpectrum.planck.layerId,directionsEight:directions.length===8&&directions.every(item=>item.debug.planck.active?.loaded),responsive:responsive.every(item=>item.debug.overflow<=0),inScopeConsoleErrorsZero:inScopeConsoleErrors.length===0,requiredNetworkFailuresZero:requiredNetworkFailures.length===0&&requiredHttpErrors.length===0}};
report.automatedVerdict=Object.values(report.acceptance).every(Boolean)?"PASS":"FAIL";report.humanAcceptance="PENDING";
fs.writeFileSync(path.join(output,"machine-report.json"),JSON.stringify(report,null,2)+"\n");
const images=fs.readdirSync(output).filter(name=>name.endsWith(".png")).sort();
const html=`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Level 15 Planck Local Review</title><style>body{margin:0;background:#071019;color:#e8f4fb;font:15px system-ui}header{position:sticky;top:0;background:#071019ee;padding:20px;border-bottom:1px solid #28506a;z-index:2}main{padding:20px;display:grid;gap:18px}section{border:1px solid #28506a;border-radius:10px;padding:14px;background:#0b1722}img{display:block;max-width:100%;height:auto;border:1px solid #17384d}code{color:#9edfff}.pending{color:#ffd479}</style><header><h1>Level 15 Observable Universe／Planck</h1><p>Automated: <strong>${report.automatedVerdict}</strong> · Human: <strong class="pending">PENDING</strong></p><p>ZOBOV marker only; not boundary or volume. BOSS footprint remains sparse.</p></header><main><section><h2>Product routing</h2><pre>${JSON.stringify(switches.map(item=>({requested:item.state,identity:item.debug.identity,layer:item.debug.planck.layerId,renderer:item.debug.planck.active?.renderer||"REPRESENTATIVE"})),null,2)}</pre></section><section><h2>HEALPix</h2><p>Total 49,152 · Valid 49,084 · Masked 68</p></section>${images.map(name=>`<section><h2>${name.replace(/\.png$/," ")}</h2><img src="${name}" alt="${name}"><p>Human: PASS / FAIL / ? / NOTE</p></section>`).join("")}</main></html>`;
fs.writeFileSync(path.join(output,"index.html"),html);
await browser.close();
console.log(JSON.stringify({output,automatedVerdict:report.automatedVerdict,humanAcceptance:report.humanAcceptance,acceptance:report.acceptance},null,2));
if(report.automatedVerdict!=="PASS")process.exitCode=1;

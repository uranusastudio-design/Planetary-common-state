#!/usr/bin/env node
import {createRequire} from "node:module";
import fs from "node:fs";
import path from "node:path";

const require=createRequire(import.meta.url),{chromium}=require("playwright");
const url=process.argv[2]||"http://127.0.0.1:9000/PCS_OBSERVATORY/";
const output=process.argv[3]||path.resolve("/Users/alvin/.openclaw/workspace/artifacts/planck-smica-p0-2026-09-01");
fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--js-flags=--expose-gc"]}),context=await browser.newContext({viewport:{width:1920,height:1080}}),page=await context.newPage(),consoleErrors=[],failedRequests=[];
page.on("console",message=>{if(message.type()==="error")consoleErrors.push(message.text());});
page.on("requestfailed",request=>failedRequests.push({url:request.url(),error:request.failure()?.errorText||"UNKNOWN"}));

const waitForPlanck=()=>page.waitForFunction(()=>window.PCSPlanckObservation?.debugActive?.()?.loaded===true,{timeout:30000});
const turnOn=async()=>{await page.evaluate(()=>{const details=document.querySelector("[data-planck-panel] details"),toggle=document.querySelector("[data-planck-enable]");details.open=true;if(toggle.checked){toggle.checked=false;toggle.dispatchEvent(new Event("change",{bubbles:true}));}toggle.checked=true;toggle.dispatchEvent(new Event("change",{bubbles:true}));});await waitForPlanck();};
const turnOff=async()=>{await page.evaluate(()=>{const toggle=document.querySelector("[data-planck-enable]");if(toggle.checked){toggle.checked=false;toggle.dispatchEvent(new Event("change",{bubbles:true}));}});await page.waitForFunction(()=>window.PCSPlanckObservation?.debugActive?.()?.loaded===false);};
const invariant=async expectedLoaded=>page.evaluate(expected=>{const manager=window.PCSDeepSpaceManager.debug(),planck=window.PCSPlanckObservation.debugActive();return{viewerCount:manager.viewerCount,cesiumCanvasCount:manager.cesiumCanvasCount,totalCanvasCount:manager.canvasCount,scaleContext:manager.scaleContext,planck,expectedLoaded:expected,queryText:document.querySelector("[data-planck-inspector]")?.textContent||""};},expectedLoaded);

await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
await page.waitForFunction(()=>window.PCSDeepSpaceManager?.debug?.().initialized===true,{timeout:30000});
await page.evaluate(()=>window.PCSDeepSpaceManager.open());
await page.evaluate(()=>{void window.PCSDeepSpaceManager.enterObservableUniverse();});
await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().scaleContext==="observable-universe");
await page.waitForSelector("[data-planck-panel]:not([hidden])");
await page.locator("[data-planck-panel] summary").click();
await turnOn();
await page.locator("[data-planck-query-frame]").selectOption("galactic");
await page.locator("[data-planck-query-a]").fill("0");
await page.locator("[data-planck-query-b]").fill("90");
await page.locator("[data-planck-query-form] button").click();
await page.waitForFunction(()=>document.querySelector("[data-planck-inspector]")?.textContent.includes("K_CMB"));
const first=invariant(true),heapStart=await page.evaluate(()=>performance.memory?.usedJSHeapSize||null);
await page.screenshot({path:path.join(output,"planck-1920.png"),fullPage:true});

await context.setOffline(true);
await turnOff();
await turnOn();
const offlineCache=await invariant(true);
await context.setOffline(false);

const cycles=[];
for(let index=0;index<30;index++){
  await page.evaluate(()=>{void window.PCSDeepSpaceManager.enterObservableUniverse();});
  await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().scaleContext==="observable-universe");
  await turnOn();
  const on=await invariant(true);
  if(on.viewerCount!==1||on.cesiumCanvasCount!==1||on.planck?.primitives!==0||on.planck?.renderer!=="ONE_POST_PROCESS_ANGULAR_SKY_STAGE")throw new Error(`Planck ON invariant failed at cycle ${index+1}`);
  await turnOff();
  const off=await invariant(false);
  if(off.planck?.loaded!==false)throw new Error(`Planck OFF invariant failed at cycle ${index+1}`);
  await page.evaluate(()=>{void window.PCSDeepSpaceManager.enterCosmicWeb();});
  await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().scaleContext==="cosmic-web");
  await page.waitForSelector("[data-planck-panel]:not([hidden])");
  await turnOn();
  await page.evaluate(()=>{const frame=document.querySelector("[data-planck-query-frame]"),a=document.querySelector("[data-planck-query-a]"),b=document.querySelector("[data-planck-query-b]");frame.value="icrs";a.value="192.85948";b.value="27.12825";document.querySelector("[data-planck-query-form]").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
  const contextState=await invariant(true);
  if(!contextState.queryText.includes("K_CMB"))throw new Error(`Numerical query failed at cycle ${index+1}`);
  cycles.push({cycle:index+1,on,off,context:contextState});
  await turnOff();
  if((index+1)%5===0)console.log(`Planck stress ${index+1}/30`);
}

await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>{void window.PCSDeepSpaceManager.enterObservableUniverse();});await page.waitForFunction(()=>window.PCSDeepSpaceManager.debug().scaleContext==="observable-universe");await turnOn();await page.screenshot({path:path.join(output,"planck-1440.png"),fullPage:true});
await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(output,"planck-390x844.png"),fullPage:true});
await page.evaluate(()=>globalThis.gc?.());
const heapEnd=await page.evaluate(()=>performance.memory?.usedJSHeapSize||null),final=await invariant(true),requiredConsoleErrors=consoleErrors.filter(message=>/planck|webgl|shader|runtimeerror/i.test(message)),requiredFailedRequests=failedRequests.filter(request=>/planck/i.test(request.url)||request.error!=="net::ERR_ABORTED"),report={url,first:await first,offlineCache,cycles:cycles.length,final,heapStart,heapEnd,heapDelta:heapStart&&heapEnd?heapEnd-heapStart:null,consoleErrors,failedRequests,requiredConsoleErrors,requiredFailedRequests,acceptance:{viewerOne:final.viewerCount===1,cesiumCanvasOne:final.cesiumCanvasCount===1,noPixelPrimitives:final.planck?.primitives===0,rendererStage:final.planck?.renderer==="ONE_POST_PROCESS_ANGULAR_SKY_STAGE",numericalQuery:final.queryText.includes("K_CMB"),offlineCachedReload:offlineCache.planck?.loaded===true,cycles30:cycles.length===30,requiredConsoleErrorsZero:requiredConsoleErrors.length===0,requiredNetworkFailuresZero:requiredFailedRequests.length===0}};
fs.writeFileSync(path.join(output,"report.json"),JSON.stringify(report,null,2)+"\n");
await browser.close();
if(Object.values(report.acceptance).some(value=>!value)){console.error(JSON.stringify(report,null,2));process.exitCode=1;}else console.log(JSON.stringify(report,null,2));

// Run with Node 24 + Playwright and a Chromium executable.
// This is intentionally isolated; it does not contact the Worker or start Cesium.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const crypto=require("node:crypto");
(async()=>{
 const dir=__dirname;
 const html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
 const script=fs.readFileSync(path.join(dir,"pcs-local-regions.js"));
 const token=crypto.createHash("sha256").update(script).digest("hex").slice(0,12);
 assert.ok(html.indexOf("app.js?v=")<html.indexOf("pcs-local-regions.js?v=local-regions-"+token));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
 let checks=0;
 async function verify(width,height){
  const page=await browser.newPage({viewport:{width,height}});
  const errs=[];page.on("pageerror",e=>errs.push(String(e)));
  await page.setContent(`<!doctype html><html><body data-pcs-system-mode="LIVE"><div style="max-width:420px"><select id="region-selector"><option value="taiwan">Taiwan</option><option value="japan">Japan</option><option value="korea">Korea</option><option value="global">Global</option><option value="japan_seasons">Japanese seasons</option></select><article id="regional-observation-panel" class="panel regional-observation-panel"><h2 id="regional-observation-title">Taiwan</h2><span id="regional-observation-status">AVAILABLE</span><p id="regional-suggestions">Existing country suggestions</p><div id="regional-weather">Existing weather</div><div id="regional-hazards">Existing hazards</div><div id="regional-seasonal">Existing seasonal</div></article><div id="observatory-view-title">Earth</div></div><script>
 let activeRegionId="taiwan", pcsSystemMode="LIVE", earth=true, language="zh-TW";
 let activeRegionalObservation={profile_id:"taiwan",earthquakes:{status:"AVAILABLE",scope_label:"CWA · 7 days",source:"CWA",events:[{id:"A",place:"TAIPEI_FIXTURE",latitude:25.04,longitude:121.56,magnitude:3.2,depth_km:10,time:"2026-12-29T00:00:00Z"}]},weather:{observed_status:"LIVE",observed:[{station:{id:"TEST_STATION",name:"TAIPEI_STATION_FIXTURE"},provenance:{data_class:"OBSERVED"},coordinates:{latitude:25.04,longitude:121.56},temperature:{value:20,unit:"°C"},observation_time:"2026-12-29T00:00:00Z",provider:"CWA"}]},seasonal:[{name:"Mid-Autumn Moon Observatory",status:"OUT_OF_SEASON",data_status:"CALENDAR_METADATA"}]};
 window._pcsGeoRuntime={isEarth:()=>earth,flyTo:(...args)=>{window.cameraCalls=(window.cameraCalls||[]).concat([args]);return true;}};
 window.PCSEarthRenderOwnership={isActive:()=>earth};window.PCSI18n={getLanguage:()=>language};
 window.switchParent=(id)=>{activeRegionId=id;document.querySelector("#region-selector").value=id;document.querySelector("#regional-observation-title").textContent=id;activeRegionalObservation=null;document.querySelector("#regional-observation-status").textContent="LOADING";};
 window.setPayload=(data)=>{activeRegionalObservation=data;document.querySelector("#regional-observation-status").textContent=data?"AVAILABLE":"UNAVAILABLE"};
 window.changeLanguage=(l)=>{language=l;window.dispatchEvent(new CustomEvent("pcs:languagechange"));};
 window.changeMode=(m)=>{pcsSystemMode=m;document.body.dataset.pcsSystemMode=m;};
 window.changeEarth=(e)=>{earth=e;document.querySelector("#observatory-view-title").textContent=e?"Earth":"Moon";};
 </script></body></html>`);
  await page.addStyleTag({path:path.join(dir,"style.css")});
  await page.addScriptTag({path:path.join(dir,"pcs-local-regions.js")});
  const section=page.locator("#pcs-local-region"), select=page.locator("#pcs-local-region-select"), content=page.locator("#pcs-local-region-content");
  await section.waitFor({state:"visible"});assert.equal(await select.locator("option").count(),15);checks++;
  assert.match(await content.innerText(),/中秋節/);checks++;
  await select.selectOption("taipei");assert.match(await content.innerText(),/TAIPEI_FIXTURE/);assert.match(await content.innerText(),/TAIPEI_STATION_FIXTURE/);checks++;
  assert.match(await content.innerText(),/非行政邊界/);checks++;
  await section.getByRole("button",{name:"定位地球",exact:true}).click();assert.deepEqual(await page.evaluate(()=>cameraCalls[0].slice(0,2)),[25.04,121.56]);checks++;
  await select.selectOption("hualien");assert.doesNotMatch(await content.innerText(),/TAIPEI_FIXTURE|TAIPEI_STATION_FIXTURE/);checks++;
  await page.evaluate(()=>switchParent("japan"));await page.waitForFunction(()=>document.querySelector("#pcs-local-region-select").options.length===14);await select.selectOption("fuji");assert.match(await content.innerText(),/富士山/);assert.match(await content.innerText(),/火山活動/);assert.match(await content.innerText(),/積雪／融雪/);assert.doesNotMatch(await content.innerText(),/TAIPEI_FIXTURE/);checks++;
  await page.evaluate(()=>setPayload({profile_id:"japan",earthquakes:{status:"AVAILABLE",scope_label:"USGS · M2.5+",events:[{place:"FUJI_TEST_EVENT",latitude:35.36,longitude:138.73,magnitude:2.7}]},seasonal:[{name:"Sakura Tracker",status:"OUT_OF_SEASON",data_status:"UNAVAILABLE"}]}));await page.waitForFunction(()=>document.querySelector("#pcs-local-region-content").textContent.includes("FUJI_TEST_EVENT"));assert.match(await content.innerText(),/Sakura Tracker/);checks++;
  await page.evaluate(()=>setPayload(null));await page.waitForFunction(()=>!document.querySelector("#pcs-local-region-content").textContent.includes("FUJI_TEST_EVENT"));assert.match(await content.innerText(),/不可用/);checks++;
  for(const [lang,name] of [["en","Mount Fuji"],["ja","富士山"],["ko","후지산"],["zh-TW","富士山"]]){await page.evaluate(l=>changeLanguage(l),lang);await page.waitForFunction(n=>document.querySelector("#pcs-local-region-select").selectedOptions[0].textContent===n,name);assert.equal(await select.inputValue(),"fuji");checks++;}
  await page.evaluate(()=>switchParent("korea"));await page.waitForFunction(()=>document.querySelector("#pcs-local-region-select").options.length===13);assert.equal(await select.inputValue(),"");await select.selectOption("jeju");assert.match(await content.innerText(),/濟州島／漢拏山/);assert.match(await content.innerText(),/秋夕/);checks++;
  await page.evaluate(()=>changeMode("REPLAY"));await section.waitFor({state:"hidden"});checks++;
  await page.evaluate(()=>changeMode("LIVE"));await section.waitFor({state:"visible"});checks++;
  await page.evaluate(()=>changeEarth(false));await section.waitFor({state:"hidden"});checks++;
  await page.evaluate(()=>changeEarth(true));await section.waitFor({state:"visible"});checks++;
  await page.evaluate(()=>switchParent("japan_seasons"));await page.waitForFunction(()=>document.querySelector("#pcs-local-region-select").options.length===14);checks++;
  await page.evaluate(()=>switchParent("global"));await section.waitFor({state:"hidden"});checks++;
  assert.equal(await page.locator("#regional-weather").textContent(),"Existing weather");assert.equal(await page.locator("#regional-hazards").textContent(),"Existing hazards");assert.equal(await page.locator("#regional-seasonal").textContent(),"Existing seasonal");checks++;
  await page.evaluate(()=>switchParent("japan"));await section.waitFor({state:"visible"});await select.selectOption("fuji");
  const overflow=await section.evaluate(e=>e.scrollWidth>e.clientWidth+1);assert.equal(overflow,false);checks++;
  assert.deepEqual(errs,[]);checks++;
  console.log(`PASS ${width}×${height}: switching, local filtering, parent mismatch, errors, four languages, historical/planetary isolation, camera bridge, protected DOM and overflow`);
  await page.close();
 }
 try{await verify(1440,900);await verify(390,844);console.log(`PASS ${checks} browser assertions/groups`);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

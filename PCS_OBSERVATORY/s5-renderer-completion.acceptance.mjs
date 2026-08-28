import fs from "node:fs";
import path from "node:path";

const port=Number(process.env.PCS_CDP_PORT||18804);
const base=process.env.PCS_TEST_URL||"http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/?v=s5-renderer-completion";
const quantumFile=process.env.PCS_S5_QUANTUM||`${process.env.HOME}/Downloads/2302.07841v3.pdf`;
const output=path.join(process.cwd(),"PCS_OBSERVATORY","test-results","s5-renderer-completion");
fs.mkdirSync(output,{recursive:true});
if(!fs.existsSync(quantumFile))throw new Error(`Missing quantum artifact: ${quantumFile}`);

const created=await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(base)}`,{method:"PUT"}).then(r=>r.json());
const ws=new WebSocket(created.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true});});
let seq=0;const pending=new Map(),consoleErrors=[],networkErrors=[];
ws.addEventListener("message",event=>{const m=JSON.parse(event.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);return m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}if(m.method==="Runtime.exceptionThrown")consoleErrors.push(m.params.exceptionDetails.text||"Runtime exception");if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")consoleErrors.push(m.params.args.map(a=>a.value||a.description).join(" "));if(m.method==="Network.loadingFailed"&&!m.params.canceled)networkErrors.push(m.params.errorText);});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value;};
const waitFor=async(expression,timeout=120000)=>{const start=Date.now();while(Date.now()-start<timeout){if(await evaluate(`Boolean(${expression})`))return;await new Promise(r=>setTimeout(r,200));}throw new Error(`Timed out: ${expression}`);};
const assert=(v,m)=>{if(!v)throw new Error(m);};
const metrics=(width,height)=>send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
const screenshot=async name=>{const r=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(output,name),Buffer.from(r.data,"base64"));};

await send("Page.enable");await send("Runtime.enable");await send("Network.enable");await metrics(1440,900);
await waitFor("document.readyState==='complete'&&window.PCSResearchRuntime&&window.PCSResearchWorkspace");
await evaluate("document.querySelector('#intro-enter')?.click()");
await waitFor("!document.querySelector('#pcs-intro')||document.querySelector('#pcs-intro').hidden||getComputedStyle(document.querySelector('#pcs-intro')).display==='none'");

async function injectText(id,title,text){
  await evaluate(`(async()=>{const artifact=await PCSResearchWorkspace.normalizeTextArtifact({id:${JSON.stringify(id)},title:${JSON.stringify(title)},text:${JSON.stringify(text)},pages:[{page:1,text:${JSON.stringify(text)}}],source:"S5 DETERMINISTIC ACCEPTANCE INPUT"});PCSResearchRuntime.state.items.push({id:artifact.id,artifact,status:"READY",graph:null,addedAt:new Date().toISOString()});PCSResearchRuntime.state.selectedId=artifact.id;await PCSResearchRuntime.analyze();})()`);
  await waitFor(`PCSResearchRuntime.state.items.some(i=>i.id===${JSON.stringify(id)}&&i.graph?.rendererCapabilities)`);
  await evaluate(`(()=>{PCSResearchRuntime.state.selectedId=${JSON.stringify(id)};PCSResearchRuntime.renderAll();document.querySelector('[data-gms-view=MATHEMATICAL]').click();document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'});})()`);
  await waitFor("document.querySelector('#pcs-gms-math-status').textContent.length>0");
}

async function importPdf(file){
  const before=await evaluate("PCSResearchRuntime.state.items.length");
  const doc=await send("DOM.getDocument",{depth:-1});const input=await send("DOM.querySelector",{nodeId:doc.root.nodeId,selector:"#research-paper-file"});
  await send("DOM.setFileInputFiles",{nodeId:input.nodeId,files:[file]});await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
  await waitFor(`PCSResearchRuntime.state.items.length>${before}`);const id=await evaluate(`PCSResearchRuntime.state.items[${before}].id`);
  await evaluate("PCSResearchRuntime.analyze()");await waitFor(`PCSResearchRuntime.state.items.some(i=>i.id===${JSON.stringify(id)}&&i.graph?.rendererCapabilities)`);
  await evaluate(`(()=>{PCSResearchRuntime.state.selectedId=${JSON.stringify(id)};PCSResearchRuntime.renderAll();document.querySelector('[data-gms-view=MATHEMATICAL]').click();document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'});})()`);
  return id;
}

await injectText("s5-canonical-sphere","Canonical sphere","The theorem explicitly concerns a unit sphere and its surface topology.");
await waitFor("document.querySelector('#pcs-gms-math-status').textContent.includes('RENDERER ADAPTER ACTIVE')");
const sphere=await evaluate(`(()=>{const i=PCSResearchRuntime.state.items.find(x=>x.id==='s5-canonical-sphere'),p=i.graph.mathematicalRendererProfile,c=document.querySelector('#pcs-gms-canvas'),ctx=c.getContext('2d'),pixels=ctx.getImageData(0,0,c.width,c.height).data;let nonzero=0;for(let n=3;n<pixels.length;n+=4)if(pixels[n]){nonzero++;if(nonzero>100)break;}return{artifactId:i.graph.artifact.id,sourceDimensionality:p.geometry.dimensionality,canonicalDimensions:p.dimensions.map(d=>d.sourceStatus),route:i.graph.rendererCapabilities.records.find(r=>r.renderer==='SPHERE')?.status,status:document.querySelector('#pcs-gms-math-status').textContent,nonzeroPixels:nonzero,compositionObjects:p.objects.map(o=>o.type),s6Status:i.graph.integratedVisualModel.status};})()`);
assert(sphere.artifactId==="s5-canonical-sphere"&&sphere.sourceDimensionality===0,"Sphere source identity/dimensionality changed");
assert(sphere.route==="CANONICAL"&&sphere.nonzeroPixels>100&&sphere.status.includes("ACTIVE"),"Canonical sphere did not reach visible renderer");
assert(sphere.canonicalDimensions.every(v=>v==="CANONICAL"),"Canonical axes lost provenance label");

const responsive=[];
for(const [width,height] of [[1920,1080],[1440,900],[390,844]]){await metrics(width,height);await evaluate("document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'})");await screenshot(`sphere-${width}.png`);const r=await evaluate(`(()=>{const shell=document.querySelector('#pcs-gms-shell'),canvas=document.querySelector('#pcs-gms-canvas'),inspector=document.querySelector('.pcs-gms-production-math'),c=canvas.getBoundingClientRect(),i=inspector.getBoundingClientRect();return{width:${width},documentOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,panelOverflow:shell.scrollWidth>shell.clientWidth+1,canvasWidth:c.width,statusVisible:document.querySelector('#pcs-gms-math-status').getBoundingClientRect().height>0,cameraVisible:!document.querySelector('#pcs-gms-shell .pcs-gms-camera-pad').hidden,inspectorCoversCanvas:${width}<769?i.bottom>c.top+1:i.right>c.left+1};})()`);assert(!r.documentOverflow&&!r.panelOverflow&&!r.inspectorCoversCanvas&&r.canvasWidth>100&&r.statusVisible&&r.cameraVisible,`Responsive sphere failure at ${width}`);responsive.push(r);}

await metrics(1440,900);const beforeControls=await evaluate("PCSGenericModelWorkspace.scientificFingerprint(PCSResearchRuntime.state.items.find(i=>i.id==='s5-canonical-sphere'))");
await evaluate("document.querySelector('[data-gms-action=orbit-left]').click();document.querySelector('[data-gms-action=zoom-in]').click();document.querySelector('[data-gms-action=fit-camera]').click();document.querySelector('[data-gms-action=reset-camera]').click()");
const afterControls=await evaluate("PCSGenericModelWorkspace.scientificFingerprint(PCSResearchRuntime.state.items.find(i=>i.id==='s5-canonical-sphere'))");assert(beforeControls===afterControls,"Camera controls mutated scientific state");

await injectText("s5-navier-stokes","Navier-Stokes equation","The Navier-Stokes equation describes a velocity field u and pressure field p for fluid flow in a bounded volume. Initial conditions and boundary conditions are required; no numerical solution values are supplied.");
const navier=await evaluate(`(()=>{const i=PCSResearchRuntime.state.items.find(x=>x.id==='s5-navier-stokes'),g=i.graph,text=document.querySelector('#pcs-gms-math-status').textContent;return{routes:g.rendererCapabilities.records.filter(r=>r.family==='PHENOMENON').map(r=>({renderer:r.renderer,status:r.status})),status:text,objects:g.mathematicalRendererProfile.objects.map(o=>o.type),canvasControlsHidden:document.querySelector('#pcs-gms-shell .pcs-gms-camera-pad').hidden,fake:/RENDERER ADAPTER ACTIVE/.test(text)};})()`);
assert(!navier.fake&&navier.canvasControlsHidden,"Navier-Stokes equation produced a fake field renderer");

const quantumId=await importPdf(quantumFile);await waitFor("document.querySelector('#pcs-gms-math-status').textContent.length>0");
const quantum=await evaluate(`(()=>{const i=PCSResearchRuntime.state.items.find(x=>x.id===${JSON.stringify(quantumId)}),g=i.graph,s=JSON.stringify(g.mathematicalRendererProfile),routes=JSON.stringify(g.rendererCapabilities);return{artifactId:i.id,objects:g.mathematicalRepresentation.mathematical_objects.map(x=>x.value),spaces:g.mathematicalRepresentation.spaces.map(x=>x.value),status:document.querySelector('#pcs-gms-math-status').textContent,fake:/PARTICLE_SYSTEM|PHYSICAL_XYZ|ELECTRON_ORBIT|physical trajectory/i.test(s+routes),s6Status:g.integratedVisualModel.status};})()`);
assert(!quantum.fake&&!quantum.status.includes("RENDERER ADAPTER ACTIVE"),"Quantum paper received fake physical geometry");
await screenshot("quantum-mathematical.png");

await evaluate("document.querySelector('[data-gms-view=INTEGRATED]').click()");await waitFor("document.querySelector('#pcs-gms-integrated-panel').textContent.length>0");
const s6=await evaluate("(()=>({visible:!document.querySelector('#pcs-gms-integrated-panel').hidden,text:document.querySelector('#pcs-gms-integrated-panel').textContent,fake:/PHYSICAL_XYZ|PARTICLE_SYSTEM/.test(document.querySelector('#pcs-gms-integrated-panel').textContent)}))()");assert(s6.visible&&!s6.fake,"S6 regressed or fabricated quantum geometry");

assert(consoleErrors.length===0,`Console errors: ${consoleErrors.join(' | ')}`);assert(networkErrors.length===0,`Network errors: ${networkErrors.join(' | ')}`);
const report={schema_version:"pcs-s5-renderer-completion-browser-acceptance-v1",sphere,responsive,navier,quantum,s6Regression:s6.visible&&!s6.fake?"PASS":"FAIL",scientificFingerprintMutation:beforeControls===afterControls?"NONE":"PRESENT",consoleErrors,networkErrors,screenshots:fs.readdirSync(output).filter(n=>n.endsWith('.png')).sort()};
fs.writeFileSync(path.join(output,"acceptance-report.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));ws.close();

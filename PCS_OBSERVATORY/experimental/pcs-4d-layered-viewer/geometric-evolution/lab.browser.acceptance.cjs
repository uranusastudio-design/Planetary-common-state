// Local acceptance only. It uses real 4D artifacts and independent mathematical definitions.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../..');
const out=process.env.PCS_5D_EVIDENCE||'/workspace/pcs-5d-verification/browser';
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const clone=value=>JSON.parse(JSON.stringify(value));
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=process.env.PCS_5D_BASE_URL||`http://127.0.0.1:${server.address().port}/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`;
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={url,scope:process.env.PCS_5D_BASE_URL?'Published browser verification; human acceptance pending':'Local real-browser verification; human acceptance pending',tests:[],errors:[],screenshots:[],startedAt:new Date().toISOString()};
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 page.on('pageerror',error=>report.errors.push(error.message));
 const snap=()=>page.evaluate(()=>PCS5DDebug.snapshot());
 async function ready(){await page.waitForFunction(()=>window.PCS5DDebug&&!PCS5DDebug.snapshot().busy&&PCS5DDebug.snapshot().result,{timeout:120000});const status=await page.locator('[data-ge-status]').textContent();const state=await snap();assert.equal(state.dirty,false,status);assert.notEqual(await page.locator('[data-ge-status]').getAttribute('data-kind'),'error',status);return state;}
 async function runDefinition(definition){await page.evaluate(def=>PCS5DDebug.applyDefinition(def),definition);await page.locator('[data-ge-run]').click();return ready();}
 try{
  await page.goto(url);await page.waitForFunction(()=>window.PCS4DDebug?.snapshot().ready);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/lab.mjs'))),false,'5D is lazy before first activation');
  await page.locator('[data-view=yz]').click();await page.locator('#epoch-select').selectOption('5');await page.locator('[data-layer=L04] [data-visible]').uncheck();
  const before=await page.evaluate(async()=>({snapshot:PCS4DDebug.snapshot(),hash:await PCS4DDebug.scientificFingerprint()}));
  await page.locator('[data-workspace-mode="5d"]').click();await page.locator('[data-five-d-domain="mathematics"]').click();let state=await ready();
  assert.equal(state.active,true);assert.equal(state.result.dataMode,'PURE_MATHEMATICS');assert(state.result.frames.length>0);assert(state.renderer.render.commands.length>0);
  assert.equal(await page.locator('#four-d-workspace').isVisible(),false);assert.equal(await page.locator('#five-d-workspace').isVisible(),true);
  report.tests.push('Lazy 5D activation, independent worker computation and rendered mathematical geometry');

  // Every supplied experiment reaches a computed result through the actual selector.
  const experiments=await page.locator('[data-ge-experiment] option').evaluateAll(options=>options.map(option=>option.value).filter(value=>value!=='custom'));
  assert.equal(experiments.filter(id=>!id.startsWith('GEF-')).length,10);assert.equal(experiments.filter(id=>id.startsWith('GEF-')).length,9);report.experiments=[];
  for(const id of experiments){await page.locator('[data-ge-experiment]').selectOption(id);state=await ready();assert.equal(state.dirty,false,id);assert.equal(await page.locator('[data-ge-experiment]').inputValue(),id,'menu keeps showing the picked item');const gefLink=page.locator('[data-ge-gef-link]');assert.equal(await gefLink.isVisible(),id.startsWith('GEF-'),id+' PCS-GEF link visibility');if(id.startsWith('GEF-'))assert.equal(await gefLink.evaluate(a=>a.href),new URL('../pcs-gef/#'+id,url).href,id+' PCS-GEF link target');assert(state.result.frames.length>0,id);assert(state.result.frames.some(frame=>frame.objects.some(object=>object.status==='VALID')),id);report.experiments.push({id,status:state.result.status,samples:state.result.frames.length});}
  report.tests.push('All ten editable experiments and nine PCS-GEF templates calculate through the UI');
  assert.equal(await page.locator('.masthead .gef-link').evaluate(a=>a.href),new URL('../pcs-gef/',url).href);
  await page.locator('[data-ge-experiment]').selectOption('GEF-ALG-QUADRATIC');await ready();assert.equal(await page.locator('[data-ge-gef-link]').isVisible(),true);
  await page.locator('[data-ge-tab=FUNCTION]').click();assert.equal(await page.locator('[data-ge-coordinate=x]').inputValue(),'u');await page.locator('[data-ge-coordinate=x]').fill('2*u');await page.locator('[data-ge-apply-function]').click();assert.equal(await page.locator('[data-ge-experiment]').inputValue(),'custom');assert.equal(await page.locator('[data-ge-gef-link]').isVisible(),false,'an edited definition is no longer that PCS-GEF formula');
  report.tests.push('Masthead entry to PCS-GEF; the per-formula link follows the menu and hides once the definition is edited');

  await page.locator('[data-ge-experiment]').selectOption('circle-ellipse');await ready();
  await page.locator('[data-ge-tab=FUNCTION]').click();await page.locator('[data-ge-coordinate=x]').fill('2*cospi(2*t)');await page.locator('[data-ge-apply-function]').click();assert.equal(await page.locator('[data-ge-experiment]').inputValue(),'custom','an edited definition is no longer the library item');assert.match(await page.locator('[data-ge-experiment] option[value=custom]').textContent(),/Circle & ellipse/);
  await page.locator('[data-ge-run]').click();state=await ready();assert.equal(state.result.frames[0].objects[0].vertices[0][0],'2');
  report.tests.push('Editable safe coordinate functions change computed geometry');

  // Time is independent of the astronomy epoch range and supports decimal strings.
  const large={schemaVersion:'pcs-geometric-experiment-v0.1',name:'Large signed-time browser fixture',mode:'PURE_MATHEMATICS',unit:'u',precision:140,parameters:{},objects:[{id:'periodic',type:'point',coordinates:['sinpi(t)','cospi(t)','0'],unit:'u'}],time:{start:'-1e100',end:'1e100',samples:5,method:'LINEAR'},analysis:{mode:'FINITE_DOMAIN',direction:'POSITIVE',timeA:'0',timeB:'2',tolerance:'1e-20'}};
  state=await runDefinition(large);assert.equal(state.result.frames[0].t,'-1e+100');assert.equal(state.result.frames.at(-1).t,'1e+100');assert.equal(state.result.frames.length,5);assert.equal(state.result.frames.every(frame=>frame.objects[0].vertices[0][0]==='0'),true);assert.equal(state.result.precision.digits,140);
  const source=JSON.stringify(state.result.frames);
  await page.locator('[data-ge-view=xz]').click();await page.locator('[data-ge-zoom=in]').click();await page.locator('[data-ge-canvas]').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Shift+ArrowLeft');
  assert.equal(JSON.stringify((await snap()).result.frames),source,'Camera leaves high-precision geometry unchanged');
  report.tests.push('Negative/positive 1e100 time at 140 digits; periodic reduction and camera invariance');

  await page.locator('[data-ge-rate]').fill('10');await page.locator('[data-ge-rate]').dispatchEvent('change');await page.locator('[data-ge-loop]').check();await page.locator('[data-ge-play="1"]').click();await page.waitForFunction(()=>PCS5DDebug.snapshot().index>0);await page.locator('[data-ge-pause]').click();
  await page.locator('[data-ge-scrubber]').fill('3');await page.locator('[data-ge-step="-1"]').click();assert.equal((await snap()).index,2);await page.locator('[data-ge-play="-1"]').click();await page.waitForFunction(()=>PCS5DDebug.snapshot().index!==2);await page.locator('[data-ge-pause]').click();
  report.tests.push('Independent playback rate, forward/reverse, pause, loop and discrete step');

  await page.locator('[data-ge-tab=HISTORY]').click();
  const historical=page.locator('[data-ge-layer=HISTORICAL]');await historical.locator('[data-visible]').check();await historical.locator('[data-opacity]').fill('0.4');await historical.locator('[data-color]').fill('#55aaff');await historical.locator('[data-color]').dispatchEvent('input');await historical.locator('[data-lock]').click();assert(await historical.locator('[data-visible]').isDisabled());await historical.locator('[data-lock]').click();await historical.locator('[data-up]').click();
  state=await snap();assert.equal(state.renderer.layers.find(layer=>layer.id==='HISTORICAL').opacity,.4);assert.equal(JSON.stringify(state.result.frames),source);
  report.tests.push('History visibility, opacity, color, lock and order preserve calculated frames');

  const singular=clone(large);singular.precision=50;singular.objects[0].coordinates=['1/t','0','0'];singular.time={start:'-1',end:'1',samples:3,method:'LINEAR'};
  state=await runDefinition(singular);assert.equal(state.result.frames[1].objects[0].status,'UNDEFINED');assert.equal(state.result.frames[1].objects[0].vertices.length,0);assert.notEqual(state.result.frames[0].objects[0].vertices[0][0],'0');
  report.tests.push('Singular values stay explicitly undefined and are never filled with zero');

  const asym=clone(large);asym.time={start:'-2',end:'2',samples:9,method:'LINEAR'};asym.analysis.mode='ASYMPTOTIC_ANALYSIS';asym.analysis.direction='NEGATIVE';
  state=await runDefinition(asym);assert.match(await page.locator('[data-ge-window-note]').textContent(),/有限診斷區間/);assert.equal(state.result.frames.every(frame=>!frame.t.includes('Infinity')),true);assert(state.result.analysis.asymptotic);
  await page.locator('[data-ge-tab=EVOLUTION]').click();assert.match(await page.locator('[data-ge-asymptotic]').textContent(),/INCONCLUSIVE|ANALYTICALLY_VERIFIED/);
  report.tests.push('Asymptotic mode separates symbolic infinity from the displayed finite diagnostic window');

  // A computational error is visible and cannot replace a source/result with fabricated values.
  await page.locator('[data-ge-tab=TIME]').click();await page.locator('[data-ge-time-start]').fill('Infinity');await page.locator('[data-ge-run]').click();await page.waitForFunction(()=>!PCS5DDebug.snapshot().busy);assert.equal(await page.locator('[data-ge-status]').getAttribute('data-kind'),'error');assert.match(await page.locator('[data-ge-status]').textContent(),/INVALID_TIME|Infinity/);
  await page.locator('[data-ge-time-start]').fill('-2');await page.locator('[data-ge-run]').click();await ready();
  report.tests.push('Invalid finite-time input is rejected visibly; corrected input recovers');

  await page.locator('[data-ge-tab=EXPORT]').click();const downloads=[];page.on('download',download=>downloads.push(download));
  for(const [kind,count]of [['json',1],['csv',2],['svg',1],['png',2]]){
    const beforeCount=downloads.length;await page.locator(`[data-ge-export=${kind}]`).click();await page.waitForFunction(kind=>document.querySelector('[data-ge-export-status]').textContent.startsWith(kind.toUpperCase()+' exported'),kind,{timeout:30000});await page.waitForTimeout(100);assert.equal(downloads.length,beforeCount+count,kind+' artifact count');
  }
  for(const download of downloads)await download.saveAs(path.join(out,download.suggestedFilename()));
  const bundle=JSON.parse(fs.readFileSync(path.join(out,'pcs-5d-experiment.json')));assert.equal(bundle.scientific.dataMode,'PURE_MATHEMATICS');assert.equal(bundle.scientific.precision.digits,140);assert(bundle.scientificHash);assert(fs.readFileSync(path.join(out,'pcs-5d-view.svg'),'utf8').includes(bundle.scientificHash));assert(fs.readFileSync(path.join(out,'pcs-5d-view.png')).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));assert.equal(JSON.parse(fs.readFileSync(path.join(out,'pcs-5d-png.manifest.json'))).scientificHash,bundle.scientificHash);
  await page.locator('[data-ge-import]').setInputFiles(path.join(out,'pcs-5d-experiment.json'));await page.locator('[data-ge-run]').click();state=await ready();assert.deepEqual(state.result.frames,bundle.scientific.frames);
  report.tests.push('JSON/CSV/SVG/PNG download valid; manifest hashes agree; importing JSON reproduces decimal frames');

  const many=clone(large);many.name='128-object performance fixture';many.precision=50;many.time={start:'0',end:'1e9',samples:64,method:'LINEAR'};many.objects=Array.from({length:128},(_,i)=>({id:'point-'+i,type:'point',coordinates:[String(i%16)+'+t',String(Math.floor(i/16)),'0'],unit:'u'}));
  await page.evaluate(def=>PCS5DDebug.applyDefinition(def),many);const began=Date.now();await page.locator('[data-ge-run]').click();await page.waitForFunction(()=>!PCS5DDebug.runtimeStatus().busy,{timeout:120000});
  const performanceState=await page.evaluate(()=>{const s=PCS5DDebug.snapshot();return {dirty:s.dirty,objectCount:s.result.frames[0].objects.length,sampleCount:s.result.frames.length,renderedVertices:s.renderer.render.renderedVertexCount,diagnostics:s.result.diagnostics};});assert.equal(performanceState.dirty,false);assert.equal(performanceState.objectCount,128);assert.equal(performanceState.sampleCount,64);
  const workerAndFirstPresentationMs=Date.now()-began;await page.locator('[data-ge-scrubber]').fill('63');await page.locator('[data-ge-tab=HISTORY]').click();await page.locator('[data-ge-layer=ACCUMULATED] [data-visible]').check();
  const cameraResponseMs=await page.evaluate(async()=>{const before=performance.now();document.querySelector('[data-ge-canvas]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));return performance.now()-before;});
  const historyState=await page.evaluate(()=>{const s=PCS5DDebug.snapshot();return{renderedVertices:s.renderer.render.renderedVertexCount,sourceFrameCount:s.renderer.render.sourceFrameCount,limits:s.renderer.render.limitations};});assert(historyState.renderedVertices>128);assert(historyState.renderedVertices<=12000);
  report.performance={...performanceState,workerAndFirstPresentationMs,cameraTwoFramesMs:cameraResponseMs,accumulatedHistory:historyState,scope:'One local Chromium run; includes configured 128 objects × 64 samples over 1e9 time units, not a universal latency guarantee.'};
  report.tests.push('128 objects across a billion-unit span use only 64 samples; measured worker/presentation and camera response');

  await page.locator('[data-ge-experiment]').selectOption('tetrahedron-deformation');await ready();await page.locator('[data-ge-scrubber]').fill('48');await page.locator('[data-ge-view=free]').click();await page.locator('[data-ge-fit]').click();await page.locator('[data-ge-tab=TIME]').click();await page.locator('[data-ge-canvas]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'desktop.png'),fullPage:true});report.screenshots.push('desktop.png');
  await page.setViewportSize({width:390,height:844});await page.locator('[data-ge-canvas]').scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
  const canvas=page.locator('[data-ge-canvas]'),bounds=await canvas.boundingBox();await page.mouse.move(bounds.x+bounds.width*.4,bounds.y+bounds.height*.4);await page.mouse.down();await page.mouse.move(bounds.x+bounds.width*.55,bounds.y+bounds.height*.45,{steps:5});await page.mouse.up();await page.locator('[data-ge-fit]').click();await page.waitForTimeout(50);
  const fitBounds=await page.evaluate(()=>{const r=PCS5DDebug.snapshot().renderer.render,points=r.commands.flatMap(command=>command.kind==='line'?[command.a,command.b]:command.kind==='point'?[command.p]:command.points||[]);return{count:points.length,inside:points.every(p=>p.x>=0&&p.y>=0&&p.x<=r.viewport.width&&p.y<=r.viewport.height)};});assert(fitBounds.count>0);assert.equal(fitBounds.inside,true,'Fit keeps rotated geometry inside the mobile viewport');
  await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});report.screenshots.push('mobile.png');
  const session=await page.context().newCDPSession(page);await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const initialZoom=(await snap()).renderer.camera.zoom;
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bounds.x+bounds.width*.35,y:bounds.y+bounds.height*.5,id:1},{x:bounds.x+bounds.width*.65,y:bounds.y+bounds.height*.5,id:2}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:bounds.x+bounds.width*.2,y:bounds.y+bounds.height*.5,id:1},{x:bounds.x+bounds.width*.8,y:bounds.y+bounds.height*.5,id:2}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.notEqual((await snap()).renderer.camera.zoom,initialZoom);await session.detach();
  await page.locator('.ge-limits > summary').click();await page.locator('.ge-limits details > summary').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
  report.tests.push('390px layout has no horizontal overflow including diagnostics; fit bounds, mouse drag and real two-point touch pinch operate');

  await page.locator('[data-ge-play="1"]').click();await page.locator('[data-workspace-mode="4d"]').click();let off=await snap();assert.equal(off.active,false);assert.equal(off.busy,false);assert.equal(off.workerActive,false);assert.equal(off.playback.playing,false);assert.equal(off.renderer.active,false);const stopped=off.index;await page.waitForTimeout(250);assert.equal((await snap()).index,stopped);
  const after=await page.evaluate(async()=>({snapshot:PCS4DDebug.snapshot(),hash:await PCS4DDebug.scientificFingerprint()}));assert.equal(after.hash,before.hash);assert.deepEqual(after.snapshot.camera,before.snapshot.camera);assert.deepEqual(after.snapshot.layers,before.snapshot.layers);assert.deepEqual(after.snapshot.selected,before.snapshot.selected);assert.deepEqual(after.snapshot.range,before.snapshot.range);assert.equal(after.snapshot.epoch,before.snapshot.epoch);assert.equal(after.snapshot.playing,false);
  await page.locator('[data-workspace-mode="5d"]').click();await ready();assert.equal((await snap()).index,stopped);
  report.tests.push('5D off stops timers/workers/rendering; 4D camera, layers, selection, range, epoch and source hashes survive round-trip');
  assert.deepEqual(report.errors,[]);report.status='PASS';
 }catch(error){report.status='FAIL';report.failure={message:error.message,stack:error.stack};await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});throw error;}
 finally{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser.close();await new Promise(resolve=>server.close(resolve));}
 console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});

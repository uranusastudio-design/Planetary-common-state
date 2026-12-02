// Real browser verification of editable geometry seeded from unchanged celestial products.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../..');
const out=process.env.PCS_FREE_EVIDENCE||'/workspace/pcs-free-geometry-verification/browser';
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const close=(actual,expected,tolerance=1e-11)=>assert(Math.abs(Number(actual)-Number(expected))<=tolerance,`${actual} != ${expected}`);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=process.env.PCS_5D_BASE_URL||`http://127.0.0.1:${server.address().port}/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`;
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 const report={url,scope:'Celestial-seeded free mathematics; source admission and astronomical predictions remain separate.',startedAt:new Date().toISOString(),tests:[],errors:[],status:'RUNNING'};
 page.on('pageerror',error=>report.errors.push(error.message));
 const free=page.locator('[data-five-d-host="free-geometry"]'),math=page.locator('[data-five-d-host="mathematics"]');
 const snap=()=>page.evaluate(()=>PCS5DFreeGeometryDebug.snapshot());
 const astroSnap=()=>page.evaluate(()=>PCS5DAstronomyDebug.snapshot());
 async function ready(){await page.waitForFunction(()=>window.PCS5DFreeGeometryDebug&&PCS5DFreeGeometryDebug.snapshot().result&&!PCS5DFreeGeometryDebug.snapshot().busy&&!PCS5DFreeGeometryDebug.snapshot().dirty,null,{timeout:120000});const state=await snap();assert.notEqual(await free.locator('[data-ge-status]').getAttribute('data-kind'),'error');return state;}
 async function astroReady(){await page.waitForFunction(()=>window.PCS5DAstronomyDebug?.snapshot().result&&!PCS5DAstronomyDebug.snapshot().busy&&!PCS5DAstronomyDebug.snapshot().dirty,null,{timeout:120000});return astroSnap();}
 async function selectBodies(ids){for(const box of await page.locator('[data-astro-object]').all())await box.uncheck();for(const id of ids)await page.locator(`[data-astro-object="${id}"]`).check();await page.locator('[data-astro-run]').click();return astroReady();}
 async function run(){await free.locator('[data-ge-run]').click();return ready();}
 async function tab(name){await free.locator(`[data-ge-tab="${name}"]`).click();}
 try{
  await page.goto(url);await page.waitForFunction(()=>window.PCS4DDebug?.snapshot().ready,null,{timeout:120000});
  await page.locator('[data-view="yz"]').click();await page.locator('#epoch-select').selectOption('5');
  const original=await page.evaluate(async()=>({state:PCS4DDebug.snapshot(),hash:await PCS4DDebug.scientificFingerprint()}));
  await page.locator('[data-workspace-mode="5d"]').click();await astroReady();
  await page.locator('[data-five-d-domain="free-geometry"]').click();assert(await page.locator('[data-free-select-source]').isVisible());assert.equal(await page.evaluate(()=>Boolean(window.PCS5DFreeGeometryDebug)),false);
  await page.locator('[data-five-d-domain="mathematics"]').click();await page.waitForFunction(()=>window.PCS5DDebug?.snapshot().result&&!PCS5DDebug.snapshot().busy,null,{timeout:120000});
  await math.locator('[data-ge-view="xz"]').click();await math.locator('[data-ge-scrubber]').fill('10');
  const mathBefore=await page.evaluate(()=>PCS5DDebug.snapshot());
  await page.locator('[data-five-d-domain="celestial"]').click();await astroReady();await selectBodies(['sun','earth','mars','sbdb:1000036']);
  await page.locator('[data-astro-scrubber]').fill('10');const initial=await astroSnap(),sourceBytes=JSON.stringify(initial.result);
  await page.locator('[data-astro-free-geometry]').click();let state=await ready();
  assert.equal(await page.evaluate(()=>PCSWorkspaceModes.snapshot().domain),'free-geometry');assert.equal(state.result.dataMode,'PURE_MATHEMATICS');
  assert.equal(state.result.frames.length,81);assert.equal(state.result.frames[0].t,'-15000');assert.equal(state.result.frames.at(-1).t,'15000');assert.equal(state.result.time.unit,'year');assert.equal(state.result.experiment.objects.length,4);
  const seed=state.result.experiment.initialConditions;
  assert.equal(seed.sourceEpoch,initial.result.frames[10].epoch);assert.equal(seed.mathematicalTime.physicalTimeMapping,'NONE');
  assert.equal(seed.mathematicalTime.unit,'year');assert.match(seed.mathematicalTime.unitDefinition,/365\.25/);
  for(const record of seed.sources){const product=initial.result.sources.find(p=>p.canonicalObjectId===record.canonicalObjectId),object=state.result.experiment.objects.find(o=>o.id===record.geometryObjectId),atZero=state.result.frames.find(f=>f.t==='0').objects.find(o=>o.id===record.geometryObjectId);assert.deepEqual(record.initialPosition,product.samples[10].position.map(String));assert.deepEqual(object.coordinates,record.initialPosition);assert.deepEqual(atZero.vertices[0].map(Number),record.initialPosition.map(Number));assert.equal(record.provenanceHash,product.provenanceHash);assert.deepEqual(record.source,product.source);}
  assert(state.renderer.render.commands.some(command=>command.kind==='label'&&command.text.includes('Halley')));
  assert.equal(JSON.stringify((await astroSnap()).result),sourceBytes);
  report.tests.push('A real Sun/Earth/Mars/Halley snapshot seeds separate editable geometry at t=0; default range is ±15,000 model years with 81 samples and complete source provenance.');

  await tab('TRANSFORMATION');assert.equal(await free.locator('[data-ge-builder-scope]').inputValue(),'all');
  await free.locator('[data-ge-builder-type]').selectOption('translation');await free.locator('[data-ge-builder-apply]').click();state=await run();
  for(const record of seed.sources){const first=state.result.frames[0].objects.find(o=>o.id===record.geometryObjectId),last=state.result.frames.at(-1).objects.find(o=>o.id===record.geometryObjectId);close(first.vertices[0][0],Number(record.initialPosition[0])-1);close(last.vertices[0][0],Number(record.initialPosition[0])+1);close(first.vertices[0][1],record.initialPosition[1]);}
  close(state.result.frames[0].metrics.distance.value,state.result.frames.at(-1).metrics.distance.value);assert.equal(JSON.stringify((await astroSnap()).result),sourceBytes);assert.deepEqual(state.result.experiment.initialConditions.sources,seed.sources);
  report.tests.push('All-object translation is created through form controls and evaluates correctly in both time directions without changing source positions or pair distances.');

  // All six builder types must reach the engine through the actual form, not a test-only definition.
  const baselineMetrics=state.result.frames.find(f=>f.t==='0').metrics;
  for(const type of ['rotation','scaling','shearing','deformation','oscillation']){
   await free.locator('[data-ge-builder-clear]').click();await free.locator('[data-ge-builder-type]').selectOption(type);
   if(type==='rotation')await free.locator('[data-ge-builder-scalar]').fill('pi/2');
   if(type==='scaling')await free.locator('[data-ge-builder-scalar]').fill('2');
   await free.locator('[data-ge-builder-apply]').click();state=await run();
   assert(state.result.frames.every(frame=>frame.objects.every(object=>object.status==='VALID')),type);
   if(type==='rotation')close(state.result.frames[0].metrics.distance.value,baselineMetrics.distance.value);
   if(type==='scaling'){close(state.result.frames[0].metrics.distance.value,Number(baselineMetrics.distance.value)*2);close(state.result.frames[0].metrics.area.value,Number(baselineMetrics.area.value)*4);close(state.result.frames[0].metrics.volume.value,Number(baselineMetrics.volume.value)*8);}
  }
  report.tests.push('Rotation, scaling, shearing, deformation and oscillation builders execute; rigid rotation and 2× scale match analytical distance/area/volume factors.');

  await free.locator('[data-ge-builder-clear]').click();await free.locator('[data-ge-builder-type]').selectOption('translation');await free.locator('[data-ge-builder-apply]').click();
  await tab('TIME');await free.locator('[data-ge-samples]').fill('5');await free.locator('[data-ge-precision]').fill('80');state=await run();
  assert.equal(state.result.frames.length,5);assert.equal(state.result.precision.digits,80);assert.equal(state.result.frames[0].t,'-15000');assert.equal(state.result.frames.at(-1).t,'15000');
  await free.locator('[data-ge-time-unit]').selectOption('day');state=await run();assert.equal(state.result.time.unit,'day');assert.equal(state.result.experiment.initialConditions.mathematicalTime.unit,'day');assert.match(await free.locator('[data-ge-time-label]').textContent(),/day/);
  await free.locator('[data-ge-time-unit]').selectOption('year');state=await run();
  const validDefinition=JSON.parse(JSON.stringify(state.result.experiment));
  await free.locator('[data-ge-rate]').fill('10');await free.locator('[data-ge-rate]').dispatchEvent('change');await free.locator('[data-ge-scrubber]').fill('3');await free.locator('[data-ge-play="-1"]').click();await page.waitForFunction(()=>PCS5DFreeGeometryDebug.snapshot().index<3);await free.locator('[data-ge-pause]').click();
  const geometryBytes=JSON.stringify((await snap()).result),beforeCamera=(await snap()).renderer.camera;
  await free.locator('[data-ge-canvas]').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('+');
  await tab('HISTORY');await free.locator('[data-ge-layer="HISTORICAL"] [data-visible]').check();await free.locator('[data-ge-layer="HISTORICAL"] [data-opacity]').fill('0.3');
  state=await snap();assert.notDeepEqual(state.renderer.camera,beforeCamera);assert.equal(JSON.stringify(state.result),geometryBytes);assert.equal(JSON.stringify((await astroSnap()).result),sourceBytes);
  report.tests.push('Sample count, precision, model units and playback rate are independent; reverse playback, camera and history preserve computation and original celestial data.');

  const huge=JSON.parse(JSON.stringify(validDefinition));huge.time={...huge.time,start:'-1e100',end:'1e100',samples:5};huge.precision=140;huge.analysis={...huge.analysis,timeA:'-1e100',timeB:'1e100'};huge.objects.forEach(object=>object.transforms=[{type:'translation',vector:['t/1e100','0','0']}]);
  await page.evaluate(def=>PCS5DFreeGeometryDebug.applyDefinition(def),huge);state=await run();assert.equal(state.result.frames.length,5);assert.equal(state.result.frames[0].t,'-1e+100');assert.equal(state.result.frames.at(-1).t,'1e+100');assert.equal(state.result.precision.digits,140);assert(state.result.frames.every(frame=>frame.objects.every(object=>object.status==='VALID')));close(state.result.frames[0].objects[0].vertices[0][0],Number(seed.sources[0].initialPosition[0])-1);
  report.tests.push('Custom ±1e100 remains a finite 5-sample mathematical experiment at 140 digits; no astronomical epoch or yearly traversal is inferred.');

  await page.evaluate(def=>PCS5DFreeGeometryDebug.applyDefinition(def),validDefinition);state=await run();await tab('EXPORT');
  const exportNames={json:'pcs-5d-experiment.json',csv:'pcs-5d-results.csv',svg:'pcs-5d-view.svg',png:'pcs-5d-view.png'};
  for(const type of Object.keys(exportNames)){const pending=page.waitForEvent('download',file=>file.suggestedFilename()===exportNames[type]);await free.locator(`[data-ge-export="${type}"]`).click();const file=await pending;await file.saveAs(path.join(out,exportNames[type]));}
  const exported=JSON.parse(fs.readFileSync(path.join(out,exportNames.json),'utf8')),csv=fs.readFileSync(path.join(out,exportNames.csv),'utf8'),svg=fs.readFileSync(path.join(out,exportNames.svg),'utf8');
  assert.equal(exported.scientific.dataMode,'PURE_MATHEMATICS');assert.equal(exported.provenance.observation,false);assert.equal(exported.provenance.initialConditions.physicalTimeMapping,'NONE');assert.deepEqual(exported.scientific.experiment.initialConditions.sources,seed.sources);assert(csv.includes('"year"'));assert(csv.includes('free geometry; not ephemeris'));
  const title=svg.match(/<title>(.*?)<\/title>/)[1];assert.match(title,/FREE GEOMETRY/);assert.match(title,/model year/);assert(!title.includes('UTC'));assert.equal(fs.readFileSync(path.join(out,exportNames.png)).subarray(1,4).toString(),'PNG');
  await free.locator('[data-ge-import]').setInputFiles(path.join(out,exportNames.json));state=await run();assert.deepEqual(state.result.frames,exported.scientific.frames);assert.deepEqual(state.result.experiment.initialConditions,exported.scientific.experiment.initialConditions);
  report.tests.push('JSON/CSV/SVG/PNG preserve initial source provenance, user transforms and model-year labels; importing the definition reproduces computed frames without claiming astronomical admission.');

  await tab('TIME');await free.locator('[data-ge-canvas]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'desktop.png')});
  await page.setViewportSize({width:390,height:844});await free.locator('[data-ge-canvas]').scrollIntoViewIfNeeded();await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
  const bounds=await free.locator('[data-ge-canvas]').boundingBox(),session=await page.context().newCDPSession(page),zoom=(await snap()).renderer.camera.zoom;
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bounds.x+bounds.width*.35,y:bounds.y+bounds.height*.5,id:1},{x:bounds.x+bounds.width*.65,y:bounds.y+bounds.height*.5,id:2}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:bounds.x+bounds.width*.2,y:bounds.y+bounds.height*.5,id:1},{x:bounds.x+bounds.width*.8,y:bounds.y+bounds.height*.5,id:2}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
  assert.notEqual((await snap()).renderer.camera.zoom,zoom);assert.deepEqual((await snap()).result.frames,exported.scientific.frames);await page.screenshot({path:path.join(out,'mobile.png')});
  const duplicateIds=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(n=>n.id);return ids.filter((id,index)=>ids.indexOf(id)!==index);});assert.deepEqual(duplicateIds,[]);
  report.tests.push('Desktop and 390px mobile layouts fit without horizontal overflow; real two-pointer pinch changes only the camera and independent laboratories have unique DOM IDs.');

  await page.setViewportSize({width:1440,height:1000});await page.locator('[data-five-d-domain="mathematics"]').click();const mathAfter=await page.evaluate(()=>PCS5DDebug.snapshot());
  assert.deepEqual(mathAfter.result,mathBefore.result);assert.deepEqual(mathAfter.renderer.camera,mathBefore.renderer.camera);assert.equal(mathAfter.index,mathBefore.index);assert.equal((await snap()).active,false);assert.equal((await snap()).renderer.active,false);assert.equal((await snap()).workerActive,false);
  await page.locator('[data-five-d-domain="celestial"]').click();await astroReady();assert.equal(JSON.stringify((await astroSnap()).result),sourceBytes);assert.equal((await astroSnap()).index,10);
  const allIds=await page.locator('[data-astro-object]').evaluateAll(nodes=>nodes.map(n=>n.dataset.astroObject));await selectBodies(allIds);await page.locator('[data-astro-free-geometry]').click();state=await ready();assert.equal(state.result.experiment.objects.length,17);assert.equal(state.result.experiment.initialConditions.sources.length,17);assert.equal(state.result.frames.length,81);assert.equal(state.result.time.unit,'year');
  report.tests.push('All 17 admitted celestial objects can seed a new free experiment; saved pure mathematics and the original celestial calculation remain isolated.');
  await page.locator('[data-five-d-domain="celestial"]').click();await astroReady();await selectBodies(['earth','mars','jupiter']);
  await page.locator('[data-astro-free-geometry]').click();state=await ready();const initialPoints=state.result.experiment.objects.map(object=>object.coordinates);
  await free.locator('[data-ge-overlay-rotate]').click();state=await ready();
  assert.equal(state.result.frames.length,257);assert.equal(state.index,256);assert.equal(state.renderer.camera.view,'xy');assert.equal(state.result.time.unit,'year');
  assert.deepEqual(state.result.experiment.objects.map(object=>object.coordinates),initialPoints);
  const overlayScience=JSON.stringify(state.result),relationLines=view=>view.render.commands.filter(command=>command.objectId==='pcs:display:geometric-relations'&&command.kind==='line');
  assert.equal(relationLines(state.renderer).filter(command=>command.layerId==='CURRENT').length,3);
  assert.equal(relationLines(state.renderer).filter(command=>command.layerId==='TIME_GRADIENT').length,64*3);
  assert(state.renderer.render.commands.some(command=>command.layerId==='DISPLAY_REFERENCE_GRID'));
  await free.locator('[data-ge-overlay-density]').fill('2');await page.waitForFunction(()=>PCS5DFreeGeometryDebug.snapshot().renderer.displayOptions.maxHistoryFrames===2);
  assert.equal(relationLines((await snap()).renderer).filter(command=>command.layerId==='TIME_GRADIENT').length,6);
  await free.locator('[data-ge-overlay-connect]').selectOption('NONE');await page.waitForFunction(()=>!PCS5DFreeGeometryDebug.snapshot().renderer.render.commands.some(command=>command.objectId==='pcs:display:geometric-relations'));
  await free.locator('[data-ge-overlay-grid]').uncheck();await page.waitForFunction(()=>!PCS5DFreeGeometryDebug.snapshot().renderer.render.commands.some(command=>command.layerId==='DISPLAY_REFERENCE_GRID'));
  await free.locator('[data-ge-overlay-accumulate]').uncheck();assert.equal((await snap()).renderer.layers.find(layer=>layer.id==='TIME_GRADIENT').visible,false);
  assert.equal(JSON.stringify((await snap()).result),overlayScience);
  await free.locator('[data-ge-overlay-connect]').selectOption('CLOSED_CHAIN');await free.locator('[data-ge-overlay-density]').fill('64');await free.locator('[data-ge-overlay-grid]').check();await free.locator('[data-ge-overlay-accumulate]').check();
  await free.locator('[data-ge-scrubber]').fill('0');await page.waitForTimeout(80);await free.locator('[data-ge-canvas]').screenshot({path:path.join(out,'overlay-first.png')});
  await free.locator('[data-ge-scrubber]').fill('128');await page.waitForTimeout(80);await free.locator('[data-ge-canvas]').screenshot({path:path.join(out,'overlay-middle.png')});
  await free.locator('[data-ge-scrubber]').fill('256');await page.waitForTimeout(80);await free.locator('[data-ge-canvas]').screenshot({path:path.join(out,'overlay-final.png')});
  await page.setViewportSize({width:390,height:844});await free.locator('[data-ge-canvas]').scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);await page.screenshot({path:path.join(out,'overlay-mobile.png')});await page.setViewportSize({width:1440,height:1000});
  report.tests.push('Reference-style rotating polygon overlays accumulate from the range start with 257 mathematical samples, 64-frame display density, time colors and origin guides; outline/grid/history controls preserve scientific results and fit mobile.');
  await free.locator('[data-ge-play="1"]').click();await page.locator('[data-workspace-mode="4d"]').click();const stopped=await snap();assert.equal(stopped.active,false);assert.equal(stopped.workerActive,false);assert.equal(stopped.playback.playing,false);assert.equal(stopped.renderer.active,false);await page.waitForTimeout(200);assert.equal((await snap()).index,stopped.index);
  const after=await page.evaluate(async()=>({state:PCS4DDebug.snapshot(),hash:await PCS4DDebug.scientificFingerprint()}));assert.equal(after.hash,original.hash);for(const key of ['selected','camera','layers','range','epoch'])assert.deepEqual(after.state[key],original.state[key],key);
  report.tests.push('Returning to 4D stops free-geometry work and preserves 4D selection, camera, layers, range, epoch and original scientific hashes.');
  assert.deepEqual(report.errors,[]);report.status='PASS';
 }catch(error){report.status='FAIL';report.failure=error.stack;process.exitCode=1;try{await page.screenshot({path:path.join(out,'failure.png')});}catch{}}
 finally{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});

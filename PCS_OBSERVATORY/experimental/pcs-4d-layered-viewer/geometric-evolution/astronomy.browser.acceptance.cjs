// Uses admitted repository products locally or the identical deployed source bytes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../..');
const out=process.env.PCS_ASTRO_EVIDENCE||'/workspace/pcs-5d-verification/celestial/browser';
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=process.env.PCS_5D_BASE_URL||`http://127.0.0.1:${server.address().port}/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`;
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={url,startedAt:new Date().toISOString(),tests:[],errors:[],status:'RUNNING'};
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 page.on('pageerror',error=>report.errors.push(error.message));
 const snap=()=>page.evaluate(()=>PCS5DAstronomyDebug.snapshot());
 async function ready(){await page.waitForFunction(()=>window.PCS5DAstronomyDebug&&!PCS5DAstronomyDebug.snapshot().busy&&!PCS5DAstronomyDebug.snapshot().dirty&&PCS5DAstronomyDebug.snapshot().result,{timeout:120000});return snap();}
 async function select(ids){for(const box of await page.locator('[data-astro-object]').all())await box.uncheck();for(const id of ids)await page.locator(`[data-astro-object="${id}"]`).check();await page.locator('[data-astro-run]').click();return ready();}
 try{
  await page.goto(url);await page.waitForFunction(()=>window.PCS4DDebug?.snapshot().ready,{timeout:120000});
  const original=await page.evaluate(async()=>({state:PCS4DDebug.snapshot(),hash:await PCS4DDebug.scientificFingerprint()}));
  await page.locator('[data-workspace-mode="5d"]').click();let state=await ready();
  assert.equal(state.productCount,17);assert.equal(state.result.dataMode,'EPHEMERIS_MODEL');assert.equal(state.result.time.timeScale,'UTC');
  assert(state.pending.some(p=>p.canonicalObjectId==='moon'&&p.status==='FRAME_CONFLICT'));assert(state.pending.some(p=>p.name==='2026 ED138'));
  assert(await page.locator('[data-astro-object="sbdb:1000036"]').isVisible());
  await page.locator('[data-astro-search]').fill('哈雷');assert.equal(await page.locator('[data-astro-objects] label:visible').count(),1);assert(await page.locator('[data-astro-object="sbdb:1000036"]').isVisible());await page.locator('[data-astro-search]').fill('');
  report.tests.push('5D defaults to verified celestial data: 17 admitted sources including Halley; unresolved Moon/ED138 remain explicit.');

  state=await select(['sun','earth','mars','sbdb:1000036']);assert.equal(state.result.frames.length,64);
  assert.deepEqual(state.result.experiment.selectedIds,['sun','earth','mars','sbdb:1000036']);
  for(const frame of state.result.frames)for(const source of state.result.sources){const object=frame.objects.find(o=>o.id===source.canonicalObjectId),sample=source.samples.find(s=>s.epoch===frame.epoch);assert.deepEqual(object.vertices[0],sample.position.map(String));}
  const frame=state.result.frames[0],a=frame.objects[0].vertices[0].map(Number),b=frame.objects[1].vertices[0].map(Number),distance=Math.hypot(...a.map((v,i)=>v-b[i]));
  assert(Math.abs(Number(frame.metrics.distance.value)-distance)<1e-12);assert.equal(frame.metrics.area.unit,'AU^2');assert.equal(frame.metrics.volume.unit,'AU^3');
  assert.equal(state.result.time.extrapolation,'NOT_PERFORMED');report.tests.push('Sun/Earth/Mars/Halley geometry preserves every stored position and derives unit-bearing distances, area and volume.');
  const scientific=JSON.stringify(state.result),beforeCamera=state.renderer.camera;
  const canvas=page.locator('[data-astro-canvas]');await canvas.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('+');
  state=await snap();assert.equal(JSON.stringify(state.result),scientific);assert.notDeepEqual(state.renderer.camera,beforeCamera);
  assert(state.renderer.render.commands.some(c=>c.kind==='label'&&c.text.includes('Halley')));
  report.tests.push('Camera and body labels use display geometry; source result stays byte-identical.');
  await page.locator('[data-astro-scrubber]').fill('20');assert.equal((await snap()).index,20);
  await page.locator('[data-astro-play="-1"]').click();await page.waitForFunction(()=>PCS5DAstronomyDebug.snapshot().index<20);await page.locator('[data-astro-pause]').click();
  state=await snap();assert.equal(state.renderer.render.epoch,state.result.frames[state.index].epoch);
  report.tests.push('Timeline shows actual stored UTC epochs and supports reverse playback without changing astronomical time validity.');

  await page.getByText('EXPORT / 匯出',{exact:true}).click();
  for(const type of ['json','csv','svg','png']){
   const download=page.waitForEvent('download',file=>file.suggestedFilename()===`pcs-celestial-geometry.${type}`);await page.locator(`[data-astro-export="${type}"]`).click();const file=await download;await file.saveAs(path.join(out,file.suggestedFilename()));
  }
  const names=fs.readdirSync(out),jsonName=names.find(n=>n.endsWith('.json')&&!n.includes('manifest')&&n!=='report.json');assert(jsonName);
  const exported=JSON.parse(fs.readFileSync(path.join(out,jsonName),'utf8'));assert.equal(exported.scientific.dataMode,'EPHEMERIS_MODEL');assert.equal(exported.provenance.observation,false);
  assert.deepEqual(exported.scientific.sources,state.result.sources);assert.equal(exported.scientificHash.length,64);
  const svg=fs.readFileSync(path.join(out,names.find(n=>n.endsWith('.svg'))),'utf8');assert.match(svg.match(/<title>(.*?)<\/title>/)[1],/EPHEMERIS MODEL/);
  report.tests.push('JSON/CSV/SVG/PNG download with source provenance, exact epochs, correct model labels and science hash.');
  await page.locator('[data-astro-import]').setInputFiles(path.join(out,jsonName));await ready();
  assert.deepEqual((await snap()).result.frames,exported.scientific.frames);
  const rejected=await page.evaluate(async input=>{input.scientific.sources[0].provenanceHash='0'.repeat(64);try{await PCS5DAstronomyDebug.importDefinition(input);return false;}catch(error){return error.message.includes('SOURCE_HASH_MISMATCH');}},exported);assert.equal(rejected,true);
  report.tests.push('JSON import revalidates source hashes and recomputes matching frames; mismatched sources are rejected.');

  await page.getByText('HISTORY / 歷史圖層',{exact:true}).click();
  const historical=page.locator('[data-astro-layer="HISTORICAL"]'),beforeRange=await snap();
  const boundary=beforeRange.result.frames[40],end=beforeRange.result.frames[10];
  await historical.locator('[data-visible]').check();await historical.locator('[data-time-start]').selectOption(boundary.t);
  await page.locator('[data-astro-end]').selectOption(end.epoch);await page.locator('[data-astro-run]').click();state=await ready();
  const filtered=state.renderer.layers.find(layer=>layer.id==='HISTORICAL');assert.equal(filtered.timeStart,boundary.t);assert.equal(filtered.timeStartEpoch,boundary.epoch);
  await page.locator('[data-astro-scrubber]').fill('10');await page.waitForTimeout(80);assert.equal((await snap()).renderer.render.commands.some(command=>command.layerId==='HISTORICAL'),false);
  await page.locator('[data-astro-end]').selectOption(beforeRange.result.frames.at(-1).epoch);await page.locator('[data-astro-run]').click();await ready();
  await historical.locator('[data-time-start]').selectOption('');await historical.locator('[data-visible]').uncheck();
  report.tests.push('History bounds keep their exact UTC epoch when the visible time range narrows; no silent reset to All.');

  const all=await page.locator('[data-astro-object]').evaluateAll(nodes=>nodes.map(n=>n.dataset.astroObject));state=await select(all);assert.equal(state.result.sources.length,17);assert(state.result.frames.length>0);
  assert.equal(state.result.frames[0].objects.filter(o=>!o.derived).length,17);report.tests.push('All 17 admitted celestial objects can enter one compatible common-epoch geometry calculation.');
  await select(['sun','earth','mars','sbdb:1000036']);
  await page.screenshot({path:path.join(out,'desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
  await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});report.tests.push('Desktop and 390px mobile celestial UI have no horizontal overflow.');
  await page.locator('[data-five-d-domain="mathematics"]').click();await page.waitForFunction(()=>window.PCS5DDebug?.snapshot().result&&!PCS5DDebug.snapshot().busy,{timeout:120000});
  assert.equal((await snap()).active,false);assert.equal((await snap()).renderer.active,false);assert.equal(await page.evaluate(()=>PCS5DDebug.snapshot().result.dataMode),'PURE_MATHEMATICS');
  await page.locator('[data-five-d-domain="celestial"]').click();await ready();assert.equal(await page.evaluate(()=>PCS5DDebug.snapshot().active),false);
  await page.locator('[data-astro-play="1"]').click();await page.locator('[data-workspace-mode="4d"]').click();state=await snap();assert.equal(state.active,false);assert.equal(state.playback.playing,false);assert.equal(state.renderer.active,false);
  const after=await page.evaluate(async()=>({state:PCS4DDebug.snapshot(),hash:await PCS4DDebug.scientificFingerprint()}));assert.equal(after.hash,original.hash);assert.deepEqual(after.state.selected,original.state.selected);assert.deepEqual(after.state.camera,original.state.camera);assert.deepEqual(after.state.layers,original.state.layers);
  report.tests.push('Celestial/mathematics/4D mode switching preserves states, stops inactive work and keeps original source hashes unchanged.');
  assert.deepEqual(report.errors,[]);report.status='PASS';
 }catch(error){report.status='FAIL';report.failure=error.stack;process.exitCode=1;try{await page.screenshot({path:path.join(out,'failure.png'),fullPage:true});}catch{}}
 finally{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));await browser.close();server.close();}
})();

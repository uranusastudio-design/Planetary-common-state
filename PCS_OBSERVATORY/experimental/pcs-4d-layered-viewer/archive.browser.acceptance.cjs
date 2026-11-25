// Real frozen archive data: browser/data-flow acceptance, with explicit injected failures.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const archive=path.join(root,'PCS_OBSERVATORY/scientific-cartography');
const out=process.env.PCS_4D_ARCHIVE_EVIDENCE||'/workspace/pcs-4d-demo-v1-verification/browser';
const read=file=>JSON.parse(fs.readFileSync(path.join(archive,file),'utf8'));
const registries=['product-gallery-registry.json','output/temporal-4d-v1/registry.json','output/nearby-stars-gcns-10pc-v1/registry.json','output/nearby-stars-gcns-10pc-mollweide-v1/registry.json','output/nearby-stars-gcns-10pc-icrs-cartesian-v1/registry.json','output/nearby-stars-gcns-10pc-proper-motion-v1/registry.json','output/milky-way-hmsfr-position-map-v1/registry.json','output/source-coverage-batch-v1/registry.json','output/phase5-coverage-v1/registry.json','output/phase6-products-v1/registry.json','output/phase7-time-resolved-v1/registry.json','output/phase8-multi-quarter-v1/registry.json','output/phase9-temporal-analysis-v1/registry.json','output/demo-catalog-v1/registry.json'];
const expected=registries.flatMap(registryPath=>read(registryPath).products.map((p,index)=>({...p,entryKey:registryPath+'#'+index})));
const find=predicate=>{const result=expected.find(predicate);assert(result,'Required frozen fixture exists');return result;};
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.json':'application/json','.csv':'text/csv','.svg':'image/svg+xml','.png':'image/png'};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const server=http.createServer((req,res)=>{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=process.env.PCS_4D_ORIGIN||`http://127.0.0.1:${server.address().port}`;
  const url=origin+'/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/';
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const report={url,checkedAt:new Date().toISOString(),mode:'Real frozen products; explicit HTTP/hash/race fault injection only',tests:[],errors:[],screenshots:[]};
  let page;
  const snap=()=>page.evaluate(()=>PCS4DArchiveDebug.snapshot());
  async function select(entry){
    await page.evaluate(key=>PCS4DArchiveDebug.select(key).then(()=>true),entry.entryKey);
    const state=await snap();assert.equal(state.selectedEntryKey,entry.entryKey);assert.equal(state.error,null);assert.equal(state.loading,false);return state;
  }
  async function recordView(){await page.locator('[data-archive-view="records"]').click();}
  async function selectCollection(id){
    await page.evaluate(id=>PCS4DArchiveDebug.selectCollection(id),id);
    assert.equal((await snap()).collectionId,id);
  }
  async function shownRow(index=0){
    await page.evaluate(index=>PCS4DArchiveDebug.selectRecord(index),index);
    return JSON.parse(await page.locator('[data-archive-record-json]').textContent());
  }
  async function downloadRecord(filename){
    const pending=page.waitForEvent('download');await page.locator('[data-archive-record-export]').click();
    const downloaded=await pending;await downloaded.saveAs(path.join(out,filename));
    return JSON.parse(fs.readFileSync(path.join(out,filename),'utf8'));
  }
  try {
    assert.equal(expected.length,218);assert.equal(new Set(expected.map(e=>e.productId)).size,217);
    page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
    page.setDefaultTimeout(60000);page.on('pageerror',error=>report.errors.push(error.message));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.PCS4DArchiveDebug?.snapshot().ready&&window.PCS4DDebug?.snapshot().ready);
    await page.waitForFunction(()=>!PCS4DArchiveDebug.snapshot().loading&&PCS4DArchiveDebug.loaded()!==null);
    const entries=await page.evaluate(()=>PCS4DArchiveDebug.entries());
    assert.deepEqual(entries.map(e=>[e.entryKey,e.productId]),expected.map(e=>[e.entryKey,e.productId]));
    assert.equal((await snap()).entryCount,218);assert.equal((await snap()).supplementCount,1);
    assert.equal(await page.locator('[data-archive-products] option').count(),218);
    const duplicate='pcs-cartography:sky-map:halley-showers:phase-1';
    await page.locator('[data-archive-search]').fill(duplicate);
    await page.waitForFunction(()=>PCS4DArchiveDebug.snapshot().matchedCount===2);
    assert.equal(await page.locator('[data-archive-products] option').count(),2);
    await page.locator('[data-archive-search]').fill('');await page.waitForFunction(()=>PCS4DArchiveDebug.snapshot().matchedCount===218);
    report.tests.push('All 218 memberships from 14 registries are reachable; duplicate product ID retains both entries; supplement counted separately');

    const gcns=find(e=>e.productType==='DISTANCE_SUPPORTED_3D_DISTRIBUTION');
    const gcnsSource=read(gcns.files.JSON);let state=await select(gcns);
    assert.equal(state.sceneStatus,'NATIVE_3D');assert.equal(state.pointCount,303);assert.equal(state.units,'pc');
    const xyz=await page.evaluate(()=>PCS4DArchiveDebug.loaded().scene.points.map(p=>p.position));
    assert.deepEqual(xyz,gcnsSource.records.map(r=>[r.cartesian.xPc,r.cartesian.yPc,r.cartesian.zPc]));
    const fingerprint=await page.evaluate(()=>PCS4DArchiveDebug.fingerprint()),camera=state.camera;
    for(const mode of ['xy','xz','yz','free'])await page.locator(`[data-archive-camera="${mode}"]`).click();
    const canvas=page.locator('[data-archive-canvas]');await canvas.scrollIntoViewIfNeeded();await canvas.focus();
    for(let i=0;i<54;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');await page.keyboard.press('Shift+ArrowLeft');await page.keyboard.press('+');
    await page.locator('[data-archive-points]').uncheck();await page.locator('[data-archive-points]').check();await page.locator('[data-archive-opacity]').fill('0.5');
    assert.notDeepEqual((await snap()).camera,camera);assert.equal(await page.evaluate(()=>PCS4DArchiveDebug.fingerprint()),fingerprint);
    assert.deepEqual(await page.evaluate(()=>PCS4DArchiveDebug.loaded().scene.points.map(p=>p.position)),xyz);
    await page.locator('[data-archive-opacity]').fill('1');
    await page.locator('[data-archive-view="figure"]').click();
    await page.waitForFunction(()=>document.querySelector('[data-archive-figure-image]').complete&&document.querySelector('[data-archive-figure-image]').naturalWidth>0);
    assert.match(await page.locator('[data-archive-figure-status]').textContent(),/SHA-256/);
    const links=await page.locator('[data-archive-downloads] a').evaluateAll(elements=>elements.map(a=>({text:a.textContent,href:a.href})));
    for(const format of gcns.availableFormats)assert(links.some(link=>link.text===format&&link.href.endsWith(gcns.files[format])));
    report.tests.push('GCNS 303 source XYZ match every frozen row; camera/layer controls preserve scientific hash; original figure and scientific exports available');

    const demo=expected.filter(e=>e.entryKey.startsWith('output/demo-catalog-v1/'));
    assert.equal(demo.length,19);assert.equal(demo.reduce((sum,e)=>sum+read(e.files.JSON).records.length,0),44608);
    const clusters=find(e=>e.canonicalObjectId==='catalog:demo:open_cluster');
    const clusterSource=read(clusters.files.JSON);await select(clusters);await recordView();
    assert.equal((await snap()).recordCount,2388);assert.equal((await snap()).sceneStatus,'NON_SPATIAL');
    for(let i=0;i<3;i++)await page.locator('[data-archive-next]').click();
    assert.equal(await page.locator('[data-archive-rows] tr').first().locator('td').first().textContent(),'151');
    await page.locator('[data-archive-rows] tr').first().locator('button').click();
    assert.deepEqual(JSON.parse(await page.locator('[data-archive-record-json]').textContent()),clusterSource.records[150]);
    const last=clusterSource.records.at(-1);await page.locator('[data-archive-record-search]').fill(last.id);
    await page.waitForFunction(()=>PCS4DArchiveDebug.snapshot().matchingRecordCount>0&&PCS4DArchiveDebug.snapshot().matchingRecordCount<100);
    await page.getByRole('button',{name:last.id,exact:true}).click();
    const recordExport=await downloadRecord('catalog-record.json');assert.deepEqual(recordExport.record,last);
    assert.equal(recordExport.entry.productId,clusters.productId);assert(recordExport.sources.every(source=>/^[a-f0-9]{64}$/.test(source.sha256)));
    report.tests.push('All 19 DEMO catalogs account for 44,608 rows; records beyond 100 and last catalog row remain searchable, inspectable and exactly exportable');

    const filaments=find(e=>e.productType==='FILAMENT_SPINE_MAP');const filamentSource=read(filaments.files.JSON);
    state=await select(filaments);assert.equal(state.recordCount,2306);assert.equal(state.sceneStatus,'NATIVE_3D');assert.equal(state.pathCount,2306);assert.match(state.units,/Mpc\/h/);
    const paths=await page.evaluate(()=>PCS4DArchiveDebug.loaded().scene.paths.map(p=>p.points));
    assert.deepEqual(paths,filamentSource.records.map(r=>r.positionsMpcH));assert.equal(paths.reduce((sum,p)=>sum+p.length,0),102417);
    await page.waitForFunction(()=>PCS4DArchiveDebug.snapshot().draw?.pathVertexCount===102417);
    const voids=find(e=>e.productType==='VOID_CENTER_MAP');state=await select(voids);
    assert.equal(state.pointCount,1228);assert.equal(state.pathCount,0);assert.match(state.units,/Mpc\/h/);
    assert.equal(await page.evaluate(()=>PCS4DArchiveDebug.loaded().scene.points.some(point=>Object.hasOwn(point,'radius'))),false);
    report.tests.push('All 2,306 filament paths / 102,417 source vertices are drawn in Mpc/h; 1,228 voids remain constant-size centers without invented radii');

    const localGroup=find(e=>e.entryKey==='product-gallery-registry.json#59');state=await select(localGroup);
    const localGroupSource=JSON.parse(fs.readFileSync(path.join(root,'PCS_OBSERVATORY',read(localGroup.files.JSON).source),'utf8'));
    assert.equal(state.recordCount,localGroupSource.records.length);assert.equal(state.recordCount,102);assert.equal(state.pointCount,101);
    assert.deepEqual(await page.evaluate(()=>PCS4DArchiveDebug.loaded().records),localGroupSource.records);
    report.tests.push('Metadata product preserves all 102 Local Group records including missing distance; only 101 complete source positions draw, never the three diagnostic sample points');

    const moon=find(e=>e.canonicalObjectId==='moon'&&e.productType==='TRAJECTORY');state=await select(moon);
    assert.equal(state.sceneStatus,'FRAME_CONFLICT');assert.equal(state.pointCount,0);assert.equal(state.pathCount,0);
    assert(await page.locator('[data-archive-view="scene"]').isDisabled());assert(await page.locator('[data-archive-orbit]').isDisabled());
    assert.equal(await page.evaluate(()=>PCS4DArchiveDebug.loaded().records.length),64);
    report.tests.push('Moon original 64 samples remain inspectable while the frame conflict prevents native 3D and heliocentric orbital comparison');

    const multi=find(e=>e.productType==='MULTI_QUARTER_TIME_SERIES');await select(multi);await recordView();
    assert.equal((await snap()).sceneStatus,'NON_SPATIAL');
    const quarterCollections=(await snap()).collections.filter(c=>c.id.startsWith('quarter:'));
    assert.equal(quarterCollections.length,17);assert.equal(quarterCollections.reduce((sum,c)=>sum+c.recordCount,0),69302);
    for(const quarter of [1,17]){
      const file=`output/phase8-multi-quarter-v1/kepler-75-multi-quarter-lightcurve/q${quarter}.json`,source=read(file);
      await selectCollection('quarter:'+quarter);assert.equal((await snap()).recordCount,source.records.length);
      assert.deepEqual(await shownRow(0),source.records[0]);assert.deepEqual(await shownRow(source.records.length-1),source.records.at(-1));
      if(quarter===17){
        await shownRow(0);const exported=await downloadRecord('quarter-17-record.json');assert.deepEqual(exported.record,source.records[0]);
        assert.equal(exported.record.pdcsapFlux,null);assert.equal(exported.record.sapQuality,0);assert.equal(exported.record.bjd,2456392.2257464495);
        const expectedHash=sha(fs.readFileSync(path.join(archive,file)));assert(exported.sources.some(pin=>pin.sha256===expectedHash),'Quarter provenance hash accompanies row export');
        assert.equal(exported.collection.metadata.time.system,'TDB');assert.equal(exported.collection.metadata.time.bjdReference,2454833);
      }
    }
    report.tests.push('All 17 quarter collections / 69,302 source rows are reachable; Q1 and Q17 bounds, nulls, quality flags and BJD_TDB values/export provenance preserved');

    const mercury=find(e=>e.canonicalObjectId==='mercury'&&e.productType==='TRAJECTORY');await select(mercury);
    await page.locator('[data-archive-orbit]').click();
    await page.waitForFunction(()=>PCS4DDebug.snapshot().selected.includes('mercury'));
    const orbital=await page.evaluate(()=>PCS4DDebug.snapshot());assert.equal(orbital.productCount,16);assert(!orbital.selected.includes('moon'));
    assert.equal(orbital.analysis.contract.objectB,'mercury');
    report.tests.push('Admitted archive trajectory enters the shared 16-object orbital workspace; Moon remains excluded');

    await select(gcns);
    const voidUrl='**/'+voids.files.JSON;
    await page.route(voidUrl,route=>route.fulfill({status:503,body:'Injected unavailable source'}));
    await page.evaluate(key=>PCS4DArchiveDebug.select(key).then(()=>true),voids.entryKey);
    state=await snap();assert.match(state.error,/ARCHIVE_SOURCE_UNAVAILABLE/);assert.equal(state.pointCount,0);assert.equal(state.recordCount,0);
    assert.equal(await page.evaluate(()=>PCS4DArchiveDebug.loaded()),null);assert(await page.locator('[data-archive-view="scene"]').isDisabled());
    await page.unroute(voidUrl);await select(voids);
    const gcnsUrl='**/'+gcns.files.JSON;
    await page.route(gcnsUrl,route=>route.fulfill({contentType:'application/json',body:Buffer.concat([fs.readFileSync(path.join(archive,gcns.files.JSON)),Buffer.from(' ')])}));
    await page.evaluate(key=>PCS4DArchiveDebug.select(key).then(()=>true),gcns.entryKey);
    state=await snap();assert.match(state.error,/ARCHIVE_SOURCE_HASH_MISMATCH/);assert.equal(state.recordCount,0);assert.equal(state.sceneStatus,null);
    await page.unroute(gcnsUrl);await select(gcns);
    report.tests.push('HTTP failure and byte tampering clear stale scientific state, disable views, and never substitute another product');

    let delayedResolve;const delayedRequest=new Promise(resolve=>{delayedResolve=resolve;});
    await page.route(voidUrl,async route=>{delayedResolve();await new Promise(resolve=>setTimeout(resolve,600));await route.continue();});
    await page.evaluate(key=>{window.archiveRaceSelection=PCS4DArchiveDebug.select(key).then(()=>true);},voids.entryKey);
    await delayedRequest;await select(gcns);await page.evaluate(()=>window.archiveRaceSelection);
    assert.equal((await snap()).selectedEntryKey,gcns.entryKey);assert.equal((await snap()).pointCount,303);await page.unroute(voidUrl);
    report.tests.push('A late response from an earlier product cannot replace the current selection');

    await page.locator('#archive-workspace').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'archive-desktop.png')});report.screenshots.push('archive-desktop.png');
    await page.setViewportSize({width:390,height:844});await page.locator('[data-archive-canvas]').scrollIntoViewIfNeeded();
    assert.equal((await snap()).overflow,false);await page.locator('[data-archive-canvas]').focus();await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(()=>PCS4DArchiveDebug.fingerprint()),fingerprint);
    await page.screenshot({path:path.join(out,'archive-mobile.png')});report.screenshots.push('archive-mobile.png');
    report.tests.push('390px archive layout has no horizontal document overflow and keyboard camera interaction preserves source data');
    assert.deepEqual(report.errors,[]);report.status='PASS';
  }catch(error){report.status='FAIL';report.failure=error.stack;process.exitCode=1;if(page)try{await page.screenshot({path:path.join(out,'failure.png')});}catch{}}
  finally {fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});

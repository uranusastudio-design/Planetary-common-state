// Read-only browser probes. Injected failures affect this isolated browser only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),out=process.env.PCS_AUDIT_EVIDENCE||'/tmp/pcs-deep-demo-browser-after';
const cesium=process.env.PCS_CESIUM_DIR||'/tmp/pcs-cesium/package/Build/Cesium';
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const results={baseCommit:'c5188d75af2a3cb81eb00dfba611f34c1162a5d2',mode:'Local read-only product audit; unrelated external services blocked; no production check or performance benchmark.',scales:[],errors:[]};
 async function open(query='',failLocalCosmic=false){
  let localAttempts=0;
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>results.errors.push(e.message));
  await page.route('**/*',async route=>{const url=new URL(route.request().url());let file;
   if(failLocalCosmic&&url.pathname.endsWith('/local-cosmic-web/local-cosmic-web.json')&&++localAttempts===1)return route.fulfill({status:503,body:'Injected source failure'});
   if(url.hostname==='pcs-audit.test')file=path.resolve(repo,decodeURIComponent(url.pathname).slice(1)+(url.pathname.endsWith('/')?'index.html':''));
   else if(url.href.startsWith('https://cdn.jsdelivr.net/npm/cesium@1.120.0/Build/Cesium/'))file=path.join(cesium,url.pathname.split('/Build/Cesium/')[1]);
   else return route.abort();
   if(!file.startsWith(repo+path.sep)&&!file.startsWith(cesium+path.sep))return route.abort();
   if(!fs.existsSync(file))return route.fulfill({status:404,body:'No local asset'});
   return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await page.goto('http://pcs-audit.test/PCS_OBSERVATORY/'+query,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.PCSDeepSpaceManager&&document.querySelector('#intro-enter'));
  await page.evaluate(()=>document.querySelector('#intro-enter').click());
  await page.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&cesiumViewer,{timeout:60000});
  await page.evaluate(()=>{if(!PCSDeepSpaceManager.debug().initialized)PCSDeepSpaceManager.initialize({viewer:cesiumViewer,host:document.querySelector('#cesium-globe')});});
  return page;
 }
 try{
  let page=await open();
  const primitiveBaseline=await page.evaluate(()=>cesiumViewer.scene.primitives.length);
  await page.evaluate(()=>PCSDeepSpaceManager.open());
  const routes=[['enterNearby','10pc'],['enterMilkyWay'],['enterLocalGroup'],['enterGalaxyGroups'],['enterVirgo'],['enterLaniakea'],['enterCosmicWeb'],['enterObservableUniverse']];
  for(const [method,arg] of routes){
   const loaded=await page.evaluate(async ({method,arg})=>PCSDeepSpaceManager[method](arg),{method,arg});assert.equal(loaded,true,method);
   const state=await page.evaluate(()=>{const slider=document.querySelector('[data-ds-time-scrubber]');return{scale:PCSDeepSpaceManager.debug().scaleContext,timeDisabled:slider.disabled,timeLabel:document.querySelector('[data-ds-temporal-mode]').innerText,viewerCount:document.querySelectorAll('.cesium-viewer').length,errorVisible:!document.querySelector('[data-ds-error]').hidden,status:document.querySelector('[data-ds-status]').textContent};});
   assert.equal(state.timeDisabled,true,state.scale);assert.equal(state.viewerCount,1);assert.equal(state.errorVisible,false);assert.doesNotMatch(state.timeLabel,/EPHEMERIS_PROPAGATED/);results.scales.push(state);console.log("Verified scale:",state.scale);
  }
  await page.setViewportSize({width:390,height:844});await page.locator('[data-ds-controls]').scrollIntoViewIfNeeded();
  results.mobile=await page.evaluate(()=>{const p=document.querySelector('[data-ds-controls]');return{panelScrollWidth:p.scrollWidth,panelClientWidth:p.clientWidth,overflow:p.scrollWidth>p.clientWidth+1};});assert.equal(results.mobile.overflow,false);
  await page.screenshot({path:path.join(out,'mobile-observable-universe.png')});
  await page.evaluate(()=>PCSDeepSpaceManager.close());
  results.lifecycle={before:primitiveBaseline,after:await page.evaluate(()=>cesiumViewer.scene.primitives.length)};
  assert.equal(results.lifecycle.after,results.lifecycle.before,'Deep Space primitives cleaned on close');
  await page.evaluate(()=>PCSDeepSpaceManager.open());
  assert.equal(await page.locator('[data-ds-time-scrubber]').isDisabled(),false,'solar time restored on reopen');
  assert.equal(await page.evaluate(()=>PCSDeepSpaceManager.debug().viewerCount),1);await page.close();

  page=await open('',true);await page.evaluate(()=>PCSDeepSpaceManager.open());await page.locator('[data-ds-local-cosmic-web]').click();
  await page.waitForFunction(()=>!document.querySelector('[data-ds-error]').hidden);
  const before=await page.evaluate(()=>({scale:PCSDeepSpaceManager.debug().scaleContext,error:document.querySelector('[data-ds-error-message]').textContent,reducedHidden:document.querySelector('[data-ds-reduced]').hidden}));assert.equal(before.scale,'local-cosmic-web');assert.equal(before.reducedHidden,true);
  await page.locator('[data-ds-retry]').click();
  await page.waitForFunction(()=>document.querySelector('[data-ds-status]').textContent.startsWith('Five-layer scientific overlay'),{timeout:60000});
  results.retry={before,after:await page.evaluate(()=>({scale:PCSDeepSpaceManager.debug().scaleContext,errorVisible:!document.querySelector('[data-ds-error]').hidden,status:document.querySelector('[data-ds-status]').textContent}))};assert.equal(results.retry.after.scale,'local-cosmic-web');assert.equal(results.retry.after.errorVisible,false);
  await page.evaluate(()=>PCSDeepSpaceManager.close());assert.equal(await page.evaluate(()=>PCSDeepSpaceManager.debug().viewerCount),1);await page.close();

  const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'assets/deep-space/compact-transient',name)));
  const candidate=read('neutron-stars.json').records.find(row=>row.confirmationStatus==='CANDIDATE'),snr=read('snr-green-catalog.json').records[0];
  results.returns=[];
  for(const record of [candidate,snr]){
   page=await open('?cartographyReturn=1&context=catalog&object='+encodeURIComponent(record.id));
   await page.waitForFunction(id=>PCSDeepSpaceManager.debug().objectCardId===id&&!location.search.includes('cartographyReturn'),record.id,{timeout:60000});
   const state=await page.evaluate(()=>({query:location.search,objectCardId:PCSDeepSpaceManager.debug().objectCardId,scale:PCSDeepSpaceManager.debug().scaleContext,focusDisabled:document.querySelector('[data-object-card-focus]').disabled,skyId:document.querySelector('[data-ds-canonical-catalog]').dataset.selectedObjectId,card:document.querySelector('[data-object-card]').innerText}));
   assert.equal(state.skyId,record.id);assert.equal(state.focusDisabled,true);assert.equal(state.scale,'milky-way');if(record===candidate)assert.match(state.card,/CANDIDATE/);
   await page.setViewportSize({width:390,height:844});await page.locator('[data-object-card-sky]').press('Enter');
   assert.equal(await page.locator('[data-ds-canonical-catalog] canvas').evaluate(canvas=>document.activeElement===canvas),true,'keyboard sky locate moves focus to map');
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.querySelector('.deep-space-overlay').contains(document.activeElement)),true,'keyboard remains within Deep Space');
   await page.screenshot({path:path.join(out,record===candidate?'mobile-neutron-star-sky.png':'mobile-snr-sky.png')});
   results.returns.push({...state,card:undefined});await page.close();
  }
  page=await open();await page.evaluate(()=>PCSDeepSpaceManager.open());await page.evaluate(()=>PCSDeepSpaceManager.enterMilkyWay());
  await page.locator('[data-ds-routing-search-input]').fill('pcs:open-cluster:ngc7789');await page.locator('[data-ds-routing-search-input]').press('Enter');
  await page.waitForFunction(()=>PCSDeepSpaceManager.debug().objectCardId==='pcs:open-cluster:ngc7789',{timeout:60000});
  await page.locator('[data-object-card] [data-card-group=scientific] > summary').click();
  results.exactSearch=await page.evaluate(()=>({id:PCSDeepSpaceManager.debug().objectCardId,focusDisabled:document.querySelector('[data-object-card-focus]').disabled,skyId:document.querySelector('[data-ds-canonical-catalog]').dataset.selectedObjectId,detail:document.querySelector('[data-ds-canonical-catalog]').innerText,card:document.querySelector('[data-object-card]').innerText}));
  assert.equal(results.exactSearch.id,'pcs:open-cluster:ngc7789');assert.equal(results.exactSearch.focusDisabled,false);assert.match(results.exactSearch.detail,/Source RA -0.666/);assert.match(results.exactSearch.card,/J2015.5/);
  await page.locator('[data-ds-routing-search-input]').fill('');await page.locator('[data-ds-routing-search-input]').press('Enter');await page.waitForFunction(()=>document.querySelector('[data-ds-routing-search-status]').textContent.startsWith('Enter a canonical name'));
  await page.close();results.probesCompleted=true;assert.deepEqual(results.errors,[],'no uncaught browser errors');
 }finally{fs.writeFileSync(path.join(out,'observations.json'),JSON.stringify(results,null,2)+'\n');await browser.close();}
 console.log(JSON.stringify(results));
})().catch(error=>{console.error(error);process.exitCode=1;});

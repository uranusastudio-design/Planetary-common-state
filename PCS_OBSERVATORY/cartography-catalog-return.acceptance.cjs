// Real local Deep Space renderer; external services are excluded from this routing test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),cesium=process.env.PCS_CESIUM_DIR||'/tmp/pcs-cesium/package/Build/Cesium';
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm'};
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const results=[];
 try{for(const id of ['pcs:open-cluster:ngc7789','pcs-compact:frb:306786c089b3e86a','pcs:filament:tempel2014:1']){
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());let file;
   if(url.hostname==='pcs-demo.test')file=path.resolve(repo,decodeURIComponent(url.pathname).slice(1)+(url.pathname.endsWith('/')?'index.html':''));
   else if(url.href.startsWith('https://cdn.jsdelivr.net/npm/cesium@1.120.0/Build/Cesium/'))file=path.join(cesium,url.pathname.split('/Build/Cesium/')[1]);
   else return route.abort();
   if(!fs.existsSync(file))return route.fulfill({status:404,body:'No local asset'});
   return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await page.goto('http://pcs-demo.test/PCS_OBSERVATORY/?cartographyReturn=1&context=catalog&object='+encodeURIComponent(id),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.PCSDeepSpaceManager&&document.querySelector('#intro-enter'));
  await page.evaluate(()=>document.querySelector('#intro-enter').click());
  await page.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&cesiumViewer,{timeout:60000});
  await page.evaluate(()=>{if(!PCSDeepSpaceManager.debug().initialized)PCSDeepSpaceManager.initialize({viewer:cesiumViewer,host:document.querySelector('#cesium-globe')});});
  await page.waitForFunction(id=>document.querySelector('[data-object-card]')?.dataset.objectId===id,id,{timeout:90000});
  const result=await page.evaluate(()=>({id:document.querySelector('[data-object-card]').dataset.objectId,focusDisabled:document.querySelector('[data-object-card-focus]').disabled,scale:PCSDeepSpaceManager.debug().scaleContext,query:location.search}));
  assert.equal(result.id,id);assert.ok(!result.query.includes('cartographyReturn'));
  if(id.includes(':frb:'))assert.equal(result.focusDisabled,true);
  if(id.includes(':filament:'))assert.equal(result.scale,'cosmic-web');
  results.push({...result,errors});await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync('/tmp/pcs-demo-return-acceptance.json',JSON.stringify({pass:true,results,network:'Local repository and Cesium; unrelated external services aborted.'},null,2));
 console.log(JSON.stringify({pass:true,results}));
})().catch(e=>{console.error(e);process.exitCode=1;});

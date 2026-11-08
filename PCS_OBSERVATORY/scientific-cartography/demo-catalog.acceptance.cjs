// Default: offline browser acceptance. PCS_DEMO_ORIGIN runs the same checks on the deployed site.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const directory=__dirname,repo=path.resolve(directory,'../..'),out=process.env.PCS_DEMO_EVIDENCE||'/tmp/pcs-demo-browser';
const registry=JSON.parse(fs.readFileSync(path.join(directory,'output/demo-catalog-v1/registry.json')));
const origin=process.env.PCS_DEMO_ORIGIN||'http://pcs-demo.test',base=origin+'/PCS_OBSERVATORY/scientific-cartography/';
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.pdf':'application/pdf','.css':'text/css','.csv':'text/csv'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:process.env.PCS_CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.PCS_DEMO_ORIGIN&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})});
 const errors=[],failed=[],cases=[],page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
 if(!process.env.PCS_DEMO_ORIGIN)await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.hostname!=='pcs-demo.test')return route.abort();
  const relative=decodeURIComponent(url.pathname).replace(/^\//,''),file=path.resolve(repo,relative+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)){failed.push(url.pathname);return route.fulfill({status:404,body:'Missing test asset'});}
  await route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
 });
 else page.on('response',response=>{if(response.url().startsWith(base)&&response.status()>=400)failed.push(response.status()+' '+response.url());});
 try{
  for(const viewport of [{name:'desktop',width:1440,height:1000},{name:'mobile',width:390,height:844}]){
   await page.setViewportSize({width:viewport.width,height:viewport.height});
   for(const product of registry.products.filter(p=>!process.env.PCS_DEMO_ONLY||p.objectClass===process.env.PCS_DEMO_ONLY)){
    await page.goto(base+'?object='+encodeURIComponent(product.canonicalObjectId),{waitUntil:'domcontentloaded'});
    await page.waitForFunction(id=>window.PCSDemoCatalogDebug?.().productId===id&&window.PCSDemoCatalogDebug?.().chartPresent,product.productId);
    await page.waitForFunction(()=>{const img=document.querySelector('[data-frame]');return img&&!img.hidden&&img.complete&&img.naturalWidth>0;});
    const result=await page.evaluate(()=>({gallery:window.PCSCartographyGalleryDebug(),inspector:window.PCSDemoCatalogDebug(),overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,disabledClasses:[...document.querySelector('[data-object-class]').options].filter(o=>o.disabled).length}));
    assert.equal(result.gallery.canonicalObjectId,product.canonicalObjectId);assert.equal(result.inspector.recordCount,product.recordCount);assert.equal(result.overflow,false,product.title);assert.equal(result.disabledClasses,0);
    const source=JSON.parse(fs.readFileSync(path.join(directory,product.files.JSON))),last=source.records.at(-1);
    await page.locator('[data-demo-search]').fill(last.id);
    await page.waitForFunction(id=>window.PCSDemoCatalogDebug?.().selectedId===id,last.id);
    const exported=await page.evaluate(async()=>{const link=[...document.querySelectorAll('[data-demo-downloads] a')].find(a=>a.download.endsWith('.json'));return fetch(link.href).then(r=>r.json());});
    assert.deepEqual(exported.record,last);assert.equal(exported.coordinateFrame,source.coordinateFrame);
    await page.waitForFunction(id=>new URL(document.querySelector('[data-return-track-a]').href).searchParams.get('object')===id,last.id);
    assert.notEqual(await page.locator('[data-bridge-context]').getAttribute('data-state'),'NO_COMPATIBLE_LAYER');
    cases.push({viewport:viewport.name,object:product.canonicalObjectId,records:product.recordCount,selectedId:last.id,overflow:result.overflow});
    if(['FAST_RADIO_BURST','GLOBULAR_CLUSTER','FILAMENT_WALL'].includes(product.objectClass)){
     await page.locator('[data-demo-inspector]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,viewport.name+'-'+product.objectClass.toLowerCase()+'.png')});
    }
   }
  }
  await page.goto(base+'?object='+encodeURIComponent('pcs:open-cluster:ngc7789'));
  await page.waitForFunction(()=>window.PCSDemoCatalogDebug?.().selectedId==='pcs:open-cluster:ngc7789');
  const negativeRA=await page.locator('[data-demo-details]').innerText();assert.ok(negativeRA.includes('359.334'));
  assert.ok(negativeRA.includes('J2015.5'));
  await page.selectOption('[data-physical-scale]','ALL');
  const classes=await page.locator('[data-object-class] option').evaluateAll(nodes=>nodes.map(n=>({id:n.value,disabled:n.disabled})));
  for(const id of ['SUPERNOVA','FAST_RADIO_BURST','FILAMENT_WALL','VOID','GLOBULAR_CLUSTER','OPEN_CLUSTER','HII_REGION'])assert.ok(classes.some(c=>c.id===id&&!c.disabled),id);
  for(const id of ['sun','sbdb:1000036','milky-way:sgr-a-star']){
   await page.goto(base+'?object='+encodeURIComponent(id));
   await page.waitForFunction(id=>window.PCSCartographyGalleryDebug?.().canonicalObjectId===id,id);
   assert.equal(await page.locator('[data-demo-inspector]').isHidden(),true);
   await page.waitForFunction(()=>{const img=document.querySelector('[data-frame]');return img&&!img.hidden&&img.complete&&img.naturalWidth>0;});
  }
  await page.goto(base+'?object=unknown-object');
  await page.waitForFunction(()=>window.PCSCartographyGalleryDebug?.().status.includes('NO SUBSTITUTE PRODUCT'));
  assert.equal(await page.locator('[data-demo-inspector]').isHidden(),true);
  assert.equal(await page.locator('[data-frame]').isHidden(),true);
  assert.equal(await page.locator('[data-product-gallery] .card').count(),0);
  await page.selectOption('[data-physical-scale]','CELESTIAL_SKY');
  await page.selectOption('[data-object-class]','FAST_RADIO_BURST');
  await page.waitForFunction(()=>window.PCSDemoCatalogDebug?.().recordCount===600);
  const sourceOption=await page.locator('[data-source-dataset] option').nth(1).getAttribute('value');
  await page.selectOption('[data-source-dataset]',sourceOption);
  await page.selectOption('[data-object-class]','GLOBULAR_CLUSTER');
  await page.waitForFunction(()=>window.PCSDemoCatalogDebug?.().recordCount===261);
  assert.equal(await page.locator('[data-source-dataset]').inputValue(),'ALL');
  assert.equal(await page.locator('[data-product-gallery] .card').count(),1);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  fs.writeFileSync(path.join(out,'acceptance.json'),JSON.stringify({pass:true,cases,classes,errors,failed,origin,network:process.env.PCS_DEMO_ORIGIN?'Live deployed site through inherited proxy with TLS verification.':'All requests intercepted and served from local files; no production or upstream validation.'},null,2));
  console.log(JSON.stringify({pass:true,cases:cases.length,errors,failed,output:out}));
 }catch(error){console.error(await page.evaluate(()=>({url:location.href,errors:window.PCSCartographyGalleryError,status:document.querySelector('[data-gallery-status]')?.textContent,selection:window.PCSCartographyGalleryDebug?.()})));throw error;}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

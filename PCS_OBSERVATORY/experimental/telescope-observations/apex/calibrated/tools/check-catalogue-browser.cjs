const {chromium}=require('playwright');const assert=require('node:assert/strict');const {pathToFileURL}=require('node:url');const path=require('node:path');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--no-sandbox']});let cases=0;
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
 const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 for(const lang of ['zh-TW','en','ja','ko']){
  await page.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href+'?lang='+lang);
  assert.equal(await page.locator('html').getAttribute('lang'),lang);
  const nav=await page.locator('#calibratedLink').getAttribute('href');assert.equal(nav,'calibrated/catalogue.html?lang='+lang);
  await page.locator('#calibratedLink').click();await page.waitForLoadState();
  assert.equal(await page.locator('html').getAttribute('lang'),lang);
  assert.equal((await page.locator('#indexCount').textContent()).replace(/[^0-9]/g,''),'1117');
  assert.equal(await page.locator('#spectraCount').textContent(),'253');assert.equal(await page.locator('#cubeCount').textContent(),'864');
  assert.equal(await page.locator('#catalogueRows tr').count(),25);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#type').selectOption('spectrum');assert.match(await page.locator('#resultCount').textContent(),/253/);
  await page.locator('#collection').selectOption('ALLSMOG');assert.match(await page.locator('#resultCount').textContent(),/88/);
  await page.locator('#next').click();assert.match(await page.locator('#page').textContent(),/^2 \/ 4/);
  await page.locator('#query').fill('ADP.2017-05-15T21:09:46.451');assert.equal(await page.locator('#catalogueRows tr').count(),1);
  await page.locator('#catalogueRows button').click();assert.equal(await page.locator('#channelRows tr').count(),39);
  assert.equal(await page.locator('#fluxHeader').textContent(),'mJy');assert.equal(await page.locator('#channelPlot').isVisible(),true);
  assert.match(await page.locator('#sourceLinks a').last().getAttribute('href'),/source\/spectra\/ADP\./);
  await page.locator('#collection').selectOption('198.A-0708');await page.locator('#query').fill('ADP.2022-02-01T09:59:20.065');
  await page.locator('#catalogueRows button').click();assert.equal(await page.locator('#fluxHeader').textContent(),'Jy');
  assert.equal(await page.locator('#channelRows tr td:nth-child(3)').allTextContents().then(x=>x.filter(v=>v==='—').length),1);
  await page.locator('#type').selectOption('cube');await page.locator('#collection').selectOption('SEDIGISM');await page.locator('#query').fill('ADP.2025-09-05T10:57:52.618');
  await page.locator('#catalogueRows button').click();assert.equal(await page.locator('#axisHeader').textContent(),'m/s');assert.equal(await page.locator('#channelRows tr').count(),681);
  assert.ok((await page.locator('#sourceLinks a').all()).length>=4);
  assert.ok((await page.locator('#sourceLinks a').evaluateAll(els=>els.some(a=>a.href.includes('/soda/sync?')))));
  await page.locator('#collection').selectOption('110.23NK');await page.locator('#query').fill('Orion');await page.locator('#catalogueRows button').click();assert.equal(await page.locator('#channelPlot').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#lang').selectOption('en');assert.equal(await page.locator('html').getAttribute('lang'),'en');cases++;
 }
 assert.deepEqual(errors,[]);await page.close();
}
await browser.close();console.log(JSON.stringify({passed:cases,viewports:['1280x800','390x844'],languages:['zh-TW','en','ja','ko'],browserErrors:0,mapFilterAndMissingSpectrum:'PASS',sourceNavigation:'PASS'}));
})().catch(e=>{console.error(e);process.exit(1)});

const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 let cases=0;
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  for(const lang of ['zh-TW','en','ja','ko']){
   await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?lang='+lang);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('#pixel option').count(),6);
   assert.equal(await page.locator('#rows tr').count(),60);
   assert.match(await page.locator('#result').textContent(),/60 \/ 60/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator('#pixel').selectOption('5');
   assert.match(await page.locator('#result').textContent(),/0 \/ 60/);
   assert.equal(await page.locator('#rows tr td:nth-child(3)').allTextContents().then(x=>x.filter(v=>v==='—').length),60);
   await page.locator('#pixel').selectOption('1');
   assert.match(await page.locator('#result').textContent(),/60 \/ 60/);
   assert.equal(await page.locator('canvas').evaluate(c=>c.width>0&&c.height>0),true);
   await page.locator('#lang').selectOption('en');
   assert.equal(await page.locator('html').getAttribute('lang'),'en');
   cases++;
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 await browser.close();console.log(JSON.stringify({passed:cases,errors:0,viewports:['1280x800','390x844'],languages:['zh-TW','en','ja','ko'],missing_pixel:'verified'}));
})().catch(e=>{console.error(e);process.exit(1)});

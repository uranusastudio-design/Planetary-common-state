import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--lang=en-US']});
const p = await (await b.newContext({viewport:{width:1920,height:1080},locale:'en-US'})).newPage();
await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/',{waitUntil:'load',timeout:180000}); await p.waitForTimeout(6000);
const sel = p.locator('select').first();
console.log(await sel.evaluate(s => [...s.options].map(o => `${o.value}${o.disabled?'(off)':''}`)));
for (const v of ['Solar System','Milky Way','Local Group']) {
  await sel.selectOption({label: v}); await p.waitForTimeout(3000);
  const t = await p.evaluate(()=>document.body.innerText);
  const i = t.indexOf('SCIENTIFIC VIEW SEQUENCE'); const j = t.indexOf('AVAILABLE SCIENTIFIC PRODUCTS');
  console.log('==', v, '| selects:', await p.$$eval('select', ss => ss.slice(1,6).map(s => s.selectedOptions[0]?.text)).catch(()=>''), '\n', t.slice(i, i+400).replace(/\n+/g,' | '), '\n', t.slice(j, j+700).replace(/\n+/g,' | '));
  await p.screenshot({path:`out/s3-footage/carto-${v.replace(' ','')}.jpg`,type:'jpeg',quality:55,fullPage:true});
}
await b.close();

import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--use-angle=metal','--lang=en-US']});
const ctx = await b.newContext({viewport:{width:1920,height:1080},locale:'en-US'});
for (const r of ['paper-analysis','mpli','scientific-cartography/']) {
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/'+r,{waitUntil:'load',timeout:120000}); await p.waitForTimeout(8000);
  const info = await p.evaluate(()=>({h:[...document.querySelectorAll('h1,h2,h3')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,14), buttons:[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>e.innerText.trim()).filter(Boolean).slice(0,30), inputs:[...document.querySelectorAll('input,textarea,select')].filter(e=>e.offsetParent).map(e=>(e.placeholder||e.name||e.id||e.type)).slice(0,12)}));
  console.log('==', r, JSON.stringify(info), 'errors', JSON.stringify(errs.slice(0,3)));
  await p.screenshot({path:`s4/${r.replace('/','')}.jpg`,type:'jpeg',quality:60, fullPage:false}); await p.close();
}
await b.close();

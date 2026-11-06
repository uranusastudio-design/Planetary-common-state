// Probe: can ZXZX be walked all the way down with the page's own rules?
import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--use-angle=metal','--lang=en-US']});
const p = await (await b.newContext({viewport:{width:1920,height:1080},locale:'en-US'})).newPage();
await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/mpli',{waitUntil:'load',timeout:120000}); await p.waitForTimeout(3000);
await p.fill('#mpli-input','ZXZX'); await p.click('#mpli-parse'); await p.waitForTimeout(1000);
const status = () => p.evaluate(()=>{const t=document.body.innerText; const i=t.indexOf('ZXZX ='); return i<0?'(none)':t.slice(i,t.indexOf('第四步')).replace(/\n+/g,' | ');});
const applyIn = async (rule) => {
  const card = p.locator('#mpli-rules > li').filter({hasText: rule}).first();
  const btn = card.getByRole('button',{name:/APPLY/}).first();
  console.log(rule, 'buttons:', (await card.getAttribute('data-rule'))+' '+(await card.getByRole('button',{name:/APPLY/}).allTextContents()));
  await btn.click(); await p.waitForTimeout(800); console.log('  →', await status());
};
await applyIn('ZX → XZ');
await applyIn('ZZ → I');
await applyIn('I →');
await applyIn('XX → I');
console.log(await p.$$eval('button', bs => bs.map(b=>b.textContent.trim()).filter(t=>/APPLY/.test(t))));
await b.close();

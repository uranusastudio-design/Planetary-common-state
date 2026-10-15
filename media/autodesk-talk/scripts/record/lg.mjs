import {open, record} from './common.mjs';
const {b,p} = await open(1);
const btn = p.getByRole('button',{name:'Deep Space Preview'}).first();
const dsOpen = () => p.evaluate(()=>[...document.querySelectorAll('button')].some(e=>e.offsetParent&&e.innerText.trim()==='Close Deep Space'));
for (let i=0;i<8 && !(await dsOpen());i++){ await btn.scrollIntoViewIfNeeded().catch(()=>{}); await btn.click().catch(()=>{}); await p.waitForTimeout(8000); }
console.log('open', await dsOpen()); await p.waitForTimeout(4000);
const click = async (name) => { const ok = await p.evaluate(n=>{const e=[...document.querySelectorAll('button')].filter(e=>e.offsetParent && e.innerText.trim()===n).at(-1); if(e) e.click(); return !!e;}, name); if(!ok) console.log('miss', name); };
// Warm every level once so the recorded pass has no loading gaps.
for (const n of ['Nearby Stars','100 pc','Milky Way','Local Group']) { await click(n); await p.waitForTimeout(10000); }
await click('Return to Solar System'); await p.waitForTimeout(6000);
console.log('outward', await record(p,'out/deep-space-outward.mp4', async()=>{
  await p.waitForTimeout(1500);
  await click('Nearby Stars'); await p.waitForTimeout(5000);
  await click('100 pc'); await p.waitForTimeout(5000);
  await click('Milky Way'); await p.waitForTimeout(8000);
  await click('Local Group'); await p.waitForTimeout(1500);
  const box = p.getByPlaceholder('Phase 3 catalog search').last();
  await box.fill('M31'); await box.press('Enter'); await p.waitForTimeout(1500);
  await click('Focus'); await p.waitForTimeout(3500);
  await p.mouse.move(770,540); for (let i=0;i<30;i++){ await p.mouse.wheel(0,40); await p.waitForTimeout(110); }
  await p.waitForTimeout(4000);
}));
await b.close();

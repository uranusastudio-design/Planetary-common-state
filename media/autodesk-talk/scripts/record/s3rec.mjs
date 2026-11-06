import {open, record, smooth} from './common.mjs';
const {b,p} = await open(1);
await p.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&!!cesiumViewer?.scene,null,{timeout:300000,polling:500});
const btn = p.getByRole('button',{name:'Deep Space Preview',exact:true}).first();
await btn.scrollIntoViewIfNeeded(); await btn.click();
await p.waitForFunction(()=>window.PCSDeepSpaceManager?.isOpen?.(),null,{timeout:300000,polling:500});
await p.waitForTimeout(6000);
const click = (n) => p.evaluate(n=>{const e=[...document.querySelectorAll('button')].filter(e=>e.offsetParent && e.innerText.trim()===n).at(-1); if(e) e.click(); return !!e;}, n);
// Warm every level once so the takes have no loading gaps.
for (const n of ['Nearby Stars','100 pc','Milky Way','Local Group']) { await click(n); await p.waitForTimeout(10000); }
await click('Return to Solar System'); await p.waitForTimeout(6000);
console.log('scale', await record(p,'out/s3-scale-toggle.mp4', async()=>{
  await p.waitForTimeout(6000); await click('Scientific Scale'); await p.waitForTimeout(9000); await click('Exhibition Scale'); await p.waitForTimeout(5000);
}));
await click('Nearby Stars'); await p.waitForTimeout(8000);
console.log('stars', await record(p,'out/s3-nearby-stars.mp4', async()=>{
  await p.waitForTimeout(2000); await smooth(p, 900, 560, 760, 540, 7000); await p.waitForTimeout(2000);
  await click('100 pc'); await p.waitForTimeout(10000);
}));
await click('Milky Way'); await p.waitForTimeout(10000);
console.log('milkyway', await record(p,'out/s3-milky-way.mp4', async()=>{
  await p.waitForTimeout(3000); await smooth(p, 950, 560, 760, 500, 12000); await p.waitForTimeout(6000);
}));
await click('Local Group'); await p.waitForTimeout(8000);
console.log('localgroup', await record(p,'out/s3-local-group.mp4', async()=>{
  await p.waitForTimeout(1500);
  const box = p.getByPlaceholder('Phase 3 catalog search').last(); await box.fill('M31'); await box.press('Enter'); await p.waitForTimeout(1500);
  await click('Focus'); await p.waitForTimeout(4000);
  await p.mouse.move(770,540); for (let i=0;i<30;i++){ await p.mouse.wheel(0,40); await p.waitForTimeout(150); }
  await p.waitForTimeout(8000);
}));
await b.close();

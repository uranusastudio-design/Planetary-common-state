import {open, record, smooth} from './common.mjs';
const {b,p} = await open(1);
await p.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&!!cesiumViewer?.scene,null,{timeout:300000,polling:500});
const earth = p.locator('[aria-label="CesiumJS 3D Earth view"]').first();
await earth.scrollIntoViewIfNeeded();
await p.evaluate(()=>{const el=document.querySelector('[aria-label="CesiumJS 3D Earth view"]'); const r=el.getBoundingClientRect(); scrollBy(0, r.top-150);});
await p.waitForFunction(()=>/Input complete:\s*\d+\s*\/\s*\d+/.test(document.body.innerText),null,{timeout:240000,polling:1000}).catch(()=>{});
await p.waitForTimeout(6000);
const box = await earth.boundingBox(); const cx=box.x+box.width/2, cy=box.y+box.height/2;
const reset = () => p.evaluate(()=>{const v=document.querySelector('[aria-label="CesiumJS 3D Earth view"]'); let n=v; while(n&&!n.querySelector?.('button')) n=n.parentElement; const bt=[...(n||document).querySelectorAll('button')].find(e=>e.offsetParent&&e.innerText.trim()==='Reset View'); bt?.click(); return !!bt;});
for (const dx of []) { await reset(); await p.waitForTimeout(2500); await smooth(p, cx, cy, cx+dx, cy, 1500); await p.waitForTimeout(2500);
  await p.screenshot({path:`s2/pick${dx}.png`, clip:{x:cx-200,y:cy-200,width:400,height:400}}); }
const best = process.argv[2] ? Number(process.argv[2]) : null;
if (best!==null) {
  await reset(); await p.waitForTimeout(2500); await smooth(p, cx, cy, cx+best, cy, 2500); await p.waitForTimeout(3000);
  console.log('unavailable', await record(p,'out/s2-state-unavailable.mp4', async()=>{ await p.waitForTimeout(1500); await smooth(p, cx, cy, cx-100, cy, 7000); await p.waitForTimeout(8000); }, {x:40,y:100,w:1440,h:810}));
}
await b.close();

import {open, record, smooth} from './common.mjs';
const {b,p} = await open(1);
const toggle = (src) => p.evaluate(src=>{const rx=new RegExp(src); const l=[...document.querySelectorAll('label')].find(e=>rx.test((e.innerText||'').trim())); const c=l&&(l.querySelector('input')||document.getElementById(l.htmlFor)); if(c) c.click(); return !!c;}, src);
await p.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&!!cesiumViewer?.scene,null,{timeout:300000,polling:500});
const earth = p.locator('[aria-label="CesiumJS 3D Earth view"]').first();
await earth.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
await p.evaluate(()=>{const el=document.querySelector('[aria-label="CesiumJS 3D Earth view"]'); const r=el.getBoundingClientRect(); scrollBy(0, r.top-150);}); await p.waitForTimeout(4000);
await p.screenshot({path:'s2/state-frame.jpg',type:'jpeg',quality:70});
console.log('unavailable', await record(p,'out/s2-state-unavailable.mp4', async()=>{ await p.waitForTimeout(1500); await smooth(p, 1050, 560, 850, 560, 6000); await p.waitForTimeout(8000); }, {x:40,y:100,w:1440,h:810}));
await p.getByRole('button',{name:'Expand'}).first().click(); await p.waitForTimeout(4000);
console.log('earth', await record(p,'out/s2-earth-clouds-quakes.mp4', async()=>{
  await p.waitForTimeout(1500);
  await smooth(p, 1150, 540, 900, 545, 5000);
  console.log('clouds', await toggle('^Clouds')); await p.waitForTimeout(5000);
  console.log('quakes', await toggle('^Recent earthquakes')); await p.waitForTimeout(7000);
  await smooth(p, 900, 545, 1100, 540, 4000); await p.waitForTimeout(2000);
}));
await b.close();

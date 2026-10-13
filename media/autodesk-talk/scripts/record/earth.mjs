import {open, record, smooth} from './common.mjs';
const {b,p} = await open(1);
const earth = p.locator('[aria-label="CesiumJS 3D Earth view"]').first();
await earth.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Expand'}).first().click(); await p.waitForTimeout(5000);
const r = await record(p, 'out/earth-globe.mp4', async () => {
  await p.waitForTimeout(1500);
  await smooth(p, 1250, 540, 750, 560, 6000);           // slow rotation westward
  await p.waitForTimeout(800);
  // turn on the live Clouds layer while the globe is on screen
  await p.evaluate(()=>{const l=[...document.querySelectorAll('label')].find(e=>/^\s*Clouds/.test(e.innerText||'')); const c=l&&(l.querySelector('input')||document.getElementById(l.htmlFor)); if(c) c.click(); return !!c;});
  await p.waitForTimeout(5000);
  await smooth(p, 760, 560, 1160, 540, 5000);
  await p.waitForTimeout(1500);
});
console.log('earth-globe', r);
await b.close();

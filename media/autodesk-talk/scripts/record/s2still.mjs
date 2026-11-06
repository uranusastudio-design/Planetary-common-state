import {open} from './common.mjs';
const [name, label] = [process.argv[2], process.argv[3]];
const {b,p} = await open(2);
await p.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&!!cesiumViewer?.scene,null,{timeout:300000,polling:500});
await p.waitForFunction(()=>[...document.querySelectorAll('label')].some(e=>/^Global Temperature/.test((e.innerText||'').trim())),null,{timeout:240000,polling:1000});
await p.waitForTimeout(5000);
await p.evaluate(([lon,lat,h])=>{cesiumViewer.scene.globe.enableLighting=false; cesiumViewer.camera.setView({destination:Cesium.Cartesian3.fromDegrees(lon,lat,h)});}, [Number(process.env.LON||105), Number(process.env.LAT||25), Number(process.env.H||1.3e7)]);
const earth=p.locator('[aria-label="CesiumJS 3D Earth view"]').first(); await earth.scrollIntoViewIfNeeded(); await p.waitForTimeout(3000);
const box=await earth.boundingBox(); const clip={x:box.x,y:box.y,width:box.width,height:Math.min(box.height,1080-box.y)};
if (label) { const st = await p.evaluate((src)=>{const rx=new RegExp(src); const l=[...document.querySelectorAll('label')].find(e=>rx.test((e.innerText||'').trim())); const c=l&&(l.querySelector('input')||document.getElementById(l.htmlFor)); if(c&&!c.checked) c.click(); return l?l.innerText.replace(/\n/g,' | ').slice(0,200):null;}, label); console.log(name, st); }
await p.waitForTimeout(18000);
await p.screenshot({path:`out/s2-layer-${name}@2x.png`, clip});
const legend = label ? await p.evaluate((src)=>{const rx=new RegExp(src); const l=[...document.querySelectorAll('label')].find(e=>rx.test((e.innerText||'').trim())); return l?.closest('div,article,section')?.innerText.replace(/\n/g,' | ').slice(0,300);}, label) : null;
console.log(name, 'legend:', legend);
await b.close();

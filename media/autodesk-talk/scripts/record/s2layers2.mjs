import {open} from './common.mjs';
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const {b,p} = await open(1);
await p.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&!!cesiumViewer?.scene,null,{timeout:300000,polling:500});
await p.waitForFunction(()=>[...document.querySelectorAll('label')].some(e=>/^Global Temperature/.test((e.innerText||'').trim())),null,{timeout:240000,polling:1000});
await p.waitForTimeout(6000);
const L=['^Global Temperature','^NDVI','^CO₂'];
const setLayer = (src, on) => p.evaluate(([src,on])=>{const rx=new RegExp(src); const l=[...document.querySelectorAll('label')].find(e=>rx.test((e.innerText||'').trim())); const c=l&&(l.querySelector('input')||document.getElementById(l.htmlFor)); if(c&&c.checked!==on) c.click(); return c?c.checked:null;}, [src,on]);
// Recording only: match the unlit globe in Alvin's view and face Asia, where today's MODIS swaths exist.
await p.evaluate(()=>{cesiumViewer.scene.globe.enableLighting=false; cesiumViewer.camera.setView({destination:Cesium.Cartesian3.fromDegrees(105, 25, 1.3e7)});});
const earth=p.locator('[aria-label="CesiumJS 3D Earth view"]').first(); await earth.scrollIntoViewIfNeeded(); await p.waitForTimeout(2000);
const box=await earth.boundingBox(); const clip={x:Math.round(box.x),y:Math.round(box.y),width:Math.round(box.width),height:Math.round(Math.min(box.height,1080-box.y))};
const dir='out/layers-frames'; rmSync(dir,{recursive:true,force:true}); mkdirSync(dir,{recursive:true});
let n=0, done=false; const t0=Date.now(); const stamps=[];
const shooter=(async()=>{ while(!done){ await p.screenshot({path:`${dir}/${String(n).padStart(5,'0')}.jpg`,type:'jpeg',quality:90,clip}); stamps.push(Date.now()); n++; } })();
await p.waitForTimeout(1500);
for (const [name,re] of [['gt',L[0]],['ndvi',L[1]],['co2',L[2]]]) { for (const o of L) await setLayer(o,false); console.log(name, await setLayer(re,true)); await p.waitForTimeout(12000); }
for (const o of L) await setLayer(o,false); await p.waitForTimeout(1500);
done=true; await shooter;
let list=''; stamps.forEach((t,i)=>{ const next=i+1<stamps.length?stamps[i+1]:t+100; list+=`file '${process.cwd()}/${dir}/${String(i).padStart(5,'0')}.jpg'\nduration ${((next-t)/1000).toFixed(3)}\n`; });
writeFileSync(`${dir}/list.txt`, list);
execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',`${dir}/list.txt`,'-vf','scale=-2:1080:flags=lanczos,pad=1920:1080:(ow-iw)/2:0:color=black,fps=30,format=yuv420p','-c:v','libx264','-crf','16','-preset','slow','-movflags','+faststart','out/s2-real-layers.mp4']);
console.log('frames', n, 'seconds', ((Date.now()-t0)/1000).toFixed(1), 'clip', JSON.stringify(clip));
await b.close();

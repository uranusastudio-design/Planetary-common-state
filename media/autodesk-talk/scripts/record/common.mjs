import {chromium} from 'playwright-core';
import {mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {existsSync} from 'node:fs';
export async function open(dpr=1, viewport={width:1920,height:1080}) {
  const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--lang=en-US']});
  const ctx = await b.newContext({viewport, deviceScaleFactor:dpr, locale:'en-US'});
  // The two large ephemeris scripts block parsing for minutes on a slow link. Serve the
  // byte-identical copies (SHA-256 checked against production) so the page finishes loading.
  for (const f of ['major-bodies-horizons-de441.js','major-bodies-long-horizon.js']) if (existsSync(path.resolve('remote/'+f)))
    await ctx.route(new RegExp('/data/solar-system/normalized/'+f.replace(/\./g,'\\.')), r=>r.fulfill({path:path.resolve('remote/'+f), contentType:'application/javascript'}));
  const p = await ctx.newPage();
  await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/',{waitUntil:'commit', timeout:60000});
  await p.waitForTimeout(3000);
  for (let k=0;k<6;k++){ const visible = await p.getByText('ENTER',{exact:true}).isVisible().catch(()=>false); if(!visible && k>0) break; await p.getByText('ENTER',{exact:true}).click({timeout:30000}).catch(()=>{}); await p.waitForTimeout(3000); }
  await p.waitForFunction(()=>document.readyState!=='loading',null,{timeout:240000,polling:1000}).catch(()=>console.log('still loading'));
  await p.waitForTimeout(8000);
  return {b, p};
}
// CDP screencast -> constant 30 fps mp4. crop = {x,y,w,h} in CSS px, output scaled to 1920x1080.
export async function record(p, out, fn, crop, dpr=1) {
  const cdp = await p.context().newCDPSession(p);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => { frames.push({data:f.data, t:f.metadata.timestamp}); await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{}); });
  await cdp.send('Page.startScreencast',{format:'jpeg', quality:92, maxWidth:1920*dpr, maxHeight:1080*dpr, everyNthFrame:1});
  const t0 = Date.now()/1000;
  await fn();
  const t1 = Date.now()/1000;
  await cdp.send('Page.stopScreencast');
  const dir = path.resolve(out + '.frames'); rmSync(dir,{recursive:true,force:true}); mkdirSync(dir,{recursive:true});
  let list = '';
  frames.forEach((f,i)=>{ const n=`${dir}/${String(i).padStart(5,'0')}.jpg`; writeFileSync(n, Buffer.from(f.data,'base64'));
    const next = i+1<frames.length ? frames[i+1].t : t1; list += `file '${n}'\nduration ${Math.max(0.001,next-f.t).toFixed(4)}\n`; });
  if (frames.length) list += `file '${dir}/${String(frames.length-1).padStart(5,'0')}.jpg'\n`;
  writeFileSync(dir+'/list.txt', list);
  const vf = (crop ? `crop=${crop.w*dpr}:${crop.h*dpr}:${crop.x*dpr}:${crop.y*dpr},` : '') + 'scale=1920:1080:flags=lanczos,fps=30,format=yuv420p';
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',dir+'/list.txt','-vf',vf,'-c:v','libx264','-crf','16','-preset','slow','-movflags','+faststart',out]);
  rmSync(dir,{recursive:true,force:true});
  return {frames:frames.length, seconds:(t1-t0).toFixed(1)};
}
export const smooth = async (p, x0,y0,x1,y1, ms) => { const steps=Math.round(ms/33); await p.mouse.move(x0,y0); await p.mouse.down(); for(let i=1;i<=steps;i++){const k=(1-Math.cos(Math.PI*i/steps))/2; await p.mouse.move(x0+(x1-x0)*k, y0+(y1-y0)*k); await p.waitForTimeout(33);} await p.mouse.up(); };
// Clipped page.screenshot loop -> 30 fps mp4. For views that change in discrete steps
// (pre-rendered sequences), where screencast's 1920-px cap would waste a 2x context.
export async function recordShots(p, out, fn, clip) {
  const dir = path.resolve(out + '.frames'); rmSync(dir,{recursive:true,force:true}); mkdirSync(dir,{recursive:true});
  const shots = []; let done = false;
  const loop = (async () => { while (!done) { const t = Date.now()/1000; const buf = await p.screenshot({clip, type:'jpeg', quality:92}); shots.push({buf, t}); } })();
  const t0 = Date.now()/1000; await fn(); done = true; await loop; const t1 = Date.now()/1000;
  let list = '';
  shots.forEach((s,i)=>{ const n=`${dir}/${String(i).padStart(5,'0')}.jpg`; writeFileSync(n, s.buf);
    const next = i+1<shots.length ? shots[i+1].t : t1; list += `file '${n}'\nduration ${Math.max(0.001,next-s.t).toFixed(4)}\n`; });
  list += `file '${dir}/${String(shots.length-1).padStart(5,'0')}.jpg'\n`;
  writeFileSync(dir+'/list.txt', list);
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',dir+'/list.txt','-vf','scale=1920:1080:flags=lanczos,fps=30,format=yuv420p','-c:v','libx264','-crf','16','-preset','slow','-movflags','+faststart',out]);
  rmSync(dir,{recursive:true,force:true});
  return {shots:shots.length, seconds:(t1-t0).toFixed(1)};
}

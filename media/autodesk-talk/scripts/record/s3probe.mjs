import {open} from './common.mjs';
const {b,p} = await open(1);
await p.waitForFunction(()=>typeof cesiumViewer!=='undefined'&&!!cesiumViewer?.scene,null,{timeout:300000,polling:500});
const btn = p.getByRole('button',{name:'Deep Space Preview',exact:true}).first();
await btn.scrollIntoViewIfNeeded(); await btn.click();
await p.waitForFunction(()=>window.PCSDeepSpaceManager?.isOpen?.(),null,{timeout:300000,polling:500});
await p.waitForTimeout(6000);
const click = (n) => p.evaluate(n=>{const e=[...document.querySelectorAll('button')].filter(e=>e.offsetParent && e.innerText.trim()===n).at(-1); if(e) e.click(); return !!e;}, n);
const texts = () => p.evaluate(()=>({level:document.querySelector('[data-ds-level]')?.innerText, status:document.querySelector('[data-ds-status]')?.innerText, scale:(document.body.innerText.match(/[^\n]*(Exhibition scale|Scientific scale|EXHIBITION SCALE|SCIENTIFIC SCALE)[^\n]*/gi)||[]).slice(0,3), indicator:document.querySelector('[data-ds-position-indicator]')?.innerText.replace(/\n/g,' · '), tags:[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.offsetParent&&/^(L[A-D] · |LA ·|LB ·|LC ·|LD ·)/.test((e.innerText||'').trim())).map(e=>e.innerText.trim()).slice(0,4)}));
const shot = (n) => p.screenshot({path:`s3/${n}.jpg`,type:'jpeg',quality:60});
console.log('solar-default', JSON.stringify(await texts())); await shot('1-solar-default');
console.log('click Scientific Scale', await click('Scientific Scale')); await p.waitForTimeout(5000);
console.log('solar-scientific', JSON.stringify(await texts())); await shot('2-solar-scientific');
console.log('click Exhibition Scale', await click('Exhibition Scale')); await p.waitForTimeout(5000);
console.log('solar-exhibition', JSON.stringify(await texts())); await shot('3-solar-exhibition');
for (const [n,name] of [['4-10pc','Nearby Stars'],['5-100pc','100 pc'],['6-milkyway','Milky Way']]) { console.log('click',name, await click(name)); await p.waitForTimeout(12000); console.log(n, JSON.stringify(await texts())); await shot(n); }
await b.close();

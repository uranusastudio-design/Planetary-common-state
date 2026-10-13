import {open, record, smooth} from './common.mjs';
const {b,p} = await open(1);
const btn = p.getByRole('button',{name:'Deep Space Preview'}).first();
const dsOpen = () => p.evaluate(()=>[...document.querySelectorAll('button')].some(e=>e.offsetParent&&e.innerText.trim()==='Close Deep Space'));
for (let i=0;i<6 && !(await dsOpen());i++){ await p.waitForTimeout(8000); await btn.scrollIntoViewIfNeeded().catch(()=>{}); await btn.click().catch(()=>{}); await p.waitForTimeout(6000); }
console.log('deep space open', await dsOpen()); await p.waitForTimeout(6000);
// Deep Space controls are the visible ones; pick the last visible match.
const click = async (name) => { const ok = await p.evaluate(n=>{const bs=[...document.querySelectorAll('button')].filter(e=>e.offsetParent && e.innerText.trim()===n); const e=bs.at(-1); if(e) e.click(); return !!e;}, name); if(!ok) console.log('miss',name); };
const playing = () => p.evaluate(()=>[...document.querySelectorAll('button')].some(e=>e.offsetParent&&e.innerText.trim()==='Pause'&&e.closest('[class*=deep],[data-ds-root],section,aside')));
await click('Reset to now'); await p.waitForTimeout(800);
const mode = await p.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>e.offsetParent&&/^(Play|Pause)$/.test(e.innerText.trim())).map(e=>e.innerText.trim()));
console.log('play/pause buttons', mode);
if (mode.at(-1)==='Pause') await click('Pause');
await p.waitForTimeout(2000);
console.log('solar', await record(p,'out/solar-system.mp4', async()=>{
  await p.waitForTimeout(2000);
  await click('Play');
  await smooth(p, 1000, 560, 760, 470, 6000);
  await p.waitForTimeout(5000);
  await click('Pause');
  await p.waitForTimeout(2500);
}));
const step = async (name, ms) => { await click(name); await p.waitForTimeout(ms); };
console.log('outward', await record(p,'out/deep-space-outward.mp4', async()=>{
  await p.waitForTimeout(1500);
  await step('Nearby Stars', 6000);
  await step('100 pc', 5500);
  await step('Milky Way', 7500);
  await step('Local Group', 11000);
}));
await b.close();

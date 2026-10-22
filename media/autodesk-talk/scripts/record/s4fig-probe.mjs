import {open} from './common.mjs';
const PDF = '../../PCS_CONTINUITY/01_AUTHOR_ORIGINALS/millennium-v3.0.pdf';
const {b, p} = await open();
const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.locator('#research-paper-file').setInputFiles(PDF);
await p.waitForTimeout(3000);
await p.click('[data-queue-reference="paper"]').catch((e) => console.log('queue click', e.message.split('\n')[0]));
await p.waitForTimeout(5000);
await p.click('#compare-queue-analyze'); for (let i=0;i<20;i++){ await p.waitForTimeout(3000); const st=await p.locator('#compare-queue-status').innerText(); if(/ANALYZED/.test(st)) { console.log('status', st); break; } }
const art = p.locator('#mapping-artifact');
console.log('artifact options', await art.evaluate((s) => [...s.options].map((o) => o.value + '|' + o.text)), 'disabled', await art.isDisabled());
const opts = await art.evaluate((s) => [...s.options].map((o) => o.value)); if (opts.length && !(await art.isDisabled())) await art.selectOption(opts[opts.length - 1]);
console.log('state', await p.locator('#mapping-state-label').innerText());
for (let i = 0; i < 12; i++) { await p.waitForTimeout(5000); const t = await p.locator('#mapping-pipeline-figures').innerText().catch(() => ''); if (t) break; }
const fig = p.locator('#mapping-pipeline-figures');
console.log('pipeline visible', await fig.isVisible().catch(() => false));
console.log('pipeline:', (await fig.innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 1500));
const sect = await p.evaluate(() => { const h = document.getElementById('mapping-pipeline-figures'); let s = h; for (let k = 0; k < 4 && s?.parentElement; k++) s = s.parentElement; return s ? s.innerText.replace(/\n+/g, ' | ').slice(0, 4000) : 'none'; });
console.log('section:', sect);
const vb = await fig.boundingBox().catch(() => null); console.log('box', vb);
if (vb) { await fig.scrollIntoViewIfNeeded(); await p.waitForTimeout(800); }
await p.screenshot({path: 'out/s4-footage/fx/fig-1.jpg', type: 'jpeg', quality: 60});
await p.screenshot({path: 'out/s4-footage/fx/fig-full.jpg', type: 'jpeg', quality: 50, fullPage: true});
console.log('errors', errs);
await b.close();

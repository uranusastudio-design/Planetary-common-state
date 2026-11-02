import {open} from './common.mjs';
const PDF = '../../PCS_CONTINUITY/01_AUTHOR_ORIGINALS/millennium-v3.0.pdf';
const {b, p} = await open(2, {width: 960, height: 540});
const box = async (s) => p.locator(s).first().boundingBox();
console.log('explorer', await box('#formula-explorer-input'), 'upload', await box('.research-file-drop'), 'queue', await box('#compare-queue-analyze'));
await p.locator('#formula-explorer-input').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
await p.screenshot({path: 'out/s4-footage/fx/narrow-fx.jpg', type: 'jpeg', quality: 60});
await p.locator('#research-paper-file').setInputFiles(PDF); await p.waitForTimeout(2000);
await p.click('[data-queue-reference="paper"]'); const t0 = Date.now();
await p.waitForTimeout(3000); console.log('after add', await p.locator('#compare-queue-status').innerText());
await p.click('#compare-queue-analyze');
for (let i = 0; i < 120; i++) { await p.waitForTimeout(1000); const st = await p.locator('#compare-queue-status').innerText(); if (/ANALYZED/.test(st)) { console.log('analysed after', (Date.now() - t0) / 1000, st); break; } if (i % 15 === 0) console.log(i, st); }
await p.waitForTimeout(2000);
console.log('pipeline', await box('#mapping-pipeline-figures'));
await p.locator('#mapping-pipeline-figures').scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
await p.screenshot({path: 'out/s4-footage/fx/narrow-fig.jpg', type: 'jpeg', quality: 60});
await b.close();

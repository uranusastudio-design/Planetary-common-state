// Lean round trip against a local copy of the page: ANALYSE → download → (build outside) → import.
// Usage: node s4lean-local.mjs export <url> <outdir>   |   node s4lean-local.mjs import <url> <report.txt>
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
const [mode, url, arg] = process.argv.slice(2);
const b = await chromium.launch({executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true});
const ctx = await b.newContext({viewport: {width: 1920, height: 1080}, acceptDownloads: true});
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url, {waitUntil: 'load', timeout: 120000});
await p.fill('#pa-doc', 'v3.0');
await p.fill('#pa-passage', 'The Pauli operators satisfy X X = I and Z X Z X = I.');
await p.fill('#pa-formula', 'ZXZX = I');
await p.click('#pa-analyse');
if (mode === 'export') {
  const [d] = await Promise.all([p.waitForEvent('download', {timeout: 30000}).catch(() => null), p.click('#pa-lean-export')]);
  await p.waitForTimeout(500);
  console.log('line:', await p.textContent('#pa-lean-export-line'));
  if (d) { const out = `${arg}/${d.suggestedFilename()}`; await d.saveAs(out); console.log('saved', out); } else console.log('NO DOWNLOAD');
} else {
  await p.fill('#pa-lean-log', readFileSync(arg, 'utf8'));
  await p.click('#pa-lean-import');
  await p.waitForTimeout(500);
  console.log((await p.innerText('#pa-lean-result')).replace(/\n+/g, ' | '));
}
console.log('page errors:', errors.length ? errors : 'none');
await b.close();

// §3 v0.2 stills: the Laniakea product grid and one product's Provenance file, at 2×.
import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--lang=en-US']});
const p = await (await b.newContext({viewport:{width:1920,height:1080}, deviceScaleFactor:2, locale:'en-US'})).newPage();
await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/',{waitUntil:'load',timeout:180000}); await p.waitForTimeout(6000);
const grid = await p.evaluate(() => { const h = [...document.querySelectorAll('h1,h2,h3,h4,div,p')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'AVAILABLE SCIENTIFIC PRODUCTS'); const s = h.parentElement.getBoundingClientRect(); return {x: s.x, y: s.y + scrollY, width: s.width, height: s.height}; });
console.log('grid', grid);
await p.screenshot({path: 'public/s3/s3-carto-products.png', clip: {...grid, height: Math.min(grid.height, 1000)}, fullPage: true});
const links = await p.$$eval('a', (as) => as.filter((a) => /Provenance|Manifest/.test(a.textContent)).map((a) => a.textContent.trim() + ' ' + a.href));
console.log(links.slice(0, 6));
const prov = links.find((l) => l.startsWith('Provenance')).split(' ')[1];
const q = await (await b.newContext({viewport:{width:1280,height:720}, deviceScaleFactor:3})).newPage();
const r = await q.goto(prov, {waitUntil:'load'}); console.log('provenance', prov, r.status(), r.headers()['content-type']);
const text = await q.evaluate(() => document.body.innerText); console.log(text.slice(0, 1500));
await q.screenshot({path: 'public/s3/s3-carto-provenance.png'});
await b.close();

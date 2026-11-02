import {chromium} from 'playwright-core';
const b = await chromium.launch({executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true});
for (const w of [1920, 1000, 400]) {
  const p = await (await b.newContext({viewport: {width: w, height: 900}, deviceScaleFactor: w < 600 ? 2 : 1})).newPage();
  await p.goto('http://127.0.0.1:8791/PCS_OBSERVATORY/_banner-preview.html', {waitUntil: 'load', timeout: 120000});
  await p.waitForTimeout(1500);
  console.log(w, await p.evaluate(() => getComputedStyle(document.querySelector('.pcs-release-banner__columns')).gridTemplateColumns));
  await p.locator('.pcs-update-banner__summary').screenshot({path: `out/banner-${w}.png`});
}
await b.close();

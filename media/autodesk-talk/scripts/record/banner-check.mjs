// Screenshot the release banner (#pcs-update-banner) at several widths, from a given base URL.
import {chromium} from 'playwright-core';
const base = process.argv[2], tag = process.argv[3] ?? 'local';
const b = await chromium.launch({executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true});
for (const w of [1920, 1000, 400]) {
  const p = await (await b.newContext({viewport: {width: w, height: 1000}, deviceScaleFactor: w < 600 ? 2 : 1})).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  await p.goto(base, {waitUntil: 'domcontentloaded', timeout: 120000});
  await p.waitForTimeout(4000);
  for (let k = 0; k < 3; k++) await p.getByText('ENTER', {exact: true}).click({timeout: 3000}).catch(() => {});
  await p.waitForSelector('.pcs-record-card:not([hidden]), .pcs-release-video:not([hidden])', {timeout: 240000}).catch(() => console.log(w, 'banner not ready'));
  const el = p.locator('.pcs-update-banner__summary');
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await p.waitForTimeout(1500);
  const box = await el.boundingBox();
  console.log(w, 'summary box', box && {w: Math.round(box.width), h: Math.round(box.height)}, 'cols', await p.evaluate(() => getComputedStyle(document.querySelector('.pcs-release-banner__columns')).gridTemplateColumns), 'errors', errs.length);
  await el.screenshot({path: `out/banner-${tag}-${w}.png`}).catch((e) => console.log('shot', e.message.split('\n')[0]));
}
await b.close();

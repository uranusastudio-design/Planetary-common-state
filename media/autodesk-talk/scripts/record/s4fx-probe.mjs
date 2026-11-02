import {open} from './common.mjs';
import {mkdirSync} from 'node:fs';
mkdirSync('out/s4-footage/fx', {recursive: true});
const {b, p} = await open();
const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
const box = p.locator('#formula-explorer-input');
console.log('visible', await box.isVisible());
let i = 0;
for (const expr of ['ZXZX = -I', 'Γ = ∮ F · dr = 0', 'F = ma']) {
  await box.scrollIntoViewIfNeeded(); await box.fill(expr);
  await p.click('#formula-explorer-analyse'); await p.waitForTimeout(2500);
  const r = p.locator('#formula-explorer-result');
  console.log('\n==', expr, '==\n' + (await r.innerText()).replace(/\n+/g, ' | ').slice(0, 3000));
  console.log('buttons/links in result:', await r.locator('button, a').evaluateAll((es) => es.map((e) => `${e.tagName}|${e.textContent.trim().slice(0, 50)}|${e.getAttribute('href') ?? ''}`)));
  const bb = await r.boundingBox(); console.log('result box', bb);
  await p.screenshot({path: `out/s4-footage/fx/fx-${++i}.jpg`, type: 'jpeg', quality: 60, fullPage: true});
}
console.log('errors', errs);
await b.close();

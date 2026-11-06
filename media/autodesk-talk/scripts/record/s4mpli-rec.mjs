// §4 MPLI · ZXZX walked to −I with the page's own four rules, recorded from production.
// Holds are left in for narration. A drawn pointer shows where the clicks land.
import {chromium} from 'playwright-core';
import {writeFileSync} from 'node:fs';
import {record} from './common.mjs';
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--use-angle=metal','--lang=en-US']});
const ctx = await b.newContext({viewport:{width:1920,height:1080},locale:'en-US'});
await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2px solid #fff;background:rgba(125,211,252,.35);box-shadow:0 0 8px rgba(0,0,0,.6);pointer-events:none;z-index:2147483647;transition:transform .12s';
  document.body.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => { c.style.transform = 'scale(.7)'; }, true);
  addEventListener('mouseup', () => { c.style.transform = ''; }, true);
}));
const p = await ctx.newPage();
await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/mpli',{waitUntil:'load',timeout:120000}); await p.waitForTimeout(3000);
let mx = 960, my = 700;
await p.mouse.move(mx, my);
const glide = async (x, y, ms = 700) => { const n = Math.round(ms / 33); const x0 = mx, y0 = my;
  for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k); await p.waitForTimeout(33); } mx = x; my = y; };
const clickOn = async (loc) => { await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox(); await glide(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(250); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); };
const scrollTo = async (y, ms = 1200) => { const y0 = await p.evaluate(() => scrollY); const n = Math.round(ms / 33);
  for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.evaluate((v) => scrollTo(0, v), y0 + (y - y0) * k); await p.waitForTimeout(33); } };
const rule = (name) => p.locator('#mpli-rules > li').filter({hasText: name}).first().getByRole('button', {name: /APPLY/}).first();
const marks = []; let t0;
const mark = (what) => { const s = ((Date.now() - t0) / 1000).toFixed(1); marks.push(`${s}s ${what}`); console.log(s, what); };
const stat = await record(p, 'out/s4-footage/s4-mpli.mp4', async () => {
  t0 = Date.now();
  mark('page top: title, B0 language I X Y Z, Proposed not frozen'); await p.waitForTimeout(5000);
  await clickOn(p.locator('#mpli-input')); await p.keyboard.press('Meta+A'); await p.keyboard.press('Backspace');
  mark('type ZXZX'); await p.keyboard.type('ZXZX', {delay: 260}); await p.waitForTimeout(1500);
  await clickOn(p.locator('#mpli-parse')); mark('PARSE → typed diagram'); await p.waitForTimeout(6000);
  await clickOn(rule('ZX → XZ')); mark('APPLY ZX→XZ at 0 → XZZX, phase −1'); await p.waitForTimeout(2500);
  await scrollTo(170); mark('result line: ZXZX = −1 · XZZX, matrices, phase'); await p.waitForTimeout(7000);
  await clickOn(rule('ZZ → I')); mark('APPLY ZZ→I → XIX'); await p.waitForTimeout(4000);
  await clickOn(rule('I →')); mark('APPLY I→ (identity) → XX'); await p.waitForTimeout(4000);
  await clickOn(rule('XX → I')); mark('APPLY XX→I → I · ZXZX = −1 · I, 4 accepted 0 rejected'); await glide(1100, 1000); await p.waitForTimeout(8000);
  await glide(1430, 720); mark('blocked rules: CHARGED_STRING, BRAID · REFERENCE CITATION ≠ RULE PROOF'); await p.waitForTimeout(7000);
  await glide(1430, 1050); mark('entry points: available / pending / unsupported; footer limits'); await p.waitForTimeout(7000);
  await clickOn(p.locator('#mpli-export')); mark('EXPORT RECORD → record shown on the page'); await p.waitForTimeout(1500);
  const r = await p.locator('#mpli-export-out').boundingBox();
  await scrollTo(await p.evaluate((top) => scrollY + top - 380, r.y), 1800); mark('export record: USER_PROVIDED_EXPRESSION · phase −1 · not a verified result'); await p.waitForTimeout(8000);
  mark('end');
});
writeFileSync('out/s4-footage/s4-mpli.export.txt', await p.textContent('#mpli-export-out'));
const text = await p.evaluate(() => document.body.innerText);
writeFileSync('out/s4-footage/s4-mpli.notes.txt', marks.join('\n') + '\n\n--- page text at end ---\n' + text);
console.log(stat); await b.close();

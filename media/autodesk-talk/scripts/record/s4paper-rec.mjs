// §4 Paper Analysis with v3.0 §13.3 item 3 (printed p.61, PDF p.63), then the Lean round trip
// on the same page. Two files. Holds are left in for narration.
// The paper's vector arrows (F⃗, d⃗r) are combining marks that the textarea draws as boxes on
// the line above, so they are typed as F · dr; the words are otherwise the paper's.
import {chromium} from 'playwright-core';
import {readFileSync, writeFileSync} from 'node:fs';
import {record} from './common.mjs';
const PASSAGE = 'Conflation of the Poincaré conjecture with the Poincaré lemma (Section 4.8): the statement corresponding to Γ = ∮ F · dr = 0 is that closed forms are exact on a simply connected domain — the lemma, not the classification theorem.';
const FORMULA = 'Γ = ∮ F · dr = 0';
const REPORT = process.argv[2];
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--lang=en-US']});
const ctx = await b.newContext({viewport:{width:1920,height:1080},locale:'en-US', acceptDownloads:true});
await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2px solid #fff;background:rgba(125,211,252,.35);box-shadow:0 0 8px rgba(0,0,0,.6);pointer-events:none;z-index:2147483647;transition:transform .12s';
  document.body.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => { c.style.transform = 'scale(.7)'; }, true);
  addEventListener('mouseup', () => { c.style.transform = ''; }, true);
}));
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('https://planetarycommonstate.org/PCS_OBSERVATORY/paper-analysis',{waitUntil:'load',timeout:120000}); await p.waitForTimeout(3000);
let mx = 960, my = 600; await p.mouse.move(mx, my);
const glide = async (x, y, ms = 700) => { const n = Math.round(ms / 33); const x0 = mx, y0 = my;
  for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k); await p.waitForTimeout(33); } mx = x; my = y; };
const clickOn = async (sel) => { const r = await p.locator(sel).boundingBox(); await glide(r.x + Math.min(r.width / 2, 160), r.y + r.height / 2); await p.waitForTimeout(250); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); };
const scrollTo = async (y, ms = 1500) => { const y0 = await p.evaluate(() => scrollY); const n = Math.round(ms / 33);
  for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.evaluate((v) => scrollTo(0, v), y0 + (y - y0) * k); await p.waitForTimeout(33); } };
const top = (sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
let marks = [], t0;
const mark = (what) => { const s = ((Date.now() - t0) / 1000).toFixed(1); marks.push(`${s}s ${what}`); console.log(s, what); };

if (process.env.LEAN_ONLY) {
  // Same inputs as the Paper Analysis take, filled off camera.
  await p.fill('#pa-doc', 'v3.0'); await p.fill('#pa-passage', PASSAGE); await p.fill('#pa-formula', FORMULA); await p.click('#pa-analyse'); await p.waitForTimeout(1500);
} else {
const a = await record(p, 'out/s4-footage/s4-paper-analysis.mp4', async () => {
  t0 = Date.now();
  mark('page top: Paper Analysis · Proposed, not frozen · No PDF extractor here · a pasted passage is not a passage read out of the paper'); await p.waitForTimeout(6000);
  await clickOn('#pa-doc'); mark('type paper id v3.0'); await p.keyboard.type('v3.0', {delay: 180}); await p.waitForTimeout(1200);
  await clickOn('#pa-passage'); mark('type v3.0 §13.3 item 3'); await p.keyboard.type(PASSAGE, {delay: 22}); await p.waitForTimeout(1500);
  await clickOn('#pa-formula'); mark('type formula Γ = ∮ F · dr = 0'); await p.keyboard.type(FORMULA, {delay: 120}); await p.waitForTimeout(1500);
  await clickOn('#pa-analyse'); mark('ANALYSE'); await p.waitForTimeout(1500);
  await scrollTo(await p.evaluate(() => document.body.scrollHeight - innerHeight), 2200); mark('results: where it came from · span id user_asserted:v3.0:page?:1');
  await glide(700, 260); await p.waitForTimeout(6000);
  await glide(700, 480); mark('block / voice / polarity / modality (modality row reads "conjecture" — surface pattern)'); await p.waitForTimeout(7000);
  await glide(700, 700); mark('formula · 3 checks not made'); await p.waitForTimeout(6000);
  await glide(700, 850); mark('does the paper say it: not settled · PCS output: does not apply'); await p.waitForTimeout(7000);
  await glide(1420, 120); mark('what this page can reach: Read the PDF itself — Not supported; bind formula — not available yet'); await p.waitForTimeout(7000);
  await glide(700, 1040); mark('footer: this page analyses the text you pasted, not the paper'); await p.waitForTimeout(5000);
  mark('end');
});
writeFileSync('out/s4-footage/s4-paper-analysis.notes.txt', marks.join('\n') + '\n\npage errors: ' + JSON.stringify(errs) + '\n\n--- page text at end ---\n' + await p.evaluate(() => document.body.innerText));
console.log('paper', a);
}

marks = [];
let saved = null;
const l = await record(p, 'out/s4-footage/s4-lean-roundtrip.mp4', async () => {
  t0 = Date.now();
  await scrollTo((await top('#pa-lean-export')) - 300, 1800); mark('Check it yourself in Lean: PCS does not run Lean, no cloud compiler'); await p.waitForTimeout(6000);
  const dl = p.waitForEvent('download', {timeout: 20000});
  await clickOn('#pa-lean-export'); const d = await dl; saved = 'out/s4-footage/' + d.suggestedFilename(); await d.saveAs(saved);
  mark('DOWNLOAD LEAN PROJECT → 6 files · PCS did not run it'); await p.waitForTimeout(6000);
  await clickOn('#pa-lean-log'); await p.locator('#pa-lean-log').fill(readFileSync(REPORT, 'utf8')); await p.evaluate(() => { const t = document.querySelector('#pa-lean-log'); t.scrollTop = t.scrollHeight; });
  mark('paste pcs-lean-report.txt from a real local build (Lean 4.35.0, 1289 jobs)'); await p.waitForTimeout(4000);
  await clickOn('#pa-lean-import'); mark('IMPORT RESULT'); await p.waitForTimeout(1200);
  await scrollTo((await top('#pa-lean-result')) - 200, 1800); mark('result: you reported a pass · not PCS-verified · theorem = question unconfirmed · versions match pin · 5 theorems');
  await glide(700, 400); await p.waitForTimeout(9000);
  await glide(700, 750); await p.waitForTimeout(7000);
  mark('end');
});
writeFileSync('out/s4-footage/s4-lean-roundtrip.notes.txt', marks.join('\n') + '\n\nzip: ' + saved + '\npage errors: ' + JSON.stringify(errs) + '\n\n--- result ---\n' + await p.innerText('#pa-lean-result'));
console.log('lean', l, saved, 'errors', errs);
await b.close();

// §4 Formula & Model Explorer and the Research Workspace sketch pipeline, from production.
// Recorded at 960×540 CSS px, 2× scale: the site's own narrow layout gives the research column the
// full width, so the text is legible at 1080p, and the live visitor panel (visitor cities) is far
// below and never scrolled to.
import {open, record} from './common.mjs';
import {writeFileSync} from 'node:fs';
const CROP = null;
const PDF = '../../PCS_CONTINUITY/01_AUTHOR_ORIGINALS/millennium-v3.0.pdf';
const {b, p} = await open(2, {width: 960, height: 540});
const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.evaluate(() => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2px solid #fff;background:rgba(125,211,252,.35);box-shadow:0 0 8px rgba(0,0,0,.6);pointer-events:none;z-index:2147483647;transition:transform .12s';
  document.body.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => { c.style.transform = 'scale(.7)'; }, true);
  addEventListener('mouseup', () => { c.style.transform = ''; }, true);
});
let mx = 480, my = 270; await p.mouse.move(mx, my);
const glide = async (x, y, ms = 700) => { const n = Math.round(ms / 33); const x0 = mx, y0 = my;
  for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k); await p.waitForTimeout(33); } mx = x; my = y; };
const clickOn = async (sel) => { const r = await p.locator(sel).first().boundingBox(); await glide(r.x + Math.min(r.width / 2, 120), r.y + r.height / 2); await p.waitForTimeout(250); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); };
const scrollTo = async (y, ms = 1500) => { const y0 = await p.evaluate(() => scrollY); const n = Math.max(1, Math.round(ms / 33));
  for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.evaluate((v) => scrollTo(0, v), y0 + (y - y0) * k); await p.waitForTimeout(33); } };
const top = (sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
let marks = [], t0;
const mark = (what) => { const s = ((Date.now() - t0) / 1000).toFixed(1); marks.push(`${s}s ${what}`); console.log(s, what); };

// Take A · Formula Explorer: a recognised formula, the v3.0 formula it cannot read, and MPLI's ZXZX.
if (!process.env.SKIP_FX) {
await p.evaluate((y) => scrollTo(0, y), (await top('#formula-explorer-title')) - 60); await p.waitForTimeout(1500);
const fx = await record(p, 'out/s4-footage/s4-formula-explorer.mp4', async () => {
  t0 = Date.now();
  mark('FORMULA & MODEL EXPLORER · No paper needed · reads an expression you typed'); await glide(200, 90); await p.waitForTimeout(4000);
  for (const [expr, what, hold] of [
    ['F = ma', 'F = ma → formula on record: Newton (1687) Principia, Lex II · nobody has checked the citation · PCS has no way to draw this formula · not sent for formal verification', 1],
    ['Γ = ∮ F · dr = 0', 'v3.0 formula → PCS could not read this · 2 equals signs in one expression · "PCS\'s limit, not a mistake in what you typed"', 0],
    ['ZXZX = -I', 'ZXZX = -I → structure read · reference corpus has no such entry (52 entries, 0 checked by a person) · absence ⇏ not established', 0],
  ]) {
    await clickOn('#formula-explorer-input'); await p.keyboard.press('Meta+A'); await p.keyboard.press('Backspace');
    await p.keyboard.type(expr, {delay: 140}); await p.waitForTimeout(1200);
    await clickOn('#formula-explorer-analyse'); mark('READ STRUCTURE · ' + expr); await p.waitForTimeout(1500);
    const r0 = await top('#formula-explorer-result'); const h = await p.evaluate(() => document.querySelector('#formula-explorer-result').getBoundingClientRect().height);
    await scrollTo(r0 - 40, 1400); mark(what); await glide(200, 200); await p.waitForTimeout(4500);
    for (let y = r0 - 40 + 320; y < r0 + h - 500; y += 320) { await scrollTo(y, 1300); await glide(200 + (y % 3) * 60, 260); await p.waitForTimeout(4000); }
    await scrollTo(r0 + h - 500, 1300); await p.waitForTimeout(4000);
    await scrollTo((await top('#formula-explorer-title')) - 60, 1200);
  }
  mark('end');
}, CROP);
writeFileSync('out/s4-footage/s4-formula-explorer.notes.txt', marks.join('\n') + '\ncrop ' + JSON.stringify(CROP) + '\npage errors: ' + JSON.stringify(errs));
console.log('fx', fx);
}

// Take B · upload the v3.0 PDF, analyse in the browser, and show the sketch pipeline.
marks = [];
await p.evaluate((y) => scrollTo(0, y), (await top('#upload-paper-title')) - 60); await p.waitForTimeout(1200);
const fig = await record(p, 'out/s4-footage/s4-sketch-pipeline.mp4', async () => {
  t0 = Date.now();
  mark('UPLOAD PAPER · PDF text layer · parsed in this browser'); await glide(200, 90); await p.waitForTimeout(3000);
  { const r = await p.locator('.research-file-drop').first().boundingBox(); await glide(r.x + 120, r.y + r.height / 2); } await p.locator('#research-paper-file').setInputFiles(PDF); mark('choose millennium-v3.0.pdf'); await p.waitForTimeout(2500);
  await clickOn('[data-queue-reference="paper"]'); mark('ADD PAPER TO QUEUE'); await p.waitForTimeout(3000);
  await scrollTo((await top('#compare-queue-title')) - 60, 1800); mark('RESEARCH QUEUE · millennium-v3.0 READY'); await p.waitForTimeout(3000);
  await clickOn('#compare-queue-analyze'); mark('ANALYZE');
  let st = ''; for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); st = await p.locator('#compare-queue-status').innerText(); if (/ANALYZED/.test(st)) break; }
  mark('status: ' + st); if (!/ANALYZED/.test(st)) throw new Error('not analysed: ' + st); await glide(400, 300); await p.waitForTimeout(4000);
  const rep = await p.evaluate(() => { const h = [...document.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'MATHEMATICAL REPRESENTATION'); return h ? h.getBoundingClientRect().top + scrollY : null; });
  if (rep) { await scrollTo(rep - 20, 2400); mark('MATHEMATICAL REPRESENTATION · evidence-backed form · detection does not imply renderer availability'); await glide(300, 200); await p.waitForTimeout(5000); await scrollTo(rep + 260, 1500); await glide(500, 300); await p.waitForTimeout(5000); }
  await scrollTo((await top('#mapping-pipeline-figures')) - 50, 1800); mark('SKETCH PIPELINE · 6 of 13 drawable · each "Shape only: no source authorises this as a figure of anything"');
  await glide(80, 150); await p.waitForTimeout(3000); await glide(880, 150, 3500); await p.waitForTimeout(2000); await glide(150, 350, 1200); await p.waitForTimeout(3000);
  await glide(450, 480); mark('Not drawn: PHASE_SPACE, HILBERT_SPACE (ambient space) · TOPOLOGY · OPERATOR, FUNCTION (numeric data) · LINE, SET (no scene object)'); await p.waitForTimeout(7000);
  mark('end');
}, CROP);
const pipe = await p.locator('#mapping-pipeline-figures').innerText();
writeFileSync('out/s4-footage/s4-sketch-pipeline.notes.txt', marks.join('\n') + '\ncrop ' + JSON.stringify(CROP) + '\npage errors: ' + JSON.stringify(errs) + '\n\n--- pipeline ---\n' + pipe);
console.log('fig', fig, 'errors', errs);
await b.close();

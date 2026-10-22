// §3 second half · Deep Space Scientific Cartography tour, recorded from production.
// Scale ladder Solar System → Milky Way → Local Group → Laniakea, with each product's own
// fidelity label in frame. Laniakea's frame carries "This Cartography product: HUMAN REVIEW PENDING".
// Take 2 is a close-up of the Laniakea viewer at 2× so that line is legible.
import {chromium} from 'playwright-core';
import {writeFileSync} from 'node:fs';
import {record, recordShots} from './common.mjs';
const URL = 'https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/';
const b = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, args:['--lang=en-US']});
const pointer = () => addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2px solid #fff;background:rgba(125,211,252,.35);box-shadow:0 0 8px rgba(0,0,0,.6);pointer-events:none;z-index:2147483647;transition:transform .12s';
  document.body.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => { c.style.transform = 'scale(.7)'; }, true);
  addEventListener('mouseup', () => { c.style.transform = ''; }, true);
});
async function page(dpr) {
  const ctx = await b.newContext({viewport:{width:1920,height:1080}, deviceScaleFactor: dpr, locale:'en-US'});
  await ctx.addInitScript(pointer);
  const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(URL, {waitUntil:'load', timeout:180000}); await p.waitForTimeout(6000);
  return p;
}
function kit(p) {
  let mx = 960, my = 540;
  const glide = async (x, y, ms = 800) => { const n = Math.round(ms / 33); const x0 = mx, y0 = my;
    for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k); await p.waitForTimeout(33); } mx = x; my = y; };
  const scrollTo = async (y, ms = 1600) => { const y0 = await p.evaluate(() => scrollY); const n = Math.round(ms / 33);
    for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2; await p.evaluate((v) => scrollTo(0, v), y0 + (y - y0) * k); await p.waitForTimeout(33); } };
  const topOf = (text) => p.evaluate((t) => { const el = [...document.querySelectorAll('h1,h2,h3,h4,div,section,p')].find((e) => e.childElementCount === 0 && e.textContent.trim() === t); return el ? el.getBoundingClientRect().top + scrollY : null; }, text);
  const pickScale = async (label) => { const s = p.locator('select').first(); await s.scrollIntoViewIfNeeded(); const r = await s.boundingBox(); await glide(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.up(); await s.selectOption({label}); await p.waitForTimeout(2500); };
  const press = async (name) => { const l = p.getByRole('button', {name, exact: true}).first(); const r = await l.boundingBox(); await glide(r.x + r.width / 2, r.y + r.height / 2, 500); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); };
  return {glide, scrollTo, topOf, pickScale, press, move: (x, y) => { mx = x; my = y; return p.mouse.move(x, y); }};
}
let marks = [], t0;
const mark = (what) => { const s = ((Date.now() - t0) / 1000).toFixed(1); marks.push(`${s}s ${what}`); console.log(s, what); };

// Take 1 · the tour
if (!process.env.CLOSE_ONLY) {
const p = await page(1); const k = kit(p); await k.move(960, 540);
const tour = await record(p, 'out/s3-footage/s3-cartography.mp4', async () => {
  t0 = Date.now();
  mark('title · DATA FIRST … COLOR LAST · Phase 3/4 HUMAN PASS · FORMAL FREEZE: NO · NOT FROZEN'); await k.glide(700, 330); await p.waitForTimeout(8000);
  for (const [scale, what] of [
    ['Solar System', 'Solar System · 1P/Halley orbit analysis · HELIOCENTRIC_ECLIPTIC_J2000 · AU · OBSERVATION-DERIVED'],
    ['Milky Way', 'Milky Way · Reid et al. 2019 HMSFR · 199 measurement rows · OBSERVED / CATALOG'],
    ['Local Group', 'Local Group galaxy catalog · ICRS/J2000 · kpc · OBSERVED / CATALOG'],
  ]) {
    await k.scrollTo(0, 1000); await k.pickScale(scale); mark('filter → ' + scale);
    await k.scrollTo((await k.topOf('LOW-RESOURCE EDUCATION VIEWER')) - 260, 1800); mark(what);
    await k.glide(1650, 520); await p.waitForTimeout(8000);
  }
  await k.scrollTo(0, 1000); await k.pickScale('Laniakea'); mark('filter → Laniakea');
  await k.scrollTo((await k.topOf('LOW-RESOURCE EDUCATION VIEWER')) - 330, 1800);
  mark('Laniakea CF4 · 4,079 reconstructed basin-membership voxels, not observed galaxies · RECONSTRUCTED'); await k.glide(500, 140); await p.waitForTimeout(7000);
  await k.press('PLAY'); mark('PLAY · 32 pre-rendered deterministic views · no Cesium, no interpolation'); await p.waitForTimeout(12000);
  await k.press('PAUSE'); await k.glide(560, 1000); mark('frame footer: Source forensic layer HUMAN ACCEPTED | This Cartography product: HUMAN REVIEW PENDING'); await p.waitForTimeout(7000);
  await k.scrollTo((await k.topOf('AVAILABLE SCIENTIFIC PRODUCTS')) - 80, 1800); mark('8 registered products · each with frame, units, fidelity, Manifest, Provenance'); await k.glide(900, 600); await p.waitForTimeout(7000);
  await k.scrollTo(await p.evaluate(() => document.body.scrollHeight - innerHeight), 2200); mark('footer: STREAM ORBIT NOT DEPLOYED · CONSTELLATION BOUNDARIES NOT DEPLOYED · NO SCIENTIFIC POSITION IS GENERATED BY CSS'); await k.glide(700, 1040); await p.waitForTimeout(6000);
  mark('end');
});
writeFileSync('out/s3-footage/s3-cartography.notes.txt', marks.join('\n') + '\n\npage errors: ' + JSON.stringify(p.errs));
console.log('tour', tour, 'errors', p.errs);
await p.context().close();
}

// Take 2 · Laniakea viewer close-up at 2×
marks = [];
let p2 = await page(2); { const p = p2; const k = kit(p);
await p.evaluate((y) => scrollTo(0, y), (await k.topOf('LOW-RESOURCE EDUCATION VIEWER')) - 40); await p.waitForTimeout(1500);
const box = await p.evaluate(() => { const v = [...document.querySelectorAll('h1,h2,h3,h4,div,section,p')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'LOW-RESOURCE EDUCATION VIEWER').parentElement.getBoundingClientRect(); return {x: v.x, y: v.y, w: v.width, h: v.height}; });
const W = Math.min(1920, Math.round(box.h * 16 / 9 / 2) * 2), H = Math.round(W * 9 / 16 / 2) * 2;
const crop = {x: Math.max(0, Math.round(box.x - (W - box.w) / 2)), y: Math.max(0, Math.round(box.y)), w: W, h: H};
console.log('viewer box', box, 'crop', crop);
await k.move(crop.x + W - 60, crop.y + H - 60);
const zoom = await recordShots(p, 'out/s3-footage/s3-cartography-laniakea-close.mp4', async () => {
  t0 = Date.now();
  mark('close-up: CF4 LANIAKEA WATERSHED · RECONSTRUCTED · 4,079 membership voxels · ORTHOGRAPHIC'); await p.waitForTimeout(5000);
  await k.press('PLAY'); mark('PLAY · 32 views'); await p.waitForTimeout(14000);
  await k.press('PAUSE'); mark('PAUSE · footer: HUMAN ACCEPTED (source layer) | HUMAN REVIEW PENDING (this product)'); await p.waitForTimeout(6000);
  mark('end');
}, {x: crop.x, y: crop.y, width: crop.w, height: crop.h});
writeFileSync('out/s3-footage/s3-cartography-laniakea-close.notes.txt', marks.join('\n') + '\n\ncrop ' + JSON.stringify(crop) + '\npage errors: ' + JSON.stringify(p.errs));
console.log('close', zoom, 'errors', p.errs); }
await b.close();

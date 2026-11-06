// §4 Lean round trip, Pauli example (GPT, 2026-10-22): the formula is MPLI's ZXZX = −I, no paper
// is named and nothing is analysed, so no passage is tied to theorems it did not come from.
// The zip downloaded in this take is built during the take; the wait is cut in the edit
// (marks give the in/out points). The build log is kept for the labelled replay.
import {chromium} from 'playwright-core';
import {execSync} from 'node:child_process';
import {readFileSync, writeFileSync, rmSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {record} from './common.mjs';
const OUT = path.resolve('out/lean/build-pauli');
const ELAN = '/Users/alvin/Documents/Codex/2026-10-17/referenced-chatgpt-conversation-this-is-an/outputs/lean-environment';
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
const marks = []; let t0;
const mark = (what) => { const s = ((Date.now() - t0) / 1000).toFixed(1); marks.push(`${s}s ${what}`); console.log(s, what); };
let zipSha = '';
const stat = await record(p, 'out/s4-footage/s4-lean-pauli.mp4', async () => {
  t0 = Date.now();
  await scrollTo((await top('#pa-formula')) - 250, 1200);
  mark('formula field · no paper named, nothing analysed'); await p.waitForTimeout(3000);
  await clickOn('#pa-formula'); mark('type ZXZX = −I (the MPLI result)'); await p.keyboard.type('ZXZX = −I', {delay: 160}); await p.waitForTimeout(2500);
  await scrollTo((await top('#pa-lean-export')) - 330, 1500); mark('Check it yourself in Lean: PCS does not run Lean, no cloud compiler'); await p.waitForTimeout(6000);
  const dl = p.waitForEvent('download', {timeout: 20000});
  await clickOn('#pa-lean-export'); const d = await dl;
  rmSync(OUT, {recursive: true, force: true}); mkdirSync(OUT, {recursive: true});
  const zip = path.join(OUT, d.suggestedFilename()); await d.saveAs(zip);
  zipSha = execSync(`shasum -a 256 "${zip}"`).toString().split(' ')[0];
  mark('DOWNLOAD LEAN PROJECT → 6 files · PCS did not run it'); await p.waitForTimeout(6000);
  mark('CUT · local build of this exact zip starts (not on screen)');
  execSync(`cd "${OUT}" && unzip -q pcs-lean-verification.zip && cd pcs-lean-verification && mkdir -p .lake/packages && for d in "${ELAN}"/LeanSmoke/.lake/packages/*; do ln -sfn "$d" .lake/packages/; done && (cat lean-toolchain; lean --version; lake --version; lake build) > pcs-lean-report.txt 2>&1`,
    {shell: '/bin/zsh', env: {...process.env, ELAN_HOME: ELAN + '/elan', PATH: ELAN + '/elan/bin:' + process.env.PATH}});
  mark('CUT · build finished');
  await clickOn('#pa-lean-log'); await p.locator('#pa-lean-log').fill(readFileSync(path.join(OUT, 'pcs-lean-verification/pcs-lean-report.txt'), 'utf8'));
  await p.evaluate(() => { const t = document.querySelector('#pa-lean-log'); t.scrollTop = t.scrollHeight; });
  mark('paste pcs-lean-report.txt from that build'); await p.waitForTimeout(4000);
  await clickOn('#pa-lean-import'); mark('IMPORT RESULT'); await p.waitForTimeout(1200);
  await scrollTo((await top('#pa-lean-result')) - 200, 1800); mark('result: you reported a pass · not PCS-verified · theorem = question unconfirmed · versions match pin · 5 theorems');
  await glide(700, 400); await p.waitForTimeout(9000);
  await glide(700, 750); await p.waitForTimeout(7000);
  mark('end');
});
const result = await p.innerText('#pa-lean-result');
writeFileSync('out/s4-footage/s4-lean-pauli.notes.txt', marks.join('\n') + `\n\nzip sha256 ${zipSha}\npage errors: ${JSON.stringify(errs)}\n\n--- result ---\n${result}`);
console.log(stat, 'zip', zipSha, 'errors', errs);
console.log(result.replace(/\n+/g, ' | ').slice(0, 600));
await b.close();

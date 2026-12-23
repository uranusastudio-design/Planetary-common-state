/* What does a download look like in its folder while Chrome is writing it?
 *   node empty-first.mjs        (Chrome must be installed)
 * Watches the folder without pause, in a second process, while the page downloads. */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findBrowser, launchBrowser, startServer } from '../../../test-support/chrome.mjs';

const WATCH = `const fs = require('fs'), dir = process.argv[1]; let last = ''; const end = Date.now() + 4000; console.log('ready');
while (Date.now() < end) { let now = ''; try { now = fs.readdirSync(dir).map((f) => { try { return f + ' ' + fs.statSync(dir + '/' + f).size + ' bytes'; } catch { return f + ' gone'; } }).join(' + '); } catch {} if (now !== last) { console.log(now || '(empty folder)'); last = now; } }`;
const scratch = mkdtempSync(join(tmpdir(), 'pcs-mvl-dl-')); const browser = await launchBrowser(findBrowser());
const server = await startServer(decodeURIComponent(new URL('../../../../../../', import.meta.url).pathname).replace(/\/$/, ''));
console.log(browser.version);
for (let i = 1; i <= 3; i += 1) {
  const downloads = join(scratch, String(i)); mkdirSync(downloads);
  const page = await browser.newPage({ downloads });
  await page.goto(`${server.origin}/PCS_OBSERVATORY/experimental/mathematical-verification/index.html`);
  await page.click('#demo'); await page.click('#make-report');
  const watcher = spawn(process.execPath, ['-e', WATCH, downloads], { stdio: ['ignore', 'pipe', 'inherit'] });
  let seen = ''; await new Promise((r) => watcher.stdout.on('data', (d) => { seen += d; r(); }));
  await page.click('#dl-json'); await new Promise((r) => watcher.once('close', r)); await page.close();
  console.log(`download ${i}\n  ${seen.trim().split('\n').slice(1).join('\n  ')}`);
}
await browser.close(); await server.close(); rmSync(scratch, { recursive: true, force: true });

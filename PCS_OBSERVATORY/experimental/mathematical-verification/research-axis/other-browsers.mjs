/* The research axis page in Firefox and Safari, through their own WebDriver.
 *
 *   MVL_WEBDRIVER=/path/to/geckodriver  node --test research-axis/other-browsers.mjs
 *   MVL_WEBDRIVER=/usr/bin/safaridriver node --test research-axis/other-browsers.mjs
 *   ... with MVL_BASE_URL=https://planetarycommonstate.org for the live site
 *
 * The ten checks are arithmetic done by the browser, so another browser is another
 * calculator. Without a driver this fails; it never reports a browser it did not run.
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { startServer } from '../test-support/chrome.mjs';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url)).replace(/\/$/, '');
const REMOTE = process.env.MVL_BASE_URL?.replace(/\/$/, '') ?? null;
const DRIVER = process.env.MVL_WEBDRIVER;
const LAB = '/PCS_OBSERVATORY/experimental/mathematical-verification/';
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
let driver; let server; let base; let session; let origin;
async function wd(method, path, body) {
  const response = await fetch(`${base}${path}`, { method, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined, headers: { 'content-type': 'application/json' } });
  const { value } = await response.json();
  if (value?.error) throw new Error(`${path}: ${value.error}: ${value.message}`);
  return value;
}
const run = (script, ...args) => wd('POST', `/session/${session}/execute/sync`, { script, args });
const waitFor = async (script, what) => { for (let i = 0; i < 600; i += 1) { if (await run(script)) return; await sleep(50); } throw new Error(`TIMED_OUT waiting for ${what}`); };

before(async () => {
  assert.ok(DRIVER, 'NO_DRIVER: set MVL_WEBDRIVER');
  if (!REMOTE) server = await startServer(ROOT);
  origin = REMOTE ?? server.origin;
  const port = await new Promise((resolve) => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port: p } = probe.address(); probe.close(() => resolve(p)); }); });
  driver = spawn(DRIVER, ['--port', String(port)], { stdio: 'ignore' });
  base = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i += 1) { try { await fetch(`${base}/status`); break; } catch (error) { if (i > 200) throw error; await sleep(50); } }
  const made = await wd('POST', '/session', { capabilities: { alwaysMatch: /safaridriver$/.test(DRIVER) ? { browserName: 'safari' } : { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'] } } } });
  session = made.sessionId;
  console.log(`# ${made.capabilities.browserName} ${made.capabilities.browserVersion} on ${made.capabilities.platformName} against ${REMOTE ?? 'a local server'}`);
  await wd('POST', `/session/${session}/url`, { url: `${origin}${LAB}${REMOTE ? '' : 'index.html'}` });
  await run("document.querySelector('a[data-i18n=\"axis.link\"]').click()");
  await waitFor('return document.documentElement.dataset.ready !== undefined', 'the checks to finish');
});
after(async () => { if (session) await wd('DELETE', `/session/${session}`).catch(() => {}); driver?.kill(); await server?.close(); });

test('reached from the laboratory; all ten checks agree; the four verdicts are the ones Node gives', async () => {
  const seen = await run("return { ready: document.documentElement.dataset.ready, marks: [...document.querySelectorAll('.check code')].map((n) => n.textContent), verdicts: [...document.querySelectorAll('#answers li')].map((n) => n.dataset.verdict) }");
  for (const line of seen.marks) console.log(`# ${line}`);
  assert.equal(seen.ready, '10');
  assert.deepEqual(seen.verdicts, ['SUPPORTED', 'SUPPORTED_IN_PART', 'REFUTED', 'NOT_ESTABLISHED']);
});

test('the plate, the language and a problem respond', async () => {
  assert.match(await run("const w = document.querySelector('#wide'); w.value = '0.8'; w.dispatchEvent(new Event('input')); return document.querySelector('#reading').innerText"), /0\.800\s+0\.800/);
  assert.ok(await run("const c = document.querySelector('#heat'), p = c.getContext('2d').getImageData(200, 140, 1, 1).data; return p[0] > 200"), 'the middle of the plate is not lit');
  for (const lang of ['zh', 'en']) {
    const text = await run("document.querySelector(`[data-set-lang=\"${arguments[0]}\"]`).click(); return document.querySelector('main').innerText", lang);
    assert.equal(/\p{Script=Han}/u.test(text), lang === 'zh', lang);
  }
  await run("document.querySelector('#matrix a[href=\"#BSD\"]').click()");
  await waitFor("return document.querySelector('#BSD').open", 'the explanation to open');
  assert.ok(await run('return document.documentElement.scrollWidth - document.documentElement.clientWidth <= 1'), 'the page runs off the side');
});

test('everything came from this site', async () => {
  const urls = await run("return performance.getEntriesByType('resource').map((r) => r.name)");
  assert.ok(urls.some((u) => /\/checks\.mjs/.test(u)));
  assert.deepEqual(urls.filter((u) => !u.startsWith(origin)), []);
});

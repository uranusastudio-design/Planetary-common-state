/* The public page in Firefox and Safari, through their own WebDriver. The first version,
 * kept as evidence, is cross-platform-01/other-browsers.mjs.
 *
 *   MVL_WEBDRIVER=/path/to/geckodriver  node --test claimed-papers-01/other-browsers.mjs
 *   MVL_WEBDRIVER=/usr/bin/safaridriver node --test claimed-papers-01/other-browsers.mjs
 *   ... with MVL_BASE_URL=https://planetarycommonstate.org for the live site
 *
 * browser-e2e.test.mjs speaks the DevTools protocol, which only Chrome and
 * Chromium have. This asks the same questions in fewer steps. It does not cover
 * what WebDriver cannot see, or what these browsers do differently here:
 *   - the console: run locally, a listener is put into the page as it is served,
 *     and catches errors but not messages. On a live site nothing is put in, so
 *     errors are not looked at;
 *   - downloads in Safari, which go through a dialog of its own;
 *   - a file from disk in Safari. A file handed over by safaridriver cannot be read
 *     by any page (NotReadableError, whatever the file and folder), so the page is
 *     given the same text as a File made in the page, and the file from disk is
 *     used to see that the page says it could not read it. That a person's choice
 *     in the file dialog can be read is NOT_TESTED in Safari;
 *   - a phone: only the width of the window is changed.
 * Without a driver this fails. It never reports a browser it did not run.
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext } from '../../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';
import { startServer } from '../test-support/chrome.mjs';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url)).replace(/\/$/, '');
const PAGE = '/PCS_OBSERVATORY/experimental/mathematical-verification/';
const REMOTE = process.env.MVL_BASE_URL?.replace(/\/$/, '') ?? null;
const DRIVER = process.env.MVL_WEBDRIVER;
const SAFARI = /safaridriver$/.test(DRIVER ?? '');
const ELEMENT = 'element-6066-11e4-a52e-4f735466cecf';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const LISTENER = "<script>window.__errors = []; addEventListener('error', (e) => __errors.push(e.message || 'did not load: ' + (e.target.src || e.target.href)), true); addEventListener('unhandledrejection', (e) => __errors.push(String(e.reason)));</script>";

let driver; let server; let base; let session; let scratch; let origin;
async function wd(method, path, body) {
  const response = await fetch(`${base}${path}`, { method, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined, headers: { 'content-type': 'application/json' } });
  const { value } = await response.json();
  if (value?.error) throw new Error(`${path}: ${value.error}: ${value.message}`);
  return value;
}
const s = (method, path, body) => wd(method, `/session/${session}${path}`, body);
const run = (script, ...args) => s('POST', '/execute/sync', { script, args });
const find = async (css) => (await s('POST', '/element', { using: 'css selector', value: css }))[ELEMENT];
const click = async (css) => {
  await run("document.querySelector(arguments[0]).scrollIntoView({ block: 'center', behavior: 'instant' })", css);
  await s('POST', `/element/${await find(css)}/click`);
};
const waitFor = async (script, what) => {
  for (let i = 0; i < 400; i += 1) { if (await run(script)) return; await sleep(25); }
  throw new Error(`TIMED_OUT waiting for ${what}`);
};
const text = (css) => run('return document.querySelector(arguments[0]).innerText', css);
const type = async (css, value) => {
  const id = await find(css);
  await s('POST', `/element/${id}/clear`);
  if (value) await s('POST', `/element/${id}/value`, { text: value });
};
const compute = async (expression, digits = 50) => {
  await type('#digits', String(digits)); await type('#expr', expression);
  await run("document.querySelector('#compute-out').textContent = ''");
  await click('#evaluate');
  await waitFor("return document.querySelector('#compute-out').childElementCount > 0", `an answer to ${expression}`);
  return run("const out = document.querySelector('#compute-out'); return { value: out.querySelectorAll('td')[2]?.textContent ?? null, refusal: out.querySelector('.flag')?.textContent ?? null }");
};
const giveFile = async (name, content, fromDisk = !SAFARI) => {
  const path = join(scratch, name); writeFileSync(path, content);
  await run("document.querySelector('#import-state').textContent = ''");
  if (SAFARI && !fromDisk) {
    await run(`const given = new DataTransfer(); given.items.add(new File([arguments[1]], arguments[0]));
      const box = document.querySelector('#file'); box.files = given.files; box.dispatchEvent(new Event('change', { bubbles: true }))`, name, content);
  } else await s('POST', `/element/${await find('#file')}/value`, { text: path });
  await waitFor("return document.querySelector('#import-state').textContent !== ''", name);
  return { state: await text('#import-state'), out: await text('#import-out') };
};

before(async () => {
  assert.ok(DRIVER, 'NO_DRIVER: set MVL_WEBDRIVER');
  // Firefox from a snap can read files under the home folder and not under /tmp.
  scratch = mkdtempSync(join(process.env.MVL_SCRATCH ?? tmpdir(), 'pcs-mvl-wd-'));
  if (!REMOTE) server = await startServer(ROOT, { overlay: { [`${PAGE}index.html`]: (html) => html.replace('<head>', `<head>${LISTENER}`) } });
  origin = REMOTE ?? server.origin;
  const port = await new Promise((resolve) => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port: p } = probe.address(); probe.close(() => resolve(p)); }); });
  driver = spawn(DRIVER, ['--port', String(port)], { stdio: 'ignore' });
  base = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i += 1) { try { await fetch(`${base}/status`); break; } catch (e) { if (i > 200) throw e; await sleep(50); } }
  const options = SAFARI ? { browserName: 'safari' } : { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'], prefs: { 'browser.download.folderList': 2, 'browser.download.dir': scratch, 'browser.download.useDownloadDir': true, 'browser.helperApps.neverAsk.saveToDisk': 'application/json,text/markdown' } } };
  const made = await wd('POST', '/session', { capabilities: { alwaysMatch: options } });
  session = made.sessionId;
  console.log(`# ${made.capabilities.browserName} ${made.capabilities.browserVersion} on ${made.capabilities.platformName} against ${REMOTE ?? 'a local server'}`);
  await s('POST', '/window/rect', { width: 1280, height: 900 });
  await s('POST', '/url', { url: `${origin}${PAGE}${REMOTE ? '' : 'index.html'}` });
  await sleep(300);
});
after(async () => {
  if (session) await s('DELETE', '').catch(() => {});
  driver?.kill(); await server?.close(); if (scratch) rmSync(scratch, { recursive: true, force: true });
});

test('every label switches to 中文 and back', async () => {
  const read = () => run("return Object.fromEntries([...document.querySelectorAll('[data-i18n]')].map((n) => [n.dataset.i18n, n.innerText.trim()]))");
  const english = await read();
  await click('.langs button[data-lang="zh"]');
  const chinese = await read();
  assert.ok(Object.keys(english).length > 20);
  for (const key of Object.keys(english)) assert.ok(/\p{Script=Han}/u.test(chinese[key]) && chinese[key] !== english[key], key);
  await click('.langs button[data-lang="en"]');
  assert.deepEqual(await read(), english);
});

test('the digits are the ones Node gives, and what cannot be computed is refused', async () => {
  for (const [expression, digits] of [['sqrt(2)', 50], ['pi', 200], ['exp(1)', 80], ['sin(1)^2+cos(1)^2', 60], ['40^2+40+41', 50]]) {
    assert.equal((await compute(expression, digits)).value, String(createContext({ precision: digits }).compile(expression).evaluate({})), expression);
  }
  for (const [expression, code] of [['1/0', 'DIVISION_BY_ZERO'], ['sqrt(-1)', 'DOMAIN'], ['constructor', 'UNSAFE_EXPRESSION'], ['x**2 >= x', 'SYNTAX']]) {
    const { value, refusal } = await compute(expression);
    assert.equal(value, null, expression); assert.ok(refusal?.startsWith(`${code}: `), `${expression}: ${refusal}`);
  }
});

test('text, prose and files are read or held, and a file that is too long is held whole', async () => {
  await click('#demo');
  assert.equal(await text('#import-state'), 'EXTRACTION_VERIFIED');
  await type('#input', 'For every real number x, the square of x is at least as large as x itself.'); await click('#read');
  assert.equal(await text('#import-state'), 'EXTRACTION_HOLD');
  const lemma = '\\begin{lemma}PCS-TEST-BODY-ALPHA\\end{lemma}\n';
  const whole = await giveFile('a.tex', lemma + 'x'.repeat(4_000_000 - 2 * lemma.length) + lemma);
  assert.equal(whole.state, 'EXTRACTION_VERIFIED'); assert.match(whole.out, /Statements\s+2/);
  const held = await giveFile('b.tex', lemma + 'x'.repeat(4_000_001 - lemma.length));
  assert.equal(held.state, 'EXTRACTION_HOLD'); assert.match(held.out, /4000001 bytes/); assert.match(held.out, /longer than the 4,000,000 characters/);
});

test('a file that cannot be read is said to be unread', { skip: SAFARI ? false : 'here a file from disk is read, above' }, async () => {
  await click('#demo');
  assert.equal(await text('#import-state'), 'EXTRACTION_VERIFIED');
  const unread = await giveFile('c.tex', '\\begin{lemma}PCS-TEST-BODY-ALPHA\\end{lemma}\n', true);
  assert.equal(unread.state, 'EXTRACTION_HOLD'); assert.match(unread.out, /could not read this file \(NotReadableError\)/);
  assert.doesNotMatch(unread.out, /Statements\s+\d/, 'the paper opened before is still shown');
});

test('a report is built, goes out of date, and is built again', async () => {
  const state = () => run("const q = (c) => document.querySelector(c); return [q('#dl-json').disabled, q('#dl-md').disabled, q('#report-stale').getClientRects().length > 0]");
  await click('#demo'); await compute('sqrt(2)'); await click('#make-report');
  assert.deepEqual(await state(), [false, false, false]);
  const shown = await run("return document.querySelector('#report-out pre').textContent");
  assert.match(shown, /VALUE_COMPUTED/); assert.doesNotMatch(shown, /_PASS/); assert.match(shown, /This report does not say the paper is correct/);
  if (!SAFARI) {
    await click('#dl-md');
    for (let i = 0; i < 200 && !readdirSync(scratch).includes('pcs-verification-report.md'); i += 1) await sleep(25);
    await sleep(200);
    assert.equal(readFileSync(join(scratch, 'pcs-verification-report.md'), 'utf8'), shown);
  }
  await compute('6*7');
  assert.deepEqual(await state(), [true, true, true], 'the old report can still be downloaded, or nothing says it is old');
  await click('#make-report');
  assert.deepEqual(await state(), [false, false, false]);
});

for (const [name, width, height] of [['a desktop window', 1280, 900], ['a narrow window', 390, 844]]) {
  test(`${name}: nothing overflows sideways`, async () => {
    await s('POST', '/window/rect', { width, height }); await sleep(300);
    for (const lang of ['zh', 'en']) {
      await click(`.langs button[data-lang="${lang}"]`);
      const seen = await run(`const root = document.documentElement, ruler = document.createElement('div');
        ruler.style.cssText = 'position:absolute;top:0;left:0;width:100px;height:100px;overflow:scroll;visibility:hidden';
        document.body.append(ruler); const scrollbar = ruler.offsetWidth - ruler.clientWidth; ruler.remove();
        return { window: innerWidth, scrollbar, room: root.clientWidth, sideways: root.scrollWidth - root.clientWidth }`);
      console.log(`# ${name}, ${lang}: ${JSON.stringify(seen)}`);
      assert.equal(seen.room, seen.window - seen.scrollbar); assert.ok(seen.sideways <= 1);
      if (width === 390) assert.ok(seen.window < 600, 'the window did not become narrow, so this shows nothing');
    }
  });
}

test('everything came from this site, and nothing failed', async () => {
  const urls = await run("return performance.getEntriesByType('resource').map((r) => r.name)");
  assert.ok(urls.some((u) => u.endsWith('/expression.mjs')));
  assert.deepEqual(urls.filter((u) => !u.startsWith(origin) && !/^(blob|data):/.test(u)), []);
  if (!REMOTE) assert.deepEqual((await run('return window.__errors')).filter((e) => !e.includes('favicon')), []);
});

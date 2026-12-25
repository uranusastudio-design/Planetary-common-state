/* The formula library page in Firefox and Safari, through their own WebDriver.
 *
 *   LIB_WEBDRIVER=/path/to/driver LIB_BASE_URL=https://planetarycommonstate.org node --test other-browsers.mjs
 *
 * Without a driver this fails; it never reports a browser it did not run. */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';

const DRIVER = process.env.LIB_WEBDRIVER;
const SITE = process.env.LIB_BASE_URL?.replace(/\/$/, '');
const E = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8')).entries;
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
let driver; let base; let session;
async function wd(method, path, body) {
  const response = await fetch(`${base}${path}`, { method, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined, headers: { 'content-type': 'application/json' } });
  const { value } = await response.json();
  if (value?.error) throw new Error(`${path}: ${value.error}: ${value.message}`);
  return value;
}
const run = (script, ...args) => wd('POST', `/session/${session}/execute/sync`, { script, args });
const count = () => run("return Number(document.querySelector('#count').textContent.replace(/,/g, ''))");
const set = (id, value) => run("const e = document.getElementById(arguments[0]); e.value = arguments[1]; e.dispatchEvent(new Event('input'))", id, value);
const waitFor = async (script, what) => { for (let i = 0; i < 600; i += 1) { if (await run(script)) return; await sleep(50); } throw new Error(`TIMED_OUT waiting for ${what}`); };

before(async () => {
  assert.ok(DRIVER && SITE, 'set LIB_WEBDRIVER and LIB_BASE_URL');
  const port = await new Promise((resolve) => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port: p } = probe.address(); probe.close(() => resolve(p)); }); });
  driver = spawn(DRIVER, ['--port', String(port)], { stdio: 'ignore' });
  base = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i += 1) { try { await fetch(`${base}/status`); break; } catch (error) { if (i > 200) throw error; await sleep(50); } }
  const made = await wd('POST', '/session', { capabilities: { alwaysMatch: /safaridriver$/.test(DRIVER) ? { browserName: 'safari' } : { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'] } } } });
  session = made.sessionId;
  console.log(`# ${made.capabilities.browserName} ${made.capabilities.browserVersion} on ${made.capabilities.platformName} against ${SITE}`);
  await wd('POST', `/session/${session}/url`, { url: `${SITE}/PCS_OBSERVATORY/experimental/formula-library/` });
  await waitFor("return document.querySelectorAll('#list article').length > 0", 'the list');
});
after(async () => { if (session) await wd('DELETE', `/session/${session}`).catch(() => {}); driver?.kill(); });

test('every entry is counted, and each mark shows as many as the data holds', async () => {
  assert.equal(await count(), E.length);
  for (const j of ['PASSED', 'EXAMPLES', 'OPEN', 'FAILED']) { await set('j', j); assert.equal(await count(), E.filter((x) => x.j === j).length, j); }
  await set('j', '');
});

test('search finds, a formula is typeset, and both languages work', async () => {
  await set('q', 'snell');
  assert.ok(await count() >= 1);
  assert.ok(await run("const m = document.querySelector('#list math'); return m && m.getBoundingClientRect().width > 20 && m.getBoundingClientRect().height > 8"), 'no typeset formula');
  await set('q', '');
  for (const lang of ['zh', 'en']) {
    await run("document.querySelector(`[data-lang=\"${arguments[0]}\"]`).click()", lang);
    assert.equal(/\p{Script=Han}/u.test(await run("return document.querySelector('h1').innerText + document.querySelector('#lede').innerText + document.querySelector('#marks').innerText")), lang === 'zh', lang);
  }
});

test('a link to one entry opens it, more can be shown, and nothing runs off the side', async () => {
  await run("location.hash = '#CF-ZETA-ZEROS-ON-LINE'");
  await waitFor("return document.getElementById('CF-ZETA-ZEROS-ON-LINE') !== null", 'the entry');
  assert.match(await run("return document.getElementById('CF-ZETA-ZEROS-ON-LINE').innerText"), /Examples agree/);
  await set('q', ''); await run("document.querySelector('#more').click()");
  assert.equal(await run("return document.querySelectorAll('#list article').length"), 200);
  for (const width of [1280, 520]) {
    await wd('POST', `/session/${session}/window/rect`, { width, height: 900 }); await sleep(300);
    assert.ok(await run('return document.documentElement.scrollWidth - document.documentElement.clientWidth <= 1'), `the page runs off the side at ${width}`);
  }
});

test('this browser gives the reference values for every formula that can be tried', async () => {
  await run(`window.tried = null; Promise.all([import('/PCS_OBSERVATORY/experimental/formula-library/calc.mjs?v=lib-2'), fetch('./data.json?v=lib-2').then((r) => r.json()), fetch('./calc-cases.json').then((r) => r.json())]).then(([{ work, attempt }, data, cases]) => {
    const wrong = []; let values = 0; let formulas = 0;
    for (const x of data.entries.filter((e) => e.q)) {
      formulas += 1;
      for (const [env, L, R] of cases[x.i]) for (const [tree, want] of [[x.q.L, L], [x.q.R, R]]) if (want !== null) { const [v, e] = work(tree, env); values += 1; if (!(Math.abs(v - want) <= Math.max(1e-11 * Math.abs(want), 4 * e))) wrong.push([x.i, v, want]); }
      const first = attempt(x.q, Object.fromEntries(Object.entries(x.q.d).map(([k, v]) => [k, String(v)]))); if (first.state !== (x.q.one ? 'VALUE' : 'FITS')) wrong.push([x.i, first.state]);
    }
    window.tried = { formulas, values, wrong };
  }).catch((error) => { window.tried = { error: String(error) }; });`);
  await waitFor('return window.tried !== null', 'the calculations'); const tried = await run('return window.tried');
  console.log(`# ${tried.formulas} formulas, ${tried.values} values`);
  assert.deepEqual(tried.wrong, [], JSON.stringify(tried).slice(0, 400)); assert.equal(tried.formulas, E.filter((x) => x.q).length); assert.ok(tried.values > 4000);
});

test('numbers can be put into a formula, and the English page shows no Chinese', async () => {
  await set('q', 'CF-DYN-KINETIC-FRICTION'); await run("document.querySelector('.try').open = true"); await waitFor("return document.querySelector('.try .answer') !== null", 'the inputs');
  const type = (i, v) => run("const e = document.querySelectorAll('.try input')[arguments[0]]; e.value = arguments[1]; e.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelector('.try .answer').textContent", i, v);
  await type(1, '10'); assert.match(await type(2, '0.3'), /= 3 N/); assert.match(await type(0, '3'), /These numbers fit/); assert.match(await type(0, '4'), /do not fit; they differ by 25%/);
  await set('q', ''); await run("for (const d of document.querySelectorAll('#list details')) d.open = true"); await sleep(500);
  assert.deepEqual((await run("return [...document.querySelectorAll('#list article')].map((e) => e.textContent)")).filter((t) => /\p{Script=Han}/u.test(t)).slice(0, 3), []);
});

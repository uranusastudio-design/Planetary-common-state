// How long Safari takes to show a text in the laboratory's input box, by the shape of the text.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [root, papers] = process.argv.slice(2);
const { startServer } = await import(pathToFileURL(`${root}/PCS_OBSERVATORY/experimental/mathematical-verification/test-support/chrome.mjs`));
const server = await startServer(root); const driver = spawn('/usr/bin/safaridriver', ['-p', '4567']);
await new Promise((r) => setTimeout(r, 2000));
const wd = async (method, path, body) => { const r = await (await fetch(`http://127.0.0.1:4567${path}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' } })).json(); if (r.value?.error) throw new Error(`${r.value.error}: ${r.value.message}`.slice(0, 200)); return r.value; };
const open = async () => { const { sessionId } = await wd('POST', '/session', { capabilities: {} }); await wd('POST', `/session/${sessionId}/timeouts`, { script: 60000, pageLoad: 60000 }); await wd('POST', `/session/${sessionId}/url`, { url: `${server.origin}/PCS_OBSERVATORY/experimental/mathematical-verification/` }); await new Promise((r) => setTimeout(r, 1500)); return sessionId; };
const element = 'element-6066-11e4-a52e-4f735466cecf';
try {
  const id0 = await open(); console.log(await wd('POST', `/session/${id0}/execute/sync`, { script: 'return navigator.userAgent', args: [] })); await wd('DELETE', `/session/${id0}`);
  for (const [what, shape, n, wrap] of [['one word', 'word', 100000, 0], ['one word', 'word', 400000, 0], ['one word', 'word', 1000000, 0], ['one word, wrap off', 'word', 1000000, 1], ['lines of 80', 'lines', 1000000, 0], ['lines of 80', 'lines', 4000000, 0], ['lines of 80, wrap off', 'lines', 4000000, 1]]) {
    const id = await open();
    try { console.log(what, n, await wd('POST', `/session/${id}/execute/sync`, { args: [shape, n, wrap], script: `const [shape, n, wrap] = arguments; const box = document.querySelector('#input'); if (wrap) box.wrap = 'off';
      const text = shape === 'word' ? 'x'.repeat(n) : ('x '.repeat(39) + 'x\\n').repeat(n / 80); const t = performance.now(); box.value = text; const set = performance.now(); void box.scrollHeight; return 'set ' + Math.round(set - t) + ' ms, layout ' + Math.round(performance.now() - set) + ' ms'` })); } catch (e) { console.log(what, n, 'FAILED', e.message); }
    await wd('DELETE', `/session/${id}`).catch(() => {});
  }
  for (const f of ['erh.tex', 'grh.tex', 'bsd.tex']) {
    const id = await open();
    try { const box = (await wd('POST', `/session/${id}/element`, { using: 'css selector', value: '#file' }))[element]; const t = Date.now();
      await wd('POST', `/session/${id}/element/${box}/value`, { text: `${papers}/${f}` });
      let state = ''; while (!state && Date.now() - t < 90000) { state = await wd('POST', `/session/${id}/execute/sync`, { script: "return document.querySelector('#import-state').textContent", args: [] }); if (!state) await new Promise((r) => setTimeout(r, 100)); }
      console.log('real paper', f, readFileSync(`${papers}/${f}`).length, 'bytes:', state || 'NO ANSWER', Date.now() - t, 'ms'); } catch (e) { console.log('real paper', f, 'FAILED', e.message); }
    await wd('DELETE', `/session/${id}`).catch(() => {});
  }
} finally { driver.kill(); process.exit(0); }

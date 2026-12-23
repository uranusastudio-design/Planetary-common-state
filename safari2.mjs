// What happens in Safari when a file is given to the laboratory's file input.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const [root, papers] = process.argv.slice(2);
const { startServer } = await import(pathToFileURL(`${root}/PCS_OBSERVATORY/experimental/mathematical-verification/test-support/chrome.mjs`));
const server = await startServer(root); const driver = spawn('/usr/bin/safaridriver', ['-p', '4567']);
await new Promise((r) => setTimeout(r, 2000));
const wd = async (method, path, body) => { const r = await (await fetch(`http://127.0.0.1:4567${path}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' } })).json(); if (r.value?.error) throw new Error(`${r.value.error}: ${r.value.message}`.slice(0, 200)); return r.value; };
const E = 'element-6066-11e4-a52e-4f735466cecf'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const small = '\\begin{lemma}A\\end{lemma}\n';
const places = { temp: process.env.RUNNER_TEMP, tmpdir: tmpdir(), slashTmp: '/tmp', home: homedir(), downloads: `${homedir()}/Downloads` };
const files = []; for (const [name, dir] of Object.entries(places)) { mkdirSync(`${dir}/pcs-x`, { recursive: true }); writeFileSync(`${dir}/pcs-x/small.tex`, small); files.push([`${name} small`, `${dir}/pcs-x/small.tex`]); }
for (const p of ['erh.tex', 'grh.tex', 'bsd.tex']) { copyFileSync(`${papers}/${p}`, `${places.downloads}/pcs-x/${p}`); files.push([`downloads ${p}`, `${places.downloads}/pcs-x/${p}`]); }
try {
  for (const [what, path] of files) {
    const { sessionId } = await wd('POST', '/session', { capabilities: {} }); const s = (m, p, b) => wd(m, `/session/${sessionId}${p}`, b); const run = (script, ...args) => s('POST', '/execute/sync', { script, args });
    try {
      await s('POST', '/url', { url: `${server.origin}/PCS_OBSERVATORY/experimental/mathematical-verification/` }); await sleep(1500);
      await run("window.__log = []; const box = document.querySelector('#file'); for (const e of ['input', 'change']) box.addEventListener(e, () => { __log.push(e + ' files=' + box.files.length); const f = box.files[0]; if (f && e === 'change') { const r = new FileReader(); r.onload = () => __log.push('own reader: ' + r.result.length + ' characters'); r.onerror = () => __log.push('own reader FAILED: ' + r.error.name + ': ' + r.error.message); r.readAsText(f); } }, true); window.addEventListener('error', (e) => __log.push('error ' + e.message))");
      const t = Date.now(); await s('POST', `/element/${(await s('POST', '/element', { using: 'css selector', value: '#file' }))[E]}/value`, { text: path }); const given = Date.now() - t;
      let state = ''; for (let i = 0; i < 40 && !state; i += 1) { state = await run("return document.querySelector('#import-state').textContent"); if (!state) await sleep(250); }
      const seen = await run("const b = document.querySelector('#file'); return { files: b.files.length, size: b.files[0]?.size ?? null, log: __log, box: document.querySelector('#input').value.length }");
      console.log('SEEN', what, '| page says:', state || 'NOTHING', '| given', given, 'ms, answered', Date.now() - t, 'ms |', JSON.stringify(seen));
    } catch (e) { console.log('SEEN', what, 'FAILED', e.message); }
    await wd('DELETE', `/session/${sessionId}`).catch(() => {});
  }
} finally { driver.kill(); process.exit(0); }

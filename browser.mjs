// The live Kakeya page in Firefox and Safari through their own WebDriver.
import { after, before, test } from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process';
const { DRIVER, SITE } = process.env; const base = 'http://127.0.0.1:4555'; const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); }); let driver; let s;
const wd = async (method, path, body) => { const r = await fetch(base + path, { method, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined, headers: { 'content-type': 'application/json' } }); const { value } = await r.json(); if (value?.error) throw new Error(`${path}: ${value.error}: ${value.message}`); return value; };
const run = (script, ...args) => wd('POST', `/session/${s}/execute/sync`, { script, args }); const go = (q) => wd('POST', `/session/${s}/url`, { url: `${SITE}/PCS_OBSERVATORY/${q}` });
const until = async (script, what) => { for (let i = 0; i < 400; i += 1) { if (await run(script)) return; await sleep(50); } throw new Error(`TIMED_OUT ${what}`); };
const pick = (way, u) => run("document.querySelector('input[value=' + arguments[0] + ']').click(); const t = document.getElementById('turn'); t.value = arguments[1]; t.dispatchEvent(new Event('input')); return ['deg', 'swept', 'whole'].map((i) => document.getElementById(i).textContent)", way, u);
const lit = () => run("const c = document.getElementById('needle'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n += 1; const k = c.width / 2.36; return n / (k * k)");
before(async () => {
  driver = spawn(DRIVER, ['--port', '4555'], { stdio: 'ignore' }); for (let i = 0; ; i += 1) { try { await fetch(`${base}/status`); break; } catch (e) { if (i > 200) throw e; await sleep(50); } }
  const made = await wd('POST', '/session', { capabilities: { alwaysMatch: /safari/.test(DRIVER) ? { browserName: 'safari' } : { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'] } } } }); s = made.sessionId; console.log(`# ${made.capabilities.browserName} ${made.capabilities.browserVersion} on ${made.capabilities.platformName}`);
  await go('experimental/kakeya/?lang=zh'); await until("return document.querySelectorAll('.way').length === 4", 'the page');
});
after(async () => { if (s) await wd('DELETE', `/session/${s}`).catch(() => {}); driver?.kill(); });
test('the four ways show their numbers, and the picture covers as much as the number says', async () => {
  for (const [way, swept, whole] of [['end', '1.571', '1.571'], ['middle', '0.785', '0.785'], ['corners', '1.571', '0.577'], ['deltoid', '1.178', '0.393']]) {
    assert.deepEqual(await pick(way, 1), ['180°', swept, whole], way); const got = await lit(); console.log(`#   ${way}: drawn ${got.toFixed(3)}, number ${whole}`); assert.ok(got > Number(whole) - 0.01 && got < Number(whole) + 0.06, `${way} ${got}`);
  }
});
test('it turns by itself when asked', async () => { await run("document.querySelector('input[value=middle]').click(); const b = document.getElementById('play'); if (document.getElementById('deg').textContent === '180°') b.click()"); await until("return document.getElementById('deg').textContent === '180°'", 'half a turn'); });
test('both languages, nothing off the side, the references are there', async () => {
  for (const l of ['zh', 'en']) { await run("document.querySelector('[data-lang=' + arguments[0] + ']').click()", l); const text = await run("return document.querySelector('main').innerText"); assert.equal(/王虹/.test(text), l === 'zh'); assert.match(text, /Joshua Zahl/); assert.match(text, /arXiv:2502\.17655/); assert.equal(/\p{Script=Han}/u.test(text), l === 'zh', l); }
  for (const w of [400, 1280]) { await wd('POST', `/session/${s}/window/rect`, { width: w, height: 900 }).catch(() => {}); assert.ok(await run('return document.documentElement.scrollWidth <= innerWidth + 1'), `${w}`); }
});
test('the way in from the observatory', async () => { await go(''); await until("return !!document.querySelector('[data-kakeya-entry]')", 'the link'); assert.match(await run("return document.querySelector('[data-kakeya-entry]').href"), /\/PCS_OBSERVATORY\/experimental\/kakeya\/$/); });
test('the three drawings of the pencil lead are shown, and the circle is turning', async () => {
  await go('experimental/kakeya/?lang=zh'); await until("return document.querySelectorAll('.way').length === 4", 'the page');
  for (const l of ['en', 'zh']) {
    await run("document.querySelector('[data-lang=' + arguments[0] + ']').click()", l);
    const seen = await run("return [...document.querySelectorAll('.lead')].filter((e) => e.getClientRects().length).map((f) => [...f.querySelectorAll('svg')].map((g) => Math.round(g.getBoundingClientRect().width)))");
    assert.equal(seen.length, 1, l); assert.equal(seen[0].length, 3, l); assert.ok(seen[0].every((w) => w >= 90), `${l} ${seen[0]}`); console.log(`#   ${l}: drawings ${seen[0].join(', ')} px wide`);
  }
  const turn = "const e = [...document.querySelectorAll('.spin')].find((x) => x.getClientRects().length); return getComputedStyle(e).transform"; const still = await run("return matchMedia('(prefers-reduced-motion: reduce)').matches"); const a = await run(turn); await sleep(700); const b = await run(turn); console.log(`#   less motion asked for: ${still}; ${a} -> ${b}`); assert.equal(a !== b, !still);
  const c = await run("const s = [...document.querySelectorAll('.lead')].find((e) => e.getClientRects().length); const p = s.querySelector('.pin').getBoundingClientRect(); const w = s.querySelector('.swept').getBoundingClientRect(); return [p.x + p.width / 2 - w.x - w.width / 2, w.bottom - p.y - p.height / 2]"); assert.ok(Math.abs(c[0]) < 2 && Math.abs(c[1]) < 2, `${c}`);
});
test('the leads add up to a ball, the ball stands still and the end circles spin', async () => {
  await go('experimental/kakeya/?lang=zh'); await until("return document.querySelectorAll('.way').length === 4", 'the page'); const still = await run("return matchMedia('(prefers-reduced-motion: reduce)').matches");
  for (const l of ['zh', 'en']) {
    await run("document.querySelector('[data-lang=' + arguments[0] + ']').click(); window.f = [...document.querySelectorAll('figure.ball')].find((e) => e.getClientRects().length); f.scrollIntoView({ block: 'center' })", l); await sleep(400);
    if (l === 'zh') { const first = await run("return f.querySelector('.count').textContent"); if (still) assert.equal(first, '10,000 根，球填滿 100%'); else await until("return +f.querySelector('input').value >= 2", 'leads to be added'); }
    const set = (k) => run("const r = f.querySelector('input'); r.value = arguments[0]; r.dispatchEvent(new Event('input')); const c = f.querySelector('canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; let h = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 40) n += 1; h = (h * 31 + d[i]) >>> 0; } const R = Math.min(c.width, c.height) * 0.47; return [f.querySelector('.count').textContent, n / (Math.PI * R * R), h]", String(k));
    const few = await set(3); const full = await set(22); console.log(`#   ${l}: ${few[0]} (disc ${few[1].toFixed(2)}); ${full[0]} (disc ${full[1].toFixed(2)})`);
    assert.equal(full[0], l === 'zh' ? '10,000 根，球填滿 100%' : '10,000 leads, 100% of the ball filled'); assert.ok(few[1] < 0.15 && full[1] > 0.97 && full[1] < 1.03, `${few[1]} ${full[1]}`);
    await sleep(500); const later = await run("const c = f.querySelector('canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i]) >>> 0; return h"); assert.equal(later !== full[2], !still, `${l} spinning, less motion ${still}`);
  }
  console.log(`#   less motion asked for: ${still}`);
});

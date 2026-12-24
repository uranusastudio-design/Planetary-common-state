/* A real browser for the tests, with no package to install.
 *
 * G-REL-01: the public page was dead in every browser for 32 commits while the
 * suite reported 440 of 440, because every test ran in Node, where `node:crypto`
 * and `Buffer` exist. This drives an installed Chrome over the DevTools
 * Protocol. Clicks and typing are dispatched as input events, not called on the
 * DOM, so a control nobody can reach does not pass.
 *
 * It starts its own headless process with its own temporary profile. It never
 * attaches to a browser the person already has open.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';

const CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

/** MVL_BROWSER names an executable, or is `skip` to opt out knowingly. */
export function findBrowser(env = process.env) {
  if (env.MVL_BROWSER) return env.MVL_BROWSER;
  return CANDIDATES.find((path) => existsSync(path)) ?? null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8',
};

/** Static files from `root`. `overlay` maps a path to a function of its text,
 *  so a negative control can serve a broken module without writing one. */
export async function startServer(root, { overlay = {} } = {}) {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    let file = normalize(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { response.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); return; }
    let body = readFileSync(file);
    if (overlay[path]) body = Buffer.from(overlay[path](body.toString('utf8')), 'utf8');
    response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }),
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function launchBrowser(executable) {
  const profile = mkdtempSync(join(tmpdir(), 'pcs-mvl-chrome-'));
  const child = spawn(executable, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  const endpoint = await new Promise((resolve, reject) => {
    let text = '';
    const timer = setTimeout(() => reject(new Error(`BROWSER_DID_NOT_START: ${text.trim().slice(0, 600)}`)), 30_000);
    child.stderr.on('data', (chunk) => {
      text += chunk;
      const match = text.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('exit', (code, signal) => { clearTimeout(timer); reject(new Error(`BROWSER_EXITED ${code ?? signal}: ${text.trim().slice(0, 600)}`)); });
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('NO_DEVTOOLS_SOCKET')); });
  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();
  // What the browser itself says about its downloads. The folder cannot be asked:
  // Chrome puts an empty file under the final name there before the full one.
  const downloadsSeen = new Map();
  listeners.set(undefined, ({ method, params }) => {
    if (method === 'Browser.downloadWillBegin') downloadsSeen.set(params.guid, { frame: params.frameId, name: params.suggestedFilename, state: 'inProgress' });
    if (method === 'Browser.downloadProgress' && downloadsSeen.has(params.guid)) downloadsSeen.get(params.guid).state = params.state;
  });
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const asked = pending.get(message.id);
      if (!asked) return; // already given up on
      const { resolve, reject, method } = asked;
      pending.delete(message.id);
      if (message.error) reject(new Error(`${method}: ${message.error.message}`)); else resolve(message.result);
    } else listeners.get(message.sessionId)?.(message);
  };
  // A browser that dies answers nothing. Without this the caller waited forever,
  // which is how a run on a machine out of memory hung instead of failing.
  let dead = null;
  const died = (why) => {
    dead ??= new Error(`BROWSER_DIED: ${why}`);
    for (const { reject } of pending.values()) reject(dead);
    pending.clear();
  };
  child.once('exit', (code, signal) => died(signal ?? `exit code ${code}`));
  socket.onclose = () => died('its connection closed');
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (dead) { reject(dead); return; }
    const id = ++nextId;
    pending.set(id, { resolve, reject, method });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const version = (await send('Browser.getVersion')).product;

  async function newPage({ width = 1280, height = 900, mobile = false, downloads = null } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const cdp = (method, params) => send(method, params, sessionId);
    const problems = [];
    const requests = [];
    listeners.set(sessionId, ({ method, params }) => {
      if (method === 'Runtime.exceptionThrown') problems.push(`exception: ${params.exceptionDetails.exception?.description ?? params.exceptionDetails.text}`);
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') problems.push(`console.error: ${params.args.map((a) => a.value ?? a.description).join(' ')}`);
      if (method === 'Log.entryAdded' && params.entry.level === 'error') problems.push(`log: ${params.entry.text}${params.entry.url ? ` [${params.entry.url}]` : ''}`);
      if (method === 'Network.requestWillBeSent') requests.push({ id: params.requestId, url: params.request.url, method: params.request.method, status: null });
      if (method === 'Network.responseReceived') {
        const request = requests.findLast((r) => r.id === params.requestId);
        if (request) Object.assign(request, { status: params.response.status, mime: params.response.mimeType });
      }
      if (method === 'Network.loadingFailed') problems.push(`load failed: ${requests.findLast((r) => r.id === params.requestId)?.url ?? '?'} ${params.errorText}`);
    });
    await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable', 'DOM.enable'].map((m) => cdp(m)));
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 3 : 1, mobile });
    if (mobile) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    if (downloads) await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads, browserContextId, eventsEnabled: true });

    const page = {
      problems, requests, cdp,
      /** The downloads this page has started, with the state the browser gives. */
      downloads: () => [...downloadsSeen.values()].filter((d) => d.frame === targetId).map(({ name, state }) => ({ name, state })),
      async downloaded(name, timeout = 30_000) {
        const deadline = Date.now() + timeout;
        for (;;) {
          const state = page.downloads().findLast((d) => d.name === name)?.state;
          if (state === 'completed') return;
          if (state === 'canceled' || Date.now() > deadline) throw new Error(`DOWNLOAD ${name}: ${state ?? 'never started'}`);
          await sleep(25);
        }
      },
      async evaluate(expression) {
        const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(`IN_PAGE: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
        return result.value;
      },
      async waitFor(expression, what = expression, timeout = 10_000) {
        const deadline = Date.now() + timeout;
        for (;;) {
          const value = await page.evaluate(expression);
          if (value) return value;
          if (Date.now() > deadline) throw new Error(`TIMED_OUT waiting for ${what}`);
          await sleep(25);
        }
      },
      async goto(url) {
        await cdp('Page.navigate', { url });
        await page.waitFor(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`, `load of ${url}`, 30_000);
        await sleep(150); // module evaluation and its console output follow `load`
      },
      /** A real pointer at the middle of the element, refused if something covers it. */
      async click(selector) {
        const box = await page.evaluate(`(() => {
          const node = document.querySelector(${JSON.stringify(selector)});
          if (!node) return null;
          node.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
          const hit = document.elementFromPoint(x, y);
          return { x, y, reachable: Boolean(hit && (node === hit || node.contains(hit))) };
        })()`);
        if (!box) throw new Error(`NO_SUCH_ELEMENT ${selector}`);
        if (!box.reachable) throw new Error(`NOT_CLICKABLE ${selector}`);
        const at = { x: box.x, y: box.y, button: 'left', clickCount: 1 };
        await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...at });
        await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at });
      },
      /** Replace a field's contents by selecting it and typing. */
      async fill(selector, text) {
        await page.click(selector);
        await page.evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`);
        if (text) await cdp('Input.insertText', { text });
        else await page.evaluate(`document.execCommand('delete')`);
      },
      async setFile(selector, path) {
        const { root } = await cdp('DOM.getDocument');
        const { nodeId } = await cdp('DOM.querySelector', { nodeId: root.nodeId, selector });
        await cdp('DOM.setFileInputFiles', { nodeId, files: [path] });
      },
      text: (selector) => page.evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? null`),
      async screenshot() {
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
        return Buffer.from(data, 'base64');
      },
      close: () => send('Target.disposeBrowserContext', { browserContextId }),
    };
    return page;
  }

  return {
    version, newPage, pid: child.pid,
    async close() {
      const over = () => child.exitCode !== null || child.signalCode !== null;
      const gone = over() ? null : new Promise((resolve) => child.once('exit', resolve));
      await send('Browser.close').catch(() => {});
      await Promise.race([gone, sleep(5000)]);
      if (!over()) child.kill('SIGKILL');
      child.stderr.destroy(); // Chrome may start Google's updater, which would keep this pipe, and the test, open
      socket.close();
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}

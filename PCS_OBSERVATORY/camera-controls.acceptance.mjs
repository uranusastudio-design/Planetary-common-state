import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.CDP_PORT || 18801);
const testUrl = process.env.PCS_TEST_URL || "http://127.0.0.1:18765/PCS_OBSERVATORY/?camera-controls-qa=1";
const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(testUrl)}`, { method: "PUT" }).then((response) => response.json());
if (!target?.webSocketDebuggerUrl) throw new Error("Browser page target unavailable");

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let sequence = 0;
const pending = new Map();
const errors = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const promise = pending.get(message.id);
    pending.delete(message.id);
    return message.error ? promise.reject(new Error(message.error.message)) : promise.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const response = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
  return response.result.value;
};
const waitFor = async (expression) => {
  const started = Date.now();
  while (Date.now() - started < 20000) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out: ${expression}`);
};

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Storage.clearDataForOrigin", { origin: new URL(testUrl).origin, storageTypes: "indexeddb,cache_storage,service_workers,local_storage" });
const qaUrl = new URL(target.url);
qaUrl.searchParams.set("qa", String(Date.now()));
await send("Page.navigate", { url: qaUrl.href });
await waitFor("document.readyState !== 'loading' && document.querySelectorAll('.pcs-gms-camera-pad').length === 2 && window.PCSGenericModelSpace");
await evaluate(`
  document.querySelector('#intro-enter')?.click();
  window.PCSGenericModelSpace?.applyProductionState(null);
  window.PCSGenericModelSpace?.loadProfile('kakeya-5d-residual');
  window.PCSGenericModelSpace?.loadProfile('kakeya-rain-field-v1');
  document.querySelector('#pcs-gms-shell')?.scrollIntoView({block:'center'});
`);
await waitFor("!document.querySelector('#pcs-gms-math-panel .pcs-gms-camera-pad').hidden");

const before = await evaluate("document.querySelector('#pcs-gms-canvas').toDataURL()");
await evaluate("document.querySelector('#pcs-gms-math-panel [data-gms-action=orbit-left]').click(); document.querySelector('#pcs-gms-math-panel [data-gms-action=zoom-in]').click()");
await new Promise((resolve) => setTimeout(resolve, 250));
const after = await evaluate("document.querySelector('#pcs-gms-canvas').toDataURL()");
const ui = await evaluate(`(() => {
  const pad = document.querySelector('#pcs-gms-math-panel .pcs-gms-camera-pad');
  const actions = [...pad.querySelectorAll('button')].map((button) => button.dataset.gmsAction);
  const primary = document.querySelector('[data-mapping-camera-action]')?.closest('.pcs-gms-camera-pad');
  const primaryViewport = primary?.closest('.mapping-viewport').getBoundingClientRect();
  const primaryRect = primary.getBoundingClientRect();
  const secondaryViewport = document.querySelector('.pcs-gms-canvas-wrap').getBoundingClientRect();
  const secondaryRect = pad.getBoundingClientRect();
  return {
    actions,
    hidden: pad.hidden,
    pads: document.querySelectorAll('.pcs-gms-camera-pad').length,
    primaryRightGap: Math.round(primaryViewport.right - primaryRect.right),
    secondaryRightGap: Math.round(secondaryViewport.right - secondaryRect.right),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
  };
})()`);
if (before === after) throw new Error("Canvas did not change after orbit and zoom controls");
if (ui.hidden || ui.actions.length !== 7 || ui.pads !== 2 || ui.primaryRightGap > 20 || ui.secondaryRightGap > 20 || ui.overflow) throw new Error(`Camera control UI invalid: ${JSON.stringify(ui)}`);

const output = path.join(process.cwd(), "PCS_OBSERVATORY/test-results/camera-controls");
fs.mkdirSync(output, { recursive: true });
const screenshot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(output, "camera-controls-desktop.png"), Buffer.from(screenshot.data, "base64"));
await evaluate("document.querySelector('.model-mapping-panel')?.scrollIntoView({block:'center'})");
await new Promise((resolve) => setTimeout(resolve, 200));
const primaryScreenshot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(output, "camera-controls-primary.png"), Buffer.from(primaryScreenshot.data, "base64"));
console.log(JSON.stringify({ pass: true, ui, canvasChanged: true, errors, screenshot: path.join(output, "camera-controls-desktop.png") }, null, 2));
socket.close();

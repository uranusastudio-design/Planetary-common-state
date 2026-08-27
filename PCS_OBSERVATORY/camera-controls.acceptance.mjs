import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.CDP_PORT || 18801);
const targets = await fetch(`http://127.0.0.1:${port}/json`).then((response) => response.json());
const target = targets.find((item) => item.type === "page");
if (!target) throw new Error("Browser page target unavailable");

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
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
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
await send("Page.reload", { ignoreCache: true });
await waitFor("document.readyState === 'complete' && document.querySelector('.pcs-gms-camera-pad')");
await evaluate("document.querySelector('#intro-enter')?.click(); document.querySelector('#pcs-gms-shell')?.scrollIntoView({block:'center'})");
await waitFor("!document.querySelector('.pcs-gms-camera-pad').hidden");

const before = await evaluate("document.querySelector('#pcs-gms-canvas').toDataURL()");
await evaluate("document.querySelector('[data-gms-action=orbit-left]').click(); document.querySelector('[data-gms-action=zoom-in]').click()");
await new Promise((resolve) => setTimeout(resolve, 250));
const after = await evaluate("document.querySelector('#pcs-gms-canvas').toDataURL()");
const ui = await evaluate(`(() => {
  const pad = document.querySelector('.pcs-gms-camera-pad');
  const actions = [...pad.querySelectorAll('button')].map((button) => button.dataset.gmsAction);
  return { actions, hidden: pad.hidden, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
})()`);
if (before === after) throw new Error("Canvas did not change after orbit and zoom controls");
if (ui.hidden || ui.actions.length !== 7 || ui.overflow) throw new Error(`Camera control UI invalid: ${JSON.stringify(ui)}`);

const output = path.join(process.cwd(), "PCS_OBSERVATORY/test-results/camera-controls");
fs.mkdirSync(output, { recursive: true });
const screenshot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync(path.join(output, "camera-controls-desktop.png"), Buffer.from(screenshot.data, "base64"));
console.log(JSON.stringify({ pass: true, ui, canvasChanged: true, errors, screenshot: path.join(output, "camera-controls-desktop.png") }, null, 2));
socket.close();

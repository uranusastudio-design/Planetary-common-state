const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pages = await (await fetch("http://127.0.0.1:9222/json")).json();
const page = pages.find((item) => item.type === "page" && item.url.includes("127.0.0.1:4173"));
if (!page) throw new Error("Local PCS Observatory page is not open on port 4173.");
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let requestId = 0;
const pending = new Map();
const runtimeExceptions = [];
const consoleErrors = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); return; }
  if (message.method === "Runtime.exceptionThrown") runtimeExceptions.push(message.params.exceptionDetails.text);
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || "").join(" "));
};
const call = (method, params = {}) => new Promise((resolve) => { const id = ++requestId; pending.set(id, resolve); socket.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const message = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (message.result.exceptionDetails) throw new Error(message.result.exceptionDetails.exception?.description || message.result.exceptionDetails.text);
  return message.result.result.value;
};
await call("Runtime.enable");
await call("Page.enable");
await call("Page.navigate", { url: "http://127.0.0.1:4173/PCS_OBSERVATORY/?backend=production" });
await sleep(10000);
await evaluate("(async()=>{const [layers,aviation,maritime]=await Promise.all(['/api/layers','/api/aviation','/api/maritime'].map(path=>fetch(WEATHER_PROXY_BASE+path).then(r=>r.json())));latestAviationSnapshot=aviation;latestMaritimeSnapshot=maritime;renderPcsLayers(layers);renderTransportObservationLists(aviation,maritime);return true})()");
await sleep(1000);
const stateExpression = `(()=>{const info=id=>{const e=document.querySelector('[data-pcs-layer-entry="'+id+'"]');const c=e?.querySelector('[data-pcs-layer]');return {exists:!!e,disabled:c?.disabled,checked:c?.checked,status:e?.querySelector('[data-pcs-provider-status]')?.textContent,text:e?.textContent?.replace(/\\s+/g,' ').trim()}};return JSON.stringify({aviation:info('aviation'),shipping:info('shipping'),satellite:info('satellite-observations'),seaLevel:info('sea-level'),entities:cesiumViewer.entities.values.length,active:[...activeEarthLayers.keys()]})})()`;
const before = JSON.parse(await evaluate(stateExpression));
if (!before.aviation.exists) {
  console.log(JSON.stringify({ before, runtimeExceptions, consoleErrors }, null, 2));
  socket.close();
  throw new Error("Aviation capability entry was not rendered.");
}
const toggle = async (delay) => JSON.parse(await evaluate(`(async()=>{const c=document.querySelector('[data-pcs-layer-entry="aviation"] [data-pcs-layer]');c.click();await new Promise(r=>setTimeout(r,${delay}));return JSON.stringify({checked:c.checked,active:activeEarthLayers.has('aviation'),points:activeEarthLayers.get('aviation')?.primitiveCollection?.length||0,entities:cesiumViewer.entities.values.length})})()`));
const on = await toggle(1200);
const off = await toggle(500);
const restored = await toggle(1200);
const after = JSON.parse(await evaluate(stateExpression));
console.log(JSON.stringify({ before, on, off, restored, after, runtimeExceptions, consoleErrors }, null, 2));
socket.close();

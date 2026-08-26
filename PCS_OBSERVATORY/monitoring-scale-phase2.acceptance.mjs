import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 18800);
const baseUrl = process.env.PCS_TEST_URL || "http://127.0.0.1:8787/PCS_OBSERVATORY/?phase2-acceptance";
const outputDir = process.env.PCS_SCREENSHOT_DIR || path.join(process.cwd(), "PCS_OBSERVATORY", "test-results", "monitoring-scale-phase2");
fs.mkdirSync(outputDir, { recursive: true });

const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(baseUrl)}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
let sequence = 0;
const pending = new Map();
const runtimeErrors = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const task = pending.get(message.id); pending.delete(message.id);
    return message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") runtimeErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const waitFor = async (expression, timeout = 60000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timeout: ${expression}`);
};
const assert = (value, message) => { if (!value) throw new Error(message); };
const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
async function screenshot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(path.join(outputDir, name), Buffer.from(result.data, "base64"));
}

await Promise.all([send("Runtime.enable"), send("Page.enable")]);
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await waitFor("window.PCSGeography && window.PCSEarthViewerAudit && document.querySelector('.cesium-widget canvas')");
await click("#intro-enter");
await waitFor("!document.body.classList.contains('intro-active')");
await evaluate("document.querySelector('.observatory-mode-panel').scrollIntoView({block:'center'})");

assert((await evaluate("PCSEarthViewerAudit.state().viewerCount")) === 1, "one Cesium Viewer");
assert((await evaluate("pcsGeoState.scale")) === "planet", "Planet initial state");

await click('[data-observatory-mode="continent"]');
await evaluate("document.querySelector('#pcs-continent-select').value='asia';document.querySelector('#pcs-continent-select').dispatchEvent(new Event('change',{bubbles:true}))");
assert((await evaluate("pcsGeoState.scale==='continent' && pcsGeoState.continent.id==='asia' && document.querySelector('#pcs-context-region').textContent==='Asia'")), "Asia selection synchronized");

await click('[data-observatory-mode="country"]');
await evaluate("document.querySelector('#pcs-country-select').value='taiwan';document.querySelector('#pcs-country-select').dispatchEvent(new Event('change',{bubbles:true}))");
assert((await evaluate("pcsGeoState.scale==='country' && pcsGeoState.country.iso2==='TW' && document.querySelector('#pcs-context-region').textContent===pcsGeoState.label")), "Taiwan selection synchronized");

await click('[data-observatory-mode="city"]');
await evaluate("[...document.querySelectorAll('.city-result-item')].find(e=>e.textContent.startsWith('Taipei,'))?.click()");
assert((await evaluate("pcsGeoState.scale==='city' && pcsGeoState.city.name==='Taipei' && pcsGeoState.bounds.n < 26")), "Taipei uses city-scale state");

await click('.geo-breadcrumb-btn[data-geo-level="country"][data-geo-id="taiwan"]');
assert((await evaluate("pcsGeoState.scale==='country' && pcsGeoState.country.id==='taiwan'")), "Taiwan breadcrumb");
await click('.geo-breadcrumb-btn[data-geo-level="continent"][data-geo-id="asia"]');
assert((await evaluate("pcsGeoState.scale==='continent' && pcsGeoState.continent.id==='asia'")), "Asia breadcrumb");
await click('.geo-breadcrumb-btn[data-geo-level="planet"]');
assert((await evaluate("pcsGeoState.scale==='planet' && pcsGeoState.label==='Earth'")), "Earth breadcrumb");

await click('[data-observatory-mode="country"]');
for (const id of ["taiwan", "japan", "korea"]) await evaluate(`document.querySelector('#pcs-country-select').value=${JSON.stringify(id)};document.querySelector('#pcs-country-select').dispatchEvent(new Event('change',{bubbles:true}))`);
assert((await evaluate("pcsGeoState.country.id==='korea' && _pcsRegionConfig.korea.id===document.querySelector('#region-selector').value")), "rapid selection finishes at Korea");

await click('[data-observatory-mode="satellite-view"]');
assert((await evaluate("pcsGeoState.scale==='satellite-view' && document.querySelectorAll('.satellite-source-row').length===5")), "Satellite View lists EO sources");
assert((await evaluate("document.querySelector('#pcs-geographic-controls').textContent.includes('VISUALIZATION NOT AVAILABLE') && document.querySelector('#pcs-geographic-controls').textContent.includes('Earth Observation / Remote Sensing')")), "honest EO status and separation");
await screenshot("desktop-1920x1080.png");

await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await evaluate("document.querySelector('.observatory-mode-panel').scrollIntoView({block:'start'});window.dispatchEvent(new Event('resize'))");
await screenshot("desktop-1440x900.png");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await evaluate("document.querySelector('.observatory-mode-panel').scrollIntoView({block:'start'});window.dispatchEvent(new Event('resize'))");
await screenshot("mobile-390x844.png");
const mobile = await evaluate("({overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth, panel:(()=>{const r=document.querySelector('.observatory-mode-panel').getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}})(),buttons:[...document.querySelectorAll('#monitoring-scale-controls button')].every(b=>b.offsetWidth>0&&b.offsetHeight>0)})");
assert(!mobile.overflow && mobile.buttons && mobile.panel.left >= 0 && mobile.panel.right <= 390.5, "390x844 responsive controls and panel");

const integrity = await evaluate("({viewerCount:PCSEarthViewerAudit.state().viewerCount,lt:document.querySelector('#pipeline-lt').textContent,residual:document.querySelector('#pcs-sel-residual').textContent,body:document.body.innerText})");
assert(integrity.viewerCount === 1 && integrity.lt === "UNAVAILABLE", "scientific gate and one Viewer");
assert(!/collapse probability|danger %|regional L\(t\)/i.test(integrity.body), "no fake regional science");
assert(runtimeErrors.length === 0, `runtime errors: ${runtimeErrors.join(" | ")}`);

console.log(JSON.stringify({ pass: 15, fail: 0, runtimeErrors, outputDir, mobile }, null, 2));
socket.close();

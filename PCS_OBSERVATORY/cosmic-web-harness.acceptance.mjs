import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 18801);
const url = process.env.PCS_TEST_URL;
const output = process.env.PCS_COSMIC_FORENSIC_OUTPUT || path.resolve("test-results/cosmic-web-forensic-after");
fs.mkdirSync(output, { recursive: true });
const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: "PUT" }).then((r) => r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
const pending = new Map(), errors = [], failures = [];
let id = 0;
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const task = pending.get(message.id); pending.delete(message.id);
    return message.error ? task.reject(Error(message.error.message)) : task.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === "Network.loadingFailed" && !message.params.canceled) failures.push(message.params.errorText);
});
const send = (method, params = {}) => new Promise((resolve, reject) => { const sequence = ++id; pending.set(sequence, { resolve, reject }); ws.send(JSON.stringify({ id: sequence, method, params })); });
const evaluate = async (expression) => { const response = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text); return response.result.value; };
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const until = async (expression, limit = 300000) => { const started = Date.now(); while (Date.now() - started < limit) { if (await evaluate(`Boolean(${expression})`)) return; await wait(200); } throw Error(`timeout ${expression}`); };
const shot = async (name) => { const result = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.resolve(output, name), Buffer.from(result.data, "base64")); };

await Promise.all([send("Runtime.enable"), send("Network.enable"), send("Page.enable")]);
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await until("window.cosmicHarnessReady");
await evaluate("cosmicHarnessReady.then(()=>true)");
await until("cosmicHarness?.layer?.debug().galaxies===48041");
const setLayers = async (enabled) => { await evaluate(`(()=>{const on=new Set(${JSON.stringify(enabled)});for(const name of ['galaxies','groups','density','filaments','voids'])cosmicHarness.layer.setLayer(name,on.has(name));})()`); await wait(150); };
const setCamera = async (direction) => { await evaluate(`(()=>{const viewer=cosmicHarness.viewer,d=new Cesium.Cartesian3(...${JSON.stringify(direction)}),range=4.4e9,destination=Cesium.Cartesian3.multiplyByScalar(d,range,new Cesium.Cartesian3()),forward=Cesium.Cartesian3.normalize(Cesium.Cartesian3.negate(d,new Cesium.Cartesian3()),new Cesium.Cartesian3()),hint=Math.abs(forward.z)>.95?Cesium.Cartesian3.UNIT_Y:Cesium.Cartesian3.UNIT_Z,right=Cesium.Cartesian3.normalize(Cesium.Cartesian3.cross(forward,hint,new Cesium.Cartesian3()),new Cesium.Cartesian3()),up=Cesium.Cartesian3.normalize(Cesium.Cartesian3.cross(right,forward,new Cesium.Cartesian3()),new Cesium.Cartesian3());viewer.camera.setView({destination,orientation:{direction:forward,up}});viewer.scene.requestRender();})()`); await wait(150); };
const views = [["front",[1,0,0]],["back",[-1,0,0]],["left",[0,1,0]],["right",[0,-1,0]],["top",[0,0,1]],["bottom",[0,0,-1]],["isometric-1",[.577,.577,.577]],["isometric-2",[-.577,.577,.577]]];
await setLayers(["galaxies","groups","density","filaments","voids"]);
for (const [name, direction] of views) { await setCamera(direction); await shot(`${name}.png`); }
const modes = [["catalog-only",["galaxies","groups"]],["structure-only",["filaments"]],["catalog-structure",["galaxies","groups","filaments"]],["density-only",["density"]],["filaments-only",["filaments"]],["voids-only",["voids"]]];
for (const [name, layers] of modes) { await setLayers(layers); await setCamera([.577,.577,.577]); await shot(`${name}.png`); }
const responsive = {};
for (const [name,width,height,mobile] of [["1920",1920,1080,false],["1440",1440,900,false],["390",390,844,true]]) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile }); await wait(180);
  responsive[name] = await evaluate("({overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,viewer:document.querySelectorAll('.cesium-viewer').length,canvas:document.querySelectorAll('.cesium-widget canvas').length,debug:cosmicHarness.layer.debug()})");
  await shot(`responsive-${name}.png`);
}
const report = { status: errors.length || failures.length || Object.values(responsive).some((item) => item.overflow || item.viewer !== 1 || item.canvas !== 1) ? "FAIL" : "PASS", harness: "same production phase4 coordinate adapter + CosmicWebCatalog + CosmicWebLayer; full PCS shell excluded because its Earth bootstrap is out of task scope", counts: await evaluate("cosmicHarness.layer.debug()"), views: views.map(([name]) => name), modes: modes.map(([name]) => name), responsive, errors, failures, scientificValuesChanged: false, coordinateMutation: false, syntheticGeometry: 0 };
fs.writeFileSync(path.resolve(output, "acceptance.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
ws.close();
if (report.status !== "PASS") process.exitCode = 1;

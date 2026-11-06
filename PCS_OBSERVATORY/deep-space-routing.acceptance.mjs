import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 18800);
const url = process.env.PCS_TEST_URL || "http://127.0.0.1:4173/PCS_OBSERVATORY/?v=three-axis-routing";
const outputDir = process.env.PCS_ROUTING_OUTPUT || path.join(process.cwd(), "test-results", "deep-space-routing-local");
fs.mkdirSync(outputDir, { recursive: true });

const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: "PUT" }).then(response => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
const pending = new Map();
const consoleErrors = [];
const networkFailures = [];
const requests = new Map();
let sequence = 0;
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});
socket.addEventListener("message", event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    return message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result);
  }
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
    consoleErrors.push(message.params.args.map(argument => argument.value ?? argument.description ?? "").join(" "));
  }
  if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === "Network.requestWillBeSent") requests.set(message.params.requestId, message.params.request.url);
  if (message.method === "Network.loadingFailed" && !message.params.canceled) {
    networkFailures.push({ requestId: message.params.requestId, url: requests.get(message.params.requestId) || null, type: message.params.type, error: message.params.errorText });
  }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => {
  let result;
  try {
    result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  } catch (error) {
    throw new Error(`${error.message} · expression: ${expression.slice(0, 180)}`);
  }
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const evaluateJson = async expression => JSON.parse(await evaluate(`JSON.stringify(${expression})`));
const waitFor = async (expression, timeout = 240000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await wait(200);
  }
  throw new Error(`Timeout: ${expression}`);
};
const assert = (value, message) => { if (!value) throw new Error(message); };
async function screenshot(name) {
  const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(path.join(outputDir, name), Buffer.from(result.data, "base64"));
}

await Promise.all([send("Runtime.enable"), send("Network.enable"), send("Page.enable"), send("Performance.enable")]);
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await waitFor("window.PCSDeepSpaceManager&&window.PCSDeepSpaceRouting&&document.querySelector('#intro-enter')", 300000);
const browserEnvironment = await evaluateJson(`(()=>{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
  const debug=gl?.getExtension('WEBGL_debug_renderer_info');
  return {
    userAgent:navigator.userAgent,
    webgl:Boolean(gl),
    webglVersion:gl?.getParameter(gl.VERSION)||null,
    webglVendor:gl?.getParameter(gl.VENDOR)||null,
    webglRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):(gl?.getParameter(gl.RENDERER)||null),
    cesiumLoaded:Boolean(window.Cesium),
    fallback:document.querySelector('.cesium-fallback,[data-cesium-fallback]')?.textContent?.trim()||null
  };
})()`);
await evaluate("document.querySelector('#intro-enter')?.click()");
await waitFor("!document.body.classList.contains('intro-active')");
assert(browserEnvironment.webgl, `QA environment has no WebGL; Cesium cannot initialize: ${JSON.stringify(browserEnvironment)}`);
try {
  await waitFor("document.querySelector('.cesium-viewer')&&typeof cesiumViewer!=='undefined'&&cesiumViewer&&!cesiumViewer.isDestroyed()", 60000);
} catch (error) {
  const readiness = await evaluateJson("({readyState:document.readyState,viewerElement:Boolean(document.querySelector('.cesium-viewer')),viewerVariable:typeof cesiumViewer==='undefined'?'undefined':Boolean(cesiumViewer),manager:window.PCSDeepSpaceManager?.debug?.()||null,fallback:document.querySelector('.cesium-fallback,[data-cesium-fallback]')?.textContent?.trim()||null})");
  throw new Error(`${error.message} · Cesium readiness: ${JSON.stringify(readiness)} · console: ${JSON.stringify(consoleErrors)} · network: ${JSON.stringify(networkFailures)}`);
}
if (!await evaluate("PCSDeepSpaceManager.debug().initialized")) await evaluate("PCSDeepSpaceManager.initialize({viewer:cesiumViewer,host:document.querySelector('#cesium-globe')})");
await evaluate("PCSI18n.setLanguage('en');PCSDeepSpaceManager.open()");
await waitFor("PCSDeepSpaceManager.isOpen()&&document.querySelector('[data-ds-axis-panel]')");

const initial = await evaluateJson("({viewer:document.querySelectorAll('.cesium-viewer').length,canvas:document.querySelectorAll('.cesium-widget canvas').length,primitive:cesiumViewer.scene.primitives.length,dataSources:cesiumViewer.dataSources.length,heap:performance.memory?.usedJSHeapSize||null,architecture:PCSDeepSpaceRouting.assertArchitecture()})");
assert(initial.viewer === 1 && initial.canvas === 1, "one Viewer and one Cesium canvas at start");
assert(Object.values(initial.architecture).every(Boolean), "three-axis architecture invariants");

const scaleSteps = [
  ["Milky Way", "[data-ds-milky-way]"],
  ["Galactic Center", "[data-ds-galactic-center]"],
  ["Magellanic System", "[data-ds-magellanic]"],
  ["Local Group", "[data-ds-local-group]"],
  ["Nearby Galaxy Groups", "[data-ds-galaxy-groups]"],
  ["Virgo Cluster", "[data-ds-virgo]"],
  ["Laniakea", "[data-ds-laniakea]"],
  ["Local Cosmic Web", "[data-ds-local-cosmic-web]"],
  ["Cosmic Web", "[data-ds-cosmic-web]"],
  ["Observable Universe", "[data-ds-observable-universe]"],
];
const samples = [];
for (let round = 0; round < 3; round++) {
  for (const [label, selector] of scaleSteps) {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    await waitFor(`document.querySelector('[data-ds-routing-scale]').textContent===${JSON.stringify(label)}`);
    await waitFor("!/Loading|載入|読み込み|로딩/i.test(document.querySelector('[data-ds-status]').textContent)");
    await wait(250);
    if (round === 0) {
      const unchanged = await evaluate(`(()=>{const before=document.querySelector('[data-ds-routing-scale]').textContent,inputs=[...document.querySelectorAll('[data-ds-object-filter]:not(:disabled),[data-ds-observation-filter]:not(:disabled)')].filter(input=>input.offsetParent);for(const input of inputs){input.click();input.click();}return before===document.querySelector('[data-ds-routing-scale]').textContent})()`);
      assert(unchanged, `${label}: object/source filters must not mutate physical scale`);
    }
    samples.push(await evaluateJson(`({round:${round},label:document.querySelector('[data-ds-routing-scale]').textContent,primitive:cesiumViewer.scene.primitives.length,dataSources:cesiumViewer.dataSources.length,viewer:document.querySelectorAll('.cesium-viewer').length,canvas:document.querySelectorAll('.cesium-widget canvas').length,classStates:${round === 0 ? "[...document.querySelectorAll('[data-ds-object-filter]')].map(input=>({id:input.value,disabled:input.disabled,checked:input.checked,route:input.closest('label').dataset.route,status:input.closest('label').querySelector('small').textContent}))" : "null"}})`));
  }
}
assert(samples.length === 30, "30 scale transitions completed");
assert(samples.every(sample => sample.viewer === 1 && sample.canvas === 1), "every transition preserves one Viewer/canvas");
for (const label of scaleSteps.map(([name]) => name)) {
  const states = samples.filter(sample => sample.label === label);
  const settledStates = states.slice(1);
  assert(new Set(settledStates.map(state => `${state.primitive}:${state.dataSources}`)).size === 1, `${label}: no primitive or data-source growth after the cold-load pass: ${JSON.stringify(states.map(state => ({ round: state.round, primitive: state.primitive, dataSources: state.dataSources })))}`);
}

await evaluate(`(()=>{const input=document.querySelector('[data-ds-routing-search-input]');input.value='GW170817';document.querySelector('[data-ds-routing-search]').requestSubmit();return true})()`);
await waitFor("document.querySelector('[data-object-card]').dataset.objectId==='pcs-transient:gw:gw170817-v3'");
const card = await evaluateJson("({id:document.querySelector('[data-object-card]').dataset.objectId,title:document.querySelector('[data-object-card-title]').textContent,text:document.querySelector('[data-ds-info]').textContent,focusDisabled:document.querySelector('[data-object-card-focus]').disabled,scale:document.querySelector('[data-ds-routing-scale]').textContent})");
assert(card.focusDisabled && /(SKY_PROBABILITY|POSITION_LOCALIZATION_REGION)/.test(card.text), "GW event remains a localization region and cannot focus a fabricated point");
await evaluate("document.querySelector('[data-object-card-close]').click()");
assert(await evaluate("document.querySelector('[data-object-card]').hidden"), "Object Card hide works");

const responsive = {};
for (const [name, width, height, mobile] of [["desktop-1920", 1920, 1080, false], ["laptop-1440", 1440, 900, false], ["tablet-768", 768, 1024, true], ["mobile-390", 390, 844, true]]) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile, screenWidth: width, screenHeight: height });
  await wait(500);
  responsive[name] = await evaluateJson("({viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,controlsWidth:document.querySelector('[data-ds-controls]').getBoundingClientRect().width,axisVisible:Boolean(document.querySelector('[data-ds-axis-panel]').offsetParent),viewer:document.querySelectorAll('.cesium-viewer').length,canvas:document.querySelectorAll('.cesium-widget canvas').length})");
  assert(!responsive[name].overflow && responsive[name].axisVisible && responsive[name].viewer === 1 && responsive[name].canvas === 1, `${name}: responsive three-axis controls`);
  await screenshot(`${name}.png`);
}

const languages = {};
for (const language of ["en", "zh-TW", "ja", "ko"]) {
  await evaluate(`PCSI18n.setLanguage(${JSON.stringify(language)})`);
  await wait(250);
  languages[language] = await evaluateJson(`({language:PCSI18n.getLanguage(),axisVisible:Boolean(document.querySelector('[data-ds-axis-panel]').offsetParent),objectFilters:document.querySelectorAll('[data-ds-object-filter]').length,scale:document.querySelector('[data-ds-routing-scale]').textContent})`);
  assert(languages[language].language === language && languages[language].axisVisible && languages[language].objectFilters === 10, `${language}: routing controls survive language switch`);
  await screenshot(`language-${language}.png`);
}

const final = await evaluateJson("({viewer:document.querySelectorAll('.cesium-viewer').length,canvas:document.querySelectorAll('.cesium-widget canvas').length,primitive:cesiumViewer.scene.primitives.length,dataSources:cesiumViewer.dataSources.length,heap:performance.memory?.usedJSHeapSize||null,scale:document.querySelector('[data-ds-routing-scale]').textContent})");
const requiredErrors = consoleErrors.filter(value => /Uncaught|TypeError|ReferenceError|RangeError|deep-space-routing/i.test(value));
const requiredFailures = networkFailures.filter(value => /deep-space-routing|compact-transient/i.test(`${value.url || ""} ${value.error || ""}`));
assert(requiredErrors.length === 0, `required console errors zero: ${JSON.stringify(requiredErrors)}`);
assert(requiredFailures.length === 0, `required network failures zero: ${JSON.stringify(requiredFailures)}`);

const report = { generatedAt: new Date().toISOString(), url, browserEnvironment, initial, samples, card, responsive, languages, final, consoleErrors, networkFailures, requiredErrors, requiredFailures, screenshots: fs.readdirSync(outputDir).filter(file => file.endsWith(".png")).sort() };
fs.writeFileSync(path.join(outputDir, "acceptance-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ transitions: samples.length, scales: new Set(samples.map(sample => sample.label)).size, viewer: final.viewer, canvas: final.canvas, browserEnvironment, requiredErrors: requiredErrors.length, requiredFailures: requiredFailures.length, responsive, languages, outputDir }, null, 2));
socket.close();

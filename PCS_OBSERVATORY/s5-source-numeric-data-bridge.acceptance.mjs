import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 18806);
const base = process.env.PCS_TEST_URL || "http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/?v=s5-source-numeric-data-bridge-v1";
const file = process.env.PCS_S5_V2_ARTIFACT || `${process.env.HOME}/Downloads/PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2.pdf`;
const alternativeFile = process.env.PCS_S5_SWITCH_ARTIFACT || `${process.env.HOME}/Downloads/s41598-023-50661-9.pdf`;
const output = path.join(process.cwd(), "PCS_OBSERVATORY", "test-results", "s5-source-numeric-data-bridge-v1");
fs.mkdirSync(output, { recursive: true });
if (!fs.existsSync(file)) throw new Error(`Missing V2 artifact: ${file}`);
if (!fs.existsSync(alternativeFile)) throw new Error(`Missing artifact-switch fixture: ${alternativeFile}`);

const created = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let seq = 0;
const pending = new Map(), consoleErrors = [], networkErrors = [];
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) { const item = pending.get(message.id); pending.delete(message.id); return message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result); }
  if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.text || "Runtime exception");
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((item) => item.value || item.description).join(" "));
  if (message.method === "Network.loadingFailed" && !message.params.canceled) networkErrors.push(message.params.errorText);
});
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; };
const wait = async (expression, timeout = 150000) => { const started = Date.now(); while (Date.now() - started < timeout) { if (await evaluate(`Boolean(${expression})`)) return; await new Promise((resolve) => setTimeout(resolve, 250)); } throw new Error(`Timeout: ${expression}`); };
const assert = (value, message) => { if (!value) throw new Error(message); };
const metrics = async (width, height) => {
  await send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
  let emulatedWidth = width, emulatedHeight = height;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await send("Emulation.setDeviceMetricsOverride", { width: emulatedWidth, height: emulatedHeight, screenWidth: emulatedWidth, screenHeight: emulatedHeight, deviceScaleFactor: 4, mobile: false, dontSetVisibleSize: false });
    const actual = await evaluate("({width:window.innerWidth,height:window.innerHeight})");
    if (Math.abs(actual.width - width) <= 1 && Math.abs(actual.height - height) <= 1) return;
    emulatedWidth = Math.max(1, Math.round(emulatedWidth * width / actual.width));
    emulatedHeight = Math.max(1, Math.round(emulatedHeight * height / actual.height));
  }
};
const shot = async (name) => {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  fs.writeFileSync(path.join(output, name), Buffer.from(result.data, "base64"));
};
const shotElement = async (name, selector) => {
  const documentNode = await send("DOM.getDocument", { depth: -1 });
  const match = await send("DOM.querySelector", { nodeId: documentNode.root.nodeId, selector });
  const box = await send("DOM.getBoxModel", { nodeId: match.nodeId });
  const quad = box.model.border, xs = [quad[0], quad[2], quad[4], quad[6]], ys = [quad[1], quad[3], quad[5], quad[7]];
  const clip = { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), scale: 2 };
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: true, clip });
  fs.writeFileSync(path.join(output, name), Buffer.from(result.data, "base64"));
};

const initialTargets = (await send("Target.getTargets")).targetInfos;
for (const target of initialTargets.filter((entry) => entry.type === "page" && entry.targetId !== created.id && entry.url.includes("/PCS_OBSERVATORY/"))) await send("Target.closeTarget", { targetId: target.targetId });

await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await metrics(1440, 900);
await wait("document.readyState==='complete'&&window.PCSResearchRuntime&&window.PCSResearchWorkspace");
await evaluate("document.querySelector('#intro-enter')?.click()");
await wait("!document.querySelector('#pcs-intro')||document.querySelector('#pcs-intro').hidden||getComputedStyle(document.querySelector('#pcs-intro')).display==='none'");
const before = await evaluate("PCSResearchRuntime.state.items.length");
const documentNode = await send("DOM.getDocument", { depth: -1 });
const input = await send("DOM.querySelector", { nodeId: documentNode.root.nodeId, selector: "#research-paper-file" });
await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [file] });
await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
await wait("PCSResearchRuntime.state.items.some((item)=>item.artifact.title==='PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2')");
const artifactId = await evaluate("PCSResearchRuntime.state.items.find((item)=>item.artifact.title==='PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2').id");
await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [alternativeFile] });
await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
await wait("(()=>{const item=PCSResearchRuntime.state.items.find((entry)=>entry.artifact.title==='s41598-023-50661-9');return item&&PCSResearchRuntime.state.selectedId===item.id})()");
await evaluate("PCSResearchRuntime.analyze()");
await wait(`PCSResearchRuntime.state.items.some((item)=>item.id===${JSON.stringify(artifactId)}&&item.graph?.dataScientificFigures?.length===8)`);
await evaluate(`(()=>{PCSResearchRuntime.state.selectedId=${JSON.stringify(artifactId)};PCSResearchRuntime.renderAll();document.querySelector('[data-gms-view=MATHEMATICAL]').click();document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'});})()`);
await wait("document.querySelectorAll('.pcs-s5-figure-tab[data-render-status=DATA_RENDER]').length===8");

const fingerprintBefore = await evaluate(`PCSGenericModelWorkspace.scientificFingerprint(PCSResearchRuntime.state.items.find((item)=>item.id===${JSON.stringify(artifactId)}))`);
const chain = await evaluate(`(()=>{const item=PCSResearchRuntime.state.items.find((entry)=>entry.id===${JSON.stringify(artifactId)}),g=item.graph;return{artifactId:item.artifact.id,datasets:g.numericDatasets.map((dataset)=>({id:dataset.dataset_id,type:dataset.dataset_type,rows:dataset.values.length,page:dataset.source_page,section:dataset.source_section,evidence:dataset.source_evidence_id,status:dataset.source_status,units:dataset.units,uncertainty:dataset.uncertainty})),figures:g.dataScientificFigures.map((figure)=>({id:figure.figure_id,datasetId:figure.dataset_id,type:figure.figure_type,status:figure.render_status,evidence:figure.evidence_ids})),s1:{nodes:g.nodes.length,datasetNodes:g.nodes.filter((node)=>node.sourceLocation?.sourceKind==='SOURCE_NUMERIC_DATASET').length},s3:g.phenomena.map((profile)=>profile.phenomenon_family.value),s4:g.behaviors.map((profile)=>profile.behavior_family.value),s6:{status:g.integratedVisualModel.status,bindings:g.integratedVisualModel.source_figure_bindings.length},s7:g.phenomenonSignature.schema_version,s8:{status:g.findInPcs.status,sourcesChecked:g.findInPcs.sources_checked},s9:g.observationMatching.status,pipeline:g.productionPipeline,sourceFigures:g.sourceFigures.status}})()`);
assert(chain.datasets.length === 8 && chain.figures.length === 8, "V2 numeric chain did not retain eight source datasets/figures");
assert(chain.datasets.every((dataset) => dataset.status === "SOURCE_DEFINED" && dataset.rows > 0 && dataset.evidence && dataset.page), "Dataset provenance or values missing");
assert(chain.figures.every((figure) => figure.status === "DATA_RENDER" && figure.evidence.length === 1), "DATA_RENDER evidence bridge incomplete");
assert(chain.s1.datasetNodes === 8 && chain.s6.bindings === 8, "S1 dataset state or S6 figure binding incomplete");
assert(chain.pipeline.externalAiCalls === 0, "External AI calls are nonzero");

const screenshots = [];
for (const datasetId of ["velocity_field_t0", "scalar_vorticity_t0", "diagnostics_time_series", "damped_oscillation_q", "trajectory_01", "parameter_space_cases", "state_space_K_D", "convergence_sequence"]) {
  await evaluate(`[...document.querySelectorAll('.pcs-s5-figure-tab')].find((button)=>button.dataset.datasetId===${JSON.stringify(datasetId)}).click()`);
  await wait(`[...document.querySelectorAll('.pcs-s5-figure-tab')].some((button)=>button.dataset.datasetId===${JSON.stringify(datasetId)}&&button.getAttribute('aria-selected')==='true')`);
  const visible = await evaluate(`(()=>{const svg=document.querySelector('.pcs-s5-figure-stage svg');return Boolean(svg&&svg.getBoundingClientRect().height>250&&svg.querySelector('[data-source-evidence-id]'))})()`);
  assert(visible, `${datasetId} is not visibly rendered from source evidence`);
  const name = `${datasetId}-1440.png`; await shotElement(name, ".pcs-s5-structural-host"); screenshots.push(name);
}

const responsive = [];
for (const [width, height] of [[1920, 1080], [1440, 900], [390, 844]]) {
  await metrics(width, height); await evaluate("document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'})");
  await evaluate("new Promise((resolve)=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
  const result = await evaluate(`(()=>{const shell=document.querySelector('#pcs-gms-shell');return{width:${width},actualWidth:window.innerWidth,documentOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,shellOverflow:shell.scrollWidth>shell.clientWidth+1,shellScrollWidth:shell.scrollWidth,shellClientWidth:shell.clientWidth,figureVisible:document.querySelector('.pcs-s5-figure-stage svg')?.getBoundingClientRect().height>250,tabsScrollable:document.querySelector('.pcs-s5-figure-tabs').scrollWidth>=document.querySelector('.pcs-s5-figure-tabs').clientWidth,offenders:[...shell.querySelectorAll('*')].filter((element)=>element.scrollWidth>element.clientWidth+1).map((element)=>({tag:element.tagName,className:element.className?.baseVal||element.className,scrollWidth:element.scrollWidth,clientWidth:element.clientWidth})).slice(0,12)}})()`);
  responsive.push(result); assert(Math.abs(result.actualWidth-width)<=2&&!result.documentOverflow && !result.shellOverflow && result.figureVisible, `Responsive failure: ${JSON.stringify(result)}`);
  const name = `trajectory-${width}.png`; await shot(name); screenshots.push(name);
}

await metrics(1440, 900);
await evaluate("document.querySelector('[data-gms-action=reset-camera]').click();document.querySelector('[data-gms-action=fit-camera]').click();document.querySelector('[data-gms-action=pin]').click();document.querySelector('[data-gms-action=pin]').click();document.querySelector('[data-gms-action=maximize]').click()");
await wait("document.querySelector('#pcs-gms-shell').dataset.gmsMode==='maximized'");
await evaluate("document.querySelector('[data-gms-action=restore]').click()");
await wait("document.querySelector('#pcs-gms-shell').dataset.gmsMode==='normal'");

const targetsBefore = (await send("Target.getTargets")).targetInfos.length;
await evaluate("document.querySelector('[data-gms-action=popout]').click()");
await new Promise((resolve) => setTimeout(resolve, 1200));
const targets = (await send("Target.getTargets")).targetInfos;
const popout = targets.find((target) => target.type === "page" && target.url.includes("workspace=secondary-model-space"));
assert(popout && targets.length > targetsBefore, "Pop Out did not create a synchronized workspace");
await send("Target.closeTarget", { targetId: popout.targetId });

await evaluate(`(()=>{const select=document.querySelector('#pcs-gms-artifact-select');const original=select.value;const alternative=[...select.options].find((option)=>option.value&&option.value!==original);if(alternative){select.value=alternative.value;select.dispatchEvent(new Event('change',{bubbles:true}));select.value=original;select.dispatchEvent(new Event('change',{bubbles:true}));}return original;})()`);
await wait(`document.querySelector('#pcs-gms-artifact-select').value===${JSON.stringify(artifactId)}`);
const fingerprintAfter = await evaluate(`PCSGenericModelWorkspace.scientificFingerprint(PCSResearchRuntime.state.items.find((item)=>item.id===${JSON.stringify(artifactId)}))`);
assert(fingerprintBefore === fingerprintAfter, "View interactions mutated scientific fingerprint");
assert(consoleErrors.length === 0, `Console errors: ${consoleErrors}`);
assert(networkErrors.length === 0, `Network errors: ${networkErrors}`);

const report = { schema_version: "pcs-s5-source-numeric-data-bridge-browser-acceptance-v1", chain, responsive, scientificFingerprintMutation: "NONE", scientificFabrication: 0, externalAiCalls: 0, consoleErrors, networkErrors, screenshots };
fs.writeFileSync(path.join(output, "acceptance-report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close();

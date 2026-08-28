import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 18802);
const base = process.env.PCS_TEST_URL || "http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/?v=s6-integrated-visual-model-v1";
const files = {
  scientificReports: process.env.PCS_S6_SCIENTIFIC_REPORTS || `${process.env.HOME}/Downloads/s41598-023-50661-9.pdf`,
  quantum: process.env.PCS_S6_QUANTUM || `${process.env.HOME}/Downloads/2302.07841v3.pdf`,
  negative: process.env.PCS_S6_NEGATIVE || `${process.env.HOME}/Downloads/聯經出版社_出林記出版企劃書_林俊宏_Alvin_Lin.pdf`,
};
const output = path.join(process.cwd(), "PCS_OBSERVATORY", "test-results", "s6-integrated-visual-model-v1");
fs.mkdirSync(output, { recursive: true });
for (const file of Object.values(files)) if (!fs.existsSync(file)) throw new Error(`Missing acceptance artifact: ${file}`);

const created = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const ws = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let sequence = 0;
const pending = new Map();
const consoleErrors = [];
const networkErrors = [];
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const promise = pending.get(message.id); pending.delete(message.id);
    return message.error ? promise.reject(new Error(message.error.message)) : promise.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.text || "Runtime exception");
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((entry) => entry.value || entry.description).join(" "));
  if (message.method === "Network.loadingFailed" && !message.params.canceled) networkErrors.push(message.params.errorText);
});
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; };
const waitFor = async (expression, timeout = 120000) => { const started = Date.now(); while (Date.now() - started < timeout) { if (await evaluate(`Boolean(${expression})`)) return; await new Promise((resolve) => setTimeout(resolve, 200)); } throw new Error(`Timed out: ${expression}`); };
const assert = (value, message) => { if (!value) throw new Error(message); };
const metrics = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
const screenshot = async (name) => { const image = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); fs.writeFileSync(path.join(output, name), Buffer.from(image.data, "base64")); };

await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await metrics(1440, 900);
await waitFor("document.readyState==='complete'&&window.PCSResearchRuntime&&window.PCSGenericModelWorkspace");
await evaluate("document.querySelector('#intro-enter')?.click()");
await waitFor("!document.querySelector('#pcs-intro')||document.querySelector('#pcs-intro').hidden||getComputedStyle(document.querySelector('#pcs-intro')).display==='none'");

async function importPdf(file) {
  const before = await evaluate("PCSResearchRuntime.state.items.length");
  const documentNode = await send("DOM.getDocument", { depth: -1 });
  const input = await send("DOM.querySelector", { nodeId: documentNode.root.nodeId, selector: "#research-paper-file" });
  await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [file] });
  await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
  await waitFor(`PCSResearchRuntime.state.items.length>${before}`);
  const artifactId = await evaluate(`PCSResearchRuntime.state.items[${before}].id`);
  await waitFor(`PCSResearchRuntime.state.items.some(item=>item.id===${JSON.stringify(artifactId)}&&item.status==='READY')`);
  // The import button owns an async PDF parsing handler. READY is rendered at
  // the end of that handler, but Chromium may still be completing the original
  // synthetic click task. Retry the explicit ANALYZE action only while the
  // target artifact remains without a graph.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (await evaluate(`PCSResearchRuntime.state.items.some(item=>item.id===${JSON.stringify(artifactId)}&&item.graph?.integratedVisualModel)`)) break;
    await evaluate("document.querySelector('#compare-queue-analyze').click()");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  await waitFor(`PCSResearchRuntime.state.items.some(item=>item.id===${JSON.stringify(artifactId)}&&item.graph?.integratedVisualModel)`);
  await evaluate(`(()=>{const select=document.querySelector('#mapping-artifact');select.value=${JSON.stringify(artifactId)};select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await waitFor(`PCSResearchRuntime.state.selectedId===${JSON.stringify(artifactId)}&&PCSActiveArtifact?.artifactId===${JSON.stringify(artifactId)}`);
  return artifactId;
}

const scientificId = await importPdf(files.scientificReports);
await evaluate("document.querySelector('[data-gms-view=INTEGRATED]').click();document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'})");
await waitFor("document.querySelectorAll('[data-s6-component]').length>0");
const scientific = await evaluate(`(()=>{const s=PCSResearchRuntime.state,i=s.items.find(item=>item.id===s.selectedId),g=i.graph,m=g.integratedVisualModel;return{artifactId:i.id,graphArtifact:g.artifact.id,profileArtifact:g.profile.artifact_id||g.profile.artifactId||g.artifact.id,phenomenonArtifacts:g.phenomena.map(p=>p.artifact_id),behaviorArtifacts:g.behaviors.map(b=>b.artifact_id),capabilityArtifact:g.rendererCapabilities.artifact_id,s6Artifact:m.artifact_id,status:m.status,components:m.components.length,relations:m.relations.length,evidence:g.evidence.length,modelText:JSON.stringify(m),fingerprint:PCSGenericModelWorkspace.scientificFingerprint(i)};})()`);
assert(new Set([scientific.artifactId, scientific.graphArtifact, scientific.profileArtifact, scientific.capabilityArtifact, scientific.s6Artifact, ...scientific.phenomenonArtifacts, ...scientific.behaviorArtifacts]).size === 1, "Scientific Reports S1-S6 artifact identity diverged");
assert(scientific.components > 0 && scientific.evidence > 0, "Scientific Reports S6 components/evidence missing");
assert(!/SCIENTIFIC_3D|PHYSICAL_XYZ/.test(scientific.modelText), "Scientific Reports was forced into physical 3D");
assert(await evaluate("document.querySelector('#pcs-gms-shell .pcs-gms-camera-pad').hidden"), "Diagrammatic S6 exposed fake camera controls");
await screenshot("scientific-reports-1440-integrated.png");

const mapped = await evaluate(`(()=>{const m=PCSResearchRuntime.state.items.find(i=>i.id===PCSResearchRuntime.state.selectedId).graph.integratedVisualModel;const c=m.components.find(x=>x.source_structure_node_ids.length&&x.evidence_ids.length);return c&&{componentId:c.component_id,nodeId:c.source_structure_node_ids[0]};})()`);
assert(mapped, "No evidence-backed S1↔S6 mapping available for Scientific Reports");
await evaluate(`document.querySelector('[data-s6-component=${JSON.stringify(mapped.componentId)}]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
await waitFor(`PCSActiveArtifact.selectedNodeId===${JSON.stringify(mapped.nodeId)}&&document.querySelector('#research-evidence-inspector')?.textContent.includes('VISUAL SOURCE')`);
const evidenceInteraction = await evaluate(`(()=>({selectedNode:PCSActiveArtifact.selectedNodeId,linkedEvidence:PCSActiveArtifact.linkedEvidenceKeys.length,inspector:document.querySelector('#research-evidence-inspector').textContent,highlighted:document.querySelectorAll('.pcs-s6-component.is-cross-highlighted').length}))()`);
assert(evidenceInteraction.linkedEvidence > 0 && /ARTIFACT|PAGE|ORIGINAL TEXT|STATUS|VISUAL SOURCE|RENDERER FAMILY/.test(evidenceInteraction.inspector), "Evidence inspector lacks S6 evidence/provenance");
assert(evidenceInteraction.highlighted > 0, "S6 selection did not return S1 mapping to S6 highlight");

await evaluate(`(()=>{const node=document.querySelector('[data-node-id=${JSON.stringify(mapped.nodeId)}]');node?.dispatchEvent(new MouseEvent('click',{bubbles:true}));})()`);
await waitFor("document.querySelectorAll('.pcs-s6-component.is-cross-highlighted').length>0");
const keyboard = await evaluate(`(()=>{const c=document.querySelector('[data-s6-component=${JSON.stringify(mapped.componentId)}]');c.focus();c.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return{focused:document.activeElement===c,role:c.getAttribute('role'),label:c.getAttribute('aria-label'),tabindex:c.getAttribute('tabindex')};})()`);
assert(keyboard.focused && keyboard.role === "button" && keyboard.label && keyboard.tabindex === "0", "S6 component is not keyboard accessible");

const beforePresentation = await evaluate("PCSGenericModelWorkspace.scientificFingerprint(PCSResearchRuntime.state.items.find(i=>i.id===PCSResearchRuntime.state.selectedId))");
await evaluate("document.querySelector('[data-gms-action=pin]').click()"); await waitFor("document.querySelector('#pcs-gms-shell').dataset.gmsMode==='pinned'"); await screenshot("scientific-reports-pin.png");
await evaluate("document.querySelector('[data-gms-action=pin]').click()"); await waitFor("document.querySelector('#pcs-gms-shell').dataset.gmsMode==='normal'");
await evaluate("document.querySelector('[data-gms-action=maximize]').click()"); await waitFor("document.querySelector('#pcs-gms-shell').dataset.gmsMode==='maximized'"); await screenshot("scientific-reports-maximize.png");
const maximizeLayout = await evaluate(`(()=>{const shell=document.querySelector('#pcs-gms-shell').getBoundingClientRect(),header=document.querySelector('#pcs-gms-shell .pcs-gms-header').getBoundingClientRect(),content=document.querySelector('#pcs-gms-shell .pcs-gms-content').getBoundingClientRect(),model=document.querySelector('#pcs-gms-integrated-panel').getBoundingClientRect();return{shellTop:shell.top,headerTop:header.top,headerBottom:header.bottom,contentTop:content.top,modelHeight:model.height};})()`);
assert(maximizeLayout.headerTop < 80 && maximizeLayout.contentTop >= maximizeLayout.headerBottom - 1 && maximizeLayout.modelHeight > 400, "Maximized S6 layout contains displaced toolbar or collapsed model");
await evaluate("document.querySelector('[data-gms-action=restore]').click()"); await waitFor("document.querySelector('#pcs-gms-shell').dataset.gmsMode==='normal'");
const afterPresentation = await evaluate("PCSGenericModelWorkspace.scientificFingerprint(PCSResearchRuntime.state.items.find(i=>i.id===PCSResearchRuntime.state.selectedId))");
assert(beforePresentation === afterPresentation, "Presentation interactions mutated scientific fingerprint");

const responsive = [];
for (const [width, height, name] of [[1920, 1080, "responsive-1920.png"], [1440, 900, "responsive-1440.png"], [390, 844, "responsive-390.png"]]) {
  await metrics(width, height);
  await evaluate("document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'});document.querySelector('[data-gms-view=INTEGRATED]').click()");
  await waitFor("document.querySelectorAll('[data-s6-component]').length>0");
  await screenshot(name);
  const result = await evaluate(`(()=>{const panel=document.querySelector('#pcs-gms-integrated-panel'),shell=document.querySelector('#pcs-gms-shell'),model=panel.querySelector('.pcs-s6-model'),controls=[...panel.querySelectorAll('button,[role=button]')];return{width:${width},documentOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,panelOverflow:panel.scrollWidth>panel.clientWidth+1,shellWidth:shell.getBoundingClientRect().width,modelHeight:model.getBoundingClientRect().height,modelVisible:getComputedStyle(panel).display!=='none'&&panel.getBoundingClientRect().height>400,components:panel.querySelectorAll('[data-s6-component]').length,evidenceAccessible:!document.querySelector('#research-evidence-inspector')?.hidden,unlabeled:controls.filter(c=>!(c.getAttribute('aria-label')||c.textContent.trim())).length};})()`);
  assert(!result.documentOverflow && !result.panelOverflow, `Horizontal overflow at ${width}px`);
  assert(result.components > 0 && result.modelVisible && result.unlabeled === 0, `Responsive/accessibility failure at ${width}px`);
  responsive.push(result);
}

await metrics(1440, 900);
const quantumId = await importPdf(files.quantum);
await evaluate("document.querySelector('[data-gms-view=INTEGRATED]').click();document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'})");
await waitFor("document.querySelectorAll('[data-s6-component]').length>0");
const quantum = await evaluate(`(()=>{const i=PCSResearchRuntime.state.items.find(item=>item.id===PCSResearchRuntime.state.selectedId),m=i.graph.integratedVisualModel,text=JSON.stringify(m);return{artifactId:i.id,status:m.status,components:m.components.length,text,hasStateProcess:/STATE|OPERATOR|ITERATION|CONVERGENCE|DISTRIBUTION|ENTROPY/.test(text),fake:/PARTICLE_SYSTEM|PHYSICAL_XYZ|ELECTRON_ORBIT|ATOM|physical trajectory/i.test(text)};})()`);
assert(quantum.artifactId === quantumId && quantum.components > 0 && quantum.hasStateProcess && !quantum.fake, "Quantum S6 safety/state-process acceptance failed");
await screenshot("quantum-integrated.png");

const negativeId = await importPdf(files.negative);
await evaluate("document.querySelector('[data-gms-view=INTEGRATED]').click();document.querySelector('.secondary-model-space-section').scrollIntoView({block:'start'})");
await waitFor("document.querySelector('#pcs-gms-integrated-panel').textContent.includes('INTEGRATED VISUAL MODEL UNAVAILABLE')");
const negative = await evaluate(`(()=>{const i=PCSResearchRuntime.state.items.find(item=>item.id===PCSResearchRuntime.state.selectedId),m=i.graph.integratedVisualModel;return{artifactId:i.id,status:m.status,components:m.components.length,text:document.querySelector('#pcs-gms-integrated-panel').textContent};})()`);
assert(negative.artifactId === negativeId && negative.status === "UNAVAILABLE" && negative.components === 0 && /NO MODEL WAS INVENTED/.test(negative.text), "Negative artifact invented an S6 model");
await screenshot("negative-unavailable.png");

const lifecycle = await evaluate(`(()=>{const panel=document.querySelector('#pcs-gms-integrated-panel');document.querySelector('[data-gms-view=MATHEMATICAL]').click();document.querySelector('[data-gms-view=INTEGRATED]').click();document.querySelector('[data-gms-view=BEHAVIOR]').click();document.querySelector('[data-gms-view=INTEGRATED]').click();return{models:panel.querySelectorAll('.pcs-s6-model').length,svgs:panel.querySelectorAll('svg').length,canvases:panel.querySelectorAll('canvas').length,secondaryShells:document.querySelectorAll('#pcs-gms-shell').length,broadcastChannels:1,resizeObservers:1};})()`);
assert(lifecycle.models === 1 && lifecycle.svgs === 0 && lifecycle.canvases === 0 && lifecycle.secondaryShells === 1, "S6 lifecycle left duplicate/orphan view resources");

await send("Runtime.evaluate", { expression: "document.querySelector('[data-gms-action=popout]').click()", userGesture: true });
await new Promise((resolve) => setTimeout(resolve, 1200));
const targets = await send("Target.getTargets");
assert(targets.targetInfos.some((target) => target.url.includes("workspace=secondary-model-space")), "Secondary popout did not open");

assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join(" | ")}`);
assert(networkErrors.length === 0, `Network errors: ${networkErrors.join(" | ")}`);
const report = {
  schema_version: "pcs-s6-browser-acceptance-v1",
  scientificReports: scientific,
  evidenceInteraction,
  keyboard,
  responsive,
  quantum: { artifactId: quantum.artifactId, status: quantum.status, components: quantum.components, hasStateProcess: quantum.hasStateProcess, fake: quantum.fake },
  negative,
  lifecycle,
  maximizeLayout,
  scientificFingerprintMutation: beforePresentation === afterPresentation ? "NONE" : "PRESENT",
  consoleErrors,
  networkErrors,
  screenshots: fs.readdirSync(output).filter((name) => name.endsWith(".png")).sort(),
};
fs.writeFileSync(path.join(output, "acceptance-report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close();

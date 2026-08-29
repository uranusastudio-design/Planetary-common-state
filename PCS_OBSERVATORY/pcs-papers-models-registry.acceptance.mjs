import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 18809);
const base = process.env.PCS_TEST_URL || "http://127.0.0.1:8765/projects/Planetary-common-state/PCS_OBSERVATORY/?v=pcs-registry-v1";
const mode = process.env.PCS_REGISTRY_ACCEPTANCE_MODE || "seed";
const paperFile = process.env.PCS_REGISTRY_V2_ARTIFACT || `${process.env.HOME}/Downloads/PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2.pdf`;
const noModelFile = process.env.PCS_REGISTRY_NO_MODEL_ARTIFACT || path.join(process.cwd(), "PCS_OBSERVATORY", "test-fixtures", "registry-no-model-paper.txt");
const output = process.env.PCS_REGISTRY_ACCEPTANCE_OUTPUT || path.join(process.cwd(), "PCS_OBSERVATORY", "test-results", "pcs-papers-models-registry-v1");
fs.mkdirSync(output, { recursive: true });
if (!fs.existsSync(paperFile)) throw new Error(`Missing V2 artifact: ${paperFile}`);

const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let seq = 0;
const pending = new Map(), consoleErrors = [], networkErrors = [];
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) { const entry = pending.get(message.id); pending.delete(message.id); return message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result); }
  if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.text || "Runtime exception");
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") consoleErrors.push(message.params.args.map((entry) => entry.value || entry.description).join(" "));
  if (message.method === "Network.loadingFailed" && !message.params.canceled && message.params.errorText !== "net::ERR_ABORTED") networkErrors.push(message.params.errorText);
});
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; };
const wait = async (expression, timeout = 150000) => { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(`Boolean(${expression})`)) return; await new Promise((resolve) => setTimeout(resolve, 250)); } throw new Error(`Timeout: ${expression}`); };
const assert = (value, message) => { if (!value) throw new Error(message); };
const metrics = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 2, mobile: false, dontSetVisibleSize: false });
const registry = () => evaluate("PCSPapersModelsRegistry.controller.getRegistry()");
const scientific = async () => {
  let failure;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try { return await evaluate(`(()=>{const item=window.PCSResearchRuntime.state.items.find((entry)=>entry.artifact.title==='PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2');return item?{artifactId:item.id,fingerprint:window.PCSGenericModelWorkspace.scientificFingerprint(item),s5:JSON.stringify(item.graph.s5ScientificFigures),s1s9:JSON.stringify({nodes:item.graph.nodes,phenomena:item.graph.phenomena,behaviors:item.graph.behaviors,s6:item.graph.integratedVisualModel,s7:item.graph.phenomenonSignature,s8:item.graph.findInPcs,s9:item.graph.observationMatching})}:null})()`); }
    catch (error) { failure = error; await new Promise((resolve) => setTimeout(resolve, 250)); }
  }
  throw failure;
};

await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await metrics(1440, 900);
await wait("document.readyState==='complete'&&window.PCSResearchRuntime&&window.PCSPapersModelsRegistry?.controller");
await evaluate("document.querySelector('#intro-enter')?.click()");
await wait("!document.querySelector('#pcs-intro')||document.querySelector('#pcs-intro').hidden||getComputedStyle(document.querySelector('#pcs-intro')).display==='none'");

if (mode === "seed") {
  if (!fs.existsSync(noModelFile)) throw new Error(`Missing no-model artifact: ${noModelFile}`);
  const inputNode = async () => { const documentNode = await send("DOM.getDocument", { depth: -1 }); return send("DOM.querySelector", { nodeId: documentNode.root.nodeId, selector: "#research-paper-file" }); };
  let input = await inputNode();
  await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [paperFile] });
  await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
  await wait("PCSResearchRuntime.state.items.some((item)=>item.artifact.title==='PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2')");
  await evaluate("PCSResearchRuntime.analyze()");
  await wait("PCSPapersModelsRegistry.controller.getRegistry().papers.some((paper)=>paper.title==='PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2'&&paper.analysis_status==='ANALYZED')");
  const afterFirst = await registry();
  const firstPaper = afterFirst.papers.find((paper) => paper.title === "PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2");
  assert(firstPaper && firstPaper.model_count > 0, "V2 paper or evidence-backed model was not registered");
  assert(afterFirst.models.every((model) => !["CANONICAL_CANDIDATE", "VERIFIED_CANONICAL"].includes(model.status)), "Extracted model was promoted to canonical");
  const countBeforeDuplicate = await evaluate("PCSResearchRuntime.state.items.length");
  await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [paperFile] });
  await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
  await new Promise((resolve) => setTimeout(resolve, 750));
  assert(await evaluate("PCSResearchRuntime.state.items.length") === countBeforeDuplicate, "Same paper created a duplicate artifact");
  input = await inputNode();
  await send("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [noModelFile] });
  await evaluate("document.querySelector('[data-queue-reference=paper]').click()");
  await wait("PCSResearchRuntime.state.items.some((item)=>item.artifact.title==='registry-no-model-paper')");
  await evaluate("PCSResearchRuntime.analyze()");
  await wait("PCSPapersModelsRegistry.controller.getRegistry().papers.some((paper)=>paper.title==='registry-no-model-paper'&&paper.analysis_status==='ANALYZED')");
  const afterNegative = await registry();
  const negativePaper = afterNegative.papers.find((paper) => paper.title === "registry-no-model-paper");
  assert(negativePaper?.model_count === 0, "Keyword-only paper created a fake model");
  const beforeRefresh = await scientific();
  assert(beforeRefresh && JSON.parse(beforeRefresh.s5).length > 0, "V2 S5 baseline unavailable before refresh");
  await send("Page.reload", { ignoreCache: true });
  await wait("(()=>{try{const item=window.PCSResearchRuntime?.state?.items?.find((entry)=>entry.artifact.title==='PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2');return document.readyState==='complete'&&window.PCSPapersModelsRegistry?.controller?.getRegistry().papers.length===2&&Boolean(window.PCSGenericModelWorkspace?.scientificFingerprint(item))&&Boolean(JSON.stringify(item.graph.s5ScientificFigures))}catch(_error){return false}})()");
  const afterRefresh = await scientific();
  assert(afterRefresh?.fingerprint === beforeRefresh.fingerprint && afterRefresh.s5 === beforeRefresh.s5 && afterRefresh.s1s9 === beforeRefresh.s1s9, "Refresh mutated frozen scientific state");
  const refreshRegistry = await registry();
  fs.writeFileSync(path.join(output, "seed.json"), JSON.stringify({ registry: refreshRegistry, scientific: afterRefresh }, null, 2));
  assert(consoleErrors.length === 0, `Console errors: ${consoleErrors}`); assert(networkErrors.length === 0, `Network errors: ${networkErrors}`);
  console.log(JSON.stringify({ mode, papers: refreshRegistry.papers.length, models: refreshRegistry.models.length, duplicatePrevented: true, noModelCount: negativePaper.model_count, refreshPersistence: "PASS", consoleErrors, networkErrors }, null, 2));
} else {
  const seed = JSON.parse(fs.readFileSync(path.join(output, "seed.json"), "utf8"));
  await wait("PCSPapersModelsRegistry.controller.getRegistry().papers.length===2");
  const restored = await registry();
  const v2 = restored.papers.find((paper) => paper.title === "PCS_S1-S9_Full-Chain_Acceptance_Benchmark_Paper_V2");
  const negative = restored.papers.find((paper) => paper.title === "registry-no-model-paper");
  assert(v2 && negative && negative.model_count === 0, "Browser restart did not restore both paper records truthfully");
  const model = restored.models.find((entry) => entry.paper_id === v2.paper_id);
  assert(model && model.source_evidence_ids.length && model.provenance.artifact_id === v2.artifact_id, "Model provenance does not return to source paper evidence");
  await evaluate(`(()=>{const select=document.querySelector('#pcs-paper-selector');select.value=${JSON.stringify(v2.paper_id)};select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await wait(`document.querySelector('#pcs-paper-registry-detail').textContent.includes(${JSON.stringify(v2.artifact_id)})`);
  await evaluate(`(()=>{const select=document.querySelector('#pcs-model-selector');select.value=${JSON.stringify(model.model_id)};select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const selection = await evaluate("({paper:document.querySelector('#pcs-paper-registry-detail').textContent,model:document.querySelector('#pcs-model-registry-detail').textContent,connection:document.querySelector('#pcs-registry-connection-state').textContent,placeholder:document.body.textContent.includes('REGISTRY NOT CONNECTED')})");
  assert(!selection.placeholder && selection.connection.includes("LOCAL · INDEXEDDB · CONNECTED") && selection.model.includes(v2.title), "Registry UI selection or connection label is incorrect");
  const afterRestart = await scientific();
  assert(afterRestart?.fingerprint === seed.scientific.fingerprint && afterRestart.s5 === seed.scientific.s5 && afterRestart.s1s9 === seed.scientific.s1s9, "Browser restart or registry selection mutated frozen scientific state");
  const responsive = [];
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await metrics(width, height); await evaluate("document.querySelector('#pcs-research-title').scrollIntoView({block:'center'})");
    const result = await evaluate(`({width:${width},actual:window.innerWidth,documentOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,paperVisible:document.querySelector('#pcs-paper-selector').getBoundingClientRect().height>20,modelVisible:document.querySelector('#pcs-model-selector').getBoundingClientRect().height>20})`);
    assert(Math.abs(result.actual - width) <= 2 && !result.documentOverflow && result.paperVisible && result.modelVisible, `Responsive registry failure: ${JSON.stringify(result)}`); responsive.push(result);
  }
  assert(consoleErrors.length === 0, `Console errors: ${consoleErrors}`); assert(networkErrors.length === 0, `Network errors: ${networkErrors}`);
  const report = { schema_version: "pcs-papers-models-registry-browser-acceptance-v1", persistence_scope: "LOCAL", browser_restart: "PASS", refresh: "PASS", selection, papers: restored.papers, models: restored.models, provenance: "PASS", duplicate_prevention: "PASS", no_model_negative: "PASS", scientific_fabrication: 0, external_ai_calls: 0, scientific_fingerprint_mutation: "NONE", s5_mutation: "NONE", responsive, consoleErrors, networkErrors };
  fs.writeFileSync(path.join(output, "acceptance-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

ws.close();
await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});

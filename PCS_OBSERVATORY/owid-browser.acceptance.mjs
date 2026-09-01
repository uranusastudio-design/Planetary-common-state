import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 9226);
const url = process.env.PCS_TEST_URL || "http://127.0.0.1:9000/PCS_OBSERVATORY/?backend=local&owidAcceptance=1";
const output = process.env.PCS_OWID_OUTPUT || "/Users/alvin/.openclaw/workspace/artifacts/owid-panel-2026-09-01";
fs.mkdirSync(output, { recursive: true });

const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent("about:blank")}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
const pending = new Map();
const consoleErrors = [];
const owidResponses = [];
const networkFailures = [];
let sequence = 0;

await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error?.message === "Inspected target navigated or closed") return item.resolve({ navigated: true });
    return message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === "Log.entryAdded" && message.params.entry.level === "error") consoleErrors.push(message.params.entry.text);
  if (message.method === "Network.responseReceived" && message.params.response.url.includes("/api/owid/")) {
    owidResponses.push({ url: message.params.response.url, status: message.params.response.status });
  }
  if (message.method === "Network.loadingFailed" && !message.params.canceled) {
    networkFailures.push({ error: message.params.errorText, requestId: message.params.requestId });
  }
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});

const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result?.navigated || !result?.result) return undefined;
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};

const waitFor = async (expression, timeout = 60000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timeout: ${expression}`);
};

const capture = async (name) => {
  const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(path.join(output, name), Buffer.from(result.data, "base64"));
};

const setViewport = (width, height, mobile, deviceScaleFactor = 1) => send("Emulation.setDeviceMetricsOverride", {
  width, height, deviceScaleFactor, mobile, screenWidth: width, screenHeight: height,
});

const inspectPanel = () => evaluate(`(() => {
  const panel = document.querySelector('.owid-source-panel');
  const card = panel?.querySelector('.owid-dataset-card');
  const summary = card?.querySelector('summary');
  const links = [...(card?.querySelectorAll('.owid-source-link') || [])];
  const panelRect = panel?.getBoundingClientRect();
  const cardRect = card?.getBoundingClientRect();
  const chart = card?.querySelector('.owid-sparkline-expanded svg');
  const chartRect = chart?.getBoundingClientRect();
  const style = card ? getComputedStyle(card) : null;
  return {
    title: document.querySelector('#owid-source-title')?.textContent?.trim() || '',
    subtitle: panel?.querySelector('.eyebrow')?.textContent?.trim() || '',
    provider: panel?.querySelector('.owid-provider')?.textContent?.trim() || '',
    text: card?.textContent || '',
    panelText: panel?.textContent || '',
    cardOpen: Boolean(card?.open),
    panelVisible: Boolean(panelRect && panelRect.width > 0 && panelRect.height > 0),
    cardContained: Boolean(panelRect && cardRect && cardRect.left >= panelRect.left - 1 && cardRect.right <= panelRect.right + 1),
    chartContained: !chartRect || Boolean(cardRect && chartRect.left >= cardRect.left - 1 && chartRect.right <= cardRect.right + 1),
    sourceHref: links.find((link) => link.href.includes('grapher/life-expectancy'))?.href || '',
    metadataHref: links.find((link) => /metadata/.test(link.href))?.href || '',
    externalLinksSafe: links.length >= 2 && links.every((link) => link.target === '_blank' && /noopener/.test(link.rel)),
    articleLabel: panel?.getAttribute('aria-labelledby') || '',
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cardOverflow: card ? card.scrollWidth > card.clientWidth + 1 : true,
    summaryMinHeight: summary ? parseFloat(getComputedStyle(summary).minHeight) || summary.getBoundingClientRect().height : 0,
    cardDisplay: style?.display || '',
  };
})()`);

await Promise.all([send("Runtime.enable"), send("Log.enable"), send("Network.enable"), send("Page.enable")]);
await send("Emulation.setEmulatedMedia", { media: "screen", features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
const languageBootstrap = await send("Page.addScriptToEvaluateOnNewDocument", { source: "localStorage.setItem('pcs-language','en');" });

await setViewport(1440, 900, false);
await send("Page.navigate", { url });
await waitFor(`document.querySelector('#owid-category-select option[value="HEALTH"]')`);
await evaluate(`(()=>{const c=document.querySelector('#owid-category-select');c.value='HEALTH';c.dispatchEvent(new Event('change'));})()`);
await waitFor(`document.querySelector('#owid-indicator-select option[value="life-expectancy"]')`);
await evaluate(`(()=>{const i=document.querySelector('#owid-indicator-select');i.value='life-expectancy';i.dispatchEvent(new Event('change'));})()`);
await waitFor(`document.querySelector('.owid-dataset-card')?.textContent.includes('AVAILABLE') && document.querySelector('.owid-dataset-card')?.textContent.includes('PENDING VALIDATION')`);
await evaluate(`document.querySelector('#intro-enter')?.click()`);
await waitFor(`!document.querySelector('#pcs-intro')`);
await evaluate(`(async()=>{document.querySelector('.owid-dataset-card > summary').click();await window.PCSOWIDDataSource.hydrateDataset('life-expectancy');})()`);
await waitFor(`document.querySelector('.owid-detail-host .owid-source-link[href*="grapher/life-expectancy"]') && document.querySelector('.owid-sparkline-expanded svg')`);
await evaluate(`document.querySelector('.owid-source-panel').scrollIntoView({block:'start'}); window.scrollBy(0,-8);`);
await new Promise((resolve) => setTimeout(resolve, 500));
const desktop = await inspectPanel();
await capture("owid-desktop-1440x900.png");

const switchResults = await evaluate(`(async()=>{
  const choose=async(category,indicator)=>{const c=document.querySelector('#owid-category-select');c.value=category;c.dispatchEvent(new Event('change'));const i=document.querySelector('#owid-indicator-select');i.value=indicator;i.dispatchEvent(new Event('change'));document.querySelector('#owid-geography-select').value=['ENERGY','ECONOMY'].includes(category)?'USA':'OWID_WRL';await window.PCSOWIDDataSource.hydrateDataset(indicator,true);return {slug:document.querySelector('.owid-dataset-card')?.dataset.datasetSlug,text:document.querySelector('.owid-dataset-card')?.textContent||''};};
  return [await choose('POPULATION','population'),await choose('CLIMATE','annual-co2-emissions-per-country'),await choose('ENERGY','energy-consumption-per-capita'),await choose('ECONOMY','gdp-per-capita-worldbank')];
})()`);

await setViewport(390, 844, true, 2);
await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: languageBootstrap.identifier });
await evaluate(`localStorage.setItem('pcs-language','zh-TW')`);
await send("Page.reload", { ignoreCache: true });
await waitFor(`document.querySelector('#owid-source-title')?.textContent.includes('我們的世界數據')`);
await waitFor(`document.querySelector('#owid-category-select option[value="HEALTH"]')`);
await evaluate(`(()=>{const c=document.querySelector('#owid-category-select');c.value='HEALTH';c.dispatchEvent(new Event('change'));})()`);
await waitFor(`document.querySelector('#owid-indicator-select option[value="life-expectancy"]')`);
await evaluate(`(()=>{const i=document.querySelector('#owid-indicator-select');i.value='life-expectancy';i.dispatchEvent(new Event('change'));})()`);
await waitFor(`document.querySelector('.owid-dataset-card') && document.querySelector('#owid-source-title')?.textContent.includes('我們的世界數據')`);
await evaluate(`document.querySelector('#intro-enter')?.click()`);
await waitFor(`!document.querySelector('#pcs-intro')`);
await evaluate(`(async()=>{document.querySelector('.owid-dataset-card > summary').click();await window.PCSOWIDDataSource.hydrateDataset('life-expectancy');})()`);
await waitFor(`document.querySelector('.owid-detail-host .owid-source-link[href*="grapher/life-expectancy"]') && document.querySelector('.owid-sparkline-expanded svg')`);
await evaluate(`document.querySelector('.owid-source-panel').scrollIntoView({block:'start'}); window.scrollBy(0,-4);`);
await new Promise((resolve) => setTimeout(resolve, 500));
const mobile = await inspectPanel();
await capture("owid-mobile-390x844.png");

const requiredEnglish = [
  "Life expectancy", "73.17", "years", "2023", "World", "GLOBAL AGGREGATE",
  "AVAILABLE", "PENDING VALIDATION", "Riley", "Our World in Data", "PCS TRANSFORMATION",
];
const requiredChinese = ["我們的世界數據", "全球觀測資料", "Life expectancy", "73.17", "years", "2023", "World"];
const acceptance = {
  panelUserVisible: desktop.panelVisible && /Our World in Data/.test(desktop.title),
  realDatasetDetailVisible: desktop.cardOpen && requiredEnglish.every((value) => desktop.text.includes(value)),
  sourceAndMetadataLinks: desktop.sourceHref.startsWith("https://ourworldindata.org/grapher/life-expectancy") && Boolean(desktop.metadataHref) && desktop.externalLinksSafe,
  separateAvailabilityAndValidation: /Availability\s*AVAILABLE/i.test(desktop.text) && /PCS validation\s*PENDING VALIDATION/i.test(desktop.text),
  provenanceVisible: /Original upstream source/.test(desktop.text) && /Distributed \/ processed by/.test(desktop.text),
  noFakePcsTransformation: /S\(t\)\s*—/.test(desktop.text) && /R\(t\)\s*—/.test(desktop.text) && /L\(t\)\s*—/.test(desktop.text),
  timeSeriesVisible: /1770/.test(desktop.text) && /2023/.test(desktop.text) && desktop.chartContained,
  desktopContained: desktop.cardContained && !desktop.horizontalOverflow && !desktop.cardOverflow,
  mobileTraditionalChinese: requiredChinese.every((value) => mobile.panelText.includes(value)),
  mobileContained: mobile.panelVisible && mobile.cardContained && mobile.chartContained && !mobile.horizontalOverflow && !mobile.cardOverflow,
  mobileTouchTarget: mobile.summaryMinHeight >= 44,
  semanticArticle: desktop.articleLabel === "owid-source-title",
  normalizedWorkerRoutes200: ["/api/owid/datasets", "/metadata"].every((route) => owidResponses.some((item) => item.url.includes(route) && item.status === 200)),
  categoryAndIndicatorSwitching: switchResults.map((item) => item.slug).join(",") === "population,annual-co2-emissions-per-country,energy-consumption-per-capita,gdp-per-capita-worldbank",
  switchedValuesRendered: switchResults.every((item) => /\d/.test(item.text) && !/NO NORMALIZED OBSERVATION/.test(item.text)),
  owidConsoleErrorsZero: consoleErrors.filter((item) => /owid/i.test(item)).length === 0,
};

const report = { url, viewport: { desktop: "1440x900", mobile: "390x844" }, desktop, mobile, switchResults, owidResponses, consoleErrors, networkFailures, acceptance };
fs.writeFileSync(path.join(output, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
await send("Target.closeTarget", { targetId: target.id });
socket.close();
console.log(JSON.stringify(report, null, 2));
if (Object.values(acceptance).some((value) => !value)) process.exitCode = 1;
